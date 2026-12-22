// SPDX-License-Identifier: Apache-2.0
//
// Span contract v1's own check (BR-SC-29), run by check:contract.
//
// The fixture judge (bullet 2; CG-SC-A5 A): every valid fixture validates, and every invalid fixture
// fails for the reason its file name states. A fixture is a whole trace export request. The judge
// validates it once with every error (allErrors), maps each error to the items it rejects by its
// instancePath, and to a reason by the reason table below, keyed by the failing keyword and its
// schemaPath. An error on a resource or a scope rejects every item under it (BR-SC-11). An invalid
// fixture passes only when every item in it is rejected, and each item's set of reasons is exactly
// the file's reason. An error the table does not map, or that belongs to no item, is a finding, so
// the judge fails closed. No expected outcome is stored in a fixture.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ErrorObject, ValidateFunction } from 'ajv';
import {
  contractRoot,
  documentAt,
  isObject,
  listFiles,
  loadContract,
  type Finding,
} from './model.ts';
import { fixtureFindings, resolveBaseline } from './diff.ts';
import { createValidator } from '../validator.ts';

export const SPAN_SCHEMA_ID = 'https://soorma.ai/contract/span-contract/v1/span-item.schema.json';

/** The per-item fixtures, relative to contract/. */
export const SPAN_FIXTURES = 'span-contract/v1/fixtures';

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

/** The pointer of every item (span) in a request, in submission order. */
export function itemPointers(request: unknown): string[] {
  const out: string[] = [];
  const list = (value: unknown, key: string): unknown[] =>
    isObject(value) && Array.isArray(value[key]) ? value[key] : [];
  list(request, 'resourceSpans').forEach((rs, i) => {
    list(rs, 'scopeSpans').forEach((ss, j) => {
      list(ss, 'spans').forEach((_span, k) => {
        out.push(`/resourceSpans/${i}/scopeSpans/${j}/spans/${k}`);
      });
    });
  });
  return out;
}

const under = (pointer: string, prefix: string): boolean =>
  pointer === prefix || pointer.startsWith(`${prefix}/`);

/** The items an error at `instancePath` rejects: its item, or every item under its scope or resource. */
function itemsOf(instancePath: string, items: string[]): string[] {
  const own = items.filter((item) => under(instancePath, item));
  if (own.length > 0) return own;
  const scope = /^\/resourceSpans\/\d+\/scopeSpans\/\d+(?=\/|$)/.exec(instancePath)?.[0];
  if (scope) return items.filter((item) => under(item, scope));
  const resource = /^\/resourceSpans\/\d+(?=\/|$)/.exec(instancePath)?.[0];
  if (resource) return items.filter((item) => under(item, resource));
  return [];
}

/** NFR-SC-08: the content budget Bc, in bytes, per content key on a span; `bounds.json` publishes it. */
export const CONTENT_BUDGET = 98_304;

/** The nine content keys (BR-SC-05; NFR-SC-08), read from the schema's two content key-values. */
export function contentKeysOf(schema: unknown): string[] {
  const defs = isObject(schema) && isObject(schema.$defs) ? schema.$defs : {};
  return ['ContentKeyValueArray', 'ContentKeyValueKvlist'].flatMap((name) => {
    const def = defs[name];
    const key =
      isObject(def) && isObject(def.properties) && isObject(def.properties.key)
        ? def.properties.key
        : {};
    return Array.isArray(key.enum)
      ? key.enum.filter((k): k is string => typeof k === 'string')
      : [];
  });
}

/**
 * NFR-SC-13: a content value's size, the UTF-8 length of its JSON. It equals the RFC 8785 length
 * wherever that form exists (NFR-SC-01; `nfr-requirements.md` §4).
 */
export const contentBytes = (value: unknown): number =>
  Buffer.byteLength(JSON.stringify(value) ?? '', 'utf8');

const at = (data: unknown, pointer: string): unknown =>
  pointer
    .split('/')
    .slice(1)
    .reduce<unknown>(
      (node, part) =>
        Array.isArray(node) ? node[Number(part)] : isObject(node) ? node[part] : undefined,
      data,
    );

/** The items whose span carries a content key with a value over `budget` bytes (BR-SC-17; NFR-SC-08). */
export function overBudget(
  request: unknown,
  keys: readonly string[],
  budget: number = CONTENT_BUDGET,
): string[] {
  return itemPointers(request).filter((item) => {
    const span = at(request, item);
    const attributes = isObject(span) && Array.isArray(span.attributes) ? span.attributes : [];
    return attributes.some(
      (a) =>
        isObject(a) &&
        typeof a.key === 'string' &&
        keys.includes(a.key) &&
        contentBytes(a.value) > budget,
    );
  });
}

export interface SpanFixture {
  /** `valid/{nn}-{what}.json` or `invalid/{reason}--{what}.json`, relative to SPAN_FIXTURES. */
  path: string;
  data: unknown;
}

const describeError = (e: ErrorObject): string =>
  `${e.keyword} at ${e.instancePath || '/'} (${e.schemaPath})`;

/** Judges one fixture: no finding means it is judged as its file name says. */
export function judgeFixture(fixture: SpanFixture, validate: ValidateFunction): Finding[] {
  const location = `${SPAN_FIXTURES}/${fixture.path}`;
  const finding = (message: string): Finding => ({ check: 'span-fixture', location, message });
  const valid = validate(fixture.data);
  const errors = valid ? [] : (validate.errors ?? []);
  // After the schema, the budget (NFR-SC-13): an item Ajv accepts is over it if a content value is.
  const overBc = overBudget(fixture.data, contentKeysOf(validate.schema));

  const validName = /^valid\/[0-9]{2}-[a-z0-9-]+\.json$/.exec(fixture.path);
  if (validName) {
    if (errors.length > 0) {
      return [finding(`valid fixture fails: ${errors.map(describeError).join('; ')}`)];
    }
    return overBc.map((item) =>
      finding(`valid fixture fails: item ${item} is over the content budget`),
    );
  }

  const invalidName = /^invalid\/([a-z0-9-]+?)--[a-z0-9-]+\.json$/.exec(fixture.path);
  if (!invalidName) {
    return [finding('not named valid/{nn}-{what}.json or invalid/{reason}--{what}.json')];
  }
  const expected = invalidName[1] as Reason;
  if (!REASONS.includes(expected)) return [finding(`${expected} is not a fixture reason`)];

  const items = itemPointers(fixture.data);
  if (items.length === 0) return [finding('invalid fixture has no item')];
  const findings: Finding[] = [];
  const reasons = new Map<string, Set<Reason>>(items.map((item) => [item, new Set<Reason>()]));
  for (const error of errors) {
    const reason = reasonOf(error);
    if (reason === undefined) {
      findings.push(finding(`no reason-table row for ${describeError(error)}`));
      continue;
    }
    if (reason === 'drop') continue;
    const rejected = itemsOf(error.instancePath, items);
    if (rejected.length === 0) findings.push(finding(`${describeError(error)} belongs to no item`));
    for (const item of rejected) reasons.get(item)?.add(reason);
  }
  for (const [item, got] of reasons) {
    if (got.size === 0 && overBc.includes(item)) got.add('member-over-bound');
    if (got.size === 0) {
      findings.push(finding(`item ${item} is not rejected`));
    } else if (got.size !== 1 || !got.has(expected)) {
      findings.push(
        finding(`item ${item} is rejected for ${[...got].sort().join(', ')}, not ${expected}`),
      );
    }
  }
  return findings;
}

/** Reads every per-item fixture under SPAN_FIXTURES. */
export function loadSpanFixtures(root: string = contractRoot): SpanFixture[] {
  const dir = join(root, SPAN_FIXTURES);
  return listFiles(dir)
    .filter((p) => p.startsWith('valid/') || p.startsWith('invalid/'))
    .map((path) => ({ path, data: JSON.parse(readFileSync(join(dir, path), 'utf8')) as unknown }));
}

/**
 * U2's one entry point in `check:contract` (CG-SC-A2 A, CG-SC-A16 C): the fixture judge over every
 * per-item fixture on disk, the publication check (NFR-SC-11), the floor check (NFR-SC-12), the
 * sampling vectors check (BR-SC-21), the submission-order check (BR-SC-18, 29) and the freeze
 * (BR-SC-29).
 */
export function spanContractFindings(root: string = contractRoot): Finding[] {
  const validate = createValidator().ajv.getSchema(SPAN_SCHEMA_ID);
  const fixtures: Finding[] = validate
    ? loadSpanFixtures(root).flatMap((f) => judgeFixture(f, validate))
    : [
        {
          check: 'span-fixture',
          location: 'span-contract/v1/span-item.schema.json',
          message: 'no compiled schema',
        },
      ];
  return [
    ...fixtures,
    ...publicationFindingsOnDisk(root),
    ...floorFindingsOnDisk(root),
    ...vectorFindingsOnDisk(root),
    ...orderFindingsOnDisk(root),
    ...spanFreezeFindingsOnDisk(root),
  ];
}

/** The schema and the published bounds, relative to the contract root. */
export const SPAN_SCHEMA_FILE = 'span-contract/v1/span-item.schema.json';
export const SPAN_BOUNDS_FILE = 'span-contract/v1/bounds.json';

/**
 * BR-SC-33 (CG-SC-A8 D): a continuation carries no attributes. Its `maxItems` 0 is that rule, not a
 * bound: it has no `bounds.json` entry, and the floor check ignores it.
 */
export const CONTINUATION_RULE = '/$defs/Span/then/properties/attributes/maxItems';

/** Every `maxLength` and `maxItems` in `schema`, by JSON pointer to the keyword. */
export function schemaBounds(schema: unknown): Map<string, number> {
  const out = new Map<string, number>();
  const walk = (node: unknown, pointer: string): void => {
    if (Array.isArray(node)) {
      node.forEach((child, i) => walk(child, `${pointer}/${i}`));
      return;
    }
    if (!isObject(node)) return;
    for (const [key, child] of Object.entries(node)) {
      if (key === 'enum' || key === 'const') continue;
      const at = `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
      if ((key === 'maxLength' || key === 'maxItems') && typeof child === 'number') {
        out.set(at, child);
      } else {
        walk(child, at);
      }
    }
  };
  walk(schema, '');
  out.delete(CONTINUATION_RULE);
  return out;
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * NFR-SC-11: every `maxLength` and `maxItems` in the schema equals its `bounds.json` entry, every entry
 * is a schema bound, and the published content budget is the one the judge applies. Fails closed.
 */
export function publicationFindings(schemaText: string, boundsText: string | undefined): Finding[] {
  const finding = (message: string): Finding => ({
    check: 'span-bounds',
    location: SPAN_BOUNDS_FILE,
    message,
  });
  const schema = parse(schemaText);
  if (schema === undefined) return [finding('span-item.schema.json is not JSON')];
  if (boundsText === undefined) return [finding('bounds.json is missing')];
  const bounds = parse(boundsText);
  if (bounds === undefined) return [finding('bounds.json is not JSON')];
  if (!isObject(bounds) || !isObject(bounds.members)) {
    return [finding('bounds.json has no members object')];
  }
  const findings: Finding[] = [];
  const members = bounds.members;
  const inSchema = schemaBounds(schema);
  for (const [pointer, value] of inSchema) {
    const entry = members[pointer];
    if (entry === undefined) {
      findings.push(finding(`${pointer} is ${value} in the schema and has no bounds.json entry`));
    } else if (entry !== value) {
      findings.push(
        finding(`${pointer} is ${value} in the schema and ${JSON.stringify(entry)} in bounds.json`),
      );
    }
  }
  for (const pointer of Object.keys(members)) {
    if (!inSchema.has(pointer)) {
      findings.push(finding(`${pointer} is in bounds.json and not in the schema`));
    }
  }
  if (bounds.contentBudget !== CONTENT_BUDGET) {
    findings.push(
      finding(
        `contentBudget is ${JSON.stringify(bounds.contentBudget)} in bounds.json and ${CONTENT_BUDGET} in the budget judge`,
      ),
    );
  }
  return findings;
}

/** The publication check over the files on disk, both halves; a missing file fails closed. */
export function publicationFindingsOnDisk(root: string = contractRoot): Finding[] {
  const text = (file: string): string | undefined => {
    const path = join(root, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  return [
    ...publicationFindings(text(SPAN_SCHEMA_FILE) ?? '', text(SPAN_BOUNDS_FILE)),
    ...boundsTableFindings(text(SPAN_CONTRACT_TEXT), text(SPAN_BOUNDS_FILE)),
  ];
}

/** The normative text of span contract v1, relative to the contract root. */
export const SPAN_CONTRACT_TEXT = 'span-contract/v1/span-contract.md';

/** A row of the §Bounds table: the bound in words, where it is (a code span), the value. */
const TABLE_ROW = /^\|[^|\n]*\|\s*`([^`]+)`\s*\|\s*([^|]*?)\s*\|\s*$/;

/**
 * NFR-SC-11, the table half (CG-SC-A20 A): `span-contract.md` §Bounds has one row per `bounds.json`
 * value (each numeric top-level value by its name, each member by its pointer), and each row's value
 * equals it. Fails closed: a missing file or a missing section is a finding.
 */
export function boundsTableFindings(
  contractText: string | undefined,
  boundsText: string | undefined,
): Finding[] {
  const finding = (message: string): Finding => ({
    check: 'span-bounds',
    location: SPAN_CONTRACT_TEXT,
    message,
  });
  if (contractText === undefined) return [finding('span-contract.md is missing')];
  if (boundsText === undefined) return [finding('bounds.json is missing')];
  const bounds = parse(boundsText);
  if (!isObject(bounds) || !isObject(bounds.members)) {
    return [finding('bounds.json has no members object')];
  }
  const start = contractText.indexOf('\n## Bounds\n');
  if (start < 0) return [finding('span-contract.md has no ## Bounds section')];
  const end = contractText.indexOf('\n## ', start + 1);
  const rows: [string, string][] = [];
  for (const line of contractText.slice(start, end < 0 ? undefined : end).split('\n')) {
    const m = TABLE_ROW.exec(line);
    if (m) rows.push([m[1] as string, m[2] as string]);
  }
  const values = new Map<string, number>();
  for (const [name, value] of Object.entries(bounds)) {
    if (typeof value === 'number') values.set(name, value);
  }
  for (const [pointer, value] of Object.entries(bounds.members)) {
    if (typeof value === 'number') values.set(pointer, value);
  }
  const findings: Finding[] = [];
  for (const [name] of rows) {
    if (!values.has(name)) {
      findings.push(finding(`\`${name}\` in the §Bounds table is not a bounds.json value`));
    }
  }
  for (const [name, value] of values) {
    const own = rows.filter(([n]) => n === name);
    if (own.length === 0) {
      findings.push(finding(`\`${name}\` has no row in the §Bounds table`));
    } else if (own.length > 1) {
      findings.push(finding(`\`${name}\` has ${own.length} rows in the §Bounds table`));
    } else if (own[0]?.[1] !== String(value)) {
      findings.push(
        finding(
          `\`${name}\` is ${own[0]?.[1] ?? ''} in the §Bounds table and ${value} in bounds.json`,
        ),
      );
    }
  }
  return findings;
}

type Node = Record<string, unknown>;

/** The three group arrays: the floor counts one of each, a single item submitted alone (BR-SC-35). */
export const GROUP_ARRAYS = [
  '/$defs/ExportTraceServiceRequest/properties/resourceSpans',
  '/$defs/ResourceSpans/properties/scopeSpans',
  '/$defs/ScopeSpans/properties/spans',
];

/** NFR-SC-01: a double's longest JSON text, and `false`'s. */
const DOUBLE_TEXT = 24;
const BOOLEAN_TEXT = 5;
/** A pattern drawing only on digits, hex letters and `-`: its strings need no JSON escape (NFR-SC-01). */
const FIXED_FORM = /^[\^$?:()[\]{}|,0-9a-fA-F-]*$/;
const LOCAL_REF = '#/$defs/';
const COMPONENT_REF = /components\.openapi\.yaml#\/components\/schemas\/([A-Za-z]+)$/;

const jsonBytes = (value: unknown): number => Buffer.byteLength(JSON.stringify(value), 'utf8');
/** `node` without its `$ref`, for merging the reference's target with the keywords beside it. */
const withoutRef = (node: Node): Node =>
  Object.fromEntries(Object.entries(node).filter(([k]) => k !== '$ref'));
const numberOr = (value: unknown): number | undefined =>
  typeof value === 'number' ? value : undefined;
const nodeAt = (root: unknown, pointer: string): Node | undefined => {
  const n = at(root, pointer);
  return isObject(n) ? n : undefined;
};

/** The keys each `contains` cap on a span's attributes allows, and how many times (BR-SC-11b). */
function capsOf(defs: Node): Map<string, number> {
  const caps = new Map<string, number>();
  const allOf = at(defs, '/Span/properties/attributes/allOf');
  for (const entry of Array.isArray(allOf) ? allOf : []) {
    const key = at(entry, '/contains/properties/key/const');
    const max = isObject(entry) ? numberOr(entry.maxContains) : undefined;
    if (typeof key === 'string' && max !== undefined) caps.set(key, max);
  }
  return caps;
}

/**
 * NFR-SC-12: the maximum-size single item, from the schema's own `maxLength` and `maxItems` under
 * NFR-SC-01's measure. It honours `if`/`then`/`else`, so a continuation's longer name is never counted
 * on a span that carries attributes (CG-SC-A15 A). Each content key counts Bc, at most as often as its
 * cap allows, in place of the content ceilings. A node it cannot measure is a problem (fails closed).
 */
export function measureFloor(
  schema: unknown,
  components: unknown,
): { floor: number; problems: string[] } {
  const problems: string[] = [];
  const defs: Node = isObject(schema) && isObject(schema.$defs) ? schema.$defs : {};
  const comps: Node = isObject(components) ? components : {};
  const caps = capsOf(defs);
  const contentValues = new Set(
    ['ContentKeyValueArray', 'ContentKeyValueKvlist'].map((name) =>
      String(at(defs, `/${name}/properties/value/$ref`)).replace(LOCAL_REF, ''),
    ),
  );

  const target = (ref: string): [unknown, string] | undefined => {
    if (ref.startsWith(LOCAL_REF)) {
      const name = ref.slice(LOCAL_REF.length);
      return [defs[name], `/$defs/${name}`];
    }
    const name = COMPONENT_REF.exec(ref)?.[1];
    return name === undefined ? undefined : [comps[name], `components:${name}`];
  };

  const merge = (a: unknown, b: unknown): unknown => {
    if (!isObject(a) || !isObject(b)) return b;
    let base: Node = a;
    if (typeof a.$ref === 'string') {
      const t = target(a.$ref);
      const rest = withoutRef(a);
      base = isObject(t?.[0]) ? (merge(t[0], rest) as Node) : rest;
    }
    const out: Node = { ...base };
    for (const [k, v] of Object.entries(b)) {
      if (k === '$ref' && typeof v === 'string') {
        const t = target(v);
        if (isObject(t?.[0])) Object.assign(out, merge(out, t[0]));
      } else if (k === 'properties' && isObject(v)) {
        const props: Node = { ...(isObject(out.properties) ? out.properties : {}) };
        for (const [p, pv] of Object.entries(v)) {
          props[p] = props[p] === undefined ? pv : merge(props[p], pv);
        }
        out.properties = props;
      } else if (k === 'items' && out.items !== undefined) {
        out.items = merge(out.items, v);
      } else if ((k === 'maxLength' || k === 'maxItems') && typeof out[k] === 'number') {
        out[k] = Math.min(out[k], numberOr(v) ?? Infinity);
      } else {
        out[k] = v;
      }
    }
    return out;
  };

  // `if: { minLength: k }` fails only for a string shorter than k.
  const negation = (cond: unknown): Node => {
    if (isObject(cond) && Object.keys(cond).length === 1 && typeof cond.minLength === 'number') {
      return { maxLength: cond.minLength - 1 };
    }
    return {};
  };

  const measure = (node: unknown, pointer: string): number => {
    if (!isObject(node)) {
      problems.push(`no bound at ${pointer}`);
      return 0;
    }
    if (typeof node.$ref === 'string') {
      const t = target(node.$ref);
      if (!t) {
        problems.push(`unresolved ${node.$ref} at ${pointer}`);
        return 0;
      }
      if (contentValues.has(t[1].replace('/$defs/', ''))) return CONTENT_BUDGET;
      return measure(merge(t[0], withoutRef(node)), t[1]);
    }
    if ('if' in node) {
      const { if: cond, then: yes, else: no, ...base } = node;
      const thenNode = yes === undefined ? undefined : merge(merge(base, cond), yes);
      const elseNode = merge(merge(base, negation(cond)), no ?? {});
      return Math.max(
        thenNode === undefined ? 0 : measure(thenNode, pointer),
        measure(elseNode, pointer),
      );
    }
    if ('const' in node) return jsonBytes(node.const);
    if (Array.isArray(node.enum)) return Math.max(...node.enum.map(jsonBytes));
    const type = node.type;
    if (type === 'string') {
      const n = numberOr(node.maxLength);
      if (n === undefined) {
        problems.push(`no bound at ${pointer}`);
        return 0;
      }
      const fixed = typeof node.pattern === 'string' && FIXED_FORM.test(node.pattern);
      return 2 + (fixed ? n : 6 * n);
    }
    if (type === 'integer') {
      const lo = numberOr(node.minimum);
      const hi = numberOr(node.maximum);
      if (lo === undefined || hi === undefined) {
        problems.push(`no bound at ${pointer}`);
        return 0;
      }
      return Math.max(String(lo).length, String(hi).length);
    }
    if (type === 'number') return DOUBLE_TEXT;
    if (type === 'boolean') return BOOLEAN_TEXT;
    if (type === 'array') return measureArray(node, pointer);
    if (type === 'object') return measureObject(node, pointer);
    const branches = Array.isArray(node.oneOf) ? node.oneOf : node.anyOf;
    if (Array.isArray(branches)) {
      return Math.max(...branches.map((b, i) => measure(b, `${pointer}/oneOf/${i}`)));
    }
    problems.push(`no bound at ${pointer}`);
    return 0;
  };

  const measureObject = (node: Node, pointer: string): number => {
    const props = isObject(node.properties) ? node.properties : {};
    const exclusive = new Set(
      isObject(node.dependentSchemas) ? Object.keys(node.dependentSchemas) : [],
    );
    const sizes: number[] = [];
    let largestExclusive = -1;
    for (const [k, v] of Object.entries(props)) {
      if (v === false) continue;
      const size = jsonBytes(k) + 1 + measure(v, `${pointer}/properties/${k}`);
      if (exclusive.has(k)) largestExclusive = Math.max(largestExclusive, size);
      else sizes.push(size);
    }
    if (largestExclusive >= 0) sizes.push(largestExclusive);
    return 2 + sizes.reduce((a, b) => a + b, 0) + Math.max(sizes.length - 1, 0);
  };

  const measureArray = (node: Node, pointer: string): number => {
    let m = numberOr(node.maxItems);
    if (m === undefined) {
      problems.push(`no bound at ${pointer}`);
      return 0;
    }
    if (GROUP_ARRAYS.includes(pointer)) m = 1;
    if (m === 0) return 2;
    const items = node.items;
    // A span's attributes select a content key-value by key (BR-SC-31): each content key counts as often
    // as its cap allows, the largest first, and the rest of the count are general attributes.
    const chosen: [number, number][] = [];
    let general: unknown = items;
    while (isObject(general) && 'if' in general) {
      const keys = at(general, '/if/properties/key/enum');
      const then = general.then;
      for (const key of Array.isArray(keys) ? (keys as unknown[]) : []) {
        const size = measure(
          merge(then, { properties: { key: { const: key } } }),
          `${pointer}/items/${String(key)}`,
        );
        chosen.push([size, caps.get(String(key)) ?? m]);
      }
      general = general.else;
    }
    chosen.push([measure(general, `${pointer}/items`), m]);
    chosen.sort((a, b) => b[0] - a[0]);
    let left = m;
    let total = 0;
    for (const [size, count] of chosen) {
      const take = Math.min(count, left);
      total += take * size;
      left -= take;
    }
    return 2 + total + (m - 1);
  };

  const root = isObject(schema) ? schema : {};
  const floor = measure(root.$ref === undefined ? root : { $ref: root.$ref }, '');
  return { floor, problems };
}

/** The operation values a recognised kind is named by (BR-SC-02): the recognition `if`s' values. */
function operationsOf(defs: Node): string[] {
  const allOf = at(defs, '/Span/properties/attributes/allOf');
  return (Array.isArray(allOf) ? allOf : []).flatMap((entry) => {
    const v = at(entry, '/if/contains/properties/value/properties/stringValue');
    if (!isObject(v)) return [];
    const values = Array.isArray(v.enum) ? v.enum : [v.const];
    return values.filter((x): x is string => typeof x === 'string');
  });
}

/** Every attribute key the span's `allOf` names by `const`, at any depth. */
function namedKeysOf(defs: Node): Set<string> {
  const keys = new Set<string>();
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (isObject(node)) {
      const key = at(node, '/properties/key/const');
      if (typeof key === 'string') keys.add(key);
      Object.values(node).forEach(walk);
    }
  };
  walk(at(defs, '/Span/properties/attributes/allOf'));
  return keys;
}

/**
 * NFR-SC-12: the floor check. The maximum-size item fits the body bound; each group array admits the
 * body bound ÷ 2 items; the continuation name bound is the span name bound + 9; the span name bound
 * admits the longest operation, a space and S; one of each fits; and no content ceiling binds before
 * the budget. Fails closed.
 */
export function floorFindings(
  schemaText: string,
  boundsText: string | undefined,
  components: unknown,
): Finding[] {
  const finding = (message: string): Finding => ({
    check: 'span-floor',
    location: SPAN_SCHEMA_FILE,
    message,
  });
  const schema = parse(schemaText);
  if (schema === undefined) return [finding('span-item.schema.json is not JSON')];
  if (boundsText === undefined) return [finding('bounds.json is missing')];
  const bounds = parse(boundsText);
  if (bounds === undefined) return [finding('bounds.json is not JSON')];
  const body = isObject(bounds) ? numberOr(bounds.bodyBound) : undefined;
  if (body === undefined) return [finding('bounds.json has no bodyBound')];

  const defs: Node = isObject(schema) && isObject(schema.$defs) ? schema.$defs : {};
  const { floor, problems } = measureFloor(schema, components);
  const findings = problems.map(finding);
  if (floor > body) {
    findings.push(finding(`the maximum-size item is ${floor} bytes, over the body bound ${body}`));
  }
  for (const pointer of GROUP_ARRAYS) {
    const m = numberOr(nodeAt(schema, pointer)?.maxItems);
    if (m === undefined || m < body / 2) {
      findings.push(
        finding(`${pointer}/maxItems is ${String(m)}, below the body bound ÷ 2 (${body / 2})`),
      );
    }
  }
  const spanName = numberOr(at(defs, '/Span/else/properties/name/maxLength'));
  const continuationName = numberOr(at(defs, '/Span/if/properties/name/maxLength'));
  if (spanName === undefined || continuationName !== spanName + 9) {
    findings.push(
      finding(
        `the continuation name bound ${String(continuationName)} is not the span name bound ${String(spanName)} + 9`,
      ),
    );
  }
  const s = numberOr(at(defs, '/AnyValue/properties/stringValue/maxLength')) ?? 0;
  const longestOperation = Math.max(0, ...operationsOf(defs).map((o) => o.length));
  if (spanName !== undefined && spanName < longestOperation + 1 + s) {
    findings.push(
      finding(
        `the span name bound ${spanName} is below the longest operation ${longestOperation} + 1 + S ${s}`,
      ),
    );
  }
  const named = new Set([...namedKeysOf(defs), ...contentKeysOf(schema)]);
  const attributes = numberOr(at(defs, '/Span/properties/attributes/maxItems')) ?? 0;
  if (attributes < named.size) {
    findings.push(
      finding(`span attributes ${attributes} is below the ${named.size} keys the contract names`),
    );
  }
  const reserved = at(defs, '/SpanEvent/properties/name/anyOf/1/enum');
  const events = Array.isArray(reserved) ? reserved.filter((e) => typeof e === 'string') : [];
  const eventCount = numberOr(at(defs, '/Span/properties/events/maxItems')) ?? 0;
  if (eventCount < events.length) {
    findings.push(
      finding(`span events ${eventCount} is below the ${events.length} reserved events`),
    );
  }
  const keyBound = numberOr(at(defs, '/KeyValue/properties/key/maxLength'));
  const longestKey = Math.max(0, ...[...named].map((k) => k.length));
  if (keyBound !== undefined && keyBound < longestKey) {
    findings.push(
      finding(`the attribute key bound ${keyBound} is below the longest named key ${longestKey}`),
    );
  }
  const eventName = numberOr(at(defs, '/SpanEvent/properties/name/maxLength')) ?? 0;
  const longestEvent = Math.max(0, ...events.map((e) => e.length));
  if (eventName < longestEvent) {
    findings.push(
      finding(
        `the event name bound ${eventName} is below the longest reserved event name ${longestEvent}`,
      ),
    );
  }
  for (const [name, def] of Object.entries(defs)) {
    if (!name.startsWith('Content') || name.startsWith('ContentKeyValue')) continue;
    for (const [pointer, value] of schemaBounds(def)) {
      const full = `/$defs/${name}${pointer}`;
      // A string over its ceiling is 3 bytes over it at least; m + 1 entries are 3m + 4 at least.
      const binds = pointer.endsWith('/maxLength')
        ? value + 3 <= CONTENT_BUDGET
        : 3 * value + 4 <= CONTENT_BUDGET;
      if (binds) {
        findings.push(
          finding(`${full} ${value} binds before the content budget ${CONTENT_BUDGET}`),
        );
      }
    }
  }
  return findings;
}

/** The floor check over the files on disk; a missing or unreadable file fails closed. */
export function floorFindingsOnDisk(root: string = contractRoot): Finding[] {
  const text = (file: string): string | undefined => {
    const path = join(root, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  const components = (
    documentAt(loadContract(root), 'conventions/components.openapi.yaml').data as {
      components?: { schemas?: unknown };
    }
  ).components?.schemas;
  return floorFindings(text(SPAN_SCHEMA_FILE) ?? '', text(SPAN_BOUNDS_FILE), components);
}

/** The sampling rule's test vectors (BR-SC-21; SC-FD-A3 A item 7), relative to the contract root. */
export const SAMPLING_VECTORS_FILE = 'span-contract/v1/fixtures/sampling/vectors.json';

/** `SamplingThreshold`, the syntax of a `th` setting (BR-SC-20; CG-SC-A7 A). */
export const SAMPLING_THRESHOLD = /^[0-9a-f]{1,14}$/;

const TRACE_IDENTIFIER = /^[0-9a-f]{32}$/;

/**
 * BR-SC-20: keep the trace iff R >= T, R the unsigned integer of the trace identifier's last 14 hex
 * characters (its 56 least significant bits), T the `th` setting right-padded with `0` to 14 hex
 * digits. Integers only; an `rv` in the trace state plays no part.
 */
export function samplingKeeps(traceId: string, th: string): boolean {
  const r = BigInt(`0x${traceId.slice(-14)}`);
  const t = BigInt(`0x${th.padEnd(14, '0')}`);
  return r >= t;
}

/**
 * BR-SC-21: every vector is well-formed, and its decision is the rule's. Fails closed: a missing or
 * unreadable file, or one with no vectors, is a finding.
 */
export function vectorFindings(text: string | undefined): Finding[] {
  const finding = (message: string): Finding => ({
    check: 'span-sampling',
    location: SAMPLING_VECTORS_FILE,
    message,
  });
  if (text === undefined) return [finding('vectors.json is missing')];
  const data = parse(text);
  if (data === undefined) return [finding('vectors.json is not JSON')];
  if (!isObject(data) || !Array.isArray(data.vectors) || data.vectors.length === 0) {
    return [finding('vectors.json has no vectors array')];
  }
  const findings: Finding[] = [];
  data.vectors.forEach((vector: unknown, i) => {
    const v = isObject(vector) ? vector : {};
    const id = typeof v.id === 'string' ? v.id : `vectors[${i}]`;
    const { traceId, th, decision } = v;
    const before = findings.length;
    if (typeof traceId !== 'string' || !TRACE_IDENTIFIER.test(traceId) || /^0+$/.test(traceId)) {
      findings.push(
        finding(
          `${id}: traceId ${JSON.stringify(traceId)} is not a well-formed non-zero trace identifier`,
        ),
      );
    }
    if (typeof th !== 'string' || !SAMPLING_THRESHOLD.test(th)) {
      findings.push(
        finding(`${id}: th ${JSON.stringify(th)} is not a SamplingThreshold (^[0-9a-f]{1,14}$)`),
      );
    }
    if (decision !== 'keep' && decision !== 'drop') {
      findings.push(finding(`${id}: decision ${JSON.stringify(decision)} is not keep or drop`));
    }
    if (findings.length > before) return;
    const rule = samplingKeeps(traceId as string, th as string) ? 'keep' : 'drop';
    if (decision !== rule) {
      findings.push(
        finding(`${id}: the decision is ${decision as string}, and the rule gives ${rule}`),
      );
    }
  });
  return findings;
}

/** The vectors check over the file on disk; a missing file fails closed. */
export function vectorFindingsOnDisk(root: string = contractRoot): Finding[] {
  const path = join(root, SAMPLING_VECTORS_FILE);
  return vectorFindings(existsSync(path) ? readFileSync(path, 'utf8') : undefined);
}

/** The submission-order fixtures (BR-SC-18; SC-FD-A17 A), relative to the contract root. */
export const SUBMISSION_ORDER_FIXTURES = 'span-contract/v1/fixtures/submission-order';

/** Reads every submission-order fixture: `{ description, request, itemPointers }`. */
export function loadOrderFixtures(root: string = contractRoot): SpanFixture[] {
  const dir = join(root, SUBMISSION_ORDER_FIXTURES);
  if (!existsSync(dir)) return [];
  return listFiles(dir).map((path) => ({
    path,
    data: parse(readFileSync(join(dir, path), 'utf8')),
  }));
}

/**
 * BR-SC-29 (SC-FD-A17 A): each order fixture's list equals the depth-first walk of its request's
 * `spans` entries (`itemPointers`, the walk the judge also uses). Fails closed: no fixture, or a
 * fixture with no request or no list, is a finding.
 */
export function orderFindings(fixtures: readonly SpanFixture[]): Finding[] {
  if (fixtures.length === 0) {
    return [
      {
        check: 'span-order',
        location: SUBMISSION_ORDER_FIXTURES,
        message: 'no submission-order fixture',
      },
    ];
  }
  return fixtures.flatMap(({ path, data }): Finding[] => {
    const finding = (message: string): Finding => ({
      check: 'span-order',
      location: `${SUBMISSION_ORDER_FIXTURES}/${path}`,
      message,
    });
    if (!isObject(data) || !isObject(data.request)) return [finding('no request object')];
    const listed = data.itemPointers;
    if (!Array.isArray(listed)) return [finding('no itemPointers array')];
    const walk = itemPointers(data.request);
    if (listed.length !== walk.length) {
      return [
        finding(
          `the list holds ${listed.length} pointers, and the depth-first walk gives ${walk.length}`,
        ),
      ];
    }
    const at = walk.findIndex((pointer, i) => listed[i] !== pointer);
    return at < 0
      ? []
      : [
          finding(
            `pointer ${at} is ${JSON.stringify(listed[at])}, and the depth-first walk gives ${walk[at]}`,
          ),
        ];
  });
}

/** The order check over the fixtures on disk. */
export const orderFindingsOnDisk = (root: string = contractRoot): Finding[] =>
  orderFindings(loadOrderFixtures(root));

/** A span contract version's folder, relative to the contract root. */
const SPAN_VERSION = /^span-contract\/(v[0-9]+)\//;

/** What the freeze holds in a released version: `structure.json` and every fixture (BR-SC-29). */
const FROZEN = /^span-contract\/v[0-9]+\/(structure\.json|fixtures\/.+)$/;

/** Where the freeze reads its baseline: the contract tags, and the span files at a tag. */
export interface SpanBaselineSource {
  allTags: readonly string[];
  reachable: readonly string[];
  /** The files under `span-contract/` at `tag`, by path relative to the contract root. */
  filesAt: (tag: string) => ReadonlyMap<string, Buffer>;
}

const versionOf = (path: string): string | undefined => SPAN_VERSION.exec(path)?.[1];

/**
 * BR-SC-29: in every span contract version released at the baseline (the highest reachable
 * `contract-v*` tag, U1's `resolveBaseline`), `structure.json` and the fixtures (per-item, sampling
 * and submission-order) are frozen: an edit, an addition or a removal is a finding (U1's
 * `fixtureFindings`). The schema, `bounds.json` and the text are not frozen. No baseline fails closed
 * (SECURITY-15). A malformed tag is U1's diff finding, not repeated here.
 */
export function spanFreezeFindings(
  source: SpanBaselineSource,
  current: ReadonlyMap<string, Buffer>,
): Finding[] {
  const { baseline } = resolveBaseline(source.allTags, source.reachable);
  if (baseline === undefined) {
    return [
      {
        check: 'span-freeze',
        location: 'contract-v*',
        message:
          'no contract-v* tag is reachable from HEAD, so the span freeze has no baseline; it fails closed and never skips',
      },
    ];
  }
  const was = source.filesAt(baseline);
  const released = new Set<string>();
  for (const path of was.keys()) {
    const version = versionOf(path);
    if (version !== undefined) released.add(version);
  }
  const frozen = (files: ReadonlyMap<string, Buffer>): Map<string, Buffer> =>
    new Map(
      [...files].filter(([path]) => FROZEN.test(path) && released.has(versionOf(path) ?? '')),
    );
  return fixtureFindings(frozen(was), frozen(current)).map((f) => ({ ...f, check: 'span-freeze' }));
}

/** The freeze's own git helper: local reads only (tags, a tree, a blob); never a network call. */
function gitOut(root: string, args: string[]): Buffer {
  return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
}

const gitList = (root: string, args: string[]): string[] =>
  gitOut(root, args)
    .toString('utf8')
    .split('\n')
    .filter((line) => line !== '');

/** The freeze over the working tree, against the baseline in the local repository. */
export function spanFreezeFindingsOnDisk(root: string = contractRoot): Finding[] {
  const source: SpanBaselineSource = {
    allTags: gitList(root, ['tag', '--list', 'contract-v*']),
    reachable: gitList(root, ['tag', '--merged', 'HEAD', '--list', 'contract-v*']),
    filesAt: (tag) =>
      new Map(
        gitList(root, ['ls-tree', '-r', '--name-only', tag, '--', 'span-contract']).map((path) => [
          path,
          gitOut(root, ['show', `${tag}:./${path}`]),
        ]),
      ),
  };
  const current = new Map<string, Buffer>();
  const dir = join(root, 'span-contract');
  if (existsSync(dir)) {
    for (const path of listFiles(dir)) {
      current.set(`span-contract/${path}`, readFileSync(join(dir, path)));
    }
  }
  return spanFreezeFindings(source, current);
}
