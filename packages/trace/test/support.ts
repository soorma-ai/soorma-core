// SPDX-License-Identifier: FSL-1.1-ALv2
//
// packages/trace's test support: U2's span contract files read from @soorma/contract,
// never from packages/trace's code (review-checks 13), and small builders.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { parse as parseYaml } from 'yaml';

const require = createRequire(import.meta.url);

/** contract/span-contract/v1, as @soorma/contract publishes it. */
export const SPAN_V1 = dirname(require.resolve('@soorma/contract/span-contract/v1/bounds.json'));
export const FIXTURES = join(SPAN_V1, 'fixtures');

export interface Bounds {
  itemBound: number;
  bodyBound: number;
  contentBudget: number;
}
export const BOUNDS = JSON.parse(readFileSync(join(SPAN_V1, 'bounds.json'), 'utf8')) as Bounds;

export interface Fixture {
  /** `valid/{nn}-{what}.json` or `invalid/{reason}--{what}.json`. */
  path: string;
  data: Record<string, unknown>;
}

export function fixtures(kind: 'valid' | 'invalid'): Fixture[] {
  return readdirSync(join(FIXTURES, kind))
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({
      path: `${kind}/${f}`,
      data: JSON.parse(readFileSync(join(FIXTURES, kind, f), 'utf8')) as Record<string, unknown>,
    }));
}

export function fixture(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(FIXTURES, path), 'utf8')) as Record<string, unknown>;
}

/** The item pointers of a request, in submission order (SC §Bounds). */
export function pointersOf(request: unknown): string[] {
  const out: string[] = [];
  const list = (v: unknown, k: string): unknown[] =>
    typeof v === 'object' && v !== null && Array.isArray((v as Record<string, unknown>)[k])
      ? ((v as Record<string, unknown>)[k] as unknown[])
      : [];
  list(request, 'resourceSpans').forEach((rs, i) =>
    list(rs, 'scopeSpans').forEach((ss, j) =>
      list(ss, 'spans').forEach((_s, k) =>
        out.push(`/resourceSpans/${i}/scopeSpans/${j}/spans/${k}`),
      ),
    ),
  );
  return out;
}

export const clone = <T>(v: T): T => structuredClone(v);

/** The one span of a single-item fixture. */
export function spanOf(request: Record<string, unknown>): Record<string, unknown> {
  const rs = (request.resourceSpans as Record<string, unknown>[])[0]!;
  const ss = (rs.scopeSpans as Record<string, unknown>[])[0]!;
  return (ss.spans as Record<string, unknown>[])[0]!;
}

/** A request of one resource and one scope holding `spans`. */
export function requestOf(
  spans: unknown[],
  resource: unknown = { attributes: [] },
): Record<string, unknown> {
  return {
    resourceSpans: [
      { resource, scopeSpans: [{ scope: { name: 'soorma-sdk', version: '0.1.0' }, spans }] },
    ],
  };
}

// ---- The maximum-size item (CG-TD-C6 A; TC-TD-017) ----

type Node = Record<string, unknown>;
const isNode = (v: unknown): v is Node => typeof v === 'object' && v !== null && !Array.isArray(v);
const LOCAL_REF = '#/$defs/';
const COMPONENT_REF = /components\.openapi\.yaml#\/components\/schemas\/([A-Za-z]+)$/;
/** The three group arrays hold one entry each: one item, submitted alone (BR-SC-35). */
const GROUP_ARRAYS = new Set([
  'ExportTraceServiceRequest.resourceSpans',
  'ResourceSpans.scopeSpans',
  'ScopeSpans.spans',
]);
/** A pattern of digits, hex letters and regex syntax only: its strings need no JSON escape. */
const FIXED_FORM = /^[\^$?:()[\]{}|,0-9a-fA-F-]*$/;
/** A character JSON writes as six bytes (`\u0001`), and contains no surrogate. */
const SIX_BYTES = '\u0001';
/** The longest JSON text of a double, and of a boolean (NFR-SC-01). */
const LONGEST_DOUBLE = -1.7976931348623157e308;
/** The longest well-formed string of each fixed-form string definition, by definition name. */
const LONGEST_FIXED: Record<string, string> = {
  TraceIdentifier: '4bf92f3577b34da6a3ce929d0e0e4736',
  SpanIdentifier: '00f067aa0ba902b7',
  Fixed64: '18446744073709551615',
  Int64: '-9223372036854775808',
  Fixed32: '4294967295',
  Uint32: '4294967295',
  Int32: '-2147483648',
};

interface Built {
  /** The value's size as U2's measure counts it. */
  readonly size: number;
  readonly value: unknown;
}

const bytes = (v: unknown): number => Buffer.byteLength(JSON.stringify(v), 'utf8');

/**
 * The maximum-size well-formed item, submitted alone, built from span-item.schema.json and the
 * components document as U2's measureFloor (contract/scripts/checks/span-contract.ts) measures it:
 * at every choice the larger branch, every count and length at its bound, each string of a
 * character JSON escapes to six bytes (fixed-form strings at their longest well-formed value), and
 * each content key's value at exactly Bc, as often as its cap allows. Its size is asserted against
 * U2's number, never this builder's own count.
 */
export function maximumSizeRequest(): Record<string, unknown> {
  const schema = JSON.parse(readFileSync(join(SPAN_V1, 'span-item.schema.json'), 'utf8')) as Node;
  const componentsDoc = parseYaml(
    readFileSync(require.resolve('@soorma/contract/conventions/components.openapi.yaml'), 'utf8'),
  ) as Node;
  const defs = schema.$defs as Node;
  const comps = (componentsDoc.components as Node).schemas as Node;
  const contentValues = new Set(
    ['ContentKeyValueArray', 'ContentKeyValueKvlist'].map((n) =>
      String(((defs[n] as Node).properties as Node & { value: Node }).value.$ref).replace(
        LOCAL_REF,
        '',
      ),
    ),
  );

  const target = (ref: string): [Node, string] => {
    if (ref.startsWith(LOCAL_REF)) {
      const name = ref.slice(LOCAL_REF.length);
      return [defs[name] as Node, name];
    }
    const name = COMPONENT_REF.exec(ref)?.[1];
    if (name === undefined || !isNode(comps[name])) throw new Error(`unresolved ${ref}`);
    return [comps[name], name];
  };
  const withoutRef = (n: Node): Node =>
    Object.fromEntries(Object.entries(n).filter(([k]) => k !== '$ref'));
  // As measureFloor's merge: a reference's target with the keywords beside it; properties merged.
  const merge = (a: unknown, b: unknown): unknown => {
    if (!isNode(a) || !isNode(b)) return b;
    let base: Node = a;
    if (typeof a.$ref === 'string') base = merge(target(a.$ref)[0], withoutRef(a)) as Node;
    const out: Node = { ...base };
    for (const [k, v] of Object.entries(b)) {
      if (k === '$ref' && typeof v === 'string') Object.assign(out, merge(out, target(v)[0]));
      else if (k === 'properties' && isNode(v)) {
        const props: Node = { ...(isNode(out.properties) ? out.properties : {}) };
        for (const [p, pv] of Object.entries(v))
          props[p] = props[p] === undefined ? pv : merge(props[p], pv);
        out.properties = props;
      } else if (k === 'items' && out.items !== undefined) out.items = merge(out.items, v);
      else if ((k === 'maxLength' || k === 'maxItems') && typeof out[k] === 'number')
        out[k] = Math.min(out[k], typeof v === 'number' ? v : Infinity);
      else out[k] = v;
    }
    return out;
  };
  const negation = (cond: unknown): Node =>
    isNode(cond) && Object.keys(cond).length === 1 && typeof cond.minLength === 'number'
      ? { maxLength: cond.minLength - 1 }
      : {};

  /** A content key's value at exactly Bc bytes, of the container its definition names. */
  const contentValue = (name: string): Built => {
    const shape = (pad: string): unknown =>
      name === 'ContentAnyValue1Array'
        ? { arrayValue: { values: [{ stringValue: pad }] } }
        : { kvlistValue: { values: [{ key: 'k', value: { stringValue: pad } }] } };
    const value = shape('x'.repeat(BOUNDS.contentBudget - bytes(shape(''))));
    return { size: BOUNDS.contentBudget, value };
  };

  const larger = (a: Built, b: Built): Built => (b.size > a.size ? b : a);

  /** Each key a cap on a span's attributes allows, and how often (BR-SC-11b; `maxContains`). */
  const caps = new Map<string, number>();
  const spanAttributes = ((defs.Span as Node).properties as Node).attributes as Node;
  for (const entry of spanAttributes.allOf as Node[]) {
    const key = (
      ((entry.contains as Node | undefined)?.properties as Node | undefined)?.key as
        Node | undefined
    )?.const;
    if (typeof key === 'string' && typeof entry.maxContains === 'number')
      caps.set(key, entry.maxContains);
  }

  /** The longest value of the fixed-form definition whose string pattern is `pattern`. */
  const longestFixed = (pattern: string): string | undefined =>
    Object.entries(LONGEST_FIXED).find(([def]) => {
      const d = (defs[def] ?? comps[def]) as Node | undefined;
      const own =
        d?.pattern ?? (Array.isArray(d?.oneOf) ? (d.oneOf[0] as Node).pattern : undefined);
      return own === pattern;
    })?.[1];

  const build = (node: unknown, name: string, at: string): Built => {
    if (!isNode(node)) throw new Error(`no bound at ${at}`);
    if (typeof node.$ref === 'string') {
      const [t, tName] = target(node.$ref);
      if (contentValues.has(tName)) return contentValue(tName);
      return build(merge(t, withoutRef(node)), tName, tName);
    }
    if ('if' in node) {
      const { if: cond, then: yes, else: no, ...base } = node;
      const elseBuilt = build(merge(merge(base, negation(cond)), no ?? {}), name, at);
      return yes === undefined
        ? elseBuilt
        : larger(build(merge(merge(base, cond), yes), name, at), elseBuilt);
    }
    if ('const' in node) return { size: bytes(node.const), value: node.const };
    if (Array.isArray(node.enum)) {
      const value = node.enum.reduce((x: unknown, y: unknown) => (bytes(y) > bytes(x) ? y : x));
      return { size: bytes(value), value };
    }
    switch (node.type) {
      case 'string': {
        const n = node.maxLength as number;
        if (typeof node.pattern === 'string' && FIXED_FORM.test(node.pattern)) {
          const value = longestFixed(node.pattern);
          if (
            value === undefined ||
            value.length !== n ||
            !new RegExp(node.pattern, 'u').test(value)
          )
            throw new Error(`no longest value for ${name} at ${at}`);
          return { size: 2 + n, value };
        }
        return { size: 2 + 6 * n, value: SIX_BYTES.repeat(n) };
      }
      case 'integer': {
        const lo = node.minimum as number;
        const hi = node.maximum as number;
        const value = String(lo).length > String(hi).length ? lo : hi;
        return { size: String(value).length, value };
      }
      case 'number':
        return { size: bytes(LONGEST_DOUBLE), value: LONGEST_DOUBLE };
      case 'boolean':
        return { size: 5, value: false };
      case 'array':
        return buildArray(node, name, at);
      case 'object':
        return buildObject(node, name, at);
    }
    const branches = (Array.isArray(node.oneOf) ? node.oneOf : node.anyOf) as unknown[] | undefined;
    if (!Array.isArray(branches)) throw new Error(`no bound at ${at}`);
    return branches.map((b, i) => build(b, name, `${at}/${i}`)).reduce(larger);
  };

  const buildObject = (node: Node, name: string, at: string): Built => {
    const props = isNode(node.properties) ? node.properties : {};
    const exclusive = new Set(
      isNode(node.dependentSchemas) ? Object.keys(node.dependentSchemas) : [],
    );
    const parts: [string, Built][] = [];
    let best: [string, Built] | undefined;
    for (const [k, v] of Object.entries(props)) {
      if (v === false) continue;
      const b = build(v, name, `${at}.${k}`);
      if (!exclusive.has(k)) parts.push([k, b]);
      else if (!best || b.size + bytes(k) > best[1].size + bytes(best[0])) best = [k, b];
    }
    if (best) parts.push(best);
    const value = Object.fromEntries(parts.map(([k, b]) => [k, b.value]));
    const size =
      2 + parts.reduce((s, [k, b]) => s + bytes(k) + 1 + b.size, 0) + Math.max(parts.length - 1, 0);
    return { size, value };
  };

  const buildArray = (node: Node, name: string, at: string): Built => {
    let m = node.maxItems as number;
    if (GROUP_ARRAYS.has(at)) m = 1;
    if (m === 0) return { size: 2, value: [] };
    // A span's attributes select a content key-value by key (BR-SC-31): each content key counts as
    // often as its cap allows (BR-SC-11b), the largest first; the rest are general attributes.
    const chosen: [Built, number][] = [];
    let general: unknown = node.items;
    while (isNode(general) && 'if' in general) {
      const cond = general.if as Node;
      const keys = ((cond.properties as Node).key as Node).enum as string[];
      for (const key of keys) {
        const b = build(
          merge(general.then, { properties: { key: { const: key } } }),
          name,
          `${at}[${key}]`,
        );
        chosen.push([b, caps.get(key) ?? m]);
      }
      general = general.else;
    }
    chosen.push([build(general, name, `${at}[]`), m]);
    chosen.sort((a, b) => b[0].size - a[0].size);
    const value: unknown[] = [];
    let size = 2 + (m - 1);
    for (const [b, count] of chosen) {
      const take = Math.min(count, m - value.length);
      for (let i = 0; i < take; i += 1) value.push(b.value);
      size += take * b.size;
    }
    return { size, value };
  };

  return build({ $ref: schema.$ref }, 'ExportTraceServiceRequest', 'ExportTraceServiceRequest')
    .value as Record<string, unknown>;
}
