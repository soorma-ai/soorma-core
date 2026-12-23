// SPDX-License-Identifier: FSL-1.1-ALv2
// The internal listener and the health listener: TC-OI-045, 046, 047; P-06,
// P-07; BR-INT-01 to 07. M2 U3 identity-control's write, registerHuman:
// TC-IC-019, 020; BR-IC-22, 31; NFR-IC-11, 12.
import { request as httpRequest } from 'node:http';
import type { AddressInfo } from 'node:net';
import { HEALTH_HOST, listenHealth, signInternalRequest } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  testDatabase,
  type TestDatabase,
} from '../../../packages/org-identity/test/harness/database.ts';
import { randomUUID } from 'node:crypto';
import {
  active,
  gateway,
  get,
  internalGet,
  internalPost,
  post,
  registered,
  unique,
  K,
  type Gateway,
} from './support.ts';

let db: TestDatabase;
let g: Gateway;
beforeAll(async () => {
  db = await testDatabase();
  g = await gateway(db);
});
afterAll(async () => {
  await g?.close();
  await db?.drop();
});

function refused(r: { status: number; body: any; headers: Record<string, unknown> }): void {
  expect(r.status).toBe(401);
  expect(r.body.code).toBe('credential_refused');
  expect(r.body).not.toHaveProperty('errors');
}

describe('TC-OI-046: each internal operation discloses only what it states', () => {
  it('verifyOnlyMaterial is a JWKS of public keys only', async () => {
    const r = await internalGet(g, '/verify-keys');
    expect(r.status).toBe(200);
    expect(Object.keys(r.body as object)).toEqual(['keys']);
    for (const key of r.body.keys as Record<string, unknown>[]) {
      expect(Object.keys(key).sort()).toEqual(['alg', 'crv', 'kid', 'kty', 'use', 'x']);
      expect(key).toMatchObject({ kty: 'OKP', crv: 'Ed25519', alg: 'Ed25519', use: 'sig' });
    }
  });

  it('principalExists answers yes or no, and nothing else', async () => {
    const { principal } = await active(g);
    const yes = await internalGet(
      g,
      `/principals/exists?organization=o1&principal=${encodeURIComponent(principal.principal)}`,
    );
    expect(yes.body).toEqual({ exists: true });
    const no = await internalGet(g, '/principals/exists?organization=o1&principal=nobody%40x.io');
    expect(no.body).toEqual({ exists: false });
    const otherOrg = await internalGet(
      g,
      `/principals/exists?organization=o2&principal=${encodeURIComponent(principal.principal)}`,
    );
    expect(otherOrg.body).toEqual({ exists: false });
  });

  it('signInStatus answers live with its expiry, ended, or unknown, and nothing else (A7)', async () => {
    const { token } = await active(g);
    const { sid, exp } = JSON.parse(Buffer.from(token.split('.')[1]!, 'base64url').toString()) as {
      sid: string;
      exp: number;
    };
    const live = (await internalGet(g, `/sign-ins/${sid}/status`)).body as {
      status: string;
      expiresAt: string;
    };
    expect(Object.keys(live).sort()).toEqual(['expiresAt', 'status']);
    expect(live.status).toBe('live');
    expect(Math.floor(Date.parse(live.expiresAt) / 1000)).toBe(exp);
    await post(g.edge, '/sign-ins/current/end', undefined, { authorization: `Bearer ${token}` });
    expect((await internalGet(g, `/sign-ins/${sid}/status`)).body).toEqual({ status: 'ended' });
    expect(
      (await internalGet(g, '/sign-ins/0123456789abcdef0123456789abcdef/status')).body,
    ).toEqual({
      status: 'unknown',
    });
  });
});

describe('TC-OI-045: the internal interface accepts only signed requests bound to their content', () => {
  const url = '/principals/exists?organization=o1&principal=h%40example.com';

  it('refuses no token, and logs the refusal without a token', async () => {
    refused(await get(g.internal, url));
    const line = g.log.events().at(-1)!;
    expect(line.event).toBe('internal.call_refused');
  });

  it('refuses a key no environment is configured with', async () => {
    const { generateKeyPairSync } = await import('node:crypto');
    refused(await internalGet(g, url, { key: generateKeyPairSync('ed25519').privateKey }));
  });

  it("refuses another environment's key under this environment's iss", async () => {
    refused(await internalGet(g, url, { key: g.otherCallerKey, environment: 'e' }));
    expect((await internalGet(g, url, { key: g.otherCallerKey, environment: 'e2' })).status).toBe(
      200,
    );
  });

  it('refuses an expired token, and one reused with another query or body', async () => {
    refused(await internalGet(g, url, { now: new Date(g.clock.ms - 120_000) }));
    refused(
      await internalGet(g, '/principals/exists?organization=o1&principal=other%40example.com', {
        target: url,
      }),
    );
    const token = await signInternalRequest(
      { environment: 'e', method: 'GET', target: url },
      g.callerKey,
      'o1',
      g.clock.now(),
    );
    const withBody = await g.internal
      .getHttpAdapter()
      .getInstance()
      .inject({
        method: 'GET',
        url,
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        payload: '{"x":1}',
      });
    expect(withBody.statusCode).toBe(401);
  });

  it('never takes network location as the check (I3)', async () => {
    refused(
      await get(g.internal, url, { 'x-forwarded-for': '127.0.0.1', 'x-real-ip': '127.0.0.1' }),
    );
    const token = await signInternalRequest(
      { environment: 'e', method: 'GET', target: url },
      g.callerKey,
      'o1',
      g.clock.now(),
    );
    const signed = await get(g.internal, url, {
      authorization: `Bearer ${token}`,
      'x-forwarded-for': '203.0.113.9',
    });
    expect(signed.status).toBe(200);
  });

  it('refuses a token for another audience, method, or with a long lifetime', async () => {
    const other = await signInternalRequest(
      { environment: 'e', method: 'GET', target: url },
      g.callerKey,
      'o2',
      g.clock.now(),
    );
    refused(await get(g.internal, url, { authorization: `Bearer ${other}` }));
    const post_ = await signInternalRequest(
      { environment: 'e', method: 'POST', target: url },
      g.callerKey,
      'o1',
      g.clock.now(),
    );
    refused(await get(g.internal, url, { authorization: `Bearer ${post_}` }));
    const long = await signInternalRequest(
      { environment: 'e', method: 'GET', target: url },
      g.callerKey,
      'o1',
      g.clock.now(),
      3600,
    );
    refused(await get(g.internal, url, { authorization: `Bearer ${long}` }));
  });

  it('a sign-in token is no internal credential', async () => {
    const { token } = await active(g);
    refused(await get(g.internal, '/verify-keys', { authorization: `Bearer ${token}` }));
  });
});

describe('TC-OI-047: the listeners are separate', () => {
  it('serves no edge operation on the internal listener', async () => {
    for (const path of ['/sign-ins', '/first-authentication', '/material-changes']) {
      const r = await post(g.internal, path, {
        principal: { organization: 'o1', principal: 'h@x' },
        secret: K,
      });
      expect(r.status).toBe(404);
    }
  });

  it('the health listener is bound to loopback, answers GET / with 204, and serves nothing else', async () => {
    const server = await listenHealth(0);
    try {
      const address = server.address() as AddressInfo;
      expect(address.address).toBe(HEALTH_HOST);
      const call = (method: string, path: string) =>
        new Promise<{ status: number; body: string }>((resolve, reject) => {
          const req = httpRequest(
            { host: HEALTH_HOST, port: address.port, method, path },
            (res) => {
              let body = '';
              res.on('data', (c: Buffer) => (body += c.toString()));
              res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
            },
          );
          req.on('error', reject);
          req.end();
        });
      expect(await call('GET', '/')).toEqual({ status: 204, body: '' });
      expect((await call('GET', '/verify-keys')).status).toBe(404);
      expect((await call('POST', '/')).status).toBe(404);
    } finally {
      server.close();
    }
  });
});

describe('M2 U3 registerHuman on the internal listener (BR-IC-22, 31)', () => {
  let registrar: string;
  beforeAll(async () => {
    registrar = (await active(g)).principal.principal;
  });

  const url = (requestId: string = randomUUID()) => `/humans?requestId=${requestId}`;
  const body = (principal: string, by = registrar) => ({
    principal,
    registrar: { principal: by, credential: 'ec-credential-1' },
  });

  async function rows(sql: string, params: unknown[]): Promise<Record<string, unknown>[]> {
    const su = await db.superuser();
    try {
      return (await su.query<Record<string, unknown>>(sql, params)).rows;
    } finally {
      await su.end();
    }
  }
  async function written(principal: string): Promise<number[]> {
    const counts: number[] = [];
    for (const sql of [
      'SELECT count(*)::int AS n FROM principals WHERE principal = $1',
      'SELECT count(*)::int AS n FROM materials WHERE principal = $1',
      'SELECT count(*)::int AS n FROM org_attributions WHERE target_principal = $1',
    ])
      counts.push((await rows(sql, [principal]))[0]!.n as number);
    return counts;
  }
  function refusedAndLogged(r: { status: number; body: any; headers: Record<string, unknown> }) {
    refused(r);
    expect(g.log.events().at(-1)!.event).toBe('internal.call_refused');
  }

  it('a signed, accepted call writes the three rows and answers created, the material once', async () => {
    const principal = unique();
    const requestId = randomUUID();
    const r = await internalPost(g, url(requestId), body(principal));
    expect(r.status).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    expect(r.body).toEqual({
      outcome: 'created',
      principal: { organization: 'o1', principal },
      registeredAt: g.clock.now().toISOString(),
      enrollmentMaterial: expect.stringMatching(/^soorma_em_[A-Za-z0-9_-]{43}$/),
    });
    expect(await written(principal)).toEqual([1, 1, 1]);
    const [a] = await rows('SELECT * FROM org_attributions WHERE target_principal = $1', [
      principal,
    ]);
    expect(a).toMatchObject({
      actor_environment: 'e',
      actor_principal: registrar,
      actor_credential: 'ec-credential-1',
      environments_checked: ['e'],
      request_id: requestId,
    });
  });

  it('TC-IC-020 (NFR-IC-12): a delivered call replayed within its lifetime is principalExists, nothing written', async () => {
    const principal = unique();
    const target = url();
    const payload = JSON.stringify(body(principal));
    const { signInternalRequest: sign } = await import('@soorma/service-kit');
    const token = await sign(
      { environment: 'e', method: 'POST', target, body: payload },
      g.callerKey,
      'o1',
      g.clock.now(),
    );
    const send = () =>
      g.internal
        .getHttpAdapter()
        .getInstance()
        .inject({
          method: 'POST',
          url: target,
          headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
          payload,
        });
    const first = await send();
    expect(JSON.parse(first.body).outcome).toBe('created');
    g.clock.advance(30);
    const replay = await send();
    expect(replay.statusCode).toBe(200);
    expect(JSON.parse(replay.body)).toEqual({ outcome: 'principalExists' });
    expect(await written(principal)).toEqual([1, 1, 1]);
  });

  describe('TC-IC-019: each refusal writes nothing, has no detail, and is logged internal.call_refused', () => {
    it('unsigned', async () => {
      const principal = unique();
      refusedAndLogged(await internalPost(g, url(), body(principal), { unsigned: true }));
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it('a key no environment is configured with', async () => {
      const { generateKeyPairSync } = await import('node:crypto');
      const principal = unique();
      refusedAndLogged(
        await internalPost(g, url(), body(principal), {
          key: generateKeyPairSync('ed25519').privateKey,
        }),
      );
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it("another environment's key under this environment's iss", async () => {
      const principal = unique();
      refusedAndLogged(
        await internalPost(g, url(), body(principal), { key: g.otherCallerKey, environment: 'e' }),
      );
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it('a foreign environment: a token for another organization', async () => {
      const principal = unique();
      refusedAndLogged(await internalPost(g, url(), body(principal), { organization: 'o2' }));
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it('a body altered after signing, and a target altered after signing', async () => {
      const principal = unique();
      refusedAndLogged(
        await internalPost(g, url(), body(principal), {
          signedBody: JSON.stringify(body(unique())),
        }),
      );
      refusedAndLogged(await internalPost(g, url(), body(principal), { target: url() }));
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it('NFR-IC-11: 4,097 bytes refused, nothing written; 4,096 bytes parsed', async () => {
      const principal = unique();
      const json = JSON.stringify(body(principal));
      const sized = (n: number) => json + ' '.repeat(n - Buffer.byteLength(json));
      refusedAndLogged(await internalPost(g, url(), sized(4097)));
      expect(await written(principal)).toEqual([0, 0, 0]);
      const r = await internalPost(g, url(), sized(4096));
      expect(r.status).toBe(200);
      expect(r.body.outcome).toBe('created');
      expect(await written(principal)).toEqual([1, 1, 1]);
    });

    it('the registrar unknown, or pending', async () => {
      const principal = unique();
      refusedAndLogged(await internalPost(g, url(), body(principal, unique())));
      const pending = (await registered(g)).principal.principal;
      refusedAndLogged(await internalPost(g, url(), body(principal, pending)));
      expect(await written(principal)).toEqual([0, 0, 0]);
    });

    it('a body or query outside the closed shape: malformed_request, no detail', async () => {
      const principal = unique();
      for (const [target, payload] of [
        [url(), { ...body(principal), extra: 1 }],
        [url(), { principal }],
        [url(), { principal, registrar: { principal: registrar } }],
        [url(), { principal: 'not an identifier', registrar: body(principal).registrar }],
        [url(), 'not json'],
        ['/humans', body(principal)],
        ['/humans?requestId=x', body(principal)],
        [`${url()}&other=1`, body(principal)],
      ] as [string, unknown][]) {
        const r = await internalPost(g, target, payload);
        expect(r.status, target).toBe(400);
        expect(r.body.code).toBe('malformed_request');
        expect(r.body).not.toHaveProperty('errors');
        expect(g.log.events().at(-1)!.event).toBe('internal.call_refused');
      }
      expect(await written(principal)).toEqual([0, 0, 0]);
    });
  });
});
