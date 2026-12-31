// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.5 (M2 U6 memory-control): the promotion-approval seam (BR-MC-20, 23, 24, 36 to 38; NFR-MC-03;
// MEM §12 and its containment table), against E's store as S2's role, a test seam injected
// through the acts' dependencies, never through configuration (BR-MC-38). Each outcome; a throw, a
// hang past 1000 ms and an answer in the other direction are not settled (TC-MC-013, 029): the
// transaction rolls back, no transition, no approval record, no pin change, and the act's own
// attribution record, under the identifier the seam was given, is the one record it leaves. The
// input carries references and platform facts only, never content; nothing the seam does sets the
// tier or scope. singleActorDefault settles in the act's direction as core.single-actor.v1. The seam
// package holds types only.
import { readFileSync } from 'node:fs';
import type { Timers } from '@soorma/service-kit';
import type { PromotionApproval, SettleInput } from '@soorma/promotion-approval-seam';
import ts from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SQL as ATTRIBUTION_SQL } from '../../attribution/src/sql.ts';
import { approve, reject, SEAM_DEADLINE_MS, type ActDeps } from '../src/acts.ts';
import { registerDomain } from '../src/domains.ts';
import { SINGLE_ACTOR, singleActorDefault } from '../src/single-actor.ts';
import {
  attributionCount,
  clockAt,
  E,
  episodic,
  freshTrace,
  grant,
  H,
  openMemoryStore,
  propose,
  recordsFor,
  S,
  submitSpans,
  type MemoryStore,
} from './support.ts';

const CONTENT = 'placeholder content: never shown to a seam';
let m: MemoryStore;
beforeAll(async () => {
  m = await openMemoryStore();
  await registerDomain(m.deps(), { environment: E, human: H, name: 'tax' });
  await grant(m, E, S.principal, ['memory:approve:tax']);
});
afterAll(async () => {
  await m?.close();
});

/** A test seam answering `answer`, recording each input. */
function seam(answer: (input: SettleInput) => unknown) {
  const calls: SettleInput[] = [];
  const implementation = {
    settle: (input: SettleInput) => {
      calls.push(input);
      return answer(input);
    },
  } as PromotionApproval;
  return { calls, promotion: { seam: implementation, decidedBy: 'test.seam.v1' } };
}
const deps = (promotion: ActDeps['promotion'], timers?: Timers): ActDeps => ({
  store: m.app,
  clock: clockAt('2026-12-31T11:00:00Z'),
  promotion,
  ...(timers ? { timers } : {}),
});
const candidate = async () => {
  const spans = await submitSpans(m, E, freshTrace(), 2);
  const record = await episodic(m, E, spans, CONTENT);
  return { record, ...(await propose(m, E, record, 'tax')) };
};
const state = async (candidacy: string, record: string) => ({
  candidacy: (
    await m.t.owner.query('SELECT outcome, settled_at FROM memory_candidacies WHERE id = $1', [
      candidacy,
    ])
  ).rows[0],
  record: (
    await m.t.owner.query(
      'SELECT approval_state, tier, scope, domain, current_candidacy FROM memory_records WHERE id = $1',
      [record],
    )
  ).rows[0],
  approvals: (await m.t.owner.query('SELECT id FROM approval_records WHERE record = $1', [record]))
    .rows.length,
  pins: (
    await m.t.owner.query(
      `SELECT span_id, released_at FROM trace_pins WHERE citing_id = $1 ORDER BY span_id`,
      [candidacy],
    )
  ).rows,
});

describe('the seam’s outcomes (BR-MC-20, 23; TC-MC-013, 029)', () => {
  it('settled in the act’s direction: the act settles, its record naming the seam as Decided by', async () => {
    const a = await candidate();
    const s = seam(() => Promise.resolve('settled-approved'));
    expect(
      await approve(deps(s.promotion), {
        environment: E,
        human: S,
        candidacy: a.candidacy,
        tier: 'semantic',
      }),
    ).toMatchObject({
      kind: 'settled',
      approval: { outcome: 'approved', decidedBy: 'test.seam.v1' },
    });
    const r = await candidate();
    const t = seam(() => Promise.resolve('settled-rejected'));
    expect(
      await reject(deps(t.promotion), { environment: E, human: S, candidacy: r.candidacy }),
    ).toMatchObject({
      kind: 'settled',
      approval: { outcome: 'rejected', decidedBy: 'test.seam.v1' },
    });
  });

  it('not settled: nothing changes, and the act’s own record, under the id the seam was given, is all it leaves', async () => {
    const c = await candidate();
    const before = await state(c.candidacy, c.record);
    const records = await attributionCount(m);
    const s = seam(() => Promise.resolve('not-settled'));
    expect(
      await approve(deps(s.promotion), {
        environment: E,
        human: S,
        candidacy: c.candidacy,
        tier: 'semantic',
      }),
    ).toEqual({ kind: 'not_settled' });
    expect(await state(c.candidacy, c.record)).toEqual(before);
    expect(await attributionCount(m)).toBe(records + 1);
    const [record] = (await recordsFor(m, E, 'approveCandidate')).filter(
      (r) => r.target_id === c.candidacy,
    );
    expect(record).toMatchObject({ id: s.calls[0]?.actAttribution, principal: S.principal });
  });

  it('a throw, an answer in the other direction, or an answer not one of the three: not settled, nothing changed', async () => {
    const answers: [string, (input: SettleInput) => unknown][] = [
      [
        'a throw',
        () => {
          throw new Error('the seam failed');
        },
      ],
      ['a rejection', () => Promise.reject(new Error('the seam is down'))],
      ['the other direction', () => Promise.resolve('settled-rejected')],
      ['extra data', () => Promise.resolve({ settlement: 'settled-approved', tier: 'procedural' })],
      ['an unknown answer', () => Promise.resolve('settled')],
    ];
    for (const [name, answer] of answers) {
      const c = await candidate();
      const before = await state(c.candidacy, c.record);
      expect(
        await approve(deps(seam(answer).promotion), {
          environment: E,
          human: S,
          candidacy: c.candidacy,
          tier: 'semantic',
        }),
        name,
      ).toEqual({ kind: 'not_settled' });
      expect(await state(c.candidacy, c.record), name).toEqual(before);
    }
    const r = await candidate();
    const before = await state(r.candidacy, r.record);
    expect(
      await reject(deps(seam(() => Promise.resolve('settled-approved')).promotion), {
        environment: E,
        human: S,
        candidacy: r.candidacy,
      }),
    ).toEqual({ kind: 'not_settled' });
    expect(await state(r.candidacy, r.record)).toEqual(before);
  });

  it('a hang: not settled at the 1000 ms deadline (NFR-MC-03)', async () => {
    const c = await candidate();
    const before = await state(c.candidacy, c.record);
    const pending: { callback: () => void; ms: number }[] = [];
    const timers: Timers = {
      set: (callback, ms) => (pending.push({ callback, ms }), pending.length),
      clear: () => undefined,
    };
    const s = seam(() => {
      // The seam never answers; the deadline fires once it is waiting.
      setImmediate(() => pending.forEach((p) => p.callback()));
      return new Promise(() => undefined);
    });
    expect(
      await approve(deps(s.promotion, timers), {
        environment: E,
        human: S,
        candidacy: c.candidacy,
        tier: 'semantic',
      }),
    ).toEqual({ kind: 'not_settled' });
    expect(pending.map((p) => p.ms)).toEqual([SEAM_DEADLINE_MS]);
    expect(SEAM_DEADLINE_MS).toBe(1000);
    expect(await state(c.candidacy, c.record)).toEqual(before);
  });

  it('the unsettled act’s record cannot be written: unavailable (BR-MC-23)', async () => {
    const c = await candidate();
    const s = seam(() => Promise.resolve('not-settled'));
    const failing = {
      ...m.app,
      transaction: <T>(work: (tx: import('@soorma/service-kit').Queryable) => Promise<T>) =>
        m.app.transaction((tx) =>
          work({
            query: (st, p) =>
              st === ATTRIBUTION_SQL.insertRecord
                ? tx.query('SELECT 1 / 0' as typeof st, [])
                : tx.query(st, p),
          }),
        ),
    } as typeof m.app;
    await expect(
      approve(
        { ...deps(s.promotion), store: failing },
        {
          environment: E,
          human: S,
          candidacy: c.candidacy,
          tier: 'semantic',
        },
      ),
    ).rejects.toMatchObject({ name: 'UnavailableError' });
  });
});

describe('the seam decides nothing but the settlement (BR-MC-24; containment)', () => {
  it('its input: references and platform facts, exactly, never content', async () => {
    const c = await candidate();
    const s = seam(() => Promise.resolve('settled-rejected'));
    await reject(deps(s.promotion), {
      environment: E,
      human: S,
      candidacy: c.candidacy,
      reason: 'placeholder reason',
    });
    const [input] = s.calls;
    expect(Object.keys(input!).sort()).toEqual(
      [
        'act',
        'actAttribution',
        'approver',
        'candidacy',
        'domain',
        'environment',
        'proposalAttribution',
        'record',
        'writer',
      ].sort(),
    );
    expect(input).toMatchObject({
      candidacy: c.candidacy,
      record: c.record,
      domain: 'tax',
      act: { kind: 'reject', reason: 'placeholder reason' },
      proposalAttribution: c.proposal,
    });
    expect(JSON.stringify(input)).not.toContain(CONTENT);
  });

  it('a seam altering its input still settles the act’s tier and scope only', async () => {
    const c = await candidate();
    const s = seam((input) => {
      try {
        (input.act as { tier: string }).tier = 'procedural';
      } catch {
        // frozen: the seam cannot change the act
      }
      return Promise.resolve('settled-approved');
    });
    expect(
      (
        await approve(deps(s.promotion), {
          environment: E,
          human: S,
          candidacy: c.candidacy,
          tier: 'semantic',
        })
      ).kind,
    ).toBe('settled');
    expect((await state(c.candidacy, c.record)).record).toMatchObject({
      approval_state: 'approved',
      tier: 'semantic',
      scope: 'environment',
    });
  });
});

describe('singleActorDefault (BR-MC-37) and the seam package (BR-MC-36)', () => {
  it('settles every act in its own direction, as core.single-actor.v1', async () => {
    const base = { candidacy: 'c', record: 'r', domain: 'tax', approver: { principal: 'p' } };
    const input = (act: SettleInput['act']) =>
      ({
        ...base,
        act,
        environment: E,
        actAttribution: 'a',
        writer: { logicalAgent: 'w', sponsor: 's' },
        proposalAttribution: 'q',
      }) as SettleInput;
    expect(await singleActorDefault.settle(input({ kind: 'approve', tier: 'semantic' }))).toBe(
      'settled-approved',
    );
    expect(await singleActorDefault.settle(input({ kind: 'reject' }))).toBe('settled-rejected');
    expect(SINGLE_ACTOR).toBe('core.single-actor.v1');
  });

  it('the seam package holds types only: its source emits no code', () => {
    const path = new URL('../../../seams/promotion-approval/src/index.ts', import.meta.url);
    const out = ts.transpileModule(readFileSync(path, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.ESNext, removeComments: true },
    }).outputText;
    expect(out.trim()).toBe('export {};');
    const manifest = JSON.parse(
      readFileSync(
        new URL('../../../seams/promotion-approval/package.json', import.meta.url),
        'utf8',
      ),
    ) as Record<string, unknown>;
    expect(manifest).toMatchObject({ private: true, license: 'Apache-2.0' });
    expect(manifest.dependencies).toBeUndefined();
  });
});
