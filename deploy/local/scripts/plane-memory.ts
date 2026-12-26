// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's memory measurement (M2 U4 Infrastructure Design §8; D-ID-TD-10;
// CG-TD-A6 A; NFR-TD-04), run against a freshly started stack
// (`pnpm stack:init && pnpm stack:up`, before any smoke run: it makes the first
// authentication itself):
//
//   pnpm stack:plane-memory
//
// It reads e-plane-gateway's cgroup v2 `memory.peak`, the cgroup's own
// high-water mark, with the image's Node (the image has no shell), after each
// phase:
//  1. S5 idle on the stack, before any call to it;
//  2. one worst-shape maximum-size body in flight (U2's worst shape tried, a
//     body of empty objects at the body bound: NFR-SC-21), with typical
//     exports (U2's valid fixtures) sent beside it;
//  3. four concurrent reads of oversized single items (U2's maximum-size item,
//     each alone in its trace), then four concurrent reads of maximum pages
//     (4 MiB each).
// `memory.peak` only rises, so each figure is the peak up to the end of its
// phase. A peak above 691 MiB (90 % of the 768m limit) exits non-zero: a stop
// for the human, never a reason to raise the limit. It is measured, not a CI
// gate (M2-NFR-10). It prints figures and statuses only, never a credential,
// a secret or a body.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BOUNDS, fixtures, maximumSizeRequest } from '../../../packages/trace/test/support.ts';
import {
  agentCredentialOf,
  bootstrapAgent,
  call,
  check,
  COMPOSE,
  docker,
  failed,
  PRINCIPAL,
  readTracesAt,
  registeredAgent,
  SECRETS,
  submitSpansAt,
  type Reply,
} from './stack-client.ts';

const K = `memory ${Date.now().toString(36)} orchard kettle`;
const E = 8442;
const MiB = 1024 * 1024;
/** 90 % of the 768m limit (D-ID-TD-10). */
export const STOP_ABOVE = 691 * MiB;

type Json = Record<string, unknown>;
const freshTrace = (): string => randomBytes(16).toString('hex').replace(/^0/, '1');

/** e-plane-gateway's memory.peak and memory.current, in bytes. */
function memory(): { peak: number; current: number } {
  const id = docker([...COMPOSE, 'ps', '-q', 'e-plane-gateway']);
  const out = docker([
    'exec',
    id,
    '/nodejs/bin/node',
    '-e',
    "const fs=require('fs');const r=n=>fs.readFileSync('/sys/fs/cgroup/'+n,'utf8').trim();console.log(r('memory.peak')+' '+r('memory.current'))",
  ]);
  const [peak, current] = out.split(' ').map(Number);
  return { peak: peak ?? NaN, current: current ?? NaN };
}

/**
 * U2's worst shape tried: a body of empty objects, as large as the body bound
 * allows (NFR-SC-21). One shared `{}`, so the client holds references, not
 * millions of objects; its JSON text is the same.
 */
export function worstShapeBody(bound: number = BOUNDS.bodyBound): Json {
  const overhead = '{"resourceSpans":[]}'.length;
  const n = Math.floor((bound - overhead + 1) / 3);
  const body = { resourceSpans: new Array<Json>(n).fill({}) };
  const size = Buffer.byteLength(JSON.stringify(body));
  if (size > bound || bound - size > 3) throw new Error(`the worst-shape body is ${size} bytes`);
  return body;
}

/** Each span of a request given a fresh trace, so the identity rule records it anew. */
function retraced(request: Json, traceId = freshTrace()): Json {
  const copy = structuredClone(request);
  for (const rs of (copy.resourceSpans as Json[] | undefined) ?? [])
    for (const ss of (rs.scopeSpans as Json[] | undefined) ?? [])
      for (const span of (ss.spans as Json[] | undefined) ?? []) span.traceId = traceId;
  return copy;
}

/** One trace of 512 items of about 16 KiB each: its first page is cut at 4 MiB. */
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

const statuses = (rs: Reply[]): string =>
  Object.entries(
    rs.reduce<Record<string, number>>((m, r) => ({ ...m, [r.status]: (m[r.status] ?? 0) + 1 }), {}),
  )
    .map(([s, n]) => `${s}×${n}`)
    .join(' ');

async function main(): Promise<void> {
  // Set-up, as Case 5's: the first authentication, a grant, an agent with trace:read.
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
  check('set-up: an agent with trace:read, bootstrapped at S3', token !== '');
  if (token === '') return void (process.exitCode = 1);

  const peaks: [string, number, number][] = [];
  const record = (phase: string): void => {
    const m = memory();
    peaks.push([phase, m.peak, m.current]);
    console.log(
      `${phase}: memory.peak ${(m.peak / MiB).toFixed(1)} MiB (memory.current ${(m.current / MiB).toFixed(1)} MiB)`,
    );
  };

  // 1. Idle: no call to S5 yet.
  record('1 idle');

  // 2. One worst-shape maximum-size body in flight, with typical exports beside it.
  const typical = fixtures('valid').map((f) => retraced(f.data));
  const worst = submitSpansAt('e', token, worstShapeBody());
  const beside = await Promise.all(typical.map((r) => submitSpansAt('e', token, r)));
  const worstReply = await worst;
  console.log(
    `  the worst-shape body: ${worstReply.status}; ${typical.length} typical exports: ${statuses(beside)}`,
  );
  record('2 worst-shape body with typical exports');

  // 3. Seed: four oversized single items, and one trace of maximum pages.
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
  const big = await Promise.all(oversized.map((t) => readTracesAt('e', token, { traceId: t })));
  const pages = await Promise.all(
    oversized.map(() => readTracesAt('e', token, { traceId: pageTrace })),
  );
  const pageBytes = pages.map((p) => Buffer.byteLength(p.body));
  console.log(
    `  four oversized reads: ${statuses(big)}; four page reads: ${statuses(pages)}, ${pageBytes
      .map((b) => (b / MiB).toFixed(2))
      .join(', ')} MiB`,
  );
  check(
    'four oversized reads answered 200',
    big.every((r) => r.status === 200),
    statuses(big),
  );
  check(
    'four page reads answered 200',
    pages.every((r) => r.status === 200),
    statuses(pages),
  );
  record('3 four concurrent reads of oversized items, then of maximum pages');

  const top = Math.max(...peaks.map(([, p]) => p));
  check(
    `S5's peak stays at or under 691 MiB (768m limit)`,
    Number.isFinite(top) && top <= STOP_ABOVE,
    `${(top / MiB).toFixed(1)} MiB`,
  );
  if (failed() > 0) {
    console.error(`${failed()} memory check(s) failed.`);
    process.exitCode = 1;
  } else {
    console.log('S5 memory measurement passed.');
  }
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
