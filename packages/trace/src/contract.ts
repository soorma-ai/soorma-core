// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Span contract v1 as packages/trace reads it: every judgement input is read
// from @soorma/contract at start-up, never restated here (BR-TD-05, 06, 09,
// 15). The span schema is compiled exactly as the contract's own validator
// compiles it (contract/scripts/validator.ts: Ajv 2020, strict, allErrors; the
// components document's schemas as `$defs` under its `$id`), so the shared
// reason table's schema paths hold for ingest as for the fixture judge.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Ajv2020, type ValidateFunction } from 'ajv/dist/2020.js';
import { parse as parseYaml } from 'yaml';

const require = createRequire(import.meta.url);
const BASE = 'https://soorma.ai/contract/';
const COMPONENTS_ID = `${BASE}conventions/components.openapi.yaml`;
const SPAN_SCHEMA_ID = `${BASE}span-contract/v1/span-item.schema.json`;

/** The five surface documents whose operations a platform-call span may name (CG-TD-C2 A). */
const SURFACES = [
  'org-gateway',
  'control-gateway',
  'data-gateway',
  'event-ingest',
  'plane-gateway',
] as const;

/** The fixed names of v1's platform-call list (SC §Platform calls). */
const PLATFORM_CALL_NAMES = ['subscribe', 'acquire credential', 'renew credential'] as const;

/** The highest client contract version whose operations v1 lists (CG-TD-C2 A). */
const LISTED_UNTIL = '0.2.0';

/** Span submission's own operation is never on the list (SC §Platform calls). */
const SUBMISSION_OPERATION = 'submitSpans';

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const readJson = (specifier: string): unknown =>
  JSON.parse(readFileSync(require.resolve(specifier), 'utf8')) as unknown;

const readYaml = (specifier: string): unknown =>
  parseYaml(readFileSync(require.resolve(specifier), 'utf8')) as unknown;

/** As contract/scripts/validator.ts: an OpenAPI document's references pointed at `$defs`. */
function toDefsRefs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(toDefsRefs);
  if (!isObject(value)) return value;
  const out: Json = {};
  for (const [k, v] of Object.entries(value)) {
    out[k] =
      k === '$ref' && typeof v === 'string'
        ? v.replace(/#\/components\/schemas\//, '#/$defs/')
        : toDefsRefs(v);
  }
  return out;
}

/** `a <= b` for dotted numeric versions. */
function atMost(a: string, b: string): boolean {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i += 1) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d < 0;
  }
  return true;
}

/** Every operationId in `doc` whose `x-soorma-since` is at most LISTED_UNTIL. */
function operationIds(doc: unknown): string[] {
  const paths = isObject(doc) && isObject(doc.paths) ? doc.paths : {};
  const out: string[] = [];
  for (const item of Object.values(paths)) {
    if (!isObject(item)) continue;
    for (const op of Object.values(item)) {
      if (!isObject(op) || typeof op.operationId !== 'string') continue;
      const since = op['x-soorma-since'];
      if (typeof since !== 'string') throw new Error(`${op.operationId} has no x-soorma-since`);
      if (atMost(since, LISTED_UNTIL)) out.push(op.operationId);
    }
  }
  return out;
}

export interface Structure {
  readonly span: readonly string[];
  readonly event: readonly string[];
  readonly link: readonly string[];
  /** The attribute keys that are structure. */
  readonly attributeKeys: ReadonlySet<string>;
  readonly reservedPrefix: string;
}

export interface SpanContract {
  readonly structure: Structure;
  /** The compiled ExportTraceServiceRequest validator. */
  readonly validate: ValidateFunction;
  /** A well-formed identifier by U1's components (all zeros aside, checked by the caller). */
  readonly traceIdentifier: ValidateFunction;
  readonly spanIdentifier: ValidateFunction;
  /** The members each `$defs` entry defines (what BR-TD-10 keeps). */
  readonly members: (def: string) => ReadonlySet<string>;
  /** The nine content keys, from the schema's two content key-values (BR-SC-05). */
  readonly contentKeys: ReadonlySet<string>;
  /** A continuation's name (the schema's own pattern on `$defs/Span/if`). */
  readonly continuationName: RegExp;
  /** The attribute recognitions in the schema: (key, value) pairs of each `if` (SC §Kinds). */
  readonly recognitions: readonly { key: string; values: readonly string[] }[];
  /** v1's platform-call list (CG-TD-C2 A). */
  readonly platformCalls: ReadonlySet<string>;
}

function stringsOf(node: unknown): string[] {
  if (!isObject(node)) return [];
  if (typeof node.const === 'string') return [node.const];
  return Array.isArray(node.enum)
    ? node.enum.filter((v): v is string => typeof v === 'string')
    : [];
}

function loadContract(): SpanContract {
  const schema = readJson('@soorma/contract/span-contract/v1/span-item.schema.json') as Json;
  const structureFile = readJson('@soorma/contract/span-contract/v1/structure.json') as Json;
  const components = readYaml('@soorma/contract/conventions/components.openapi.yaml') as Json;

  const ajv = new Ajv2020({ strict: true, allErrors: true });
  ajv.addSchema({
    $id: COMPONENTS_ID,
    $defs: toDefsRefs(isObject(components.components) ? components.components.schemas : {}),
  });
  ajv.addSchema(toDefsRefs(schema) as object);
  const compiled = (id: string): ValidateFunction => {
    const fn = ajv.getSchema(id);
    if (!fn) throw new Error(`no compiled schema for ${id}`);
    return fn;
  };

  const m = isObject(structureFile.members) ? structureFile.members : {};
  const list = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  const structure: Structure = {
    span: list(m.span),
    event: list(m.event),
    link: list(m.link),
    attributeKeys: new Set(list(structureFile.attributeKeys)),
    reservedPrefix: String(structureFile.reservedPrefix),
  };

  const defs = isObject(schema.$defs) ? schema.$defs : {};
  const def = (name: string): Json => {
    const d = defs[name];
    if (!isObject(d)) throw new Error(`span-item.schema.json has no $defs/${name}`);
    return d;
  };
  const memberSets = new Map<string, ReadonlySet<string>>();
  const members = (name: string): ReadonlySet<string> => {
    let set = memberSets.get(name);
    if (!set) {
      const props = def(name).properties;
      set = new Set(isObject(props) ? Object.keys(props) : []);
      memberSets.set(name, set);
    }
    return set;
  };

  const contentKeys = new Set(
    ['ContentKeyValueArray', 'ContentKeyValueKvlist'].flatMap((name) => {
      const props = def(name).properties;
      return stringsOf(isObject(props) ? props.key : undefined);
    }),
  );
  if (contentKeys.size !== 9)
    throw new Error(`expected nine content keys, read ${contentKeys.size}`);

  const span = def('Span');
  const ifName = isObject(span.if) && isObject(span.if.properties) ? span.if.properties.name : {};
  const pattern = isObject(ifName) ? ifName.pattern : undefined;
  if (typeof pattern !== 'string') throw new Error('no continuation name pattern on $defs/Span/if');

  const attrs = isObject(span.properties) ? span.properties.attributes : {};
  const allOf = isObject(attrs) && Array.isArray(attrs.allOf) ? attrs.allOf : [];
  const recognitions = allOf.flatMap((branch) => {
    const contains = isObject(branch) && isObject(branch.if) ? branch.if.contains : undefined;
    const props = isObject(contains) && isObject(contains.properties) ? contains.properties : {};
    const key = stringsOf(props.key)[0];
    const value =
      isObject(props.value) && isObject(props.value.properties)
        ? stringsOf(props.value.properties.stringValue)
        : [];
    return key && value.length > 0 ? [{ key, values: value }] : [];
  });

  const platformCalls = new Set<string>(PLATFORM_CALL_NAMES);
  for (const surface of SURFACES) {
    for (const id of operationIds(readYaml(`@soorma/contract/${surface}.openapi.yaml`))) {
      if (id !== SUBMISSION_OPERATION) platformCalls.add(id);
    }
  }

  return {
    structure,
    validate: compiled(SPAN_SCHEMA_ID),
    traceIdentifier: compiled(`${COMPONENTS_ID}#/$defs/TraceIdentifier`),
    spanIdentifier: compiled(`${COMPONENTS_ID}#/$defs/SpanIdentifier`),
    members,
    contentKeys,
    continuationName: new RegExp(pattern, 'u'),
    recognitions,
    platformCalls,
  };
}

let loaded: SpanContract | undefined;

/** Span contract v1, read and compiled once. */
export function spanContract(): SpanContract {
  loaded ??= loadContract();
  return loaded;
}

/** `subscribe {destination}` is on v1's list: the word, one space, a destination. */
export function isPlatformCallName(contract: SpanContract, name: string): boolean {
  return contract.platformCalls.has(name) || /^subscribe .+$/u.test(name);
}
