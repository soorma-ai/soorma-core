// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control at S2: grantToHuman's acceptance of family members
// at step 6 and the ceiling at step 11 (BR-IC-03, 06, 09 to 13, 15, 33;
// TC-IC-003, 008, 009, 012, 015, 018). A test FamilyValidity answers for the
// declaring planes; S2's own wiring answers no-answer until U6 and U8.
import type { EnvironmentRef } from '@soorma/policy-decision-seam';
import {
  grantProvenance,
  PLANE_NOT_BUILT,
  type FamilyValidity,
  type Validity,
} from '@soorma/registry';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import {
  adminCredential,
  E,
  gateway,
  grant,
  member,
  post,
  problem,
  unique,
  type Gateway,
} from './support.ts';

/** A declaring plane, by parameter; it records every question. */
class TestPlane implements FamilyValidity {
  answers: Record<string, Validity | 'throw'> = {};
  asked: [EnvironmentRef, string][] = [];
  isValid(environment: EnvironmentRef, parameter: string): Promise<Validity> {
    this.asked.push([environment, parameter]);
    const answer = this.answers[parameter] ?? 'yes';
    return answer === 'throw' ? Promise.reject(new Error('plane failed')) : Promise.resolve(answer);
  }
}

const memory = new TestPlane();
const evaluation = new TestPlane();
const wiring = new Map<string, FamilyValidity>([
  ['memory:approve:', memory],
  ['eval:reference:', evaluation],
]);

let db: TestEnvDatabase;
let g: Gateway;
let admin: string;
beforeAll(async () => {
  db = await testEnvDatabase();
  g = await gateway(db, { familyValidity: wiring });
  admin = (await adminCredential(g)).credential;
});
afterAll(async () => {
  await g?.close();
  await db?.drop();
});
beforeEach(() => {
  for (const p of [memory, evaluation]) {
    p.answers = {};
    p.asked = [];
  }
  g.log.lines.length = 0;
});

const target = (): string => {
  const t = unique();
  g.stub.principals.add(t);
  return t;
};
const pointers = (r: { body: any }): string[] =>
  ((r.body?.errors ?? []) as { pointer: string }[]).map((e) => e.pointer);

describe('TC-IC-003: a family member is granted when the declaring plane answers yes', () => {
  it('a self-grant, recorded as one, the stored set holding the member as written', async () => {
    const r = await grant(g, admin, g.admin, ['memory:approve:tax', 'trace:read']);
    expect(r.status).toBe(200);
    expect(r.body.selfGrant).toBe(true);
    expect(r.body.permissions).toEqual(['memory:approve:tax', 'trace:read']);
    expect(memory.asked).toEqual([[E, 'tax']]);
    expect(evaluation.asked).toEqual([]);
    const held = await grantProvenance(db.store, E, g.admin, 'memory:approve:tax');
    expect(held).toHaveLength(1);
    expect(held[0]!.selfGrant).toBe(true);
  });
});

describe('TC-IC-018: the ceiling is validity, not holding (I5)', () => {
  it('an Admin who holds no family member grants one to another human', async () => {
    const t = target();
    const r = await grant(g, admin, t, ['eval:reference:legal']);
    expect(r.status).toBe(200);
    expect(r.body.selfGrant).toBe(false);
    expect(evaluation.asked).toEqual([[E, 'legal']]);
  });
});

describe('TC-IC-008: no, or no answer, refuses the grant and writes nothing', () => {
  it('no is unknown_permission, pointing at the member, with the refusal event', async () => {
    const t = target();
    memory.answers = { tax: 'no' };
    const r = await grant(g, admin, t, ['trace:read', 'memory:approve:tax']);
    expect(problem(r)).toEqual({ status: 400, code: 'unknown_permission' });
    expect(pointers(r)).toEqual(['/permissions/1']);
    expect(await grantProvenance(db.store, E, t, 'trace:read')).toEqual([]);
    const [event] = g.log.named('grant.ceiling_refused');
    expect(event).toMatchObject({ code: 'no' });
    expect(event!.pseudonym).toMatch(/^hp_/);
  });

  it('no answer is unavailable, 503 with Retry-After', async () => {
    const t = target();
    memory.answers = { tax: 'throw' };
    const r = await grant(g, admin, t, ['memory:approve:tax']);
    expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
    expect(await grantProvenance(db.store, E, t, 'memory:approve:tax')).toEqual([]);
    expect(g.log.named('grant.ceiling_refused')).toEqual([
      expect.objectContaining({ code: 'no_answer' }),
    ]);
  });

  it('no together with no answer is unknown_permission, pointing at the no', async () => {
    memory.answers = { tax: 'throw' };
    evaluation.answers = { legal: 'no' };
    const r = await grant(g, admin, target(), ['memory:approve:tax', 'eval:reference:legal']);
    expect(problem(r)).toEqual({ status: 400, code: 'unknown_permission' });
    expect(pointers(r)).toEqual(['/permissions/1']);
  });

  it('NFR-IC-17: the refusal names no parameter and no plane answer in any log line', async () => {
    memory.answers = { 'secret-domain': 'no' };
    await grant(g, admin, target(), ['memory:approve:secret-domain']);
    expect(g.log.lines.join('\n')).not.toContain('secret-domain');
  });

  it('on the U3 build, every family grant is unavailable: the plane-not-built wiring', async () => {
    const built = await gateway(db, { stub: g.stub, clock: g.clock });
    try {
      const { credential } = await adminCredential(built);
      const t = unique();
      g.stub.principals.add(t);
      const r = await grant(built, credential, t, ['memory:approve:tax']);
      expect(problem(r)).toEqual({ status: 503, code: 'unavailable', retryAfter: '5' });
      expect((await grant(built, credential, t, ['trace:read'])).status).toBe(200);
    } finally {
      await built.close();
    }
  });
});

describe('TC-IC-012: authority first; without grant:human no plane is asked', () => {
  it('forbidden, and the plane receives no question', async () => {
    const h = await member(g, ['agent:register']);
    const r = await grant(g, h.credential, target(), ['memory:approve:tax']);
    expect(problem(r)).toEqual({ status: 403, code: 'forbidden' });
    expect(memory.asked).toEqual([]);
  });
});

describe('TC-IC-015 (CG-IC-A7 A): a malformed member is refused at step 6, before authority, no plane asked', () => {
  it.each([['memory:approve:Tax'], ['memory:approve:'], ['eval:reference:1x']])(
    '%s fails U1’s PermissionIdentifier: malformed_request',
    async (identifier) => {
      const r = await grant(g, admin, target(), ['trace:read', identifier]);
      expect(problem(r)).toEqual({ status: 400, code: 'malformed_request' });
      expect(pointers(r)).toEqual(['/permissions/1']);
      expect([...memory.asked, ...evaluation.asked]).toEqual([]);
    },
  );

  it.each([['memory:approve:tax:x'], [`memory:approve:${'a'.repeat(65)}`]])(
    '%s passes the schema but its parameter is no DomainName: unknown_permission',
    async (identifier) => {
      const r = await grant(g, admin, target(), ['trace:read', identifier]);
      expect(problem(r)).toEqual({ status: 400, code: 'unknown_permission' });
      expect(pointers(r)).toEqual(['/permissions/1']);
      expect([...memory.asked, ...evaluation.asked]).toEqual([]);
    },
  );
});

describe('TC-IC-009 (S2): a tenant-defined identifier is unknown_permission, no plane asked', () => {
  it('tenant:custom', async () => {
    const r = await grant(g, admin, target(), ['trace:read', 'tenant:custom']);
    expect(problem(r)).toEqual({ status: 400, code: 'unknown_permission' });
    expect(pointers(r)).toEqual(['/permissions/1']);
    expect([...memory.asked, ...evaluation.asked]).toEqual([]);
  });
});

describe('BR-IC-06: the widened set applies whichever version the client declares', () => {
  it('a 0.1.0 client grants trace:read', async () => {
    const r = await post(g.edge, '/grants', {
      credential: admin,
      body: { target: { organization: 'o1', principal: target() }, permissions: ['trace:read'] },
      headers: { 'soorma-contract-version': '0.1.0' },
    });
    expect(r.status).toBe(200);
  });
});

describe('BR-IC-13: S2 does not start with a declared family unwired', () => {
  it('refuses to assemble without Eval’s wiring, and without any', async () => {
    await expect(
      gateway(db, {
        stub: g.stub,
        familyValidity: new Map([['memory:approve:', PLANE_NOT_BUILT]]),
      }),
    ).rejects.toThrow('no FamilyValidity wired for eval:reference:');
    await expect(gateway(db, { stub: g.stub, familyValidity: new Map() })).rejects.toThrow(
      'no FamilyValidity wired for memory:approve:',
    );
  });
});
