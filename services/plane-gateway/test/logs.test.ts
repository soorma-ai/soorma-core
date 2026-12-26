// SPDX-License-Identifier: FSL-1.1-ALv2
//
// BR-TD-31: S5's security events carry identifiers, codes, steps and counts,
// never a span's content, an attribute value, the body, the credential or the
// cursor. Each test sends the value through the real edge and reads every
// line S5 logged. The drop warning's pointer is drop-pointer.test.ts's; each
// overload's limit code is limits.test.ts's.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import {
  agentWith,
  draft,
  freshTrace,
  plane,
  read,
  READER,
  requestIdOf,
  requestOf,
  sid,
  span,
  submit,
  type Plane,
} from './support.ts';

/** A secret-shaped value, and a placeholder: no provider's prefix or token format. */
const SECRET = 'PLACEHOLDER-SECRET-not-a-real-token-0123456789';
const VALUE = 'attribute-value-LOGS-42';

/** The members any S5 log line may carry: no content member exists. */
const MEMBERS = new Set([
  'event',
  'requestId',
  'environment',
  'agent',
  'instance',
  'code',
  'step',
  'reason',
  'counts',
  'pointer',
  'member',
  'notice',
]);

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

/** A model call carrying the secret as content and the value as a tenant attribute. */
function modelCall(traceId: string): Record<string, unknown> {
  const s = span(traceId, sid(0), { kind: 3, name: 'chat m-1' });
  s.attributes = [
    ...(s.attributes as unknown[]),
    { key: 'gen_ai.operation.name', value: { stringValue: 'chat' } },
    { key: 'gen_ai.request.model', value: { stringValue: 'm-1' } },
    { key: 'gen_ai.input.messages', value: { arrayValue: { values: [{ stringValue: SECRET }] } } },
    { key: 'tenant.field', value: { stringValue: VALUE } },
  ];
  return s;
}

/** The lines logged since this test began: each test's cause is its own. */
let mark = 0;
beforeEach(() => {
  mark = g.log.lines.length;
});
function logged(): string {
  return g.log.lines.slice(mark).join('\n');
}

describe('BR-TD-31: nothing a request carries is logged but its identifiers', () => {
  it('an accepted submission: no content, attribute value, body or credential; spans.accepted has the counts only', async () => {
    const c = await agentWith(g);
    const body = requestOf([modelCall(freshTrace())]);
    const r = await submit(g, c, body);
    expect(r.status, r.text).toBe(200);
    const text = logged();
    for (const forbidden of [SECRET, VALUE, c.token, JSON.stringify(body)])
      expect(text).not.toContain(forbidden);
    expect(g.log.named('spans.accepted').filter((e) => e.requestId === requestIdOf(r))).toEqual([
      {
        event: 'spans.accepted',
        requestId: requestIdOf(r),
        environment: 'e',
        agent: c.agent,
        instance: c.instance,
        counts: { accepted: 1, rejected: 0, droppedBySampling: 0, alreadyRecorded: 0 },
      },
    ]);
  });

  it('a refused submission: the body that was refused, and the credential, are not logged', async () => {
    const c = await agentWith(g);
    const raw = `{"resourceSpans":"${SECRET}"`;
    const r = await submit(g, c, raw);
    expect(r.status).toBe(400);
    const text = logged();
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain(c.token);
    expect(g.log.named('spans.refused').filter((e) => e.requestId === requestIdOf(r))).toHaveLength(
      1,
    );
  });

  it('a credential S5 refuses is not logged, nor any part of it', async () => {
    const c = await agentWith(g);
    const tampered = `${c.token.slice(0, -4)}AAAA`;
    const r = await submit(g, tampered, requestOf([span(freshTrace(), sid(0))]));
    expect(r.status).toBe(401);
    const text = logged();
    for (const part of tampered.split('.')) expect(text).not.toContain(part);
  });

  it('a read: the cursor it was given and the cursor it returned are not logged, nor the items', async () => {
    const a = await agentWith(g);
    const reader = await agentWith(g, READER);
    const t = freshTrace();
    await submit(g, a, requestOf([modelCall(t), span(t, sid(1))]));
    const first = await read(g, reader, { draft: draft(), traceId: t, limit: 1 });
    expect(first.status, first.text).toBe(200);
    const cursor = first.body.nextCursor as string;
    expect(cursor).toBeTypeOf('string');
    const second = await read(g, reader, { draft: draft(), traceId: t, limit: 1, cursor });
    expect(second.status, second.text).toBe(200);
    const altered = `${cursor.slice(0, -2)}${cursor.endsWith('AA') ? 'BB' : 'AA'}`;
    const refused = await read(g, reader, {
      draft: draft(),
      traceId: t,
      limit: 1,
      cursor: altered,
    });
    expect(refused.status).toBe(400);
    const text = logged();
    for (const forbidden of [cursor, altered, SECRET, VALUE, reader.token])
      expect(text).not.toContain(forbidden);
  });

  it('every line S5 logged carries only identifier, code, step and count members', () => {
    // The earlier tests' lines: two accepted, one refused at 6, one at 2, one read refused.
    expect(g.log.lines.length).toBeGreaterThanOrEqual(5);
    for (const e of g.log.events())
      for (const key of Object.keys(e))
        expect(MEMBERS, `${String(e.event)}: ${key}`).toContain(key);
  });
});
