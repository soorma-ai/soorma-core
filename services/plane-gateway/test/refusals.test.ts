// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's refusals at the wire, in errors.md's check order (BR-TD-02 to 04, 23,
// 28; CG-TD-D2 B, D4 A): TC-TD-006, 007, 008, 010, 014, 015, 018, 025, 027,
// 029, 032. Raw HTTP calls, no SDK (I2). Every refusal records nothing (no
// item, no identity, no attribution record), carries no settings, and writes
// one refusal event.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { envelope, ringE2, sealed, sealerE2 } from '../../../packages/authority/test/support.ts';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import { BOUNDS } from '@soorma/trace';
import {
  agentKeys,
  agentWith,
  credential,
  draft,
  E2,
  freshTrace,
  plane,
  read,
  READER,
  registered,
  requestIdOf,
  requestOf,
  revokeAgent,
  revokeCredential,
  send,
  sid,
  span,
  submit,
  SUBMIT_HEADERS,
  totals,
  type Plane,
  type Response,
} from './support.ts';

let db: TestEnvDatabase;
let g: Plane;

beforeAll(async () => {
  db = await testEnvDatabase();
  g = await plane(db);
});
afterAll(async () => {
  await g?.close();
  await db?.drop();
});

/** A refusal: its status and code, no settings, nothing recorded, one refusal event. */
async function refused(
  attempt: () => Promise<Response>,
  status: number,
  code: string,
  event: 'spans.refused' | 'traces.read_denied',
): Promise<Response> {
  const before = await totals(g);
  const r = await attempt();
  expect(r.status, r.text).toBe(status);
  expect(r.body.code).toBe(code);
  expect(r.body).not.toHaveProperty('settings');
  expect(r.body).not.toHaveProperty('accepted');
  expect(await totals(g)).toEqual(before);
  const events = g.log.named(event).filter((e) => e.requestId === requestIdOf(r));
  expect(events.map((e) => e.code)).toEqual([code]);
  return r;
}

const good = (): Record<string, unknown> => {
  const t = freshTrace();
  return requestOf([span(t, sid(0))]);
};

describe('submitSpans: steps 1 to 4 (BR-TD-02)', () => {
  it('TC-TD-014: a body over the body bound is 413, before the credential is read', async () => {
    const c = await agentWith(g);
    const over = Buffer.alloc(BOUNDS.bodyBound + 1, 0x20);
    for (const credential of [c.token, 'not-a-credential'])
      await refused(() => submit(g, credential, over), 413, 'payload_too_large', 'spans.refused');
    const events = g.log.named('spans.refused').filter((e) => e.code === 'payload_too_large');
    expect(events.every((e) => e.step === 1)).toBe(true);
  });

  it('TC-TD-007: a Soorma-Delegation header is credential_refused at step 2', async () => {
    const c = await agentWith(g);
    const r = await refused(
      () => submit(g, c, good(), { ...SUBMIT_HEADERS, 'soorma-delegation': 'soorma_dc_x' }),
      401,
      'credential_refused',
      'spans.refused',
    );
    expect(r.headers['www-authenticate']).toBe('Bearer');
  });

  it('a missing or malformed credential is credential_refused', async () => {
    await refused(
      () => send(g.edge, '/spans', { body: good(), headers: { ...SUBMIT_HEADERS } }),
      401,
      'credential_refused',
      'spans.refused',
    );
    await refused(
      () => submit(g, 'soorma_ac_x', good()),
      401,
      'credential_refused',
      'spans.refused',
    );
  });

  it('TC-TD-006: a revoked credential, and a revoked agent, are credential_refused at step 4', async () => {
    const c = await agentWith(g);
    await revokeCredential(g, c);
    await refused(() => submit(g, c, good()), 401, 'credential_refused', 'spans.refused');
    const d = await agentWith(g);
    await revokeAgent(g, d.agent);
    await refused(() => submit(g, d, good()), 401, 'credential_refused', 'spans.refused');
  });

  it("TC-TD-018: E2's credential at E's S5 is credential_refused, nothing recorded in E", async () => {
    const agent = `a-e2-${freshTrace().slice(0, 8)}`;
    await registered(g, agent, { env: E2 });
    const c = await credential(g, agent, { env: E2 });
    await refused(() => submit(g, c, good()), 401, 'credential_refused', 'spans.refused');
  });

  it('a credential signed by another ring is credential_refused', async () => {
    const c = await agentWith(g);
    const other = await credential(g, c.agent, { keys: agentKeys('k9') });
    await refused(() => submit(g, other, good()), 401, 'credential_refused', 'spans.refused');
  });
});

describe('submitSpans: step 5, the two versions (TC-TD-008)', () => {
  it('Soorma-Contract-Version missing, or 0.1.0, is unsupported_contract_version first', async () => {
    const c = await agentWith(g);
    const cases: Record<string, string>[] = [
      { 'soorma-span-contract-version': '9' },
      { 'soorma-contract-version': '0.1.0', 'soorma-span-contract-version': '9' },
    ];
    for (const headers of cases) {
      const r = await refused(
        () => submit(g, c, good(), headers),
        400,
        'unsupported_contract_version',
        'spans.refused',
      );
      expect(r.body.supportedVersions).toEqual(['0.2.0']);
      expect(r.body).not.toHaveProperty('supportedSpanContractVersions');
    }
  });

  it.each([
    ['missing', undefined],
    ['9', '9'],
    ['2', '2'],
    ['not an integer', 'one'],
    ['not plain', '01'],
  ])('Soorma-Span-Contract-Version %s: refused naming the header, with [1]', async (_n, value) => {
    const c = await agentWith(g);
    const headers: Record<string, string> = { 'soorma-contract-version': '0.2.0' };
    if (value !== undefined) headers['soorma-span-contract-version'] = value;
    const r = await refused(
      () => submit(g, c, good(), headers),
      400,
      'unsupported_contract_version',
      'spans.refused',
    );
    expect(r.body.errors).toEqual([{ header: 'Soorma-Span-Contract-Version' }]);
    expect(r.body.supportedSpanContractVersions).toEqual([1]);
  });
});

describe('submitSpans: step 6, the parse boundary (BR-TD-03; CG-TD-D4 A)', () => {
  const malformed = async (body: unknown, pointer: string, headers = SUBMIT_HEADERS) => {
    const c = await agentWith(g);
    const r = await refused(
      () => submit(g, c, body, headers),
      400,
      'malformed_request',
      'spans.refused',
    );
    expect((r.body.errors as { pointer: string }[]).map((e) => e.pointer)).toEqual([pointer]);
    return r;
  };

  it('TC-TD-015: a body that is not JSON is refused whole', async () => {
    await malformed('{"resourceSpans": [', '');
    await malformed('', '');
  });

  it('TC-TD-015 (CG-TD-D4 A): a raw lone surrogate, invalid UTF-8, is refused whole', async () => {
    const t = freshTrace();
    const text = JSON.stringify(requestOf([span(t, sid(0), { name: 'NAME' })]));
    const bytes = Buffer.from(text, 'utf8');
    const at = bytes.indexOf('NAME');
    // ED A0 80 is U+D800 written as UTF-8: no valid UTF-8 encodes a surrogate.
    const raw = Buffer.concat([
      bytes.subarray(0, at),
      Buffer.from([0xed, 0xa0, 0x80]),
      bytes.subarray(at + 4),
    ]);
    await malformed(raw, '');
  });

  it('CG-TD-D4 A: an escaped lone surrogate outside any item is refused at its pointer', async () => {
    await malformed('{"extra":"\\ud800","resourceSpans":[]}', '/extra');
    // A resource group with no item under it holds no item.
    await malformed(
      '{"resourceSpans":[{"resource":{"attributes":[{"key":"k","value":{"stringValue":"\\udc00"}}]},"scopeSpans":[]}]}',
      '/resourceSpans/0/resource/attributes/0/value/stringValue',
    );
    // A scope group with no item under it, likewise.
    await malformed(
      '{"resourceSpans":[{"scopeSpans":[{"scope":{"name":"\\ud800"},"spans":[]}]}]}',
      '/resourceSpans/0/scopeSpans/0/scope/name',
    );
  });

  it('CG-TD-D4 A: an escaped lone surrogate inside an item rejects that item as type, the submission accepted', async () => {
    const c = await agentWith(g);
    const t = freshTrace();
    const text = JSON.stringify(
      requestOf([span(t, sid(0), { name: 'NAME' }), span(t, sid(1))]),
    ).replace('NAME', '\\ud800');
    const r = await submit(g, c, text);
    expect(r.status, r.text).toBe(200);
    expect(r.body.accepted).toBe(1);
    expect(r.body.rejected).toEqual([
      expect.objectContaining({ pointer: '/resourceSpans/0/scopeSpans/0/spans/0', reason: 'type' }),
    ]);
  });

  it('TC-TD-032: containers of the wrong form are refused whole with the failing pointer', async () => {
    await malformed([], '');
    await malformed({ resourceSpans: 'x' }, '/resourceSpans');
    await malformed({ resourceSpans: [null] }, '/resourceSpans/0');
    await malformed({ resourceSpans: [{ scopeSpans: {} }] }, '/resourceSpans/0/scopeSpans');
    await malformed({ resourceSpans: [{ scopeSpans: [7] }] }, '/resourceSpans/0/scopeSpans/0');
    await malformed(
      { resourceSpans: [{ scopeSpans: [{ spans: 3 }] }] },
      '/resourceSpans/0/scopeSpans/0/spans',
    );
  });

  it('TC-TD-032: another media type is refused whole', async () => {
    const c = await agentWith(g);
    const r = await refused(
      () =>
        send(g.edge, '/spans', {
          credential: c.token,
          body: JSON.stringify(good()),
          headers: { ...SUBMIT_HEADERS, 'content-type': 'application/x-protobuf' },
        }),
      400,
      'malformed_request',
      'spans.refused',
    );
    expect((r.body.errors as { pointer: string }[]).map((e) => e.pointer)).toEqual(['']);
  });
});

describe('readTraces: steps 1 to 6 (BR-TD-23, 28; CG-TD-D2 B)', () => {
  const window = { from: '2026-12-25T00:00:00Z', to: '2026-12-26T00:00:00Z' };

  it('a body over 64 KiB is 413 before the credential', async () => {
    const c = await agentWith(g, READER);
    await refused(
      () => read(g, c, { draft: draft(), ...window, pad: 'x'.repeat(65_536) }),
      413,
      'payload_too_large',
      'traces.read_denied',
    );
  });

  it("TC-TD-010: E2's credential at E's S5 is credential_refused", async () => {
    const agent = `a-e2-${freshTrace().slice(0, 8)}`;
    await registered(g, agent, { env: E2, standing: READER });
    const c = await credential(g, agent, { env: E2 });
    await refused(
      () => read(g, c, { draft: draft(), ...window }),
      401,
      'credential_refused',
      'traces.read_denied',
    );
  });

  it('TC-TD-010: a scope in the draft is stamped_field_set; at the top level, unknown_field', async () => {
    const c = await agentWith(g, READER);
    const s = await refused(
      () => read(g, c, { draft: draft({ scope: { ...E2 } }), ...window }),
      400,
      'stamped_field_set',
      'traces.read_denied',
    );
    expect(s.body.errors).toEqual([expect.objectContaining({ pointer: '/draft/scope' })]);
    const u = await refused(
      () => read(g, c, { draft: draft(), ...window, scope: { ...E2 } }),
      400,
      'unknown_field',
      'traces.read_denied',
    );
    expect(u.body.errors).toEqual([expect.objectContaining({ pointer: '/scope' })]);
  });

  it('TC-TD-027: no draft is malformed_request at /draft; an extra member is unknown_field', async () => {
    const c = await agentWith(g, READER);
    const m = await refused(
      () => read(g, c, { ...window }),
      400,
      'malformed_request',
      'traces.read_denied',
    );
    expect(m.body.errors).toEqual([expect.objectContaining({ pointer: '/draft' })]);
    const u = await refused(
      () => read(g, c, { draft: draft(), ...window, extra: 1 }),
      400,
      'unknown_field',
      'traces.read_denied',
    );
    expect(u.body.errors).toEqual([expect.objectContaining({ pointer: '/extra' })]);
  });

  it.each([
    ['limit 0', { limit: 0 }, '/limit'],
    ['limit 513', { limit: 513 }, '/limit'],
    [
      '65 logical agents',
      { logicalAgents: Array.from({ length: 65 }, (_, i) => `a-${i}`) },
      '/logicalAgents',
    ],
    ['17 kinds', { kinds: Array.from({ length: 17 }, () => 'model_call') }, '/kinds'],
    ['a malformed cursor', { cursor: 'not/base64url' }, '/cursor'],
  ])('TC-TD-025: %s is malformed_request at its pointer', async (_n, extra, pointer) => {
    const c = await agentWith(g, READER);
    const r = await refused(
      () => read(g, c, { draft: draft(), ...window, ...extra }),
      400,
      'malformed_request',
      'traces.read_denied',
    );
    expect((r.body.errors as { pointer: string }[]).map((e) => e.pointer)).toContain(pointer);
  });

  it('TC-TD-025: both selections, neither, and a window whose from is not before its to', async () => {
    const c = await agentWith(g, READER);
    for (const body of [
      { draft: draft(), traceId: freshTrace(), ...window },
      { draft: draft() },
      { draft: draft(), from: window.to, to: window.from },
      { draft: draft(), from: window.from, to: window.from },
      { draft: draft(), from: window.from },
    ])
      await refused(() => read(g, c, body), 400, 'malformed_request', 'traces.read_denied');
  });

  it('a malformed selection is refused at step 6, before the forwarded seal (step 7) and authority', async () => {
    const c = await agentWith(g); // no trace:read
    const forged = { envelope: envelope([c.agent]), seal: `v1.k1.${'A'.repeat(43)}` };
    await refused(
      () => read(g, c, { draft: draft({ inbound: forged }), limit: 0, ...window }),
      400,
      'malformed_request',
      'traces.read_denied',
    );
  });
});

describe('readTraces: step 7, the forwarded context (TC-TD-029)', () => {
  const window = { from: '2026-12-25T00:00:00Z', to: '2026-12-26T00:00:00Z' };

  it("an altered seal, and E2's envelope sealed with E2's ring, are invalid_inbound_context", async () => {
    const upstream = await agentWith(g, READER);
    const c = await agentWith(g, READER);
    const forwarded = sealed(envelope([upstream.agent]));
    const altered = {
      ...forwarded,
      seal: forwarded.seal.slice(0, -1) + (forwarded.seal.endsWith('A') ? 'B' : 'A'),
    };
    await refused(
      () => read(g, c, { draft: draft({ inbound: altered }), ...window }),
      400,
      'invalid_inbound_context',
      'traces.read_denied',
    );
    expect(ringE2.current).toBe('k1');
    const fromE2 = sealed(envelope([upstream.agent], { scope: { ...E2 } }), sealerE2);
    await refused(
      () => read(g, c, { draft: draft({ inbound: fromE2 }), ...window }),
      400,
      'invalid_inbound_context',
      'traces.read_denied',
    );
  });
});
