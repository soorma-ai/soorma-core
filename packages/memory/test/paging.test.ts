// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.4 (M2 U6 memory-control): TC-MC-017's package half (NFR-MC-09; BR-MC-14). Each list, with
// `limit` absent, pages 513 items as 512 with a cursor, then 1 without; each item once, in order:
// domains by name, candidacies by proposedAt then id, approval records by recordedAt then id. A
// cursor is bound to its reader and selection: another domain's, or another human's, is a
// CursorError.
import { withTransaction } from '@soorma/env-store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { approve } from '../src/acts.ts';
import { listCandidates } from '../src/candidates.ts';
import { CursorError } from '../src/cursor.ts';
import { readDomains, registerDomain } from '../src/domains.ts';
import { approvalHistory } from '../src/history.ts';
import { insertAgentRecord, openCandidacy } from '../src/records.ts';
import { SINGLE_ACTOR_PROMOTION } from '../src/single-actor.ts';
import {
  agentRecord,
  AGENT,
  clockAt,
  E,
  freshTrace,
  grant,
  H,
  openMemoryStore,
  S,
  submitSpans,
  type MemoryStore,
} from './support.ts';

const COUNT = 513;
let m: MemoryStore;
let open: string[];
let settled: string[];
beforeAll(async () => {
  m = await openMemoryStore();
  for (let i = 0; i < COUNT; i++)
    await registerDomain(m.deps(), {
      environment: E,
      human: H,
      name: `d${String(i).padStart(3, '0')}`,
    });
  await registerDomain(m.deps(), { environment: E, human: H, name: 'tax' });
  await registerDomain(m.deps(), { environment: E, human: H, name: 'legal' });
  await grant(m, E, S.principal, ['memory:approve:tax', 'memory:approve:legal']);
  const [span] = await submitSpans(m, E, freshTrace(), 1);
  const write = await agentRecord(m, E, 'writeMemoryRecord');
  const proposal = await agentRecord(m, E, 'proposeCandidate');
  // The fixture rule: every row through insertAgentRecord and openCandidacy, as the owner.
  const candidacies = async (domain: string): Promise<string[]> =>
    withTransaction(m.owner, async (tx) => {
      const ids: string[] = [];
      for (let i = 0; i < COUNT; i++) {
        const written = await insertAgentRecord(tx, E, {
          tier: 'episodic',
          scope: 'agent',
          content: 'placeholder content',
          writer: { registration: AGENT, instance: 'i-w' },
          citations: [{ ...span!, acceptedAt: new Date('2026-12-31T09:20:00Z') }],
          attributionRef: write,
        });
        if (written.kind !== 'written') throw new Error('fixture record refused');
        const opened = await openCandidacy(tx, E, {
          record: written.id,
          domain,
          proposalAttributionRef: proposal,
        });
        if (opened.kind !== 'opened') throw new Error('fixture candidacy refused');
        ids.push(opened.candidacy);
      }
      return ids;
    });
  open = await candidacies('tax');
  settled = await candidacies('legal');
  for (const candidacy of settled) {
    const outcome = await approve(
      { store: m.app, clock: clockAt('2026-12-31T11:00:00Z'), promotion: SINGLE_ACTOR_PROMOTION },
      { environment: E, human: S, candidacy, tier: 'semantic' },
    );
    if (outcome.kind !== 'settled') throw new Error('fixture approval not settled');
  }
}, 300_000);
afterAll(async () => {
  await m?.close();
});

const sortC = (ids: string[]) => [...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

describe('TC-MC-017: each list pages 513 as 512 and 1, each item once, in order', () => {
  it('the domains, by name', async () => {
    const first = await readDomains(m.deps(), { environment: E, human: H, scope: { kind: 'all' } });
    expect(first.items).toHaveLength(512);
    expect(first.nextCursor).toBeDefined();
    const second = await readDomains(m.deps(), {
      environment: E,
      human: H,
      scope: { kind: 'all' },
      cursor: first.nextCursor!,
    });
    expect(second.items).toHaveLength(COUNT + 2 - 512);
    expect(second.nextCursor).toBeUndefined();
    const names = [...first.items, ...second.items].map((d) => d.name);
    expect(names).toEqual(sortC(names));
    expect(new Set(names).size).toBe(COUNT + 2);
  });

  it('the candidacies, by proposedAt then id; another domain’s cursor is a CursorError', async () => {
    const first = await listCandidates(m.deps(), { environment: E, human: S, domain: 'tax' });
    expect(first.items).toHaveLength(512);
    const second = await listCandidates(m.deps(), {
      environment: E,
      human: S,
      domain: 'tax',
      cursor: first.nextCursor!,
    });
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeUndefined();
    // One transaction proposed them all, so proposedAt is equal, and id orders them.
    expect([...first.items, ...second.items].map((c) => c.id)).toEqual(sortC(open));
    await expect(
      listCandidates(m.deps(), {
        environment: E,
        human: S,
        domain: 'legal',
        cursor: first.nextCursor!,
      }),
    ).rejects.toBeInstanceOf(CursorError);
    await expect(
      listCandidates(m.deps(), {
        environment: E,
        human: H,
        domain: 'tax',
        cursor: first.nextCursor!,
      }),
    ).rejects.toBeInstanceOf(CursorError);
  });

  it('the approval records, by recordedAt then id', async () => {
    const first = await approvalHistory(m.deps(), { environment: E, human: S, domain: 'legal' });
    expect(first.items).toHaveLength(512);
    const second = await approvalHistory(m.deps(), {
      environment: E,
      human: S,
      domain: 'legal',
      cursor: first.nextCursor!,
    });
    expect(second.items).toHaveLength(1);
    expect(second.nextCursor).toBeUndefined();
    const ids = [...first.items, ...second.items].map((i) => i.approvalRecord.id);
    expect(ids).toEqual(sortC(ids));
    expect(
      new Set([...first.items, ...second.items].map((i) => i.approvalRecord.candidacy)),
    ).toEqual(new Set(settled));
  });
});
