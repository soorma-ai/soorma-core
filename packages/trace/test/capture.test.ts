// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.2: capture at ingest (BR-TD-15; L1 row 5; TC-TD-033's package half) and the structure
// projection it shares with the identity rule (BR-TD-33). The line is structure.json's, read here
// from @soorma/contract, never from packages/trace's code.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { capture, sameStructure, structureOf } from '../src/capture.ts';
import { createJudge, type RecordableItem } from '../src/judge.ts';
import { clone, fixture, requestOf, spanOf, SPAN_V1 } from './support.ts';

const STRUCTURE = JSON.parse(readFileSync(join(SPAN_V1, 'structure.json'), 'utf8')) as {
  members: { span: string[]; event: string[]; link: string[] };
  attributeKeys: string[];
};
const listed = (key: string): boolean => STRUCTURE.attributeKeys.includes(key);

type Json = Record<string, unknown>;
const judge = createJudge();

/** A model call carrying content, a tenant attribute, event and link attributes, and claims. */
function contentItem(): RecordableItem {
  const span = spanOf(fixture('valid/01-well-formed-item.json'));
  span.kind = 3;
  span.name = 'chat m-1';
  (span.attributes as unknown[]).push(
    { key: 'gen_ai.operation.name', value: { stringValue: 'chat' } },
    { key: 'gen_ai.request.model', value: { stringValue: 'm-1' } },
    {
      key: 'gen_ai.input.messages',
      value: { arrayValue: { values: [{ stringValue: 'the secret prompt' }] } },
    },
  );
  span.flags = 257;
  span.droppedAttributesCount = 2;
  const resource = {
    attributes: [
      { key: 'service.name', value: { stringValue: 'checkout' } },
      { key: 'gen_ai.provider.name', value: { stringValue: 'p' } },
    ],
  };
  const request = requestOf([span], resource);
  const scope = (request.resourceSpans as Json[])[0]!.scopeSpans as Json[];
  scope[0]!.scope = {
    name: 'soorma-sdk',
    version: '0.1.0',
    attributes: [
      { key: 'scope.tenant', value: { stringValue: 's' } },
      { key: 'error.type', value: { stringValue: 'e' } },
    ],
  };
  const [o] = judge.judge(request, 1, () => {});
  if (o?.outcome !== 'accepted') throw new Error('the item is not accepted');
  return o.item;
}

const keys = (attributes: unknown): string[] =>
  ((attributes ?? []) as { key: string }[]).map((a) => a.key);

describe('capture under each setting (BR-TD-15; TC-TD-033)', () => {
  it('keep_content: the item as recorded, unchanged, captured', () => {
    const item = contentItem();
    const before = clone(item);
    const out = capture(item, 'keep_content');
    expect(out).toEqual({ item: before, contentState: 'captured' });
  });

  it('drop_content: only structure.json’s members and listed keys remain, not_captured', () => {
    const item = contentItem();
    const { item: kept, contentState } = capture(item, 'drop_content');
    expect(contentState).toBe('not_captured');
    const span = kept.span;
    // Span members: only those structure.json lists, plus the attributes it lists by key.
    for (const member of Object.keys(span)) {
      expect([...STRUCTURE.members.span, 'attributes'], member).toContain(member);
    }
    expect(keys(span.attributes)).toEqual(keys(item.span.attributes).filter(listed));
    expect(keys(span.attributes)).toContain('gen_ai.request.model');
    expect(keys(span.attributes)).not.toContain('gen_ai.input.messages');
    expect(keys(span.attributes)).not.toContain('order.id');
    for (const e of span.events as Json[])
      expect(Object.keys(e).sort()).toEqual([...STRUCTURE.members.event].sort());
    for (const l of span.links as Json[])
      expect(Object.keys(l).sort()).toEqual([...STRUCTURE.members.link].sort());
    expect(keys(kept.resource.attributes)).toEqual(['gen_ai.provider.name']);
    expect(keys(kept.scope.attributes)).toEqual(['error.type']);
    expect(JSON.stringify(kept)).not.toContain('the secret prompt');
  });

  it('an item with no content takes the setting’s state all the same', () => {
    const span = spanOf(fixture('valid/01-well-formed-item.json'));
    span.attributes = [];
    span.events = [];
    span.links = [];
    const [o] = judge.judge(requestOf([span]), 1, () => {});
    if (o?.outcome !== 'accepted') throw new Error('not accepted');
    expect(capture(o.item, 'keep_content').contentState).toBe('captured');
    expect(capture(o.item, 'drop_content').contentState).toBe('not_captured');
  });

  it('a capture value this build does not know drops content: it fails toward less kept', () => {
    expect(capture(contentItem(), 'a_later_value')).toEqual(capture(contentItem(), 'drop_content'));
  });
});

describe('the structure projection (BR-TD-33): what capture keeps, compared on the recorded form', () => {
  it('drop_content keeps exactly the projection', () => {
    const item = contentItem();
    expect(capture(item, 'drop_content').item).toEqual(structureOf(item));
  });

  it('content, a resource’s service.instance.id and the unlisted members never decide a match', () => {
    const a = contentItem();
    const b = clone(a);
    const bSpan = b.span;
    (bSpan.attributes as Json[]).find((x) => x.key === 'gen_ai.input.messages')!.value = {
      arrayValue: { values: [{ stringValue: 'another prompt' }] },
    };
    bSpan.flags = 1;
    (b.resource.attributes as unknown[]).push({
      key: 'service.instance.id',
      value: { stringValue: 'i-9' },
    });
    expect(sameStructure(a, b)).toBe(true);
    // drop_content applied to the recorded item does not stop a repeat.
    expect(sameStructure(capture(a, 'drop_content').item, b)).toBe(true);
  });

  it('listed attributes compare by key, not by order', () => {
    const a = contentItem();
    const b = clone(a);
    b.span.attributes = [...(b.span.attributes as unknown[])].reverse();
    expect(sameStructure(a, b)).toBe(true);
  });

  it.each([
    ['the name', (s: Json) => (s.name = 'chat m-2')],
    ['the kind', (s: Json) => (s.kind = 1)],
    ['the end time', (s: Json) => (s.endTimeUnixNano = '1798000000001000001')],
    ['the parent', (s: Json) => delete s.parentSpanId],
    ['the status', (s: Json) => (s.status = { code: 2 })],
    ['an event’s name', (s: Json) => ((s.events as Json[])[0]!.name = 'cache.hit')],
    [
      'the events’ order',
      (s: Json) =>
        (s.events = [...(s.events as Json[]), { name: 'b', timeUnixNano: '1798000000000600000' }]),
    ],
    ['a link', (s: Json) => ((s.links as Json[])[0]!.spanId = 'b7ad6b7169203332')],
    [
      'a listed attribute',
      (s: Json) =>
        ((s.attributes as Json[]).find((x) => x.key === 'gen_ai.request.model')!.value = {
          stringValue: 'm-2',
        }),
    ],
  ])('%s differs: no match', (_what, change) => {
    const a = contentItem();
    const b = clone(a);
    change(b.span);
    expect(sameStructure(a, b)).toBe(false);
  });

  it('a listed resource attribute differs: no match', () => {
    const a = contentItem();
    const b = clone(a);
    (b.resource.attributes as Json[])[1]!.value = { stringValue: 'q' };
    expect(sameStructure(a, b)).toBe(false);
  });
});
