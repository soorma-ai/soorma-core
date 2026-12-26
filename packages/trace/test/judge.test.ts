// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.1: the judge (BR-TD-05 to 12; DO-9; L1 rows 4, 8, 12): U2's fixtures through
// packages/trace's judge, not the contract check; the item bound (TC-TD-013); a
// resource's reserved key (BR-TD-08); the content budget at Bc and Bc + 1 (DO-9);
// a lone surrogate; continuations (TC-TD-016); drops logged by pointer only
// (BR-TD-10). Every expected outcome comes from U2's fixture names, bounds.json,
// the shared reason module, or span contract v1's text, never from this package.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { wireReason, type Reason } from '@soorma/contract/span-contract';
import { canonicalize } from '@soorma/jcs';
import { describe, expect, it } from 'vitest';
import { createJudge, type DropWarning, type ItemOutcome } from '../src/judge.ts';
import {
  BOUNDS,
  clone,
  FIXTURES,
  fixture,
  fixtures,
  pointersOf,
  requestOf,
  spanOf,
} from './support.ts';

const judge = createJudge();
const run = (body: unknown, warnings: DropWarning[] = []): ItemOutcome[] =>
  judge.judge(body, 1, (w) => warnings.push(w));
const base = (): Record<string, unknown> => spanOf(fixture('valid/01-well-formed-item.json'));

describe('row 8: every U2 fixture through the judge (BR-TD-06, 07)', () => {
  it.each(fixtures('valid').map((f) => [f.path, f.data] as const))(
    '%s: every item accepted',
    (_path, data) => {
      const out = run(data);
      expect(out.map((o) => o.pointer)).toEqual(pointersOf(data));
      for (const o of out) expect(o, o.pointer).toMatchObject({ outcome: 'accepted' });
    },
  );

  it.each(fixtures('invalid').map((f) => [f.path, f.data] as const))(
    '%s: every item rejected with the file’s reason, in its wire form',
    (path, data) => {
      const reason = /^invalid\/([a-z0-9-]+?)--/.exec(path)![1] as Reason;
      const out = run(data);
      expect(out.map((o) => o.pointer)).toEqual(pointersOf(data));
      for (const o of out)
        expect(o, o.pointer).toMatchObject({ outcome: 'rejected', reason: wireReason(reason) });
    },
  );

  it('a rejected entry carries each identifier only when it is well-formed (BR-TD-07)', () => {
    const [bad] = run(fixture('invalid/identifier-malformed--span.json'));
    expect(bad).toMatchObject({ outcome: 'rejected', traceId: '4bf92f3577b34da6a3ce929d0e0e4736' });
    expect(bad).not.toHaveProperty('spanId');
    const [ok] = run(fixture('invalid/reserved-attribute--span.json'));
    expect(ok).toHaveProperty('traceId');
    expect(ok).toHaveProperty('spanId');
  });

  it('one reason per item, the first in SC §Item judgement’s order: type (2) before reserved (5)', () => {
    const span = base();
    span.kind = '1';
    (span.attributes as unknown[]).push({ key: 'soorma.class', value: { stringValue: 'x' } });
    const [o] = run(requestOf([span]));
    expect(o).toMatchObject({ outcome: 'rejected', reason: 'type' });
  });

  it('a continuation’s missing parent is step 8: a reserved key (step 5) comes first', () => {
    const span: Record<string, unknown> = {
      ...base(),
      name: 'continue compute totals',
      events: [],
    };
    delete span.parentSpanId;
    span.attributes = [{ key: 'soorma.class', value: { stringValue: 'x' } }];
    expect(run(requestOf([span]))).toMatchObject([
      { outcome: 'rejected', reason: 'reserved_attribute' },
    ]);
    span.attributes = [];
    expect(run(requestOf([span]))).toMatchObject([
      { outcome: 'rejected', reason: 'missing_member' },
    ]);
  });
});

describe('the item bound first (BR-TD-05; TC-TD-013)', () => {
  it(`${BOUNDS.itemBound + 1} items, the last malformed: the last beyond_bound, not judged`, () => {
    const spans: unknown[] = Array.from({ length: BOUNDS.itemBound }, (_, i) => ({
      ...base(),
      spanId: (i + 1).toString(16).padStart(16, '0'),
    }));
    spans.push({ traceId: 'not hex', kind: 'one' });
    const out = run(requestOf(spans));
    expect(out).toHaveLength(BOUNDS.itemBound + 1);
    expect(out.slice(0, BOUNDS.itemBound).every((o) => o.outcome === 'accepted')).toBe(true);
    expect(out[BOUNDS.itemBound]).toEqual({
      index: BOUNDS.itemBound,
      pointer: `/resourceSpans/0/scopeSpans/0/spans/${BOUNDS.itemBound}`,
      outcome: 'rejected',
      reason: 'beyond_bound',
    });
  });

  it.each(
    readdirSync(join(FIXTURES, 'submission-order'))
      .sort()
      .map((f) => [f] as const),
  )('submission-order/%s: the outcomes follow its pointer list', (f) => {
    const { request, itemPointers } = JSON.parse(
      readFileSync(join(FIXTURES, 'submission-order', f), 'utf8'),
    ) as { request: unknown; itemPointers: string[] };
    expect(run(request).map((o) => o.pointer)).toEqual(itemPointers);
  });
});

describe('a resource’s or scope’s failure rejects every item under it (BR-TD-08)', () => {
  it('a soorma. key on one resource: its items reserved_attribute; the other resource’s recorded', () => {
    const body = {
      resourceSpans: [
        {
          resource: { attributes: [{ key: 'soorma.instance', value: { stringValue: 'i-x' } }] },
          scopeSpans: [{ scope: {}, spans: [base(), { ...base(), spanId: '00f067aa0ba902b8' }] }],
        },
        { resource: { attributes: [] }, scopeSpans: [{ scope: {}, spans: [base()] }] },
      ],
    };
    expect(
      run(body).map((o) => [o.pointer, o.outcome === 'rejected' ? o.reason : 'accepted']),
    ).toEqual([
      ['/resourceSpans/0/scopeSpans/0/spans/0', 'reserved_attribute'],
      ['/resourceSpans/0/scopeSpans/0/spans/1', 'reserved_attribute'],
      ['/resourceSpans/1/scopeSpans/0/spans/0', 'accepted'],
    ]);
  });
});

describe('the content budget, after the schema (BR-TD-09; DO-9; NFR-TD-13)', () => {
  /** A content value whose RFC 8785 form is exactly `bytes` long. */
  const valueOf = (bytes: number): unknown => {
    const overhead = canonicalize({ arrayValue: { values: [{ stringValue: '' }] } }).bytes.length;
    return { arrayValue: { values: [{ stringValue: 'x'.repeat(bytes - overhead) }] } };
  };
  const withContent = (value: unknown): unknown => {
    const span = base();
    (span.attributes as unknown[]).push({ key: 'gen_ai.input.messages', value });
    return requestOf([span]);
  };

  it(`at exactly Bc (${BOUNDS.contentBudget} bytes): accepted`, () => {
    const value = valueOf(BOUNDS.contentBudget);
    expect(canonicalize(value).bytes.length).toBe(BOUNDS.contentBudget);
    expect(run(withContent(value))).toMatchObject([{ outcome: 'accepted' }]);
  });

  it('at Bc + 1: member_over_bound', () => {
    expect(run(withContent(valueOf(BOUNDS.contentBudget + 1)))).toMatchObject([
      { outcome: 'rejected', reason: 'member_over_bound' },
    ]);
  });

  it('a lone surrogate in a content string is type, never member_over_bound', () => {
    const value = valueOf(BOUNDS.contentBudget + 1) as {
      arrayValue: { values: { stringValue: string }[] };
    };
    value.arrayValue.values[0]!.stringValue += '\ud800';
    expect(run(withContent(value))).toMatchObject([{ outcome: 'rejected', reason: 'type' }]);
  });

  it('a lone surrogate in a span’s name, or in a resource attribute, is type', () => {
    const span = base();
    span.name = 'compute \udc00 totals';
    expect(run(requestOf([span]))).toMatchObject([{ outcome: 'rejected', reason: 'type' }]);
    const resource = { attributes: [{ key: 'service.name', value: { stringValue: 'a\ud800' } }] };
    expect(run(requestOf([base()], resource))).toMatchObject([
      { outcome: 'rejected', reason: 'type' },
    ]);
  });
});

describe('recognition, and continuations as ordinary children (BR-TD-12; TC-TD-016)', () => {
  // Span contract v1 §Kinds, applied to U2's valid fixtures by their names, item by item.
  const expected: Record<string, string[]> = {
    '15-agent-invocation.json': ['agent_invocation'],
    '16-model-call-chat.json': ['model_call'],
    '17-model-call-generate-content.json': ['model_call'],
    '18-model-call-text-completion.json': ['model_call'],
    '19-model-call-realtime-inference.json': ['model_call'],
    '20-tool-call.json': ['tool_call'],
    '21-publish.json': ['publish'],
    '22-delivery-processing.json': ['delivery_processing'],
    '23-platform-call-subscribe.json': ['platform_call'],
    '24-platform-call-subscribe-destination.json': ['platform_call'],
    '25-platform-call-acquire-credential.json': ['platform_call'],
    '26-platform-call-renew-credential.json': ['platform_call'],
    '27-platform-call-operation-id.json': ['platform_call'],
    '28-client-name-unrecognised.json': ['unrecognised'],
    '29-unrecognised-span.json': ['unrecognised'],
    '30-embeddings-unrecognised.json': ['unrecognised'],
    // The continued span, then its continuation (TC-TD-016).
    '40-continuation-events.json': ['agent_invocation', 'continuation'],
  };
  it.each(Object.entries(expected))('%s: %j', (file, kinds) => {
    const out = run(fixture(`valid/${file}`));
    expect(out.map((o) => (o.outcome === 'accepted' ? o.kind : o.reason))).toEqual(kinds);
  });

  it('a continuation is an ordinary child: its parent is the continued span (TC-TD-016)', () => {
    const [parent, continuation] = run(fixture('valid/40-continuation-events.json'));
    if (parent?.outcome !== 'accepted' || continuation?.outcome !== 'accepted')
      throw new Error('no');
    expect(continuation.item.span.parentSpanId).toBe(parent.spanId);
    expect(continuation.traceId).toBe(parent.traceId);
  });

  it('submitSpans is never a platform call (SC §Platform calls)', () => {
    const span = { ...base(), kind: 3, name: 'submitSpans', attributes: [] };
    expect(run(requestOf([span]))).toMatchObject([{ outcome: 'accepted', kind: 'unrecognised' }]);
  });

  // CG-TD-C5 A (RV120): an item matching two recognitions takes the first of its kinds in SC §Kinds'
  // table order: agent invocation, model call, tool call, publish, delivery processing, platform
  // call, continuation (span-contract.md §Kinds and §Platform calls).
  const kv = (key: string, value: string) => ({ key, value: { stringValue: value } });
  it.each([
    [
      'a CLIENT span named subscribe that is also a chat model call',
      'model_call',
      {
        kind: 3,
        name: 'subscribe',
        attributes: [kv('gen_ai.operation.name', 'chat'), kv('gen_ai.request.model', 'm-1')],
      },
    ],
    [
      'a tool call that is also a publish',
      'tool_call',
      {
        kind: 1,
        name: 'execute_tool lookup',
        attributes: [
          kv('gen_ai.operation.name', 'execute_tool'),
          kv('gen_ai.tool.name', 'lookup'),
          kv('messaging.operation.type', 'send'),
          kv('messaging.destination.name', 'orders'),
        ],
      },
    ],
    [
      'a delivery processing that is also a platform call',
      'delivery_processing',
      {
        kind: 3,
        name: 'registerAgent',
        attributes: [
          kv('messaging.operation.type', 'receive'),
          kv('messaging.destination.name', 'orders'),
        ],
      },
    ],
  ])('%s: accepted, recorded as %s (CG-TD-C5 A)', (_what, kind, over) => {
    let out: ItemOutcome[] = [];
    expect(() => (out = run(requestOf([{ ...base(), ...over }])))).not.toThrow();
    expect(out).toMatchObject([{ outcome: 'accepted', kind }]);
  });
});

describe('what is dropped before recording, logged by pointer only (BR-TD-10)', () => {
  it('an attribute keyed "" is dropped from the span, its events and links: one warning each', () => {
    const warnings: DropWarning[] = [];
    const [o] = run(fixture('valid/34-attribute-key-empty.json'), warnings);
    if (o?.outcome !== 'accepted') throw new Error('not accepted');
    const span = o.item.span as Record<string, unknown[]>;
    expect(span.attributes).toEqual([]);
    expect((span.events![0] as Record<string, unknown>).attributes).toEqual([]);
    expect((span.links![0] as Record<string, unknown>).attributes).toEqual([]);
    expect(warnings.map((w) => w.pointer)).toEqual([
      '/resourceSpans/0/scopeSpans/0/spans/0/attributes/0',
      '/resourceSpans/0/scopeSpans/0/spans/0/events/0/attributes/0',
      '/resourceSpans/0/scopeSpans/0/spans/0/links/0/attributes/0',
    ]);
  });

  it('keyStrindex and stringValueStrindex are dropped (SC-FD-A9 A, A10 B)', () => {
    const warnings: DropWarning[] = [];
    const body = fixture('valid/35-key-strindex.json');
    const [o] = run(body, warnings);
    if (o?.outcome !== 'accepted') throw new Error('not accepted');
    expect((o.item.span as Record<string, unknown>).attributes).toEqual([]);
    expect(warnings).toHaveLength(1);
    const span = base();
    // One value member only: two make the AnyValue `type` (SC-NFR-Q8 A).
    (span.attributes as unknown[]).push({ key: 'k', value: { stringValueStrindex: 2 } });
    const w2: DropWarning[] = [];
    const [o2] = run(requestOf([span]), w2);
    if (o2?.outcome !== 'accepted') throw new Error('not accepted');
    expect((o2.item.span as Record<string, unknown[]>).attributes!.at(-1)).toEqual({
      key: 'k',
      value: {},
    });
    expect(w2.map((w) => w.pointer)).toEqual([
      '/resourceSpans/0/scopeSpans/0/spans/0/attributes/1/value/stringValueStrindex',
    ]);
  });

  it('a member the contract does not define is dropped, and its value is never logged (SC-FD-A2 B)', () => {
    const warnings: DropWarning[] = [];
    const span = { ...base(), futureMember: 'PLACEHOLDER-secret-0000' };
    const resource = { attributes: [], futureResourceMember: { token: 'PLACEHOLDER-secret-1111' } };
    const [o] = run(requestOf([span], resource), warnings);
    if (o?.outcome !== 'accepted') throw new Error('not accepted');
    expect(o.item.span).not.toHaveProperty('futureMember');
    expect(o.item.resource).not.toHaveProperty('futureResourceMember');
    expect(warnings.map((w) => w.pointer).sort()).toEqual([
      '/resourceSpans/0/resource/futureResourceMember',
      '/resourceSpans/0/scopeSpans/0/spans/0/futureMember',
    ]);
    expect(JSON.stringify(warnings)).not.toContain('PLACEHOLDER-secret');
  });

  it('what is dropped still counts toward the bounds as sent (BR-SC-17)', () => {
    const span = base();
    span.attributes = Array.from({ length: 129 }, () => ({ key: '', value: { stringValue: 'x' } }));
    expect(run(requestOf([span]))).toMatchObject([
      { outcome: 'rejected', reason: 'member_over_bound' },
    ]);
  });

  it('the body is never changed in place', () => {
    const body = fixture('valid/34-attribute-key-empty.json');
    const before = clone(body);
    run(body);
    expect(body).toEqual(before);
  });
});
