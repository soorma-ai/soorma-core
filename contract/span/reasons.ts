// SPDX-License-Identifier: Apache-2.0
//
// The one reason table of span contract v1 (M2 U4 trace-data; BR-TD-06; CG-TD-A4 A).
// U2's contract check (scripts/checks/span-contract.ts) and ingest (packages/trace)
// share it, so the fixtures and the wire cannot drift. Moved here from the check
// unchanged; the check imports and re-exports it. Published as
// @soorma/contract/span-contract, compiled into dist by tsconfig.span.json.
import type { ErrorObject } from 'ajv';

/** The fixture reasons (SC-FD-A3 A item 6; BR-SC-11b, 17, 33). */
export const REASONS = [
  'missing-member',
  'identifier-malformed',
  'identifier-zero',
  'reserved-attribute',
  'reserved-event-name',
  'required-attribute-missing',
  'attribute-key-repeated',
  'continuation-member',
  'member-over-bound',
  'type',
] as const;
export type Reason = (typeof REASONS)[number];

interface ReasonRule {
  keyword: string;
  /** Matched against the error's schemaPath. */
  schemaPath: RegExp;
  /** Further conditions on the error's params, where the keyword and path do not decide. */
  params?: (params: Record<string, unknown>) => boolean;
  /** The reason, or `drop` for an error a deeper error already explains. */
  reason: Reason | 'drop';
}

/**
 * The reason table: the first matching row decides. Ajv writes an error's schemaPath relative to the
 * schema its function was compiled from: a `$defs` entry reached by `$ref` that holds a `$ref` of its
 * own is compiled on its own (`#/properties/name/minLength` in `Span`), and one that holds none is
 * inlined (`#/$defs/SpanEvent/properties/name/minLength`). So each row matches the end of the path,
 * and a path end shared by two definitions is the same member with the same reason. A path no row
 * matches is a finding, so a change in how Ajv writes paths fails closed.
 */
export const REASON_TABLE: readonly ReasonRule[] = [
  // Wrappers: a failed anyOf, oneOf or if is explained by the errors under it.
  { keyword: 'anyOf', schemaPath: /./, reason: 'drop' },
  { keyword: 'oneOf', schemaPath: /./, reason: 'drop' },
  { keyword: 'if', schemaPath: /./, reason: 'drop' },
  // An error inside a `contains` subschema only says which array entries did not match; the
  // `contains` error itself carries the reason (BR-SC-02, 11b). These rows come before the generic ones.
  { keyword: 'const', schemaPath: /\/contains\//, reason: 'drop' },
  { keyword: 'enum', schemaPath: /\/contains\//, reason: 'drop' },
  { keyword: 'required', schemaPath: /\/contains\//, reason: 'drop' },
  { keyword: 'type', schemaPath: /\/contains\//, reason: 'drop' },
  // A content key's top level (BR-SC-19, 31; SC-NFR-Q13 D, SC-NFR-Q14 B): only the two top-level
  // content definitions have a root `not` and a root `anyOf` of `required`; a primitive, the other
  // container or an empty value is not of the key's type. Before the generic `required` row.
  { keyword: 'not', schemaPath: /^#\/not$/, reason: 'type' },
  { keyword: 'required', schemaPath: /^#\/anyOf\/0\/required$/, reason: 'type' },
  // A ninth content container (NFR-SC-08): only `ContentLeafValue` has a root `false` member.
  {
    keyword: 'false schema',
    schemaPath: /^#\/properties\/(arrayValue|kvlistValue)\/false schema$/,
    reason: 'member-over-bound',
  },
  // Generic rows.
  { keyword: 'type', schemaPath: /./, reason: 'type' },
  { keyword: 'required', schemaPath: /./, reason: 'missing-member' },
  // BR-SC-01: a name sent as "", or a time as 0 or "0", counts as absent (SC-FD-A15 B).
  {
    keyword: 'minLength',
    schemaPath: /\/properties\/name\/minLength$/,
    reason: 'missing-member',
  },
  {
    keyword: 'not',
    schemaPath: /\/properties\/(startTimeUnixNano|endTimeUnixNano|timeUnixNano)\/not$/,
    reason: 'missing-member',
  },
  // BR-SC-03: identifiers are U1's TraceIdentifier and SpanIdentifier (an error inside either, reached
  // by `$ref` into the shared components, is malformed), non-zero, and `parentSpanId` within 16.
  {
    keyword: 'not',
    schemaPath: /\/properties\/(traceId|spanId|parentSpanId)\/not$/,
    reason: 'identifier-zero',
  },
  {
    keyword: 'maxLength',
    schemaPath: /\/properties\/parentSpanId\/maxLength$/,
    reason: 'identifier-malformed',
  },
  {
    keyword: 'minLength',
    schemaPath: /components\.openapi\.yaml#\/\$defs\/(TraceIdentifier|SpanIdentifier)\/minLength$/,
    reason: 'identifier-malformed',
  },
  {
    keyword: 'maxLength',
    schemaPath: /components\.openapi\.yaml#\/\$defs\/(TraceIdentifier|SpanIdentifier)\/maxLength$/,
    reason: 'identifier-malformed',
  },
  {
    keyword: 'pattern',
    schemaPath: /components\.openapi\.yaml#\/\$defs\/(TraceIdentifier|SpanIdentifier)\/pattern$/,
    reason: 'identifier-malformed',
  },
  // BR-SC-19: an encoded integer outside its exact range, or not in plain digits, is not of its
  // type; so is a `kind` outside 1 to 5, a `status.code` outside 0 to 2, and an `AnyValue` with two
  // or more value members (SC-NFR-Q8 A).
  {
    keyword: 'pattern',
    schemaPath: /\$defs\/(Fixed64|Int64|Fixed32|Uint32|Int32)\/oneOf\/[01]\/pattern$/,
    reason: 'type',
  },
  {
    keyword: 'maxLength',
    schemaPath: /\$defs\/(Fixed64|Int64|Fixed32|Uint32|Int32)\/oneOf\/[01]\/maxLength$/,
    reason: 'type',
  },
  {
    keyword: 'minimum',
    schemaPath: /\$defs\/(Fixed64|Int64|Fixed32|Uint32|Int32)\/oneOf\/[01]\/minimum$/,
    reason: 'type',
  },
  {
    keyword: 'maximum',
    schemaPath: /\$defs\/(Fixed64|Int64|Fixed32|Uint32|Int32)\/oneOf\/[01]\/maximum$/,
    reason: 'type',
  },
  {
    keyword: 'minimum',
    schemaPath: /\/properties\/(kind|code)\/minimum$/,
    reason: 'type',
  },
  {
    keyword: 'maximum',
    schemaPath: /\/properties\/(kind|code)\/maximum$/,
    reason: 'type',
  },
  {
    keyword: 'false schema',
    schemaPath: /\/dependentSchemas\/[A-Za-z]+\/properties\/[A-Za-z]+\/false schema$/,
    reason: 'type',
  },
  // CG-SC-A11 B: a `doubleValue` string other than the three special values fails both `Double`
  // branches; the number branch's `type` error is mapped above, and the `enum` branch's here.
  { keyword: 'enum', schemaPath: /\$defs\/Double\/oneOf\/1\/enum$/, reason: 'type' },
  // BR-SC-02: a recognised kind (its `if` matched) without an attribute it requires (its `then`'s
  // `contains` found no entry with the key).
  {
    keyword: 'contains',
    schemaPath: /\/properties\/attributes\/allOf\/[0-9]+\/then\/contains$/,
    params: (p) => p.minContains === 1 && p.maxContains === undefined,
    reason: 'required-attribute-missing',
  },
  // BR-SC-08: an event name in the reserved prefix that is not one of the three (only an event's name
  // has this `anyOf`); the failed `enum` branch is explained by the `not`.
  {
    keyword: 'not',
    schemaPath: /\/properties\/name\/anyOf\/0\/not$/,
    reason: 'reserved-event-name',
  },
  { keyword: 'enum', schemaPath: /\/properties\/name\/anyOf\/1\/enum$/, reason: 'drop' },
  // BR-SC-10, 11: a reserved attribute key, on a span, an event, a link, the resource or the scope
  // (all use `KeyValue`; only its `key` has a `not`).
  { keyword: 'not', schemaPath: /\/properties\/key\/not$/, reason: 'reserved-attribute' },
  // BR-SC-11b: a capped key twice on a span. Ajv reports the cap as `contains` with `maxContains`
  // (CG-SC-A5, G1.2); a recognition `then` has no `then` here and no `maxContains`.
  {
    keyword: 'contains',
    schemaPath: /\/properties\/attributes\/allOf\/[0-9]+\/contains$/,
    params: (p) => p.maxContains === 1,
    reason: 'attribute-key-repeated',
  },
  // BR-SC-33: a continuation (Span's `if`: INTERNAL, named `continue …`) needs a parent and carries no
  // attributes and only the three contract-named events; every other span's name is within the span
  // name bound (the `else`).
  {
    keyword: 'minLength',
    schemaPath: /\/then\/properties\/parentSpanId\/minLength$/,
    reason: 'missing-member',
  },
  {
    keyword: 'maxLength',
    schemaPath: /\/then\/properties\/parentSpanId\/maxLength$/,
    reason: 'identifier-malformed',
  },
  {
    keyword: 'maxItems',
    schemaPath: /\/then\/properties\/attributes\/maxItems$/,
    reason: 'continuation-member',
  },
  {
    keyword: 'enum',
    schemaPath: /\/then\/properties\/events\/items\/properties\/name\/enum$/,
    reason: 'continuation-member',
  },
  {
    keyword: 'maxLength',
    schemaPath: /\/else\/properties\/name\/maxLength$/,
    reason: 'member-over-bound',
  },
  // BR-SC-16, 17: the general member bounds (NFR-SC-05), outside a continuation's `then` and `else`
  // (above), and depth 1: no container inside an array or key-value list. The dependentSchemas false
  // schemas (BR-SC-19) never end `/values/items/...`.
  {
    keyword: 'maxLength',
    schemaPath:
      /^(?!.*\/(then|else)\/).*\/properties\/(name|key|stringValue|bytesValue|traceState|message|version|schemaUrl)\/maxLength$/,
    reason: 'member-over-bound',
  },
  {
    keyword: 'maxItems',
    schemaPath: /^(?!.*\/then\/).*\/properties\/(attributes|events|links|values)\/maxItems$/,
    reason: 'member-over-bound',
  },
  {
    keyword: 'false schema',
    schemaPath:
      /\/values\/items\/(properties\/value\/)?properties\/(arrayValue|kvlistValue)\/false schema$/,
    reason: 'member-over-bound',
  },
];

/** The reason an error gives, `drop`, or undefined when the table has no row for it. */
export function reasonOf(error: ErrorObject): Reason | 'drop' | undefined {
  const params = error.params as Record<string, unknown>;
  for (const rule of REASON_TABLE) {
    if (rule.keyword !== error.keyword || !rule.schemaPath.test(error.schemaPath)) continue;
    if (rule.params && !rule.params(params)) continue;
    return rule.reason;
  }
  return undefined;
}

/**
 * A fixture reason as the wire writes it (BR-TD-07; TD-Q2 A): snake case, so `member-over-bound`
 * is `member_over_bound`. The wire's other values, `beyond_bound` and `duplicate`, are ingest's.
 */
export function wireReason(reason: Reason): string {
  return reason.replaceAll('-', '_');
}
