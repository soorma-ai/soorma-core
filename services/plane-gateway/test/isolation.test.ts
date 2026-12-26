// SPDX-License-Identifier: FSL-1.1-ALv2
//
// I1, per access path (BR-TD-28; OBS FR-023): S5 serves one environment.
// - One store holding E and E2 (the keying): the same trace and span
//   identifiers submitted in E and in E2 are two traces; a read in E2 returns
//   nothing of E, and a read in E nothing of E2.
// - Two stores, as the stack deploys them: E's trace is not in E2's store and
//   E2's S5 returns none of it.
// - Each path, submitSpans and readTraces: another environment's credential
//   is credential_refused, nothing recorded in either environment.
// - A scope supplied beside the credential, naming the other environment, is
//   refused: stamped_field_set in the draft, unknown_field at the top level.
// - S5 learns its environment from configuration only (as S4's TC-ET-033).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ringE2 } from '../../../packages/authority/test/support.ts';
import {
  testEnvDatabase,
  type TestEnvDatabase,
} from '../../../packages/env-store/test/harness/database.ts';
import {
  agentWith,
  draft,
  E,
  E2,
  freshTrace,
  identitiesOf,
  itemsOf,
  plane,
  read,
  READER,
  recordsOf,
  requestIdOf,
  requestOf,
  sid,
  span,
  submit,
  totals,
  type Plane,
} from './support.ts';

const SRC = join(import.meta.dirname, '../src');
type Json = Record<string, unknown>;

let db: TestEnvDatabase;
let other: TestEnvDatabase;
/** E's S5 and E2's S5 over one store holding both environments. */
let gE: Plane;
let gE2: Plane;
/** E2's S5 over its own store. */
let gE2own: Plane;

beforeAll(async () => {
  db = await testEnvDatabase();
  other = await testEnvDatabase();
  gE = await plane(db);
  // E's agent keys at E2 too: a credential then verifies at either S5, and only its
  // environment claim tells them apart (step 4), the harder case for I1.
  gE2 = await plane(db, { environment: E2, seal: ringE2, keys: gE.keys });
  gE2own = await plane(other, { environment: E2, seal: ringE2 });
});
afterAll(async () => {
  await gE?.close();
  await gE2?.close();
  await gE2own?.close();
  await db?.drop();
  await other?.drop();
});

const stamp = (item: Json, key: string): unknown =>
  ((item.span as Json).attributes as { key: string; value: unknown }[]).find((a) => a.key === key)
    ?.value;

describe('I1: one store, two environments (every query keyed on E)', () => {
  it('the same identifiers in E and E2 are two traces; each read returns only its own environment’s items', async () => {
    const t = freshTrace();
    const a = await agentWith(gE);
    const a2 = await agentWith(gE2);
    expect((await submit(gE, a, requestOf([span(t, sid(0))]))).status).toBe(200);
    const r2 = await submit(gE2, a2, requestOf([span(t, sid(0)), span(t, sid(1))]));
    // The same (trace, span) in E2 is accepted, not already recorded: another identity.
    expect(r2.body, r2.text).toMatchObject({ accepted: 2, alreadyRecorded: 0 });
    expect(await itemsOf(gE, t, E)).toHaveLength(1);
    expect(await itemsOf(gE, t, E2)).toHaveLength(2);
    expect(await identitiesOf(gE, t, E)).toBe(1);
    // An identity is (E, trace, span): E2's two spans are two, none of them E's.
    expect(await identitiesOf(gE, t, E2)).toBe(2);

    const readerE = await agentWith(gE, READER);
    const readerE2 = await agentWith(gE2, READER);
    const inE = await read(gE, readerE, { draft: draft(), traceId: t });
    const inE2 = await read(gE2, readerE2, { draft: draft(), traceId: t });
    expect(inE.status, inE.text).toBe(200);
    expect(inE2.status, inE2.text).toBe(200);
    expect((inE.body.items as Json[]).map((i) => stamp(i, 'soorma.logical_agent'))).toEqual([
      { stringValue: a.agent },
    ]);
    expect((inE2.body.items as Json[]).map((i) => stamp(i, 'soorma.logical_agent'))).toEqual([
      { stringValue: a2.agent },
      { stringValue: a2.agent },
    ]);
  });

  it('a read in E2 naming a trace only E holds returns no item; its record is E2’s', async () => {
    const t = freshTrace();
    const a = await agentWith(gE);
    expect((await submit(gE, a, requestOf([span(t, sid(0))]))).status).toBe(200);
    const readerE2 = await agentWith(gE2, READER);
    const r = await read(gE2, readerE2, { draft: draft(), traceId: t });
    expect(r.status, r.text).toBe(200);
    expect(r.body.items).toEqual([]);
    expect(await recordsOf(gE, requestIdOf(r))).toEqual([
      expect.objectContaining({ environment: 'e2', operation: 'readTraces' }),
    ]);
  });
});

describe('I1: two stores, as deployed', () => {
  it('E’s trace is not in E2’s store, and E2’s S5 returns none of it', async () => {
    const t = freshTrace();
    const a = await agentWith(gE);
    expect((await submit(gE, a, requestOf([span(t, sid(0))]))).status).toBe(200);
    expect(await itemsOf(gE2own, t, E)).toEqual([]);
    expect(await itemsOf(gE2own, t, E2)).toEqual([]);
    const reader = await agentWith(gE2own, READER);
    const r = await read(gE2own, reader, { draft: draft(), traceId: t });
    expect(r.status, r.text).toBe(200);
    expect(r.body.items).toEqual([]);
  });
});

describe('I1: another environment’s credential, on each path', () => {
  it.each([
    ['submitSpans', 'spans.refused'],
    ['readTraces', 'traces.read_denied'],
  ] as const)(
    '%s: an E2 credential at E’s S5 is credential_refused, nothing recorded in E or E2',
    async (path, event) => {
      const c2 = await agentWith(gE2, READER);
      const before = await totals(gE);
      const r =
        path === 'submitSpans'
          ? await submit(gE, c2, requestOf([span(freshTrace(), sid(0))]))
          : await read(gE, c2, { draft: draft(), traceId: freshTrace() });
      expect(r.status).toBe(401);
      expect(r.body.code).toBe('credential_refused');
      expect(r.body).not.toHaveProperty('settings');
      expect(r.body).not.toHaveProperty('items');
      // One store holds both environments here: its totals are E's and E2's.
      expect(await totals(gE)).toEqual(before);
      expect(gE.log.named(event).filter((e) => e.requestId === requestIdOf(r))).toEqual([
        expect.objectContaining({ code: 'credential_refused', step: 4 }),
      ]);
    },
  );

  it.each([['submitSpans'], ['readTraces']] as const)(
    '%s: an E credential at E2’s S5 is credential_refused, nothing recorded',
    async (path) => {
      const c = await agentWith(gE, READER);
      const before = await totals(gE2);
      const r =
        path === 'submitSpans'
          ? await submit(gE2, c, requestOf([span(freshTrace(), sid(0))]))
          : await read(gE2, c, { draft: draft(), traceId: freshTrace() });
      expect(r.status).toBe(401);
      expect(r.body.code).toBe('credential_refused');
      expect(await totals(gE2)).toEqual(before);
    },
  );
});

describe('I1: a scope supplied beside the credential (BR-TD-28)', () => {
  it('E2’s reader naming E in the draft is stamped_field_set, at the top level unknown_field; nothing returned', async () => {
    const reader = await agentWith(gE2, READER);
    const t = freshTrace();
    const a = await agentWith(gE);
    expect((await submit(gE, a, requestOf([span(t, sid(0))]))).status).toBe(200);
    const before = await totals(gE2);
    const inDraft = await read(gE2, reader, { draft: draft({ scope: { ...E } }), traceId: t });
    expect(inDraft.status).toBe(400);
    expect(inDraft.body.code).toBe('stamped_field_set');
    expect(inDraft.body.errors).toEqual([expect.objectContaining({ pointer: '/draft/scope' })]);
    expect(inDraft.body).not.toHaveProperty('items');
    const atTop = await read(gE2, reader, { draft: draft(), traceId: t, scope: { ...E } });
    expect(atTop.status).toBe(400);
    expect(atTop.body.code).toBe('unknown_field');
    expect(atTop.body.errors).toEqual([expect.objectContaining({ pointer: '/scope' })]);
    expect(atTop.body).not.toHaveProperty('items');
    expect(await totals(gE2)).toEqual(before);
  });
});

describe('I1: S5 learns its environment from configuration only (as TC-ET-033)', () => {
  const sources = (dir: string): { file: string; text: string }[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? sources(join(dir, e.name))
        : e.name.endsWith('.ts')
          ? [{ file: join(dir, e.name), text: readFileSync(join(dir, e.name), 'utf8') }]
          : [],
    );

  it('no source reads a request, a header, or the token for the environment it serves', () => {
    for (const { file, text } of sources(SRC)) {
      expect(text, file).not.toMatch(/process\.env\.SOORMA_(ORGANIZATION|PROJECT_ID)/);
      expect(text, file).not.toMatch(/headers\[['"](x-)?soorma-environment/i);
    }
    const main = readFileSync(join(SRC, 'main.ts'), 'utf8');
    expect(main).toContain('loadPlaneGateway(');
    expect(main).toContain('organization: settings.organization');
  });
});
