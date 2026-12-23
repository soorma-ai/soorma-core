// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control at the organization level: OrgIdentity.registerHuman
// against the org store (BR-IC-22 to 24, 28, 29; NFR-IC-02, 14). TC-IC-001's
// and TC-IC-013's S1 halves, TC-IC-002's and TC-IC-020's domain halves,
// TC-IC-010, TC-IC-017.
import { randomBytes } from 'node:crypto';
import { Store, type Queryable, type Statement } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HashSemaphore, SQL, type Argon2Call, type HumanRegistration } from '../src/index.ts';
import { testDatabase, type TestDatabase } from './harness/database.ts';
import {
  enrollmentMaterial,
  recordingArgon2id,
  testDomain,
  asSecretText,
  type Domain,
} from './harness/domain.ts';

let db: TestDatabase;
let d: Domain;
let registrar: string;
beforeAll(async () => {
  db = await testDatabase();
  d = await testDomain(db);
  registrar = await activeHuman(d);
});
afterAll(async () => {
  await db?.drop();
});

const K = 'purple garden lantern';
let counter = 0;
const unique = (): string => `human${counter++}-${randomBytes(4).toString('hex')}@example.com`;

async function rows(sql: string, params: unknown[] = []): Promise<Record<string, unknown>[]> {
  const su = await db.superuser();
  try {
    return (await su.query<Record<string, unknown>>(sql, params)).rows;
  } finally {
    await su.end();
  }
}

/** The three records registerHuman writes for a principal, counted. */
async function written(principal: string): Promise<[number, number, number]> {
  const [p] = await rows('SELECT count(*)::int AS n FROM principals WHERE principal = $1', [
    principal,
  ]);
  const [m] = await rows('SELECT count(*)::int AS n FROM materials WHERE principal = $1', [
    principal,
  ]);
  const [a] = await rows(
    'SELECT count(*)::int AS n FROM org_attributions WHERE target_principal = $1',
    [principal],
  );
  return [p!.n as number, m!.n as number, a!.n as number];
}

/** A first Admin, activated: an active registrar. */
async function activeHuman(domain: Domain): Promise<string> {
  const principal = unique();
  const em = enrollmentMaterial();
  await domain.identity.ensureFirstAdmin(
    [{ principal, registeredBy: 'e' }],
    [{ principal, material: asSecretText(em) }],
  );
  const first = await domain.identity.firstAuthenticate({ organization: 'o1', principal }, em, K);
  if (!first.ok) throw new Error('registrar not activated');
  return principal;
}

const registration = (principal: string, by = registrar): HumanRegistration => ({
  environment: 'e',
  principal,
  registrar: { principal: by, credential: 'ec-credential-1' },
  requestId: `req-${principal}`,
});

describe('TC-IC-001 (S1 half), TC-IC-017: a registrar registers a human, recorded in one transaction', () => {
  it('created: pending, registered and enrolled by the registrar, the material once', async () => {
    const principal = unique();
    const r = await d.identity.registerHuman(registration(principal));
    expect(r).toEqual({
      outcome: 'created',
      principal: { organization: 'o1', principal },
      registeredAt: d.clock.now(),
      enrollmentMaterial: expect.stringMatching(/^soorma_em_[A-Za-z0-9_-]{43}$/),
    });
    const [p] = await rows('SELECT * FROM principals WHERE principal = $1', [principal]);
    expect(p).toMatchObject({
      organization: 'o1',
      state: 'pending',
      registered_by_environment: 'e',
      registered_by_principal: registrar,
      registered_by_credential: 'ec-credential-1',
      activated_at: null,
    });
    expect(p!.registered_at).toEqual(d.clock.now());
    const m = await rows('SELECT * FROM materials WHERE principal = $1', [principal]);
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({
      class: 'K',
      state: 'enrollment',
      enrolled_by: 'registrar',
      enrolled_by_environment: 'e',
      enrolled_by_principal: registrar,
    });
    const material = r.outcome === 'created' ? r.enrollmentMaterial : '';
    expect(m[0]!.verifier).toMatch(/^\$argon2id\$/);
    expect(JSON.stringify(m[0])).not.toContain(material);
  });

  it('TC-IC-017: every BR-IC-28 field is recovered from the organization-level row alone (I4)', async () => {
    const principal = unique();
    await d.identity.registerHuman(registration(principal));
    const [a] = await rows('SELECT * FROM org_attributions WHERE target_principal = $1', [
      principal,
    ]);
    expect(a).toEqual({
      id: expect.stringMatching(/^[0-9a-f]{32}$/),
      organization: 'o1',
      recorded_at: d.clock.now(),
      operation: 'registerHuman',
      actor_environment: 'e',
      actor_principal: registrar,
      actor_credential_kind: 'environmentCredential',
      actor_credential: 'ec-credential-1',
      target_principal: principal,
      environments_checked: ['e'],
      request_id: `req-${principal}`,
    });
  });
});

describe('TC-IC-002 (domain half), TC-IC-010: the material is single use, on M1’s path', () => {
  it('first authentication with it activates the principal; a second use is authentication_failed', async () => {
    const principal = unique();
    const r = await d.identity.registerHuman(registration(principal));
    if (r.outcome !== 'created') throw new Error(r.outcome);
    const reference = { organization: 'o1', principal };
    const first = await d.identity.firstAuthenticate(reference, r.enrollmentMaterial, K);
    expect(first).toMatchObject({ ok: true, value: { principal: reference, state: 'active' } });
    const [p] = await rows('SELECT state FROM principals WHERE principal = $1', [principal]);
    expect(p!.state).toBe('active');

    const before = d.failures.records.length;
    const again = await d.identity.firstAuthenticate(reference, r.enrollmentMaterial, K);
    expect(again).toEqual({ ok: false, refusal: { code: 'authentication_failed' } });
    expect(d.failures.records.slice(before)).toEqual([
      expect.objectContaining({
        organization: 'o1',
        principal,
        surface: 'firstAuthenticate',
        refusedByBound: false,
      }),
    ]);
  });
});

describe('TC-IC-013 (S1 half), TC-IC-020 (domain half): a second registration writes nothing', () => {
  it('principalExists, by another registrar; the first material still works, once', async () => {
    const principal = unique();
    const r = await d.identity.registerHuman(registration(principal));
    if (r.outcome !== 'created') throw new Error(r.outcome);
    const other = await activeHuman(d);
    expect(await d.identity.registerHuman(registration(principal, other))).toEqual({
      outcome: 'principalExists',
    });
    expect(await written(principal)).toEqual([1, 1, 1]);
    const reference = { organization: 'o1', principal };
    expect((await d.identity.firstAuthenticate(reference, r.enrollmentMaterial, K)).ok).toBe(true);
    expect((await d.identity.firstAuthenticate(reference, r.enrollmentMaterial, K)).ok).toBe(false);
  });

  it('the same call twice writes once, and the second answer issues no material', async () => {
    const principal = unique();
    const call = registration(principal);
    expect((await d.identity.registerHuman(call)).outcome).toBe('created');
    expect(await d.identity.registerHuman(call)).toEqual({ outcome: 'principalExists' });
    expect(await written(principal)).toEqual([1, 1, 1]);
  });

  it('an existing first Admin is principalExists too, whatever its state', async () => {
    expect(await d.identity.registerHuman(registration(registrar))).toEqual({
      outcome: 'principalExists',
    });
  });
});

describe('BR-IC-22: the registrar is an active principal of the organization', () => {
  it('an unknown registrar is refused, nothing written', async () => {
    const principal = unique();
    expect(await d.identity.registerHuman(registration(principal, unique()))).toEqual({
      outcome: 'refused',
    });
    expect(await written(principal)).toEqual([0, 0, 0]);
  });

  it('a pending registrar is refused, nothing written', async () => {
    const pending = unique();
    await d.identity.ensureFirstAdmin(
      [{ principal: pending, registeredBy: 'e' }],
      [{ principal: pending, material: asSecretText(enrollmentMaterial()) }],
    );
    const principal = unique();
    expect(await d.identity.registerHuman(registration(principal, pending))).toEqual({
      outcome: 'refused',
    });
    expect(await written(principal)).toEqual([0, 0, 0]);
  });
});

/** A store whose transactions fail after the n-th of registerHuman's inserts. */
class FailingStore extends Store {
  private readonly after: number;
  constructor(pool: Store['pool'], after: number) {
    super(pool, { name: 'org' });
    this.after = after;
  }
  override transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
    const inserts: Statement[] = [
      SQL.registerHumanPrincipal,
      SQL.insertRegistrarEnrollment,
      SQL.insertOrgAttribution,
    ];
    let seen = 0;
    return super.transaction((tx) =>
      work({
        query: async (statement, params) => {
          const result = await tx.query(statement, params);
          if (inserts.includes(statement) && ++seen === this.after)
            throw new Error(`injected failure after insert ${seen}`);
          return result;
        },
      } as Queryable),
    );
  }
}

describe('NFR-IC-02: the three records commit together, or none', () => {
  it.each([[1], [2]])('a failure after insert %i leaves no row of the three', async (after) => {
    const failing = await testDomain(db, {
      clock: d.clock,
      store: new FailingStore(db.store.pool, after),
    });
    const principal = unique();
    await expect(failing.identity.registerHuman(registration(principal))).rejects.toThrow(
      `injected failure after insert ${after}`,
    );
    expect(await written(principal)).toEqual([0, 0, 0]);
    expect((await d.identity.registerHuman(registration(principal))).outcome).toBe('created');
    expect(await written(principal)).toEqual([1, 1, 1]);
  });
});

class CountingSemaphore extends HashSemaphore {
  runs = 0;
  override run<T>(work: () => Promise<T>): Promise<T> {
    this.runs++;
    return super.run(work);
  }
}

describe('NFR-IC-14: one hash, under M1’s permit, M1’s Argon2id verifier', () => {
  it('the stored verifier is the PHC string with M1’s parameters; first authentication verifies it', async () => {
    const calls: Argon2Call[] = [];
    const semaphore = new CountingSemaphore(8);
    const real = await testDomain(db, {
      clock: d.clock,
      realHashing: true,
      argon2id: recordingArgon2id(calls),
      semaphore,
    });
    const [callsBefore, runsBefore] = [calls.length, semaphore.runs];
    const principal = unique();
    const r = await real.identity.registerHuman(registration(principal));
    if (r.outcome !== 'created') throw new Error(r.outcome);
    expect(calls.length - callsBefore).toBe(1);
    expect(semaphore.runs - runsBefore).toBe(1);
    expect(calls.at(-1)).toMatchObject({ memory: 65536, passes: 3, parallelism: 1, tagLength: 32 });
    const [m] = await rows('SELECT verifier FROM materials WHERE principal = $1', [principal]);
    expect(m!.verifier).toMatch(
      /^\$argon2id\$v=19\$m=65536,t=3,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
    );
    const first = await real.identity.firstAuthenticate(
      { organization: 'o1', principal },
      r.enrollmentMaterial,
      K,
    );
    expect(first.ok).toBe(true);
  });
});
