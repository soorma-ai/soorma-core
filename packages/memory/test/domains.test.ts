// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.1 (M2 U6 memory-control): knowledge domains, against E's store as S2's role, soorma_env_app.
// The package halves of TC-MC-001 (register and list), 002 (read one), 010 (a name registered
// before, or malformed), 016 (a holder of approve:tax alone lists tax), 022 (a domain-manage
// holder reading an unregistered domain) and 023 (no domain authority learns nothing): BR-MC-01 to
// 05, 45. Two concurrent registers of one name give one registered and one name_taken (BR-MC-02).
// Each operation writes one attribution record in its transaction; a refusal writes none.
import { readHumanAuthority } from '@soorma/authority';
import { createPolicyDecision } from '@soorma/policy-decision';
import { createHumanGrantSource } from '@soorma/registry';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { recorded } from '../../trace/test/control-support.ts';
import { CursorError } from '../src/cursor.ts';
import {
  domainReadAccess,
  domainReadScope,
  readDomain,
  readDomains,
  registerDomain,
} from '../src/domains.ts';
import {
  attributionCount,
  countIn,
  E,
  grant,
  H,
  N,
  openMemoryStore,
  recordsFor,
  S,
  type MemoryStore,
} from './support.ts';

let m: MemoryStore;
beforeAll(async () => {
  m = await openMemoryStore();
  await grant(m, E, H.principal, ['memory:domain-manage']);
  await grant(m, E, S.principal, ['memory:approve:tax']);
  await grant(m, E, N.principal, ['trace:read']);
});
afterAll(async () => {
  await m?.close();
});

const register = (name: string, at?: string, human = H) =>
  registerDomain(m.deps(at), { environment: E, human, requestId: 'r-reg', name });
const authorityOf = (principal: string) =>
  readHumanAuthority({
    policy: createPolicyDecision({ environment: E, grants: createHumanGrantSource(m.app) }),
    environment: E,
    principal,
  });

describe('registerDomain (BR-MC-01, 02; TC-MC-001, 010)', () => {
  it('registers tax: active, registered by H, with one registerDomain record naming the domain', async () => {
    const outcome = await register('tax', '2026-12-31T10:00:01Z');
    const [record, ...others] = await recordsFor(m, E, 'registerDomain');
    expect(others).toEqual([]);
    expect(outcome).toEqual({
      kind: 'registered',
      domain: {
        name: 'tax',
        state: 'active',
        registeredBy: H.principal,
        attribution: record?.id,
        registeredAt: new Date('2026-12-31T10:00:01Z'),
      },
    });
    expect(record).toMatchObject({
      request_id: 'r-reg',
      actor_kind: 'human',
      principal: H.principal,
      credential_kind: 'environmentCredential',
      credential_id: H.credential.id,
      target_kind: 'knowledgeDomain',
      target_id: 'tax',
    });
  });

  it('a name registered before is name_taken: nothing written, no attribution record', async () => {
    const [domains, records] = [
      await countIn(m, E, 'knowledge_domains'),
      await attributionCount(m),
    ];
    expect(await register('tax')).toEqual({ kind: 'name_taken' });
    expect(await countIn(m, E, 'knowledge_domains')).toBe(domains);
    expect(await attributionCount(m)).toBe(records);
  });

  it('two concurrent registers of one name: one registered, one name_taken, one record', async () => {
    const outcomes = await Promise.all([register('legal'), register('legal')]);
    expect(outcomes.map((o) => o.kind).sort()).toEqual(['name_taken', 'registered']);
    const records = await recordsFor(m, E, 'registerDomain');
    expect(records.filter((r) => r.target_id === 'legal')).toHaveLength(1);
  });

  it('a malformed name is a RangeError, before any statement (TC-MC-010’s package half)', async () => {
    for (const name of ['Tax', '', 'a'.repeat(65), '9x', 'tax/x', 'ta x']) {
      const app = recorded(m.app);
      await expect(
        registerDomain({ ...m.deps(), store: app.store }, { environment: E, human: H, name }),
      ).rejects.toBeInstanceOf(RangeError);
      expect(app.statements).toEqual([]);
    }
  });
});

describe('readDomains and readDomain (BR-MC-04, 05; TC-MC-001, 002, 016, 022)', () => {
  beforeAll(async () => {
    await register('audit.q1');
  });

  it('every domain in E, by name, each with its state and registrant; one readDomains record', async () => {
    const before = (await recordsFor(m, E, 'readDomains')).length;
    const page = await readDomains(m.deps(), {
      environment: E,
      human: H,
      scope: { kind: 'all' },
    });
    expect(page.items.map((d) => [d.name, d.state, d.registeredBy])).toEqual([
      ['audit.q1', 'active', H.principal],
      ['legal', 'active', H.principal],
      ['tax', 'active', H.principal],
    ]);
    expect(page.nextCursor).toBeUndefined();
    const records = await recordsFor(m, E, 'readDomains');
    expect(records).toHaveLength(before + 1);
    expect(records.at(-1)).toMatchObject({ actor_kind: 'human', principal: H.principal });
  });

  it('a holder of approve:tax’s scope: tax alone (TC-MC-016)', async () => {
    const page = await readDomains(m.deps(), {
      environment: E,
      human: S,
      scope: { kind: 'held', domains: ['tax'] },
    });
    expect(page.items.map((d) => d.name)).toEqual(['tax']);
    expect(page.nextCursor).toBeUndefined();
  });

  it('pages at its limit, in order, each once; a cursor from another reader or scope is a CursorError', async () => {
    const seen: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await readDomains(m.deps(), {
        environment: E,
        human: H,
        scope: { kind: 'all' },
        limit: 1,
        ...(cursor ? { cursor } : {}),
      });
      expect(page.items).toHaveLength(1);
      seen.push(...page.items.map((d) => d.name));
      cursor = page.nextCursor;
      if (seen.length === 1) {
        const first = cursor!;
        await expect(
          readDomains(m.deps(), {
            environment: E,
            human: S,
            scope: { kind: 'all' },
            cursor: first,
          }),
        ).rejects.toBeInstanceOf(CursorError);
        await expect(
          readDomains(m.deps(), {
            environment: E,
            human: H,
            scope: { kind: 'held', domains: ['tax'] },
            cursor: first,
          }),
        ).rejects.toBeInstanceOf(CursorError);
        await expect(
          readDomains(m.deps(), {
            environment: E,
            human: H,
            scope: { kind: 'all' },
            cursor: `${first}x`,
          }),
        ).rejects.toBeInstanceOf(CursorError);
      }
    } while (cursor);
    expect(seen).toEqual(['audit.q1', 'legal', 'tax']);
  });

  it('one domain: the domain, and one readDomain record naming it (TC-MC-002)', async () => {
    const outcome = await readDomain(m.deps(), { environment: E, human: S, name: 'tax' });
    expect(outcome).toMatchObject({ kind: 'found', domain: { name: 'tax', state: 'active' } });
    expect((await recordsFor(m, E, 'readDomain')).at(-1)).toMatchObject({
      principal: S.principal,
      target_kind: 'knowledgeDomain',
      target_id: 'tax',
    });
  });

  it('an unregistered domain: not_registered, and no record (TC-MC-022’s package half)', async () => {
    const records = await attributionCount(m);
    expect(await readDomain(m.deps(), { environment: E, human: H, name: 'nope' })).toEqual({
      kind: 'not_registered',
    });
    expect(await attributionCount(m)).toBe(records);
  });
});

describe('the domain reads’ step 9, over U3’s readHumanAuthority (BR-MC-04, 05; TC-MC-016, 022, 023)', () => {
  it('a domain-manage holder: every domain, and any name as manage (so nope is not_registered)', async () => {
    const h = await authorityOf(H.principal);
    expect(domainReadScope(h)).toEqual({ kind: 'all' });
    expect(domainReadAccess(h, 'tax')).toBe('manage');
    expect(domainReadAccess(h, 'nope')).toBe('manage');
  });

  it('a holder of approve:tax alone: tax, as a member; legal and nope forbidden alike (TC-MC-016)', async () => {
    const s = await authorityOf(S.principal);
    expect(domainReadScope(s)).toEqual({ kind: 'held', domains: ['tax'] });
    expect(domainReadAccess(s, 'tax')).toBe('member');
    expect(domainReadAccess(s, 'legal')).toBe('forbidden');
    expect(domainReadAccess(s, 'nope')).toBe('forbidden');
  });

  it('no domain authority: the list forbidden, and a registered and an unregistered domain alike (TC-MC-023)', async () => {
    const n = await authorityOf(N.principal);
    expect(domainReadScope(n)).toEqual({ kind: 'forbidden' });
    expect(domainReadAccess(n, 'tax')).toBe('forbidden');
    expect(domainReadAccess(n, 'nope')).toBe('forbidden');
  });
});
