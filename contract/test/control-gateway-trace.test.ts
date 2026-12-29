// SPDX-License-Identifier: Apache-2.0
// S2's trace operations in the contract, M2 U5 trace-control (for #65):
// setTraceSettings, readTraceSettings and the human's readTraces, their request
// and response definitions, S2's body rule for them in errors.md, and
// UnmetCondition's settings_not_later. BR-TC-05, 07, 09, 10, 11, 13; CG-TC-A4 A,
// CG-TC-A8 A item 1, CG-TC-B1 A (RV145-Q1 A), B2 A, B3 A; the schema halves of
// TC-TC-001, 004, 009, 014, 018, 021, 030.
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { loadFixtures } from '../scripts/checks/compat.ts';
import { contractFindings } from '../scripts/checks/rules.ts';
import { receivedSide, requestSide } from '../scripts/checks/sides.ts';
import { component, contract, contractFile, convention, errors, valid } from './helpers.ts';

type Json = Record<string, any>;

const doc = parse(contractFile('control-gateway.openapi.yaml')) as Json;
const s5 = parse(contractFile('plane-gateway.openapi.yaml')) as Json;
const errorsMd = convention('errors.md');
const changelog = contractFile('CHANGELOG.md');
const VERSION_PARAM =
  'conventions/components.openapi.yaml#/components/parameters/SoormaContractVersion';
const COMPONENT = (name: string) =>
  `conventions/components.openapi.yaml#/components/schemas/${name}`;
const S5_SCHEMA = (name: string) => `plane-gateway.openapi.yaml#/components/schemas/${name}`;
const LOCAL = (name: string) => `#/components/schemas/${name}`;

const SET = 'SetTraceSettingsRequest';
const READ = 'HumanTraceReadRequest';
const VIEW = 'TraceSettingsView';

const schemas = (): Json => (doc.components?.schemas ?? {}) as Json;
/** Validates against an S2 definition; undefined while the definition is absent, so a test fails on its assertion. */
const ok =
  (name: string) =>
  (value: unknown): boolean | undefined =>
    name in schemas() ? valid(`control-gateway#${name}`, value) : undefined;
/** The instance paths at which `value` fails the S2 definition. */
const failingAt = (name: string, value: unknown): string[] =>
  name in schemas() ? errors(`control-gateway#${name}`, value).map((e) => e.path) : [];

const op = (path: string, method: string): Json | undefined =>
  doc.paths?.[path]?.[method] as Json | undefined;
const response = (o: Json, status: string): Json => {
  const r = o.responses[status] as Json;
  return typeof r.$ref === 'string'
    ? (doc.components.responses[r.$ref.split('/').pop()!] as Json)
    : r;
};

const TRACE = '0af7651916cd43dd8448eb211c80319c';
const FROM = '2026-12-26T00:00:00Z';
const TO = '2026-12-27T00:00:00Z';

const setting = (extra: Json = {}): Json => ({
  effectiveFrom: '2026-12-26T12:00:00.000Z',
  setBy: { record: 'rec-1', principal: { organization: 'o1', principal: 'h@example.com' } },
  ...extra,
});
const view = (current: Json = {}): Json => ({
  current: {
    sampling: setting({ threshold: '8' }),
    capture: setting({ value: 'drop_content' }),
    ...current,
  },
});
const defaults = (): Json => ({
  current: {
    sampling: { threshold: '0', effectiveFrom: null, setBy: null },
    capture: { value: 'keep_content', effectiveFrom: null, setBy: null },
  },
});

const OPERATIONS = [
  {
    id: 'setTraceSettings',
    path: '/trace-settings',
    method: 'post',
    body: SET,
    success: LOCAL(VIEW),
    statuses: ['200', '400', '401', '403', '409', '413', '500', '503'],
  },
  {
    id: 'readTraceSettings',
    path: '/trace-settings',
    method: 'get',
    body: undefined,
    success: LOCAL(VIEW),
    statuses: ['200', '400', '401', '403', '413', '500', '503'],
  },
  {
    id: 'readTraces',
    path: '/trace-reads',
    method: 'post',
    body: READ,
    success: S5_SCHEMA('TracePage'),
    statuses: ['200', '400', '401', '403', '413', '500', '503'],
  },
] as const;

describe('BR-TC-05, 10, 13; CG-TC-B2 A: the three operations on S2, control face, since 0.2.0', () => {
  it('/trace-settings has exactly a GET and a POST, and /trace-reads a POST', () => {
    expect(Object.keys((doc.paths['/trace-settings'] ?? {}) as Json).sort()).toEqual([
      'get',
      'post',
    ]);
    expect(Object.keys((doc.paths['/trace-reads'] ?? {}) as Json)).toEqual(['post']);
  });

  it.each(OPERATIONS)(
    '$id: environmentCredential only, the version parameter, its body and its responses',
    ({ id, path, method, body, success, statuses }) => {
      const o = op(path, method);
      expect(o?.operationId).toBe(id);
      expect(o?.['x-soorma-since']).toBe('0.2.0');
      expect(o?.security).toEqual([{ environmentCredential: [] }]);
      expect(o?.parameters).toEqual([{ $ref: VERSION_PARAM }]);
      if (body === undefined) expect(o).not.toHaveProperty('requestBody');
      else
        expect(o?.requestBody).toEqual({
          required: true,
          content: { 'application/json': { schema: { $ref: LOCAL(body) } } },
        });
      expect(Object.keys((o?.responses ?? {}) as Json).sort()).toEqual([...statuses]);
      expect(o?.responses?.['200']?.content?.['application/json']?.schema).toEqual({
        $ref: success,
      });
    },
  );

  it.each(OPERATIONS)(
    '$id: every response carries the Soorma headers; a 401 WWW-Authenticate, a 503 Retry-After',
    ({ path, method }) => {
      const o = op(path, method);
      expect(o).toBeDefined();
      for (const status of Object.keys((o?.responses ?? {}) as Json)) {
        const headers = Object.keys((response(o!, status).headers ?? {}) as Json);
        expect(headers, status).toEqual(
          expect.arrayContaining(['Soorma-Contract-Version', 'Soorma-Request-Id']),
        );
        if (status === '401') expect(headers).toContain('WWW-Authenticate');
        else expect(headers, status).not.toContain('WWW-Authenticate');
        if (status === '503') expect(headers).toContain('Retry-After');
      }
    },
  );

  it("Conflict names setTraceSettings' condition_not_met, settings_not_later; BadRequest names unknown_field", () => {
    const conflict = doc.components.responses.Conflict.description as string;
    expect(conflict).toContain('setTraceSettings');
    expect(conflict).toContain('settings_not_later');
    expect(conflict).toContain('principal_exists');
    const bad = doc.components.responses.BadRequest.description as string;
    expect(bad).toMatch(/setTraceSettings and readTraces, also unknown_field/);
  });

  it('CG-TC-A4 A: UnmetCondition names settings_not_later, setTraceSettings’ (BR-TC-07)', () => {
    const unmet: Json = component('schemas', 'UnmetCondition');
    expect(unmet.description).toContain('settings_not_later');
    expect(unmet.anyOf[0].enum).toContain('settings_not_later');
  });
});

describe('BR-TC-05; TC-TC-009, 018 (schema halves): SetTraceSettingsRequest, closed, at least one setting', () => {
  const set = ok(SET);

  it('is closed, minProperties 1, a closed sampling object by SamplingThreshold, capture a closed enumeration', () => {
    expect(schemas()[SET]).toMatchObject({
      type: 'object',
      additionalProperties: false,
      minProperties: 1,
      properties: {
        sampling: {
          type: 'object',
          additionalProperties: false,
          required: ['threshold'],
          properties: { threshold: { $ref: COMPONENT('SamplingThreshold') } },
        },
        capture: { type: 'string', enum: ['keep_content', 'drop_content'] },
      },
    });
    expect(Object.keys((schemas()[SET]?.properties ?? {}) as Json).sort()).toEqual([
      'capture',
      'sampling',
    ]);
  });

  it('accepts one setting or both', () => {
    expect(set({ capture: 'drop_content' })).toBe(true);
    expect(set({ capture: 'keep_content' })).toBe(true);
    expect(set({ sampling: { threshold: '0' } })).toBe(true);
    expect(set({ sampling: { threshold: 'ffffffffffffff' }, capture: 'drop_content' })).toBe(true);
  });

  it('TC-TC-009: refuses `keep half` at /capture and a malformed threshold at /sampling/threshold', () => {
    expect(set({ capture: 'keep half' })).toBe(false);
    expect(failingAt(SET, { capture: 'keep half' })).toContain('/capture');
    for (const threshold of ['XYZ', '', '0123456789abcde', 'ABC']) {
      expect(set({ sampling: { threshold } }), threshold).toBe(false);
      expect(failingAt(SET, { sampling: { threshold } }), threshold).toContain(
        '/sampling/threshold',
      );
    }
  });

  it('TC-TC-018: refuses {}, an effectiveFrom member, a scope member, and a sampling with no threshold or an extra member', () => {
    expect(set({})).toBe(false);
    expect(set({ capture: 'drop_content', effectiveFrom: TO })).toBe(false);
    expect(set({ capture: 'drop_content', scope: { environment: 'E2' } })).toBe(false);
    expect(set({ sampling: {} })).toBe(false);
    expect(set({ sampling: { threshold: '0', later: 1 } })).toBe(false);
  });
});

describe('BR-TC-13; CG-TC-A8 A item 1; TC-TC-004, 021, 030 (schema halves): HumanTraceReadRequest', () => {
  const read = ok(READ);
  /** S5's local references, written as S2 must write them. */
  const fromS5 = (value: unknown): unknown =>
    JSON.parse(
      JSON.stringify(value).replaceAll(
        '"#/components/schemas/',
        '"plane-gateway.openapi.yaml#/components/schemas/',
      ),
    );

  it("equals S5's TraceReadRequest less draft, member by member, so the two cannot drift", () => {
    const mine = schemas()[READ] as Json | undefined;
    const theirs = s5.components.schemas.TraceReadRequest as Json;
    const { draft, ...members } = theirs.properties as Json;
    expect(draft).toBeDefined();
    expect(mine?.type).toBe('object');
    expect(mine?.additionalProperties).toBe(false);
    expect(mine).not.toHaveProperty('required');
    expect(mine?.properties).toEqual(fromS5(members));
    expect(mine?.oneOf).toEqual(fromS5(theirs.oneOf));
    expect(mine?.dependentRequired).toEqual(theirs.dependentRequired);
    expect(mine?.properties?.kinds?.items).toEqual({ $ref: S5_SCHEMA('TraceItemKind') });
  });

  it('TC-TC-004: accepts a trace, or a window narrowed by logical agents and kinds, with a limit and a cursor', () => {
    expect(read({ traceId: TRACE })).toBe(true);
    expect(read({ from: FROM, to: TO })).toBe(true);
    expect(
      read({
        from: FROM,
        to: TO,
        logicalAgents: ['support-bot'],
        kinds: ['model_call', 'a_later_kind'],
        limit: 512,
        cursor: 'abc_DEF-123',
      }),
    ).toBe(true);
  });

  it('TC-TC-021: refuses a draft member, a scope member, no selection, and both selections', () => {
    expect(read({ traceId: TRACE, draft: { clientContractVersion: '0.2.0' } })).toBe(false);
    expect(failingAt(READ, { traceId: TRACE, draft: {} })).toEqual(['']);
    expect(read({ traceId: TRACE, scope: { environment: 'E2' } })).toBe(false);
    expect(read({})).toBe(false);
    expect(read({ traceId: TRACE, from: FROM, to: TO })).toBe(false);
    expect(read({ from: FROM })).toBe(false);
    expect(read({ traceId: TRACE, limit: 513 })).toBe(false);
  });

  it("TC-TC-030: the largest valid body fits S2's 16 KiB bound (NFR-TC-11)", () => {
    const largest = {
      from: '2026-12-26T00:00:00.123456789+05:30',
      to: '2026-12-27T00:00:00.123456789+05:30',
      logicalAgents: Array.from(
        { length: 64 },
        (_, i) => `a${String(i).padStart(2, '0')}${'x'.repeat(61)}`,
      ),
      kinds: Array.from(
        { length: 16 },
        (_, i) => `k${String(i).padStart(2, '0')}${'x'.repeat(61)}`,
      ),
      limit: 512,
      cursor: 'c'.repeat(512),
    };
    expect(read(largest)).toBe(true);
    expect(read({ ...largest, logicalAgents: [...largest.logicalAgents, 'one-more'] })).toBe(false);
    expect(Buffer.byteLength(JSON.stringify(largest))).toBeLessThan(16 * 1024);
  });
});

describe('BR-TC-09, 11; CG-TC-B3 A; TC-TC-001, 014 (schema halves): TraceSettingsView, received side', () => {
  const ofView = ok(VIEW);

  it('TC-TC-001: each setting with its value, effective from, and who set it (a record and a HumanPrincipalReference)', () => {
    expect(ofView(view())).toBe(true);
    const sampling = schemas()[VIEW]?.properties?.current?.properties?.sampling as Json | undefined;
    expect(sampling?.properties?.threshold).toEqual({ $ref: COMPONENT('SamplingThreshold') });
    const capture = schemas()[VIEW]?.properties?.current?.properties?.capture as Json | undefined;
    expect(capture?.properties?.value).toEqual({ $ref: COMPONENT('CaptureValue') });
    expect(JSON.stringify(schemas()[VIEW] ?? {})).toContain(
      JSON.stringify({ $ref: COMPONENT('HumanPrincipalReference') }),
    );
  });

  it('TC-TC-014: a setting never changed reads its default with effectiveFrom and setBy null', () => {
    expect(ofView(defaults())).toBe(true);
  });

  it('is open at every level, and to capture values it does not know', () => {
    expect(ofView({ ...view(), later: 1 })).toBe(true);
    expect(ofView(view({ retention: { days: 30 } }))).toBe(true);
    expect(ofView(view({ capture: setting({ value: 'a_later_value', later: 1 }) }))).toBe(true);
    const author = setting().setBy as Json;
    expect(
      ofView(view({ sampling: setting({ threshold: '0', setBy: { ...author, later: 1 } }) })),
    ).toBe(true);
  });

  it('requires current, both settings, and each setting’s members; setBy.principal is an object', () => {
    expect(ofView({})).toBe(false);
    expect(ofView({ current: { sampling: defaults().current.sampling } })).toBe(false);
    for (const member of ['threshold', 'effectiveFrom', 'setBy']) {
      const sampling = { ...defaults().current.sampling };
      delete sampling[member];
      expect(ofView({ current: { ...defaults().current, sampling } }), member).toBe(false);
    }
    const bare = { record: 'rec-1', principal: 'h@example.com' };
    expect(ofView(view({ capture: setting({ value: 'keep_content', setBy: bare }) }))).toBe(false);
    expect(
      ofView(view({ capture: setting({ value: 'keep_content', setBy: { record: 'rec-1' } }) })),
    ).toBe(false);
  });
});

describe('S-2: each new definition on exactly one side', () => {
  it('the two requests on the request side, the view on the received side', () => {
    const at = (name: string) => `control-gateway.openapi.yaml#/components/schemas/${name}`;
    expect(requestSide).toEqual(expect.arrayContaining([at(SET), at(READ)]));
    expect(receivedSide).toContain(at(VIEW));
  });

  it('has valid and invalid fixtures for each, each validating as labelled', () => {
    const fixtures = loadFixtures();
    for (const name of [SET, READ, VIEW]) {
      const of = fixtures.filter((f) => f.schema === `control-gateway#${name}`);
      expect(
        of.some((f) => f.expectedValid),
        name,
      ).toBe(true);
      expect(
        of.some((f) => !f.expectedValid),
        name,
      ).toBe(true);
      for (const f of of) expect(valid(f.schema, f.data), f.path).toBe(f.expectedValid);
    }
  });
});

describe('CG-TC-B1 A, RV145-Q1 A: errors.md states which S2 bodies follow which rule', () => {
  it("the unknown_field row names S2's setTraceSettings and readTraces bodies", () => {
    expect(errorsMd).toMatch(
      /\| `unknown_field` +\| 400 +\| [^|]*on S2, a member the body of `setTraceSettings` or `readTraces` does not define/,
    );
  });

  it("step 6 gives S2's U5 bodies the unknown_field precedence, and S2's other bodies malformed_request", () => {
    expect(errorsMd).toContain(
      'On S2, the bodies of `setTraceSettings` and `readTraces` are judged under the same precedence, with no stamped field:',
    );
    expect(errorsMd).toContain(
      "S2's other bodies (`grantToHuman`, `registerAgent`, `issueRegistrationSecret`, `registerHuman`) answer any",
    );
  });
});

describe('the change is recorded and passes every structural check', () => {
  it('under its own headings in CHANGELOG.md, at 0.2.0', () => {
    for (const heading of [
      '### Added by M2 U5 `trace-control` (for #65)',
      '### Changed by M2 U5 `trace-control` (for #65)',
    ]) {
      const at = changelog.indexOf(heading);
      expect(at, heading).toBeGreaterThan(
        changelog.indexOf('### Added by M2 U4 `trace-data` (for #64)'),
      );
      expect(at, heading).toBeLessThan(changelog.indexOf('## 0.1.0'));
    }
  });

  it('no structural finding', () => {
    expect(contractFindings(contract)).toEqual([]);
  });
});
