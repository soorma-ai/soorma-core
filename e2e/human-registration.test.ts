// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control on the local stack, by raw calls (G4.9; CG-IC-A2 A):
// TC-IC-001 and TC-IC-002's full path. An Admin R registers a human S at E's
// S2; S1 writes the principal, its enrollment record and the organization-level
// record; E writes its own record; S enrolls with the material at S1, signs in,
// is granted at E by R, and obtains E's environment credential.
//
// R is seeded here, as the stores' owners, the way U6's file seeds its
// registrations: a pending principal with enrollment material hashed by M1's
// own SecretHasher (the real Argon2id parameters), and a configured grant of
// grant:human and human:manage in E. So this file never uses H's single-use
// handover material, which agent-registration.test.ts consumes, and runs in
// any order. Test-only seeding: never in an image. No value of material, K or
// a token is printed.
//
// registerHuman is since 0.2.0, and stack-client.ts's call() declares 0.1.0, so
// this file sends that one operation itself, over the same TLS trust (the
// stack CA only). Run by `pnpm test:e2e` on a fresh stack; skipped otherwise.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { request } from 'node:https';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HashSemaphore } from '../packages/org-identity/src/crypto/hash-semaphore.ts';
import { SecretHasher } from '../packages/org-identity/src/crypto/secret-hash.ts';
import { asSecretText } from '../packages/service-kit/src/index.ts';
import { sql } from './agent-credentials-support.ts';
import { call, COMPOSE, E, E2E, json, SECRETS, type Reply } from './support.ts';
import { dockerWithInput } from '../deploy/local/scripts/stack-client.ts';

const id = (): string => `${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`;
const literal = (value: string): string => `'${value.replace(/'/g, "''")}'`;
const MATERIAL = /^soorma_em_[A-Za-z0-9_-]{43}$/;

/** psql in org-db as postgres over its local socket; the statement on stdin. */
function orgSql(statement: string): string {
  const r = dockerWithInput(
    [
      ...COMPOSE,
      'exec',
      '-T',
      'org-db',
      'psql',
      '-X',
      '-q',
      '-At',
      '-v',
      'ON_ERROR_STOP=1',
      '-U',
      'postgres',
      '-d',
      'soorma_org',
    ],
    statement,
  );
  if (r.status !== 0) throw new Error(`psql in org-db: ${r.stderr}`);
  return r.stdout;
}

/**
 * Seeds an Admin of the organization: pending, with enrollment material from
 * configuration (the org store's owner), and a configured grant of grant:human
 * and human:manage in E (E's store owner). Returns its identifier and material.
 */
async function seedAdmin(): Promise<{ principal: string; material: string }> {
  const principal = `r-${id()}@example.com`;
  const material = `soorma_em_${randomBytes(32).toString('base64url')}`;
  const verifier = await new SecretHasher(new HashSemaphore(1)).hash(asSecretText(material));
  orgSql(
    `BEGIN; SET LOCAL ROLE soorma_org_migrator;
     INSERT INTO principals (organization, principal, state, registered_at, registered_by_environment)
       VALUES ('o1', ${literal(principal)}, 'pending', now(), 'e');
     INSERT INTO materials (id, organization, principal, class, state, verifier, enrolled_at, enrolled_by)
       VALUES (${literal(randomBytes(16).toString('hex'))}, 'o1', ${literal(principal)}, 'K',
               'enrollment', ${literal(verifier)}, now(), 'configuration');
     COMMIT;`,
  );
  sql(
    'e',
    `BEGIN; SET LOCAL ROLE soorma_env_migrator;
     INSERT INTO grants (id, organization, project, environment, principal, permissions,
                         granted_by_kind, self_grant, granted_at)
       VALUES (${literal(randomBytes(16).toString('hex'))}, 'o1', 'p1', 'e', ${literal(principal)},
               ARRAY['grant:human', 'human:manage'], 'configuration', false, now());
     COMMIT;`,
  );
  return { principal, material };
}

/** A POST at E's S2 declaring 0.2.0: registerHuman, since 0.2.0. */
function post020(path: string, token: string, body: unknown): Promise<Reply> {
  const ca = readFileSync(join(SECRETS, 'stack-ca.pem'));
  return new Promise((done, fail) => {
    const req = request(
      {
        host: 'localhost',
        port: E,
        path,
        method: 'POST',
        agent: false,
        ca,
        headers: {
          'soorma-contract-version': '0.2.0',
          'content-type': 'application/json',
          authorization: `Bearer ${token}`,
        },
      },
      (res) => {
        let text = '';
        res.on('data', (c: Buffer) => (text += c.toString()));
        res.on('end', () =>
          done({
            status: res.statusCode ?? 0,
            body: text,
            protocol: null,
            retryAfter: undefined,
            headers: res.headers,
          }),
        );
      },
    );
    req.on('error', fail);
    req.end(JSON.stringify(body));
  });
}

/** First authentication at S1 with `material`, setting a new K, then a sign-in. */
async function enrollAndSignIn(
  principal: string,
  material: string,
): Promise<{ K: string; signIn: string }> {
  const K = `e2e ${id()} lantern harbour`;
  const first = await call('/first-authentication', {
    body: {
      principal: { organization: 'o1', principal },
      enrollmentMaterial: material,
      newSecret: K,
    },
  });
  expect(first.status, 'first authentication').toBe(200);
  const s = await call('/sign-ins', {
    body: { principal: { organization: 'o1', principal }, secret: K },
  });
  expect(s.status, 'sign-in').toBe(200);
  return { K, signIn: (json(s) as { signIn: { token: string } }).signIn.token };
}

const environmentCredential = (signIn: string): Promise<Reply> =>
  call('/environment-credentials', { token: signIn, port: E });

describe.skipIf(!E2E)('M2 U3 identity-control on the local stack', () => {
  it('TC-IC-001, 002: R registers S; S enrolls, signs in, is granted, and holds E’s credential', async () => {
    const R = await seedAdmin();
    const r = await enrollAndSignIn(R.principal, R.material);
    const rc = await environmentCredential(r.signIn);
    expect(rc.status, 'R’s environment credential').toBe(200);
    const rCredential = (json(rc) as { credential: string }).credential;

    // TC-IC-001: registerHuman at E's S2.
    const S = `s-${id()}@example.com`;
    const registered = await post020('/humans', rCredential, { principal: S });
    expect(registered.status, registered.body.slice(0, 120)).toBe(200);
    expect(registered.headers['cache-control']).toBe('no-store');
    expect(registered.headers['soorma-contract-version']).toBe('0.2.0');
    const answer = json(registered) as {
      principal: unknown;
      state: string;
      registeredAt: string;
      enrollmentMaterial: string;
    };
    expect(answer.principal).toEqual({ organization: 'o1', principal: S });
    expect(answer.state).toBe('pending');
    expect(answer.enrollmentMaterial).toMatch(MATERIAL);
    const requestId = registered.headers['soorma-request-id'] as string;

    // S1's records: S pending, registered and enrolled by R; the organization-level record.
    expect(
      orgSql(
        `SELECT state, registered_by_environment, registered_by_principal FROM principals
          WHERE organization = 'o1' AND principal = ${literal(S)};`,
      ),
    ).toBe(`pending|e|${R.principal}`);
    expect(
      orgSql(
        `SELECT state, enrolled_by, enrolled_by_environment, enrolled_by_principal FROM materials
          WHERE organization = 'o1' AND principal = ${literal(S)};`,
      ),
    ).toBe(`enrollment|registrar|e|${R.principal}`);
    expect(
      orgSql(
        `SELECT operation, actor_environment, actor_principal, actor_credential_kind,
                environments_checked, request_id FROM org_attributions
          WHERE target_principal = ${literal(S)};`,
      ),
    ).toBe(`registerHuman|e|${R.principal}|environmentCredential|{e}|${requestId}`);
    // E's record, and S holds nothing in E.
    expect(
      sql(
        'e',
        `SELECT principal, credential_kind, target_kind, request_id FROM attribution_records
          WHERE operation = 'registerHuman' AND target_id = ${literal(S)};`,
      ),
    ).toBe(`${R.principal}|environmentCredential|humanPrincipal|${requestId}`);
    expect(sql('e', `SELECT count(*) FROM grants WHERE principal = ${literal(S)};`)).toBe('0');

    // TC-IC-013's S2 half over the stack: a second registration issues nothing.
    const again = await post020('/humans', rCredential, { principal: S });
    expect(again.status).toBe(409);
    expect(again.body).not.toContain('soorma_em_');

    // TC-IC-002: S enrolls with the material through M1's path, then signs in.
    const s = await enrollAndSignIn(S, answer.enrollmentMaterial);
    expect(orgSql(`SELECT state FROM principals WHERE principal = ${literal(S)};`)).toBe('active');
    const reused = await call('/first-authentication', {
      body: {
        principal: { organization: 'o1', principal: S },
        enrollmentMaterial: answer.enrollmentMaterial,
        newSecret: `${s.K} again`,
      },
    });
    expect(reused.status, 'the material is single use (as the smoke test)').toBe(403);

    // No grant in E yet: no environment credential. R grants trace:read (TC-IC-002 step 3); then S holds one.
    expect((await environmentCredential(s.signIn)).status).toBe(403);
    const granted = await call('/grants', {
      token: rCredential,
      port: E,
      body: { target: { organization: 'o1', principal: S }, permissions: ['trace:read'] },
    });
    expect(granted.status, 'R grants S').toBe(200);
    const sc = await environmentCredential(s.signIn);
    expect(sc.status, 'S’s environment credential').toBe(200);
  });
});
