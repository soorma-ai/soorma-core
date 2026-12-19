// SPDX-License-Identifier: Apache-2.0
//
// The automated OpenAPI diff (NFR-WC-03; NFR-WC2-01 to 05).
//
// Each `*.openapi.yaml` document is compared with its copy at the baseline: the
// highest `contract-v*` tag reachable from HEAD, ordered by version and then
// `+core.N`. Only `paths`, `components` and `security` are compared; `info`,
// `description`, `summary` and `examples` are text. Each difference is
// classified breaking, compatible or unclassified by NFR-WC2-02's minimal rule
// list, every rule citing its `versioning.md` row. Anything else is unclassified.
//
// Every difference must be recorded in CHANGELOG.md, one line each, under a
// version heading later than the baseline's version:
//   - diff `{document}` `{pointer}`: {compatible | breaking}
// A difference with no line fails; a line whose class disagrees fails; an
// unclassified difference fails until a line classifies it; a line read that
// matches no difference fails. A breaking difference is accepted only under a
// new 0.y version.
//
// Released fixtures are frozen: a file added, removed or edited under
// `fixtures/{tagged version}/` since the baseline fails.
//
// No baseline reachable fails: the diff never skips. It uses `yaml` and git only.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isOpenEnum } from '../generate-types.ts';
import { readChangelog, type Classification } from './compat.ts';
import {
  atPointer,
  contractRoot,
  isObject,
  listFiles,
  loadContract,
  loc,
  type ContractDocument,
  type Finding,
} from './model.ts';
import { resolveRef } from './rules.ts';
import { receivedSide, requestSide } from './sides.ts';

export type DiffClass = Classification | 'unclassified';

export interface Difference {
  /** Path relative to `contract/`. */
  document: string;
  /** JSON Pointer within the document; `/` for the whole document. */
  pointer: string;
  change: 'added' | 'removed' | 'changed';
  class: DiffClass;
  /** The rule that classified it; absent when unclassified. */
  rule?: string;
}

export interface Rule {
  id: string;
  class: Classification;
  /** The NFR-WC2-02 clause, word for word. */
  clause: string;
  /** The `versioning.md` *Change classification* row it derives from (CG-WC-A13). */
  row: string;
}

/** NFR-WC2-02's rules. Each cites its clause and its `versioning.md` row (G3-3). */
export const RULES: readonly Rule[] = Object.freeze([
  {
    id: 'document-added',
    class: 'compatible',
    clause: 'an operation or document added',
    row: 'row 1',
  },
  {
    id: 'operation-added',
    class: 'compatible',
    clause: 'an operation or document added',
    row: 'row 1',
  },
  {
    id: 'optional-member-added',
    class: 'compatible',
    clause: 'an optional member added',
    row: 'row 1',
  },
  {
    id: 'open-enum-widened',
    class: 'compatible',
    clause: 'an open enumeration widened',
    row: 'row 2',
  },
  {
    id: 'request-pattern-removed',
    class: 'compatible',
    clause: 'a request `pattern` or length widened',
    row: 'row 3',
  },
  {
    id: 'request-length-widened',
    class: 'compatible',
    clause: 'a request `pattern` or length widened',
    row: 'row 3',
  },
  {
    id: 'operation-removed',
    class: 'breaking',
    clause: 'an operation, path or method removed',
    row: 'row 4',
  },
  {
    id: 'response-status-removed',
    class: 'breaking',
    clause: 'a response status removed',
    row: 'row 4',
  },
  {
    id: 'response-member-removed',
    class: 'breaking',
    clause: 'a response member removed',
    row: 'row 4',
  },
  {
    id: 'request-member-required',
    class: 'breaking',
    clause: 'a request member added as required or made required',
    row: 'row 4',
  },
  {
    id: 'required-parameter-added',
    class: 'breaking',
    clause: 'a required parameter added',
    row: 'row 4',
  },
  {
    id: 'security-changed',
    class: 'breaking',
    clause: 'a security requirement changed',
    row: 'row 4',
  },
  {
    id: 'closed-enum-narrowed',
    class: 'breaking',
    clause: 'a closed enumeration narrowed',
    row: 'the inverse of row 2',
  },
  {
    id: 'request-pattern-added',
    class: 'breaking',
    clause: 'a request `pattern` or `maxLength` tightened',
    row: 'the inverse of row 3',
  },
  {
    id: 'request-max-length-lowered',
    class: 'breaking',
    clause: 'a request `pattern` or `maxLength` tightened',
    row: 'the inverse of row 3',
  },
]);

/** `versioning.md`'s *Change classification* rows, by their *Change* cell. */
export const VERSIONING_ROWS: readonly string[] = Object.freeze([
  'Add an optional field, a new operation, a new error code, or a new credential kind',
  'Widen a value set',
  'Widen an identifier pattern or length',
  'Add a required field; remove, rename, or re-mean a field; change what a credential binds to',
  "Lower `maxChainDepth`, or change the actor chain's order or minimum length",
]);

export const REPORTED_UNCLASSIFIED = 'reported unclassified';
export const OUTSIDE_THE_DIFF =
  'outside the diff: envelope v1, guarded by the fixture check (G3-5)';

/**
 * Each row: the rules that derive from it, and "reported unclassified" where part
 * of the row is no rule (G3-3). Row 5 is envelope v1's, outside the diff (CG-WC-A13).
 */
export const ROW_MAP: Readonly<Record<number, readonly string[]>> = Object.freeze({
  1: ['document-added', 'operation-added', 'optional-member-added', REPORTED_UNCLASSIFIED],
  2: ['open-enum-widened', 'closed-enum-narrowed', REPORTED_UNCLASSIFIED],
  3: [
    'request-pattern-removed',
    'request-length-widened',
    'request-pattern-added',
    'request-max-length-lowered',
    REPORTED_UNCLASSIFIED,
  ],
  4: [
    'operation-removed',
    'response-status-removed',
    'response-member-removed',
    'request-member-required',
    'required-parameter-added',
    'security-changed',
    REPORTED_UNCLASSIFIED,
  ],
  5: [OUTSIDE_THE_DIFF],
});

const RULE_BY_ID = new Map(RULES.map((r) => [r.id, r]));

/** Which definitions are request-side and which received-side (G3-4: `sides.ts`'s lists). */
export interface Sides {
  requestSide: readonly string[];
  receivedSide: readonly string[];
}

const SIDES: Sides = { requestSide, receivedSide };

const COMPARED = ['paths', 'components', 'security'];
const TEXT = new Set(['description', 'summary', 'examples']);
const METHODS = new Set(['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']);
const SETS = new Set(['enum', 'required']);

function escapePointer(segment: string): string {
  return segment.replace(/~/g, '~0').replace(/\//g, '~1');
}

function pointerOf(segments: string[]): string {
  return segments.length === 0 ? '/' : `/${segments.map(escapePointer).join('/')}`;
}

function deepEqual(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function pick(data: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (isObject(data)) for (const k of COMPARED) if (k in data) out[k] = data[k];
  return out;
}

interface Context {
  document: string;
  before: unknown;
  after: unknown;
  sides: Sides;
  /** Resolves a `$ref` found in this document, against the current documents. */
  resolve: (ref: string) => unknown;
}

type Side = 'request' | 'received' | undefined;

/** The side a location is on: from `sides.ts` for a definition, from its place for an operation. */
function sideOf(ctx: Context, s: string[]): Side {
  if (s[0] === 'components' && s[1] === 'schemas' && s[2] !== undefined) {
    const def = loc(ctx.document, `/components/schemas/${escapePointer(s[2])}`);
    if (ctx.sides.requestSide.includes(def)) return 'request';
    if (ctx.sides.receivedSide.includes(def)) return 'received';
    return undefined;
  }
  if (s[0] === 'components') {
    if (s[1] === 'parameters' || s[1] === 'requestBodies') return 'request';
    if (s[1] === 'responses' || s[1] === 'headers') return 'received';
    return undefined;
  }
  if (s[0] === 'paths') {
    if (s.includes('requestBody') || s.includes('parameters')) return 'request';
    if (s.includes('responses')) return 'received';
  }
  return undefined;
}

function at(value: unknown, s: string[]): unknown {
  return atPointer(value, pointerOf(s));
}

function stringSet(value: unknown): Set<string> {
  return new Set(Array.isArray(value) ? value.map((v) => JSON.stringify(v)) : []);
}

/** NFR-WC2-02: the rule a difference falls under, or undefined (unclassified). */
function classify(
  ctx: Context,
  s: string[],
  change: Difference['change'],
  was: unknown,
  now: unknown,
): string | undefined {
  const last = s[s.length - 1];
  const parent = s.slice(0, -1);

  if (s[0] === 'security' || (s[0] === 'paths' && s[3] === 'security')) return 'security-changed';

  if (
    s[0] === 'paths' &&
    (s.length === 1 || s.length === 2 || (s.length === 3 && METHODS.has(s[2] ?? '')))
  ) {
    if (change === 'added') return 'operation-added';
    if (change === 'removed') return 'operation-removed';
    return undefined;
  }

  if (s[0] === 'paths' && s.length === 5 && s[3] === 'responses' && change === 'removed')
    return 'response-status-removed';

  const side = sideOf(ctx, s);

  if (s[s.length - 2] === 'properties' && last !== undefined) {
    const schema = at(ctx.after, s.slice(0, -2));
    const required = isObject(schema) && stringSet(schema.required).has(JSON.stringify(last));
    if (change === 'added') {
      if (!required) return 'optional-member-added';
      return side === 'request' ? 'request-member-required' : undefined;
    }
    if (change === 'removed') return side === 'received' ? 'response-member-removed' : undefined;
    return undefined;
  }

  if (last === 'required' && Array.isArray(now) && (Array.isArray(was) || was === undefined)) {
    const before = stringSet(was);
    const madeRequired = [...stringSet(now)].some((n) => !before.has(n));
    return side === 'request' && madeRequired ? 'request-member-required' : undefined;
  }

  if (last === 'enum' && Array.isArray(was) && Array.isArray(now)) {
    const after = stringSet(now);
    const narrowed = [...stringSet(was)].some((v) => !after.has(v));
    const open =
      s.length >= 3 &&
      s[s.length - 3] === 'anyOf' &&
      s[s.length - 2] === '0' &&
      isOpenEnum(at(ctx.after, s.slice(0, -3)));
    if (open) return narrowed ? undefined : 'open-enum-widened';
    return narrowed ? 'closed-enum-narrowed' : undefined;
  }

  if (side === 'request' && last === 'pattern') {
    if (change === 'added') return 'request-pattern-added';
    if (change === 'removed') return 'request-pattern-removed';
    return undefined;
  }

  if (side === 'request' && (last === 'maxLength' || last === 'minLength')) {
    if (typeof was !== 'number' || typeof now !== 'number') return undefined;
    if (last === 'maxLength')
      return now < was ? 'request-max-length-lowered' : 'request-length-widened';
    return now < was ? 'request-length-widened' : undefined;
  }

  if (s[0] === 'paths' && parent[parent.length - 1] === 'parameters' && change === 'added') {
    const param = isObject(now) && typeof now.$ref === 'string' ? ctx.resolve(now.$ref) : now;
    return isObject(param) && param.required === true ? 'required-parameter-added' : undefined;
  }

  return undefined;
}

function compare(ctx: Context, s: string[], was: unknown, now: unknown, out: Difference[]): void {
  const last = s[s.length - 1];
  const named = s[s.length - 2] === 'properties';
  if (last !== undefined && TEXT.has(last) && !named) return;
  if (was === undefined && now === undefined) return;
  const emit = (change: Difference['change']): void => {
    const rule = classify(ctx, s, change, was, now);
    out.push({
      document: ctx.document,
      pointer: pointerOf(s),
      change,
      class: rule === undefined ? 'unclassified' : (RULE_BY_ID.get(rule)?.class ?? 'unclassified'),
      ...(rule === undefined ? {} : { rule }),
    });
  };
  if (was === undefined) return emit('added');
  if (now === undefined) return emit('removed');
  if (isObject(was) && isObject(now)) {
    const keys = [...Object.keys(was), ...Object.keys(now).filter((k) => !(k in was))];
    for (const k of keys) compare(ctx, [...s, k], was[k], now[k], out);
    return;
  }
  if (Array.isArray(was) && Array.isArray(now)) {
    if (last !== undefined && SETS.has(last)) {
      const a = stringSet(was);
      const b = stringSet(now);
      if (a.size !== b.size || [...a].some((v) => !b.has(v))) emit('changed');
      return;
    }
    const n = Math.max(was.length, now.length);
    for (let i = 0; i < n; i++) compare(ctx, [...s, String(i)], was[i], now[i], out);
    return;
  }
  if (!deepEqual(was, now)) emit('changed');
}

/**
 * The differences between two sets of OpenAPI documents. A document added is one
 * difference at `/`; a document removed is compared with an empty document, so
 * its paths are reported removed.
 */
export function diffContracts(
  before: ContractDocument[],
  after: ContractDocument[],
  sides: Sides = SIDES,
): Difference[] {
  const out: Difference[] = [];
  const was = new Map(before.map((d) => [d.path, d.data]));
  const now = new Map(after.map((d) => [d.path, d.data]));
  const resolve = (from: string) => (ref: string) => {
    const target = resolveRef(from, ref);
    if (target === undefined) return undefined;
    const hash = target.indexOf('#');
    return atPointer(now.get(target.slice(0, hash)), target.slice(hash + 1));
  };
  const paths = [...was.keys(), ...[...now.keys()].filter((p) => !was.has(p))].sort();
  for (const path of paths) {
    const b = was.get(path);
    const a = now.get(path);
    if (b === undefined) {
      out.push({
        document: path,
        pointer: '/',
        change: 'added',
        class: 'compatible',
        rule: 'document-added',
      });
      continue;
    }
    const ctx: Context = {
      document: path,
      before: b,
      after: a ?? {},
      sides,
      resolve: resolve(path),
    };
    compare(ctx, [], pick(b), pick(a), out);
  }
  return out;
}

/** One `- diff` line, with the version heading it sits under. */
export interface DiffLine {
  document: string;
  pointer: string;
  class: Classification;
  /** The version of the `## {x.y.z}` heading above it, if any. */
  version?: string;
  /** What follows the class: the citation. */
  text: string;
}

/**
 * The `- diff` lines in CHANGELOG.md. Fenced code blocks are ignored, by the rule
 * `compat.ts` uses for `- fixture` lines (G3-2). A `##` heading that is not a
 * version ends the version above it.
 */
export function parseDiffLines(changelog: string): DiffLine[] {
  const prose = changelog.replace(/^```[\s\S]*?^```/gm, '');
  const out: DiffLine[] = [];
  let version: string | undefined;
  for (const line of prose.split('\n')) {
    if (/^## /.test(line)) {
      version = /^## (\d+\.\d+\.\d+)\b/.exec(line)?.[1];
      continue;
    }
    const m = /^- diff `([^`]+)` `([^`]+)`: (breaking|compatible)\b(.*)$/.exec(line);
    if (m)
      out.push({
        document: m[1] as string,
        pointer: m[2] as string,
        class: m[3] as Classification,
        ...(version === undefined ? {} : { version }),
        text: (m[4] ?? '').trim(),
      });
  }
  return out;
}

type Version = [number, number, number];

function parseVersion(v: string): Version | undefined {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : undefined;
}

function compareVersions(a: Version, b: Version): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** A new `0.y` while pre-release (a new major after it): where a breaking change is accepted. */
function isNewBreakingLine(v: Version, baseline: Version): boolean {
  return baseline[0] === 0 ? v[0] > 0 || v[1] > baseline[1] : v[0] > baseline[0];
}

/**
 * NFR-WC2-03 and CG-WC-A14: matches the differences with the lines under version
 * headings later than `baselineVersion`.
 */
export function recordFindings(
  differences: Difference[],
  lines: DiffLine[],
  baselineVersion: string,
): Finding[] {
  const findings: Finding[] = [];
  const base = parseVersion(baselineVersion);
  if (base === undefined) throw new Error(`not a version: ${baselineVersion}`);
  const read = new Map<string, DiffLine>();
  for (const line of lines) {
    const v = line.version === undefined ? undefined : parseVersion(line.version);
    if (v === undefined || compareVersions(v, base) <= 0) continue;
    const key = loc(line.document, line.pointer);
    if (read.has(key)) {
      findings.push({
        check: 'diff',
        location: key,
        message: 'recorded more than once in CHANGELOG.md',
      });
      continue;
    }
    read.set(key, line);
  }
  const matched = new Set<string>();
  for (const d of differences) {
    const key = loc(d.document, d.pointer);
    const line = read.get(key);
    const rule = d.rule === undefined ? undefined : RULE_BY_ID.get(d.rule);
    const what =
      rule === undefined
        ? `unclassified difference (${d.change}): no NFR-WC2-02 rule classifies it`
        : `${d.class} difference (${d.change}): ${rule.clause} (versioning.md ${rule.row})`;
    if (line === undefined) {
      findings.push({
        check: 'diff',
        location: key,
        message: `${what}; no \`- diff\` line in CHANGELOG.md under a version after ${baselineVersion} records it`,
      });
      continue;
    }
    matched.add(key);
    if (d.class !== 'unclassified' && line.class !== d.class) {
      findings.push({
        check: 'diff',
        location: key,
        message: `${what}, but it is recorded as ${line.class} in CHANGELOG.md`,
      });
    } else if (line.class === 'breaking') {
      const v = parseVersion(line.version ?? '');
      if (v === undefined || !isNewBreakingLine(v, base)) {
        findings.push({
          check: 'diff',
          location: key,
          message: `breaking difference recorded under ${line.version ?? 'no version'}: a breaking change is accepted only under a new 0.y version after ${baselineVersion}`,
        });
      }
    }
  }
  for (const [key] of read)
    if (!matched.has(key))
      findings.push({
        check: 'diff',
        location: key,
        message: `a \`- diff\` line in CHANGELOG.md that matches no difference against the baseline`,
      });
  return findings;
}

const TAG = /^contract-v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:\+core\.(0|[1-9]\d*))?$/;

interface Tag {
  name: string;
  version: Version;
  core: number;
}

function parseTag(name: string): Tag | undefined {
  const m = TAG.exec(name);
  if (!m) return undefined;
  return {
    name,
    version: [Number(m[1]), Number(m[2]), Number(m[3])],
    core: m[4] === undefined ? -1 : Number(m[4]),
  };
}

/**
 * G3-6 and NFR-WC2-04: every local `contract-v*` tag must take one of the two
 * accepted forms; the baseline is the highest reachable, by version then `+core.N`.
 */
export function resolveBaseline(
  allTags: readonly string[],
  reachable: readonly string[],
): { baseline?: string; findings: Finding[] } {
  const findings: Finding[] = [];
  for (const name of allTags)
    if (name.startsWith('contract-v') && parseTag(name) === undefined)
      findings.push({
        check: 'diff',
        location: name,
        message: 'not an accepted tag form: contract-v{x.y.z} or contract-v{x.y.z}+core.{N}',
      });
  const tags = reachable.map(parseTag).filter((t): t is Tag => t !== undefined);
  tags.sort((a, b) => compareVersions(b.version, a.version) || b.core - a.core);
  const best = tags[0];
  if (best === undefined) {
    findings.push({
      check: 'diff',
      location: 'contract-v*',
      message:
        'no contract-v* tag is reachable from HEAD, so the OpenAPI diff has no baseline; fetch the tags (CI: fetch-depth: 0). The diff never skips',
    });
    return { findings };
  }
  return { baseline: best.name, findings };
}

/** NFR-WC2-05: released fixtures are frozen. Keys are paths relative to `contract/`. */
export function fixtureFindings(
  baseline: ReadonlyMap<string, Buffer>,
  current: ReadonlyMap<string, Buffer>,
): Finding[] {
  const findings: Finding[] = [];
  const message = (what: string): string =>
    `a released fixture ${what} since the baseline: released fixtures are frozen`;
  for (const [path, bytes] of baseline) {
    const now = current.get(path);
    if (now === undefined)
      findings.push({ check: 'fixture-freeze', location: path, message: message('removed') });
    else if (!now.equals(bytes))
      findings.push({ check: 'fixture-freeze', location: path, message: message('edited') });
  }
  for (const path of current.keys())
    if (!baseline.has(path))
      findings.push({ check: 'fixture-freeze', location: path, message: message('added') });
  return findings;
}

function git(root: string, args: string[]): Buffer {
  return execFileSync('git', args, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
}

function gitLines(root: string, args: string[]): string[] {
  return git(root, args)
    .toString('utf8')
    .split('\n')
    .filter((l) => l !== '');
}

/** The baseline's `*.openapi.yaml` documents, by `loadContract`'s own rule (G3-5). */
function baselineDocuments(root: string, tag: string, files: string[]): ContractDocument[] {
  const dir = mkdtempSync(join(tmpdir(), 'contract-baseline-'));
  try {
    for (const path of files.filter((p) => p.endsWith('.openapi.yaml'))) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), git(root, ['show', `${tag}:./${path}`]));
    }
    return openapiDocuments(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function openapiDocuments(root: string): ContractDocument[] {
  return loadContract(root).documents.filter((d) => d.path.endsWith('.openapi.yaml'));
}

export interface DiffReport {
  /** The baseline tag, when one is reachable. */
  baseline?: string;
  differences: Difference[];
  findings: Finding[];
}

/** The diff and the fixture freeze, for the contract at `root` against its baseline. */
export function diffReport(
  root: string = contractRoot,
  changelog: string = readChangelog(root),
  sides: Sides = SIDES,
): DiffReport {
  const allTags = gitLines(root, ['tag', '--list', 'contract-v*']);
  const reachable = gitLines(root, ['tag', '--merged', 'HEAD', '--list', 'contract-v*']);
  const { baseline, findings } = resolveBaseline(allTags, reachable);
  if (baseline === undefined) return { differences: [], findings };
  const tag = parseTag(baseline) as Tag;

  const files = gitLines(root, ['ls-tree', '-r', '--name-only', baseline, '--', '.']);
  const differences = diffContracts(
    baselineDocuments(root, baseline, files),
    openapiDocuments(root),
    sides,
  );
  findings.push(...recordFindings(differences, parseDiffLines(changelog), tag.version.join('.')));

  // The versions already tagged: their fixture folders are frozen.
  const tagged = new Set(
    reachable.map(parseTag).flatMap((t) => (t === undefined ? [] : [t.version.join('.')])),
  );
  const was = new Map<string, Buffer>();
  const now = new Map<string, Buffer>();
  for (const version of tagged) {
    const folder = `fixtures/${version}/`;
    for (const path of files.filter((p) => p.startsWith(folder)))
      was.set(path, git(root, ['show', `${baseline}:./${path}`]));
    if (existsSync(join(root, folder)))
      for (const path of listFiles(join(root, folder)))
        now.set(`${folder}${path}`, readFileSync(join(root, folder, path)));
  }
  findings.push(...fixtureFindings(was, now));
  return { baseline, differences, findings };
}
