// SPDX-License-Identifier: Apache-2.0
// The automated OpenAPI diff, the frozen released fixtures, and CI's tags:
// TC-WC-009 to 013 (NFR-WC2-01 to 06; G3-1 to G3-8; CG-WC-A11 to A15).
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse as parseYaml, stringify } from 'yaml';
import { parseClassifications } from '../scripts/checks/compat.ts';
import {
  OUTSIDE_THE_DIFF,
  REPORTED_UNCLASSIFIED,
  ROW_MAP,
  RULES,
  VERSIONING_ROWS,
  diffContracts,
  diffReport,
  fixtureFindings,
  parseDiffLines,
  recordFindings,
  resolveBaseline,
  type Difference,
  type Sides,
} from '../scripts/checks/diff.ts';
import { contractRoot } from '../scripts/checks/model.ts';

const D = 't.openapi.yaml';
const sides: Sides = {
  requestSide: [`${D}#/components/schemas/Req`],
  receivedSide: [`${D}#/components/schemas/Res`],
};

/** A small surface document: one operation, a request and a response definition, two parameters. */
function base(): any {
  return {
    openapi: '3.1.0',
    info: { title: 't', version: '1' },
    paths: {
      '/things': {
        post: {
          summary: 'Make a thing',
          'x-soorma-since': '0.1.0',
          security: [{ bearer: [] }],
          parameters: [],
          requestBody: {
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Req' } } },
          },
          responses: {
            '200': {
              description: 'made',
              content: { 'application/json': { schema: { $ref: '#/components/schemas/Res' } } },
            },
            '400': { description: 'refused' },
          },
        },
      },
    },
    components: {
      schemas: {
        Req: {
          description: 'A request.',
          type: 'object',
          additionalProperties: false,
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 1, maxLength: 64, pattern: '^[a-z]+$' },
            note: { type: 'string', maxLength: 200 },
            kind: { type: 'string', enum: ['a', 'b'] },
          },
        },
        Res: {
          type: 'object',
          required: ['id'],
          properties: {
            id: { type: 'string' },
            state: { anyOf: [{ enum: ['open', 'shut'] }, { type: 'string' }] },
          },
        },
      },
      parameters: {
        Optional: { name: 'X-Opt', in: 'header', required: false, schema: { type: 'string' } },
        Required: { name: 'X-Req', in: 'header', required: true, schema: { type: 'string' } },
      },
    },
  };
}

type Row = [pointer: string, cls: string, rule: string];

function rows(ds: Difference[]): Row[] {
  return ds.map((d) => [d.pointer, d.class, d.rule ?? '-']);
}

/** The differences between the base document changed one way and another. */
function between(changeBefore: (d: any) => void, changeAfter: (d: any) => void): Row[] {
  const before = base();
  const after = base();
  changeBefore(before);
  changeAfter(after);
  return rows(diffContracts([{ path: D, data: before }], [{ path: D, data: after }], sides));
}

function diffOf(change: (d: any) => void): Row[] {
  return between(() => undefined, change);
}

const REQ = '/components/schemas/Req';
const RES = '/components/schemas/Res';
const POST = '/paths/~1things/post';

describe('TC-WC-009: each class NFR-WC2-02 names is detected (one test per class)', () => {
  it('reports nothing for identical documents', () => {
    expect(diffOf(() => undefined)).toEqual([]);
  });

  it('compatible: a document added, at pointer `/`', () => {
    expect(rows(diffContracts([], [{ path: D, data: base() }], sides))).toEqual([
      ['/', 'compatible', 'document-added'],
    ]);
  });

  it('compatible: an operation added, as a path or a method', () => {
    expect(diffOf((d) => (d.paths['/more'] = { get: { responses: {} } }))).toEqual([
      ['/paths/~1more', 'compatible', 'operation-added'],
    ]);
    expect(diffOf((d) => (d.paths['/things'].get = { responses: {} }))).toEqual([
      ['/paths/~1things/get', 'compatible', 'operation-added'],
    ]);
  });

  it('breaking: an operation, path or method removed', () => {
    expect(diffOf((d) => delete d.paths['/things'])).toEqual([
      ['/paths/~1things', 'breaking', 'operation-removed'],
    ]);
    expect(diffOf((d) => delete d.paths['/things'].post)).toEqual([
      [POST, 'breaking', 'operation-removed'],
    ]);
  });

  it('breaking: a document removed reports its paths removed', () => {
    const found = rows(diffContracts([{ path: D, data: base() }], [], sides));
    expect(found).toContainEqual(['/paths', 'breaking', 'operation-removed']);
    expect(found).not.toContainEqual(expect.arrayContaining(['compatible']));
  });

  it('breaking: a response status removed', () => {
    expect(diffOf((d) => delete d.paths['/things'].post.responses['400'])).toEqual([
      [`${POST}/responses/400`, 'breaking', 'response-status-removed'],
    ]);
  });

  it('breaking: a response member removed', () => {
    expect(diffOf((d) => delete d.components.schemas.Res.properties.state)).toEqual([
      [`${RES}/properties/state`, 'breaking', 'response-member-removed'],
    ]);
  });

  it('breaking: a request member added as required, or made required', () => {
    expect(
      diffOf((d) => {
        d.components.schemas.Req.properties.extra = { type: 'string', maxLength: 8 };
        (d.components.schemas.Req.required as string[]).push('extra');
      }),
    ).toEqual([
      [`${REQ}/required`, 'breaking', 'request-member-required'],
      [`${REQ}/properties/extra`, 'breaking', 'request-member-required'],
    ]);
    expect(
      diffOf((d) => void (d.components.schemas.Req.required as string[]).push('note')),
    ).toEqual([[`${REQ}/required`, 'breaking', 'request-member-required']]);
  });

  it('compatible: an optional member added, on either side', () => {
    expect(
      diffOf((d) => (d.components.schemas.Req.properties.extra = { type: 'string', maxLength: 8 })),
    ).toEqual([[`${REQ}/properties/extra`, 'compatible', 'optional-member-added']]);
    expect(diffOf((d) => (d.components.schemas.Res.properties.extra = { type: 'string' }))).toEqual(
      [[`${RES}/properties/extra`, 'compatible', 'optional-member-added']],
    );
  });

  it('breaking: a required parameter added; an optional one is unclassified', () => {
    expect(
      diffOf(
        (d) =>
          void (d.paths['/things'].post.parameters as object[]).push({
            $ref: '#/components/parameters/Required',
          }),
      ),
    ).toEqual([[`${POST}/parameters/0`, 'breaking', 'required-parameter-added']]);
    expect(
      diffOf(
        (d) =>
          void (d.paths['/things'].post.parameters as object[]).push({
            $ref: '#/components/parameters/Optional',
          }),
      ),
    ).toEqual([[`${POST}/parameters/0`, 'unclassified', '-']]);
  });

  it('breaking: a closed enumeration narrowed; widened is unclassified; reordered is no difference', () => {
    expect(diffOf((d) => (d.components.schemas.Req.properties.kind.enum = ['a']))).toEqual([
      [`${REQ}/properties/kind/enum`, 'breaking', 'closed-enum-narrowed'],
    ]);
    expect(
      diffOf((d) => void (d.components.schemas.Req.properties.kind.enum as string[]).push('c')),
    ).toEqual([[`${REQ}/properties/kind/enum`, 'unclassified', '-']]);
    expect(diffOf((d) => (d.components.schemas.Req.properties.kind.enum = ['b', 'a']))).toEqual([]);
  });

  it('compatible: an open enumeration widened; narrowed is unclassified', () => {
    const at = `${RES}/properties/state/anyOf/0/enum`;
    expect(
      diffOf(
        (d) =>
          void (d.components.schemas.Res.properties.state.anyOf[0].enum as string[]).push('held'),
      ),
    ).toEqual([[at, 'compatible', 'open-enum-widened']]);
    expect(
      diffOf((d) => (d.components.schemas.Res.properties.state.anyOf[0].enum = ['open'])),
    ).toEqual([[at, 'unclassified', '-']]);
  });

  it('breaking: a security requirement changed, added or removed', () => {
    const changed = diffOf((d) => (d.paths['/things'].post.security = [{ other: [] }]));
    expect(changed.length).toBeGreaterThan(0);
    for (const r of changed) expect(r.slice(1)).toEqual(['breaking', 'security-changed']);
    expect(diffOf((d) => delete d.paths['/things'].post.security)).toEqual([
      [`${POST}/security`, 'breaking', 'security-changed'],
    ]);
    expect(diffOf((d) => (d.security = [{ bearer: [] }]))).toEqual([
      ['/security', 'breaking', 'security-changed'],
    ]);
  });
});

describe('CG-WC-A15: a request-side `pattern` and lengths', () => {
  const NAME = `${REQ}/properties/name`;
  it('a pattern added is breaking, removed compatible, replaced unclassified', () => {
    expect(diffOf((d) => (d.components.schemas.Req.properties.note.pattern = '^[a-z]+$'))).toEqual([
      [`${REQ}/properties/note/pattern`, 'breaking', 'request-pattern-added'],
    ]);
    expect(diffOf((d) => delete d.components.schemas.Req.properties.name.pattern)).toEqual([
      [`${NAME}/pattern`, 'compatible', 'request-pattern-removed'],
    ]);
    expect(
      diffOf((d) => (d.components.schemas.Req.properties.name.pattern = '^[a-z0-9]+$')),
    ).toEqual([[`${NAME}/pattern`, 'unclassified', '-']]);
  });

  it('maxLength lowered is breaking; raised compatible', () => {
    expect(diffOf((d) => (d.components.schemas.Req.properties.name.maxLength = 32))).toEqual([
      [`${NAME}/maxLength`, 'breaking', 'request-max-length-lowered'],
    ]);
    expect(diffOf((d) => (d.components.schemas.Req.properties.name.maxLength = 128))).toEqual([
      [`${NAME}/maxLength`, 'compatible', 'request-length-widened'],
    ]);
  });

  it('minLength lowered is compatible; raised unclassified', () => {
    expect(diffOf((d) => (d.components.schemas.Req.properties.name.minLength = 0))).toEqual([
      [`${NAME}/minLength`, 'compatible', 'request-length-widened'],
    ]);
    expect(diffOf((d) => (d.components.schemas.Req.properties.name.minLength = 2))).toEqual([
      [`${NAME}/minLength`, 'unclassified', '-'],
    ]);
  });

  it('on the received side, a pattern or length change is unclassified', () => {
    expect(diffOf((d) => (d.components.schemas.Res.properties.id.pattern = '^x'))).toEqual([
      [`${RES}/properties/id/pattern`, 'unclassified', '-'],
    ]);
  });
});

describe('TC-WC-011: anything else is unclassified', () => {
  it('a `$ref` target rewritten', () => {
    expect(
      diffOf(
        (d) =>
          (d.paths['/things'].post.requestBody.content['application/json'].schema.$ref =
            '#/components/schemas/Res'),
      ),
    ).toEqual([[`${POST}/requestBody/content/application~1json/schema/$ref`, 'unclassified', '-']]);
  });

  it('an `x-soorma-since` annotation added, a definition and a parameter added', () => {
    expect(
      between(
        (d) => delete d.paths['/things'].post['x-soorma-since'],
        () => undefined,
      ),
    ).toEqual([[`${POST}/x-soorma-since`, 'unclassified', '-']]);
    expect(diffOf((d) => (d.components.schemas.New = { type: 'string' }))).toEqual([
      ['/components/schemas/New', 'unclassified', '-'],
    ]);
    expect(diffOf((d) => (d.components.parameters.New = { name: 'X-New', in: 'header' }))).toEqual([
      ['/components/parameters/New', 'unclassified', '-'],
    ]);
  });

  it('`anyOf` compares element-wise', () => {
    expect(
      diffOf((d) => (d.components.schemas.Res.properties.state.anyOf[1].maxLength = 9)),
    ).toEqual([[`${RES}/properties/state/anyOf/1/maxLength`, 'unclassified', '-']]);
  });

  it('a schema replaced by an `anyOf` is two differences, both unclassified', () => {
    expect(
      diffOf(
        (d) =>
          (d.components.schemas.Res.properties.id = {
            anyOf: [{ type: 'string' }, { type: 'integer' }],
          }),
      ),
    ).toEqual([
      [`${RES}/properties/id/type`, 'unclassified', '-'],
      [`${RES}/properties/id/anyOf`, 'unclassified', '-'],
    ]);
  });
});

describe('NFR-WC2-01: text and `info` are ignored', () => {
  it('ignores info, description, summary and examples', () => {
    expect(
      diffOf((d) => {
        d.info.version = '2';
        d.components.schemas.Req.description = 'Changed.';
        d.paths['/things'].post.summary = 'Changed';
        d.paths['/things'].post.responses['200'].content['application/json'].examples = {
          one: { value: {} },
        };
      }),
    ).toEqual([]);
  });

  it('a member named `description` is a wire member, not text', () => {
    expect(
      diffOf((d) => (d.components.schemas.Res.properties.description = { type: 'string' })),
    ).toEqual([[`${RES}/properties/description`, 'compatible', 'optional-member-added']]);
  });
});

const changelog = [
  '# Changelog',
  '',
  '## Diff classifications',
  '',
  '```text',
  `- diff \`${D}\` \`/fenced\`: compatible`,
  '```',
  '',
  '## 0.2.0 (unreleased)',
  '',
  '### Added by a unit',
  '',
  `- diff \`${D}\` \`${RES}/properties/extra\`: compatible (versioning.md row 1, Add an optional field)`,
  `- fixture \`0.1.0/envelope/valid/sample.json\`: compatible`,
  '',
  '## 0.1.0 (tagged)',
  '',
  `- diff \`${D}\` \`/old\`: compatible`,
  '',
].join('\n');

const added: Difference = {
  document: D,
  pointer: `${RES}/properties/extra`,
  change: 'added',
  class: 'compatible',
  rule: 'optional-member-added',
};

function messages(findings: { location: string; message: string }[]): string[] {
  return findings.map((f) => `${f.location}: ${f.message}`);
}

describe('TC-WC-009 and 010: every difference is recorded, with its class (NFR-WC2-03)', () => {
  const lines = parseDiffLines(changelog);

  it('passes: a recorded compatible difference', () => {
    expect(recordFindings([added], lines, '0.1.0')).toEqual([]);
  });

  it('fails: an unrecorded difference, naming the document and pointer', () => {
    const found = messages(recordFindings([added], parseDiffLines('## 0.2.0\n'), '0.1.0'));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`${D}#${RES}/properties/extra`);
    expect(found[0]).toContain('no `- diff` line');
  });

  it('fails: a misclassified difference, naming the document and pointer', () => {
    const found = messages(
      recordFindings(
        [added],
        parseDiffLines(changelog.replace(': compatible (', ': breaking (')),
        '0.1.0',
      ),
    );
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`${D}#${RES}/properties/extra`);
    expect(found[0]).toContain('recorded as breaking');
  });

  it('TC-WC-011: an unclassified difference fails until a line classifies it', () => {
    const unclassified: Difference = { ...added, class: 'unclassified', rule: undefined };
    const unrecorded = messages(
      recordFindings([unclassified], parseDiffLines('## 0.2.0\n'), '0.1.0'),
    );
    expect(unrecorded).toHaveLength(1);
    expect(unrecorded[0]).toContain('unclassified');
    expect(recordFindings([unclassified], lines, '0.1.0')).toEqual([]);
  });

  it('a breaking difference is accepted only under a new 0.y version', () => {
    const breaking: Difference = { ...added, class: 'breaking', rule: 'response-member-removed' };
    const asBreaking = changelog.replace(': compatible (', ': breaking (');
    expect(recordFindings([breaking], parseDiffLines(asBreaking), '0.1.0')).toEqual([]);
    const patch = messages(
      recordFindings(
        [breaking],
        parseDiffLines(asBreaking.replace('## 0.2.0', '## 0.1.1')),
        '0.1.0',
      ),
    );
    expect(patch).toHaveLength(1);
    expect(patch[0]).toContain('new 0.y');
  });
});

describe('CG-WC-A14: which lines are read, and a stale line', () => {
  it('fails: a line read that matches no difference', () => {
    const found = messages(recordFindings([], parseDiffLines(changelog), '0.1.0'));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(`${D}#${RES}/properties/extra`);
    expect(found[0]).toContain('matches no difference');
  });

  it('does not read lines under a heading at or before the baseline version', () => {
    // `/old` sits under 0.1.0: not read, so not stale.
    expect(recordFindings([added], parseDiffLines(changelog), '0.1.0')).toEqual([]);
    // At the 0.2.0 tag, 0.2.0's lines stop being read: no stale finding, and a
    // difference recorded only there is unrecorded.
    expect(recordFindings([], parseDiffLines(changelog), '0.2.0')).toEqual([]);
    expect(recordFindings([added], parseDiffLines(changelog), '0.2.0')).toHaveLength(1);
  });

  it('fails: the same difference recorded twice', () => {
    const twice = changelog.replace(
      '## 0.1.0',
      `- diff \`${D}\` \`${RES}/properties/extra\`: compatible\n\n## 0.1.0`,
    );
    expect(messages(recordFindings([added], parseDiffLines(twice), '0.1.0'))).toEqual([
      expect.stringContaining('recorded more than once'),
    ]);
  });
});

describe('G3-2: the `- diff` and `- fixture` parsers each ignore the other`s lines, and fences', () => {
  it('the diff parser reads only `- diff` lines outside fences', () => {
    expect(parseDiffLines(changelog).map((l) => [l.pointer, l.version])).toEqual([
      [`${RES}/properties/extra`, '0.2.0'],
      ['/old', '0.1.0'],
    ]);
  });

  it('the fixture parser reads no `- diff` line', () => {
    expect([...parseClassifications(changelog).keys()]).toEqual([
      '0.1.0/envelope/valid/sample.json',
    ]);
  });
});

describe('G3-6, NFR-WC2-04: the baseline and the tag forms', () => {
  const real = ['contract-v0.1.0', 'contract-v0.1.0+core.1', 'contract-v0.1.0+core.2'];

  it('accepts the three real tags and picks the highest, by version then +core.N', () => {
    expect(resolveBaseline(real, real)).toEqual({
      baseline: 'contract-v0.1.0+core.2',
      findings: [],
    });
    expect(
      resolveBaseline([...real, 'contract-v0.2.0'], [...real, 'contract-v0.2.0']).baseline,
    ).toBe('contract-v0.2.0');
    expect(
      resolveBaseline(
        ['contract-v0.1.0+core.10', 'contract-v0.1.0+core.9'],
        ['contract-v0.1.0+core.10', 'contract-v0.1.0+core.9'],
      ).baseline,
    ).toBe('contract-v0.1.0+core.10');
  });

  it.each([
    'contract-v0.1',
    'contract-v0.1.0-rc.1',
    'contract-v0.1.0+core.x',
    'contract-v0.1.0+build.1',
    'contract-v01.1.0',
    'contract-v0.1.0+core.',
  ])('fails on any other contract-v* tag form: %s', (tag) => {
    const { findings } = resolveBaseline([...real, tag], real);
    expect(messages(findings)).toEqual([
      expect.stringContaining(`${tag}: not an accepted tag form`),
    ]);
  });

  it('fails when no contract-v* tag is reachable: it never skips', () => {
    const { baseline, findings } = resolveBaseline(real, []);
    expect(baseline).toBeUndefined();
    expect(messages(findings)).toEqual([
      expect.stringContaining('no contract-v* tag is reachable'),
    ]);
  });
});

describe('NFR-WC2-05: released fixtures are frozen', () => {
  const was = new Map([
    ['fixtures/0.1.0/one.json', Buffer.from('{"a":1}\n')],
    ['fixtures/0.1.0/two.json', Buffer.from('{"b":2}\n')],
  ]);

  it('passes when unchanged', () => {
    expect(fixtureFindings(was, new Map(was))).toEqual([]);
  });

  it('fails on a file edited, added or removed', () => {
    const now = new Map(was);
    now.set('fixtures/0.1.0/one.json', Buffer.from('{"a":2}\n'));
    now.set('fixtures/0.1.0/three.json', Buffer.from('{}\n'));
    now.delete('fixtures/0.1.0/two.json');
    expect(messages(fixtureFindings(was, now)).sort()).toEqual([
      expect.stringMatching(/^fixtures\/0\.1\.0\/one\.json: .*edited/),
      expect.stringMatching(/^fixtures\/0\.1\.0\/three\.json: .*added/),
      expect.stringMatching(/^fixtures\/0\.1\.0\/two\.json: .*removed/),
    ]);
  });
});

describe('TC-WC-012, 013 and NFR-WC2-05 in a git repository', () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  function git(dir: string, ...args: string[]): string {
    return execFileSync(
      'git',
      [
        '-c',
        'user.name=Contract Test',
        '-c',
        'user.email=contract-test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'tag.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        '-c',
        'init.defaultBranch=main',
        ...args,
      ],
      { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  }

  function write(dir: string, path: string, text: string): void {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }

  /** A repository whose first commit holds the base document and two 0.1.0 fixtures. */
  function repo(): string {
    const dir = mkdtempSync(join(tmpdir(), 'contract-diff-'));
    dirs.push(dir);
    git(dir, 'init', '-q');
    write(dir, D, stringify(base()));
    write(dir, 'fixtures/0.1.0/one.json', '{"a":1}\n');
    write(dir, 'fixtures/0.1.0/two.json', '{"b":2}\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'base');
    return dir;
  }

  function change(dir: string, edit: (d: any) => void): void {
    const doc = parseYaml(readFileSync(join(dir, D), 'utf8'));
    edit(doc);
    write(dir, D, stringify(doc));
  }

  it('TC-WC-012: no reachable baseline fails, never skips', () => {
    const dir = repo();
    const report = diffReport(dir, '## 0.2.0\n', sides);
    expect(report.baseline).toBeUndefined();
    expect(messages(report.findings)).toEqual([
      expect.stringContaining('no contract-v* tag is reachable'),
    ]);
  });

  it('TC-WC-012: a tag on a commit HEAD does not contain is not a baseline', () => {
    const dir = repo();
    git(dir, 'checkout', '-q', '-b', 'side');
    git(dir, 'commit', '-q', '--allow-empty', '-m', 'side');
    git(dir, 'tag', 'contract-v0.1.0');
    git(dir, 'checkout', '-q', 'main');
    expect(diffReport(dir, '## 0.2.0\n', sides).baseline).toBeUndefined();
  });

  it('TC-WC-009: a recorded change against the baseline passes, naming the baseline', () => {
    const dir = repo();
    git(dir, 'tag', 'contract-v0.1.0');
    change(dir, (d) => (d.components.schemas.Res.properties.extra = { type: 'string' }));
    const report = diffReport(dir, changelog.replace(/^.*`\/old`.*$/m, ''), sides);
    expect(report.baseline).toBe('contract-v0.1.0');
    expect(report.findings).toEqual([]);
    expect(rows(report.differences)).toEqual([
      [`${RES}/properties/extra`, 'compatible', 'optional-member-added'],
    ]);
  });

  it('TC-WC-010: the same change unrecorded fails', () => {
    const dir = repo();
    git(dir, 'tag', 'contract-v0.1.0');
    change(dir, (d) => delete d.components.schemas.Res.properties.state);
    expect(messages(diffReport(dir, '## 0.2.0\n', sides).findings)).toEqual([
      expect.stringContaining(`${D}#${RES}/properties/state`),
    ]);
  });

  it('G3-6: an unaccepted contract-v* tag fails, and the baseline still resolves', () => {
    const dir = repo();
    git(dir, 'tag', 'contract-v0.1.0');
    git(dir, 'tag', 'contract-v0.1');
    const report = diffReport(dir, '## 0.2.0\n', sides);
    expect(report.baseline).toBe('contract-v0.1.0');
    expect(messages(report.findings)).toEqual([
      expect.stringContaining('contract-v0.1: not an accepted tag form'),
    ]);
  });

  it('NFR-WC2-05: an edited, an added and a removed released fixture fail; an untagged version does not', () => {
    const dir = repo();
    git(dir, 'tag', 'contract-v0.1.0');
    write(dir, 'fixtures/0.1.0/one.json', '{"a":2}\n');
    write(dir, 'fixtures/0.1.0/three.json', '{}\n');
    rmSync(join(dir, 'fixtures/0.1.0/two.json'));
    write(dir, 'fixtures/0.2.0/new.json', '{}\n');
    expect(messages(diffReport(dir, '## 0.2.0\n', sides).findings).sort()).toEqual([
      expect.stringMatching(/^fixtures\/0\.1\.0\/one\.json: .*edited/),
      expect.stringMatching(/^fixtures\/0\.1\.0\/three\.json: .*added/),
      expect.stringMatching(/^fixtures\/0\.1\.0\/two\.json: .*removed/),
    ]);
  });
});

describe('G3-3, CG-WC-A13: every versioning.md row maps to rules, "reported unclassified" or "outside the diff"', () => {
  const versioning = readFileSync(join(contractRoot, 'conventions', 'versioning.md'), 'utf8');
  const start = versioning.indexOf('## Change classification');
  const end = versioning.indexOf('\n## ', start + 1);
  const section = versioning.slice(start, end === -1 ? undefined : end);
  const tableRows = section
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .slice(2)
    .map((l) => (l.split('|')[1] ?? '').trim().replace(/\*\*/g, ''));

  it('names the table`s rows, in order', () => {
    expect(tableRows).toHaveLength(5);
    expect(VERSIONING_ROWS).toEqual(tableRows);
  });

  it('maps every row, and row 5 is outside the diff', () => {
    expect(Object.keys(ROW_MAP).map(Number)).toEqual(tableRows.map((_, i) => i + 1));
    for (const entries of Object.values(ROW_MAP)) expect(entries.length).toBeGreaterThan(0);
    expect(ROW_MAP[5]).toEqual([OUTSIDE_THE_DIFF]);
    expect(OUTSIDE_THE_DIFF).toBe(
      'outside the diff: envelope v1, guarded by the fixture check (G3-5)',
    );
  });

  it('each rule cites its row and its NFR-WC2-02 clause, and appears under that row', () => {
    // NFR-WC2-02's clauses, word for word.
    const clauses = [
      'an operation, path or method removed',
      'a response status removed',
      'a response member removed',
      'a request member added as required or made required',
      'a required parameter added',
      'a closed enumeration narrowed',
      'a security requirement changed',
      'a request `pattern` or `maxLength` tightened',
      'an operation or document added',
      'an optional member added',
      'an open enumeration widened',
      'a request `pattern` or length widened',
    ];
    for (const rule of RULES) {
      const m = /^(?:row|the inverse of row) ([1-5])$/.exec(rule.row);
      expect(m, rule.id).not.toBeNull();
      expect(ROW_MAP[Number(m?.[1])], rule.id).toContain(rule.id);
      expect(clauses, rule.id).toContain(rule.clause);
    }
    const mapped = Object.values(ROW_MAP).flat();
    for (const id of mapped)
      if (id !== REPORTED_UNCLASSIFIED && id !== OUTSIDE_THE_DIFF)
        expect(RULES.map((r) => r.id)).toContain(id);
    // Removals cite row 4; narrowing and tightening cite the inverse of row 2 or 3 (A13).
    const byId = Object.fromEntries(RULES.map((r) => [r.id, r.row]));
    expect(byId['operation-removed']).toBe('row 4');
    expect(byId['response-member-removed']).toBe('row 4');
    expect(byId['closed-enum-narrowed']).toBe('the inverse of row 2');
    expect(byId['request-max-length-lowered']).toBe('the inverse of row 3');
  });
});

describe('G3-7, NFR-WC2-04: CI`s build job fetches the tags the diff needs', () => {
  it('the build job`s checkout has fetch-depth: 0', () => {
    const ci = parseYaml(
      readFileSync(join(contractRoot, '..', '.github', 'workflows', 'ci.yml'), 'utf8'),
    ) as { jobs: { build: { steps: { uses?: string; with?: Record<string, unknown> }[] } } };
    const checkouts = ci.jobs.build.steps.filter((s) => s.uses?.startsWith('actions/checkout@'));
    expect(checkouts).toHaveLength(1);
    expect(checkouts[0]?.with?.['fetch-depth']).toBe(0);
  });
});

describe('CG-WC-A11, NFR-WC2-06: the real contract against its baseline', () => {
  const report = diffReport();
  const recorded = parseDiffLines(readFileSync(join(contractRoot, 'CHANGELOG.md'), 'utf8'));

  it('has a baseline in an accepted form, and no finding', () => {
    expect(report.baseline).toMatch(/^contract-v\d+\.\d+\.\d+(\+core\.\d+)?$/);
    expect(messages(report.findings)).toEqual([]);
  });

  it('reports no breaking difference, and each difference is recorded compatible', () => {
    for (const d of report.differences) {
      expect(d.class, `${d.document}#${d.pointer}`).not.toBe('breaking');
      const line = recorded.find((l) => l.document === d.document && l.pointer === d.pointer);
      expect(line?.class, `${d.document}#${d.pointer}`).toBe('compatible');
    }
  });

  it('G3-1, CG-WC-A12: each line read cites versioning.md', () => {
    const read = recorded.filter((l) =>
      report.differences.some((d) => d.document === l.document && d.pointer === l.pointer),
    );
    expect(read).toHaveLength(report.differences.length);
    for (const l of read) expect(l.text, l.pointer).toMatch(/\(versioning\.md(,| row [1-5],) /);
  });
});
