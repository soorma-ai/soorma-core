// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S2's memory measurement (M2 U5 Infrastructure Design; D-ID-TC-05 to 07;
// CG-TC-A1 A; RV144-Q1 A; NFR-TC-08), modelled on plane-memory.ts and run
// against a freshly started stack (`pnpm stack:init && pnpm stack:up`, before
// any smoke run: it makes the first authentication itself):
//
//   pnpm stack:control-memory
//
// It reads e-control-gateway's cgroup v2 `memory.peak`, the cgroup's own
// high-water mark, with the image's Node (the image has no shell), after each
// phase:
//  1. S2 idle on the stack, before any call to it;
//  2. four concurrent human reads (readTraces at S2) of oversized single items
//     (U2's maximum-size item, each alone in its trace, seeded through S5);
//  3. four concurrent human reads of maximum pages (4 MiB each).
// `memory.peak` only rises, so each figure is the peak up to the end of its
// phase. A peak above 230.4 MiB (90 % of the 256m limit) exits non-zero: a
// stop for the human, never a reason to raise the limit (RV139-Q1 A). It is
// measured, not a CI gate. It prints figures and statuses only, never a
// credential, a secret or a body.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOUNDS, maximumSizeRequest } from '../../../packages/trace/test/support.ts';
import {
  agentCredentialOf,
  bootstrapAgent,
  call,
  check,
  COMPOSE,
  CONTROL_GATEWAY,
  docker,
  failed,
  PRINCIPAL,
  registeredAgent,
  SECRETS,
  submitSpansAt,
  type Reply,
} from './stack-client.ts';

const K = `memory ${Date.now().toString(36)} lantern meadow`;
const E = CONTROL_GATEWAY.e;
const MiB = 1024 * 1024;
/** 90 % of the 256m limit (D-ID-TC-06; RV139-Q1 A). */
export const STOP_ABOVE = 230.4 * MiB;

type Json = Record<string, unknown>;
const freshTrace = (): string => randomBytes(16).toString('hex').replace(/^0/, '1');

/** e-control-gateway's memory.peak and memory.current, in bytes, and memory.events' max and oom_kill counts. */
function memory(): { peak: number; current: number; max: number; oomKill: number } {
  const id = docker([...COMPOSE, 'ps', '-q', 'e-control-gateway']);
  const out = docker([
    'exec',
    id,
    '/nodejs/bin/node',
    '-e',
    "const fs=require('fs');const r=n=>fs.readFileSync('/sys/fs/cgroup/'+n,'utf8').trim();const e=Object.fromEntries(r('memory.events').split('\\n').map(l=>l.split(' ')));console.log([r('memory.peak'),r('memory.current'),e.max,e.oom_kill].join(' '))",
  ]);
  const [peak, current, max, oomKill] = out.split(' ').map(Number);
  return { peak: peak ?? NaN, current: current ?? NaN, max: max ?? NaN, oomKill: oomKill ?? NaN };
}

/** Each span of a request given a fresh trace, so the identity rule records it anew. */
function retraced(request: Json, traceId = freshTrace()): Json {
  const copy = structuredClone(request);
  for (const rs of (copy.resourceSpans as Json[] | undefined) ?? [])
    for (const ss of (rs.scopeSpans as Json[] | undefined) ?? [])
      for (const span of (ss.spans as Json[] | undefined) ?? []) span.traceId = traceId;
  return copy;
}

/**
 * One trace of 512 items of about 16 KiB each: its first page is cut at 4 MiB.
 * Restated from plane-memory.ts, which does not export it (U4's script unchanged).
 */
function fullPageRequest(traceId: string): Json {
  const pad = 'p'.repeat(1000);
  const spans = Array.from({ length: BOUNDS.itemBound }, (_, i) => ({
    traceId,
    spanId: (i + 1).toString(16).padStart(16, '0'),
    name: 'memory page',
    kind: 1,
    startTimeUnixNano: '1798000000000000000',
    endTimeUnixNano: '1798000000001000000',
    attributes: Array.from({ length: 16 }, (_, k) => ({
      key: `memory.pad.${k}`,
      value: { stringValue: pad },
    })),
  }));
  return {
    resourceSpans: [
      { resource: { attributes: [] }, scopeSpans: [{ scope: { name: 'soorma-sdk' }, spans }] },
    ],
  };
}

/** A human trace read at E's S2: readTraces at contract 0.2.0, the selection only. */
const humanRead = (credential: string, selection: Json): Promise<Reply> =>
  call('/trace-reads', {
    port: E,
    token: credential,
    body: selection,
    headers: { 'soorma-contract-version': '0.2.0' },
  });

/** A 503's Problem code, read from its body; undefined when the body is not a Problem. */
function codeOf(r: Reply): unknown {
  try {
    return (JSON.parse(r.body) as { code?: unknown }).code;
  } catch {
    return undefined;
  }
}

/** Each reply's status in request order, a 503 with its code and Retry-After beside it. */
const each = (rs: Reply[]): string =>
  rs
    .map((r) =>
      r.status === 503
        ? `503 (code ${String(codeOf(r))}, Retry-After ${r.retryAfter ?? 'absent'})`
        : String(r.status),
    )
    .join(', ');

/**
 * CG-TC-F3 A: with one read permit, a read queued past the 1 s wait gets NFR-TC-06's
 * answer. Each reply is 200, or 503 `unavailable` with Retry-After 5; at least one is 200.
 */
const admitted = (rs: Reply[]): boolean =>
  rs.every(
    (r) =>
      r.status === 200 || (r.status === 503 && codeOf(r) === 'unavailable' && r.retryAfter === '5'),
  ) && rs.some((r) => r.status === 200);
const statuses = (rs: Reply[]): string =>
  Object.entries(
    rs.reduce<Record<string, number>>((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {}),
  )
    .map(([s, n]) => `${s}×${n}`)
    .join(' ');

async function main(): Promise<void> {
  const peaks: [string, number, number][] = [];
  const record = (phase: string): void => {
    const m = memory();
    peaks.push([phase, m.peak, m.current]);
    console.log(
      `${phase}: memory.peak ${(m.peak / MiB).toFixed(1)} MiB (memory.current ${(m.current / MiB).toFixed(1)} MiB); memory.events max ${m.max}, oom_kill ${m.oomKill}`,
    );
  };

  // The first authentication and the sign-in are S1's: S2 has had no call yet.
  const handover = readFileSync(join(SECRETS, 'handover', 'first-admin-1.txt'), 'utf8');
  const material = /enrollmentMaterial: (\S+)/.exec(handover)?.[1] ?? '';
  const first = await call('/first-authentication', {
    body: { principal: PRINCIPAL, enrollmentMaterial: material, newSecret: K },
  });
  check('set-up: the first authentication', first.status === 200, String(first.status));
  const signIn = await call('/sign-ins', { body: { principal: PRINCIPAL, secret: K } });
  const signInToken =
    signIn.status === 200
      ? (JSON.parse(signIn.body) as { signIn: { token: string } }).signIn.token
      : '';

  // 1. Idle: no call to S2 yet.
  record('1 idle');

  // Set-up, as plane-memory.ts's: an environment credential, a grant, an agent to seed through S5.
  const issued = await call('/environment-credentials', { token: signInToken, port: E });
  const admin =
    issued.status === 200 ? (JSON.parse(issued.body) as { credential: string }).credential : '';
  const granted = await call('/grants', {
    token: admin,
    port: E,
    body: { target: PRINCIPAL, permissions: ['agent:register', 'trace:read'] },
  });
  check('set-up: agent:register and trace:read granted', granted.status === 200);
  const agent = `memory-${Date.now().toString(36)}`;
  const secret = await registeredAgent(admin, 'e', agent, {
    standingPermissions: ['trace:read'],
    autonomyDeclared: true,
  });
  const token = agentCredentialOf(await bootstrapAgent('e', agent, secret, 'i-1'));
  check('set-up: an agent, bootstrapped at S3, to seed items through S5', token !== '');
  if (token === '') return void (process.exitCode = 1);

  // Seed: four oversized single items, and one trace of maximum pages.
  const oversized = Array.from({ length: 4 }, () => freshTrace());
  const seeded: Reply[] = [];
  for (const t of oversized)
    seeded.push(await submitSpansAt('e', token, retraced(maximumSizeRequest(), t)));
  const pageTrace = freshTrace();
  seeded.push(await submitSpansAt('e', token, fullPageRequest(pageTrace)));
  check(
    'set-up: four maximum-size items and one trace of 512 items recorded',
    seeded.every((r) => r.status === 200),
    statuses(seeded),
  );

  // 2. Four concurrent human reads of oversized single items.
  const big = await Promise.all(oversized.map((t) => humanRead(admin, { traceId: t })));
  console.log(`  four oversized reads, each: ${each(big)}`);
  check(
    'four oversized reads: each 200, or 503 unavailable with Retry-After 5; at least one 200',
    admitted(big),
    statuses(big),
  );
  record('2 four concurrent human reads of oversized items');

  // 3. Four concurrent human reads of maximum pages.
  const pages = await Promise.all(oversized.map(() => humanRead(admin, { traceId: pageTrace })));
  const pageBytes = pages.map((p) => Buffer.byteLength(p.body));
  console.log(
    `  four page reads, each: ${each(pages)}; ${pageBytes.map((b) => (b / MiB).toFixed(2)).join(', ')} MiB`,
  );
  check(
    'four page reads: each 200, or 503 unavailable with Retry-After 5; at least one 200',
    admitted(pages),
    statuses(pages),
  );
  record('3 four concurrent human reads of maximum pages');

  const top = Math.max(...peaks.map(([, p]) => p));
  check(
    `S2's peak stays at or under 230.4 MiB (256m limit)`,
    Number.isFinite(top) && top <= STOP_ABOVE,
    `${(top / MiB).toFixed(1)} MiB`,
  );
  if (failed() > 0) {
    console.error(`${failed()} memory check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('S2 memory measurement passed.');
  }
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
