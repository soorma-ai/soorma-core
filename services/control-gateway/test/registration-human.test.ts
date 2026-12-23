// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control at S2: registerHuman (POST /humans) in BR-IC-20's
// order, against the stub S1 (E-20). TC-IC-001, 005, 006, 011, 013 (S2 half),
// 014; BR-IC-17 to 21, 24 to 27, 32; NFR-IC-01, 06, 07, 16.
import { Store, UnavailableError } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import {
  adminCredential,
  gateway,
  grant,
  member,
  post,
  problem,
  StubOrgLevel,
  TestClock,
  unique,
  type Gateway,
  type Response,
} from './support.ts';

const V2 = { 'soorma-contract-version': '0.2.0' };
const MATERIAL = /^soorma_em_[A-Za-z0-9_-]{43}$/;

let db: TestEnvDatabase;
let g: Gateway;
let admin: string;
beforeAll(async () => {
  db = await testEnvDatabase();
  g = await gateway(db);
  admin = (await adminCredential(g)).credential;
});
afterAll(async () => {
  await g?.close();
  await db?.drop();
});

const registerHuman = (
  gw: Gateway,
  credential: string | undefined,
  body: unknown,
  headers: Record<string, string> = V2,
): Promise<Response> =>
  post(gw.edge, '/humans', {
    ...(credential === undefined ? {} : { credential }),
    body,
    headers,
  });

async function rows(sql: string, params: unknown[]): Promise<Record<string, unknown>[]> {
  const su = await db.superuser();
  try {
    return (await su.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await su.end();
  }
}
const records = (principal: string) =>
  rows("SELECT * FROM attribution_records WHERE operation = 'registerHuman' AND target_id = $1", [
    principal,
  ]);
const grantsTo = (principal: string) =>
  rows('SELECT * FROM grants WHERE principal = $1', [principal]);
const s1Calls = (gw: Gateway = g) => gw.stub.count('registerHuman');

describe('TC-IC-001: an Admin registers a human, pending, holding nothing in E', () => {
  it('200, no-store, the material once; S1 sent the registrar; E’s record written', async () => {
    const s = unique();
    const r = await registerHuman(g, admin, { principal: s });
    expect(r.status).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    expect(r.headers['soorma-contract-version']).toBe('0.2.0');
    expect(r.body).toEqual({
      principal: { organization: 'o1', principal: s },
      state: 'pending',
      registeredAt: g.clock.now().toISOString(),
      enrollmentMaterial: expect.stringMatching(MATERIAL),
    });
    expect(r.body.enrollmentMaterial).toBe(g.stub.materials.get(s));
    const requestId = r.headers['soorma-request-id'] as string;
    const sent = g.stub.registrations.at(-1)!;
    expect(sent).toEqual({
      principal: s,
      registrar: { principal: g.admin, credential: expect.any(String) },
      requestId,
    });
    expect(await grantsTo(s)).toEqual([]);
    const [record] = await records(s);
    expect(record).toMatchObject({
      request_id: requestId,
      organization: 'o1',
      project: 'p1',
      environment: 'e',
      actor_kind: 'human',
      principal: g.admin,
      credential_kind: 'environmentCredential',
      credential_id: sent.registrar.credential,
      target_kind: 'humanPrincipal',
      target_id: s,
    });
    expect(
      g.log
        .events()
        .filter((e) => e.event === 'human.registered')
        .at(-1),
    ).toMatchObject({
      pseudonym: expect.stringMatching(/^hp_/),
    });
  });

  it('NFR-IC-01: the next request grants to the new principal, which it finds', async () => {
    const s = unique();
    expect((await registerHuman(g, admin, { principal: s })).status).toBe(200);
    const r = await grant(g, admin, s, ['trace:read']);
    expect(r.status).toBe(200);
    expect(r.body.target).toEqual({ organization: 'o1', principal: s });
  });
});

describe('TC-IC-013 (S2 half), BR-IC-24: a second registration is condition_not_met, nothing re-issued', () => {
  it('409, principal_exists at /principal, after authority; no material; no second record', async () => {
    const s = unique();
    const first = await registerHuman(g, admin, { principal: s });
    expect(first.status).toBe(200);
    const again = await registerHuman(g, admin, { principal: s });
    expect(problem(again)).toEqual({ status: 409, code: 'condition_not_met' });
    expect(again.body.errors).toEqual([{ pointer: '/principal', reason: 'principal_exists' }]);
    expect(again.text).not.toContain('soorma_em_');
    expect(again.headers['cache-control']).toBeUndefined();
    expect(await records(s)).toHaveLength(1);
    expect(g.log.events().at(-1)).toMatchObject({
      event: 'human.registration_refused',
      code: 'principal_exists',
    });
  });

  it('a non-holder never learns the principal exists: forbidden', async () => {
    const s = unique();
    await registerHuman(g, admin, { principal: s });
    const h = await member(g, ['agent:register']);
    expect(problem(await registerHuman(g, h.credential, { principal: s }))).toEqual({
      status: 403,
      code: 'forbidden',
    });
  });
});

describe('TC-IC-005, BR-IC-21: without human:manage in E, forbidden naming no environment', () => {
  it('403, no environment in the body, S1 not called, nothing written, the refusal event', async () => {
    const h = await member(g, ['agent:register', 'grant:human']);
    const s = unique();
    const before = s1Calls();
    const r = await registerHuman(g, h.credential, { principal: s });
    expect(problem(r)).toEqual({ status: 403, code: 'forbidden' });
    expect(r.body).not.toHaveProperty('errors');
    expect(r.text).not.toMatch(/"e"|environment/);
    expect(s1Calls()).toBe(before);
    expect(await records(s)).toEqual([]);
    expect(g.log.events().at(-1)).toMatchObject({
      event: 'human.registration_refused',
      code: 'authority_denied',
      pseudonym: expect.stringMatching(/^hp_/),
    });
  });
});

describe('TC-IC-006: an agent credential is refused at presentation', () => {
  it('401 credential_refused, S1 not called', async () => {
    const before = s1Calls();
    const r = await registerHuman(g, `soorma_ac_${'A'.repeat(40)}`, { principal: unique() });
    expect(problem(r)).toEqual({ status: 401, code: 'credential_refused' });
    expect(r.headers['www-authenticate']).toBe('Bearer');
    expect(s1Calls()).toBe(before);
  });
});

describe('TC-IC-011: a body outside RegisterHumanRequest is malformed_request at step 6', () => {
  it.each([
    ['an empty body', {}, '/principal'],
    ['an empty identifier', { principal: '' }, '/principal'],
    ['a 257-character identifier', { principal: 'a'.repeat(257) }, '/principal'],
    ['an extra member', { principal: 's2@example.test', organization: 'other' }, '/organization'],
  ])('%s: 400, pointing at the member, S1 not called', async (_name, body, pointer) => {
    const before = s1Calls();
    const r = await registerHuman(g, admin, body);
    expect(problem(r)).toEqual({ status: 400, code: 'malformed_request' });
    expect((r.body.errors as { pointer: string }[]).map((e) => e.pointer)).toContain(pointer);
    expect(s1Calls()).toBe(before);
  });
});

describe('BR-IC-20: each step refuses in its order, and none reaches S1', () => {
  it('1: a body over 16 KiB is payload_too_large', async () => {
    const before = s1Calls();
    const r = await registerHuman(g, admin, { principal: 'a'.repeat(17 * 1024) });
    expect(problem(r)).toEqual({ status: 413, code: 'payload_too_large' });
    expect(s1Calls()).toBe(before);
  });

  it('2: no credential, or one of another kind, before the body is read', async () => {
    const before = s1Calls();
    expect(problem(await registerHuman(g, undefined, { principal: unique() }))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(problem(await registerHuman(g, `soorma_ac_${'A'.repeat(40)}`, {}))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(s1Calls()).toBe(before);
  });

  it('3, 4: a forged credential, and an ended one', async () => {
    const before = s1Calls();
    expect(problem(await registerHuman(g, `soorma_ec_${'A'.repeat(60)}`, {}))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    const h = await member(g, ['human:manage']);
    await post(g.edge, '/environment-credentials/current/end', { credential: h.credential });
    expect(problem(await registerHuman(g, h.credential, { principal: unique() }))).toEqual({
      status: 401,
      code: 'credential_refused',
    });
    expect(s1Calls()).toBe(before);
  });

  it('5 before 6: a missing version, with a malformed body, is unsupported_contract_version', async () => {
    const before = s1Calls();
    const r = await registerHuman(g, admin, {}, {});
    expect(problem(r)).toEqual({ status: 400, code: 'unsupported_contract_version' });
    expect(s1Calls()).toBe(before);
  });

  it('6 before 9: a non-holder with a malformed body is malformed_request', async () => {
    const h = await member(g, ['agent:register']);
    expect(problem(await registerHuman(g, h.credential, {}))).toEqual({
      status: 400,
      code: 'malformed_request',
    });
  });
});

describe('TC-IC-014 (TC-WC-007 runtime half): registerHuman is since 0.2.0; M1 accepts both', () => {
  it('0.1.0 is unsupported_contract_version naming 0.2.0; grantToHuman takes 0.1.0 and 0.2.0', async () => {
    const s = unique();
    const before = s1Calls();
    const old = await registerHuman(
      g,
      admin,
      { principal: s },
      {
        'soorma-contract-version': '0.1.0',
      },
    );
    expect(problem(old)).toEqual({ status: 400, code: 'unsupported_contract_version' });
    expect(old.body.supportedVersions).toEqual(['0.2.0']);
    expect(old.headers['soorma-contract-version']).toBe('0.2.0');
    expect(s1Calls()).toBe(before);
    expect(await records(s)).toEqual([]);
    const target = unique();
    g.stub.principals.add(target);
    for (const version of ['0.1.0', '0.2.0']) {
      const r = await post(g.edge, '/grants', {
        credential: admin,
        body: { target: { organization: 'o1', principal: target }, permissions: ['trace:read'] },
        headers: { 'soorma-contract-version': version },
      });
      expect(r.status, version).toBe(200);
      expect(r.headers['soorma-contract-version']).toBe('0.2.0');
    }
  });
});

describe('NFR-IC-07, BR-IC-25: S1 that cannot answer is unavailable, never a pass', () => {
  it('S1 down: 503 with Retry-After 5, orglevel.unavailable; nothing written in E', async () => {
    const s = unique();
    g.stub.down = true;
    try {
      const r = await registerHuman(g, admin, { principal: s });
      expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
      expect(g.log.events().at(-1)).toMatchObject({
        event: 'orglevel.unavailable',
        code: 'registerHuman',
      });
    } finally {
      g.stub.down = false;
    }
    expect(await records(s)).toEqual([]);
  });
});

/** E's store, whose transactions can be made to fail (BR-IC-27). */
class FlakyStore extends Store {
  failTransactions = false;
  override transaction<T>(work: Parameters<Store['transaction']>[0]): Promise<T> {
    if (this.failTransactions)
      return Promise.reject(new UnavailableError('the env store cannot be reached (injected)'));
    return super.transaction(work) as Promise<T>;
  }
}

describe('BR-IC-27, DL-1: E’s record fails after S1 committed; a retry is principal_exists', () => {
  it('503; the stub S1 recorded its creation; the retry is 409 principal_exists, no material', async () => {
    const store = new FlakyStore(db.store.pool, { name: 'env' });
    const stub = new StubOrgLevel(new TestClock('2026-11-11T12:00:00Z'));
    const flaky = await gateway(db, { store, stub });
    try {
      const credential = (await adminCredential(flaky)).credential;
      const s = unique();
      store.failTransactions = true;
      const r = await registerHuman(flaky, credential, { principal: s });
      expect(r.status).toBe(503);
      expect(problem(r).code).toBe('unavailable');
      expect(stub.materials.has(s)).toBe(true);
      expect(r.text).not.toContain('soorma_em_');
      store.failTransactions = false;
      const retry = await registerHuman(flaky, credential, { principal: s });
      expect(problem(retry)).toEqual({ status: 409, code: 'condition_not_met' });
      expect(await records(s)).toEqual([]);
    } finally {
      await flaky.close();
    }
  });
});

describe('BR-IC-21, NFR-IC-06: authority that cannot be read is unavailable, never a pass', () => {
  it('E’s grants unreadable: 503, S1 not called', async () => {
    const h = await member(g, ['human:manage']);
    const before = s1Calls();
    const su = await db.superuser();
    try {
      await su.query('REVOKE SELECT ON grants FROM soorma_env_app');
      const r = await registerHuman(g, h.credential, { principal: unique() });
      expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    } finally {
      await su.query('GRANT SELECT ON grants TO soorma_env_app');
      await su.end();
    }
    expect(s1Calls()).toBe(before);
  });
});
