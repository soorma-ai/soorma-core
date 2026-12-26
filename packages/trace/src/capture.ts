// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Capture at ingest (BR-TD-15) and the structure match (BR-TD-33), one
// projection over structure.json: the span members it lists, each event's and
// link's members it lists, and the attributes whose keys it lists on the span,
// the resource and the scope, less the reserved namespace. Under drop_content
// the recorded item is exactly that projection; a repeat compares two items'
// projections. The line is drawn by name and role, never by a value (I9).
import { canonicalize } from '@soorma/jcs';
import { spanContract } from './contract.ts';
import type { RecordableItem } from './judge.ts';

/** `captured` under keep_content, `not_captured` otherwise (BR-TD-15); an open set. */
export type ContentState = 'captured' | 'not_captured';

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function pick(value: unknown, members: readonly string[]): Json {
  const out: Json = {};
  if (!isObject(value)) return out;
  for (const m of members) if (Object.hasOwn(value, m)) out[m] = value[m];
  return out;
}

/** The projection of `item` over structure.json, less `soorma.*` (BR-TD-33). */
export function structureOf(item: RecordableItem): RecordableItem {
  const { structure } = spanContract();
  const listed = (a: unknown): boolean =>
    isObject(a) &&
    typeof a.key === 'string' &&
    structure.attributeKeys.has(a.key) &&
    !a.key.startsWith(structure.reservedPrefix);
  const attributes = (holder: Json, into: Json): void => {
    if (Array.isArray(holder.attributes)) into.attributes = holder.attributes.filter(listed);
  };

  const source = item.span;
  const span = pick(
    source,
    structure.span.filter((m) => m !== 'events' && m !== 'links'),
  );
  if (Array.isArray(source.events))
    span.events = source.events.map((e) => pick(e, structure.event));
  if (Array.isArray(source.links)) span.links = source.links.map((l) => pick(l, structure.link));
  attributes(source, span);
  const resource: Json = {};
  attributes(item.resource, resource);
  const scope: Json = {};
  attributes(item.scope, scope);
  return { resource, scope, span };
}

/** The content state a capture value records: an unknown value drops content, failing toward less kept. */
export const contentStateOf = (value: string): ContentState =>
  value === 'keep_content' ? 'captured' : 'not_captured';

/** The item as recorded under `capture`. */
export function capture(
  item: RecordableItem,
  value: string,
): { item: RecordableItem; contentState: ContentState } {
  const contentState = contentStateOf(value);
  return { item: contentState === 'captured' ? item : structureOf(item), contentState };
}

/** Attribute collections by key (TD-V12-2): sorted (key, value) pairs, so order never decides. */
function comparable(projection: RecordableItem): string {
  const byKey = (holder: Json): void => {
    if (!Array.isArray(holder.attributes)) return;
    holder.attributes = holder.attributes
      .map((a) => {
        const kv = a as Json;
        return [kv.key, canonicalize(kv.value ?? null).text] as [string, string];
      })
      .sort((x, y) =>
        x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : 0,
      );
  };
  const copy = structuredClone(projection) as { resource: Json; scope: Json; span: Json };
  byKey(copy.resource);
  byKey(copy.scope);
  byKey(copy.span);
  return canonicalize(copy).text;
}

/** BR-TD-33: two items' structure matches, compared in their normalized, recorded form. */
export function sameStructure(a: RecordableItem, b: RecordableItem): boolean {
  return comparable(structureOf(a)) === comparable(structureOf(b));
}
