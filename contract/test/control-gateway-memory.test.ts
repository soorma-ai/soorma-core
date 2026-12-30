// SPDX-License-Identifier: Apache-2.0
// S2's memory operations in the contract, M2 U6 memory-control (for #66):
// registerDomain, readDomains, readDomain, listCandidates, reviewCandidate,
// approveCandidate, rejectCandidate and readApprovalHistory, their request and
// response definitions, S2's body and query rules for them in errors.md, and
// UnmetCondition's not_registered and not_a_candidate. BR-MC-01, 04, 05, 10 to 12,
// 14, 15, 15a, 33, 35; NFR-MC-09, 17; MC-CG-A5 A, A6 A (RV194); the schema halves
// of TC-MC-001, 004, 005, 010, 015, 019, 025, 026, 034.
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { loadFixtures } from '../scripts/checks/compat.ts';
import { contractFindings } from '../scripts/checks/rules.ts';
import { receivedSide, requestSide } from '../scripts/checks/sides.ts';
import { COMPONENTS_ID } from '../scripts/validator.ts';
import {
  component,
  contract,
  contractFile,
  convention,
  errors,
  valid,
  validator,
} from './helpers.ts';

type Json = Record<string, any>;

const doc = parse(contractFile('control-gateway.openapi.yaml')) as Json;
const errorsMd = convention('errors.md');
const changelog = contractFile('CHANGELOG.md');
const VERSION_PARAM =
  'conventions/components.openapi.yaml#/components/parameters/SoormaContractVersion';
const COMPONENT = (name: string) =>
  `conventions/components.openapi.yaml#/components/schemas/${name}`;
const S5_SCHEMA = (name: string) => `plane-gateway.openapi.yaml#/components/schemas/${name}`;
const ENVELOPE_DEF = (name: string) => `envelope.schema.json#/$defs/${name}`;
const LOCAL = (name: string) => `#/components/schemas/${name}`;
const PARAM = (name: string) => `#/components/parameters/${name}`;

/** Validates a value against a definition in the shared components, by name. */
function validAs(name: string, value: unknown): boolean {
  const fn = validator.ajv.getSchema(`${COMPONENTS_ID}#/$defs/${name}`);
  if (!fn) throw new Error(`no components definition ${name}`);
  return fn(value) as boolean;
}

const REGISTER = 'RegisterDomainRequest';
const APPROVE = 'ApproveCandidateRequest';
const REJECT = 'RejectCandidateRequest';

const schemas = (): Json => (doc.components?.schemas ?? {}) as Json;
const parameters = (): Json => (doc.components?.parameters ?? {}) as Json;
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

const DOMAIN_PARAM = { $ref: PARAM('KnowledgeDomainName') };
const CANDIDACY_PARAM = { $ref: PARAM('CandidacyIdentifier') };
const LIMIT_PARAM = { $ref: PARAM('ListLimit') };
const CURSOR_PARAM = { $ref: PARAM('ListCursor') };
const VERSION = { $ref: VERSION_PARAM };

const WITH_CONFLICT = ['200', '400', '401', '403', '409', '413', '500', '503'];
const WITHOUT_CONFLICT = ['200', '400', '401', '403', '413', '500', '503'];

const OPERATIONS = [
  {
    id: 'registerDomain',
    path: '/knowledge-domains',
    method: 'post',
    params: [VERSION],
    body: REGISTER,
    success: LOCAL('KnowledgeDomain'),
    statuses: WITH_CONFLICT,
  },
  {
    id: 'readDomains',
    path: '/knowledge-domains',
    method: 'get',
    params: [VERSION, LIMIT_PARAM, CURSOR_PARAM],
    body: undefined,
    success: LOCAL('KnowledgeDomainPage'),
    statuses: WITHOUT_CONFLICT,
  },
  {
    id: 'readDomain',
    path: '/knowledge-domains/{D}',
    method: 'get',
    params: [VERSION, DOMAIN_PARAM],
    body: undefined,
    success: LOCAL('KnowledgeDomain'),
    statuses: WITH_CONFLICT,
  },
  {
    id: 'listCandidates',
    path: '/knowledge-domains/{D}/candidates',
    method: 'get',
    params: [VERSION, DOMAIN_PARAM, LIMIT_PARAM, CURSOR_PARAM],
    body: undefined,
    success: LOCAL('CandidatePage'),
    statuses: WITHOUT_CONFLICT,
  },
  {
    id: 'reviewCandidate',
    path: '/memory/candidates/{id}',
    method: 'get',
    params: [VERSION, CANDIDACY_PARAM],
    body: undefined,
    success: LOCAL('CandidateReview'),
    statuses: WITH_CONFLICT,
  },
  {
    id: 'approveCandidate',
    path: '/memory/candidates/{id}/approval',
    method: 'post',
    params: [VERSION, CANDIDACY_PARAM],
    body: APPROVE,
    success: LOCAL('ApprovalRecord'),
    statuses: WITH_CONFLICT,
  },
  {
    id: 'rejectCandidate',
    path: '/memory/candidates/{id}/rejection',
    method: 'post',
    params: [VERSION, CANDIDACY_PARAM],
    body: REJECT,
    success: LOCAL('ApprovalRecord'),
    statuses: WITH_CONFLICT,
  },
  {
    id: 'readApprovalHistory',
    path: '/knowledge-domains/{D}/approval-records',
    method: 'get',
    params: [VERSION, DOMAIN_PARAM, LIMIT_PARAM, CURSOR_PARAM],
    body: undefined,
    success: LOCAL('ApprovalHistoryPage'),
    statuses: WITHOUT_CONFLICT,
  },
] as const;

const human = { organization: 'o1', principal: 'h@example.com' };
const CANDIDACY = 'AbCdEfGhIjKlMnOpQrStUv';
const TRACE = '0af7651916cd43dd8448eb211c80319c';
const SPAN = 'b7ad6b7169203331';

const domain = (extra: Json = {}): Json => ({
  name: 'tax',
  state: 'active',
  registeredBy: human,
  attribution: 'rec-1',
  ...extra,
});
const writer = { logicalAgent: 'support-bot', instance: 'host-1:4100' };
const summary = (extra: Json = {}): Json => ({
  id: CANDIDACY,
  record: 'rec-m1',
  domain: 'tax',
  proposedAt: '2026-12-30T12:00:00.000Z',
  tier: 'episodic',
  writer,
  ...extra,
});
const traceItem = {
  resource: { attributes: [] },
  scope: { name: 'agent' },
  span: { traceId: TRACE, spanId: SPAN, name: 'model_call' },
};
const review = (extra: Json = {}): Json => ({
  content: 'placeholder record content',
  tier: 'episodic',
  writer,
  proposer: {
    origin: { originMode: 'autonomous' },
    chain: [{ agent: 'support-bot', instance: 'host-1:4100' }],
  },
  domain: 'tax',
  citations: [
    { traceId: TRACE, spanId: SPAN, item: traceItem },
    { traceId: TRACE, spanId: 'b7ad6b7169203332', notRendered: 'unreached' },
    { traceId: TRACE, spanId: 'b7ad6b7169203333', notRendered: 'over_budget' },
    { traceId: TRACE, spanId: 'b7ad6b7169203334', notRendered: 'not_recorded' },
  ],
  widening: 'placeholder widening statement',
  ...extra,
});
const provenance = (extra: Json = {}): Json => ({
  grant: 'g-1',
  grantedBy: { kind: 'principal', principal: human, credential: 'ec-1' },
  grantedAt: '2026-12-30T11:00:00.000Z',
  selfGrant: false,
  ...extra,
});
const record = (extra: Json = {}): Json => ({
  id: 'ar-1',
  record: 'rec-m1',
  candidacy: CANDIDACY,
  outcome: 'approved',
  domain: 'tax',
  approver: human,
  grantProvenance: [provenance()],
  decidedBy: 'core.single-actor.v1',
  recordedAt: '2026-12-30T12:30:00.000Z',
  attribution: 'rec-2',
  ...extra,
});

describe('BR-MC-01, 04, 05, 10, 11, 15, 33; RV177-Q2 A: the eight operations on S2, control face, since 0.2.0', () => {
  it('each path has exactly its methods', () => {
    const methods = (path: string): string[] =>
      Object.keys((doc.paths?.[path] ?? {}) as Json).sort();
    expect(methods('/knowledge-domains')).toEqual(['get', 'post']);
    for (const path of [
      '/knowledge-domains/{D}',
      '/knowledge-domains/{D}/candidates',
      '/knowledge-domains/{D}/approval-records',
      '/memory/candidates/{id}',
    ])
      expect(methods(path), path).toEqual(['get']);
    for (const path of ['/memory/candidates/{id}/approval', '/memory/candidates/{id}/rejection'])
      expect(methods(path), path).toEqual(['post']);
  });

  it.each(OPERATIONS)(
    '$id: environmentCredential only, its parameters, its body and its responses',
    ({ id, path, method, params, body, success, statuses }) => {
      const o = op(path, method);
      expect(o?.operationId).toBe(id);
      expect(o?.['x-soorma-since']).toBe('0.2.0');
      expect(o?.security).toEqual([{ environmentCredential: [] }]);
      expect(o?.parameters).toEqual(params);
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

  it('BR-MC-14 (MC-QA-3), TC-MC-034: each GET states that it refuses a query parameter it does not define', () => {
    for (const { id, path, method } of OPERATIONS.filter((o) => o.method === 'get')) {
      const description = String(op(path, method)?.description ?? '');
      expect(description, id).toContain(
        'A query parameter the operation does not define is malformed_request.',
      );
    }
  });

  it('Conflict names name_taken, not_registered, not_a_candidate and not_settled; BadRequest names unknown_field on the three bodies', () => {
    const conflict = String(doc.components.responses.Conflict.description);
    for (const term of [
      'principal_exists',
      'settings_not_later',
      'on registerDomain, name_taken',
      'on readDomain, condition_not_met with the reason not_registered',
      'on reviewCandidate, approveCandidate and rejectCandidate, condition_not_met with the reason not_a_candidate',
      'on approveCandidate and rejectCandidate, not_settled',
    ])
      expect(conflict, term).toContain(term);
    const bad = String(doc.components.responses.BadRequest.description);
    expect(bad).toMatch(/setTraceSettings and readTraces, also unknown_field/);
    expect(bad).toContain(
      'on registerDomain, approveCandidate and rejectCandidate, also unknown_field',
    );
  });

  it('UnmetCondition names not_registered and not_a_candidate, U6’s (BR-MC-05, 11, 18)', () => {
    const unmet: Json = component('schemas', 'UnmetCondition');
    for (const value of ['not_registered', 'not_a_candidate']) {
      expect(unmet.description, value).toContain(value);
      expect(unmet.anyOf[0].enum, value).toContain(value);
    }
  });
});

describe('the parameters: D, the candidacy identifier, limit and cursor (BR-MC-05, 14; NFR-MC-09; MC-CG-A5 A)', () => {
  it('D is a path parameter, a DomainName; id a path parameter, a CandidacyIdentifier', () => {
    expect(parameters().KnowledgeDomainName).toEqual({
      name: 'D',
      in: 'path',
      required: true,
      description: expect.any(String),
      schema: { $ref: COMPONENT('DomainName') },
    });
    expect(parameters().CandidacyIdentifier).toEqual({
      name: 'id',
      in: 'path',
      required: true,
      description: expect.any(String),
      schema: { $ref: LOCAL('CandidacyIdentifier') },
    });
  });

  it('limit and cursor are optional query parameters: ListLimit and the shared Cursor', () => {
    expect(parameters().ListLimit).toEqual({
      name: 'limit',
      in: 'query',
      required: false,
      description: expect.any(String),
      schema: { $ref: LOCAL('ListLimit') },
    });
    expect(parameters().ListCursor).toEqual({
      name: 'cursor',
      in: 'query',
      required: false,
      description: expect.any(String),
      schema: { $ref: COMPONENT('Cursor') },
    });
  });

  it('TC-MC-010 (schema half): D is refused unless a DomainName', () => {
    const name = (value: unknown): boolean => validAs('DomainName', value);
    expect(name('tax')).toBe(true);
    for (const bad of ['Tax', 'tax!', '', '9tax', 'x'.repeat(65)])
      expect(name(bad), bad).toBe(false);
  });

  it('MC-CG-A5 A: a candidacy identifier is 22 base64url characters, anything else malformed', () => {
    const id = ok('CandidacyIdentifier');
    expect(id(CANDIDACY)).toBe(true);
    expect(id('A-_b'.repeat(5) + 'c_')).toBe(true);
    for (const bad of [CANDIDACY.slice(1), `${CANDIDACY}x`, 'AbCdEfGhIjKlMnOpQrSt+/', '', 7])
      expect(id(bad), String(bad)).toBe(false);
  });

  it('TC-MC-026 (schema half): limit is 1 to 512, an integer; cursor 1 to 512 characters', () => {
    const limit = ok('ListLimit');
    expect(limit(1)).toBe(true);
    expect(limit(512)).toBe(true);
    for (const bad of [0, 513, 1.5, '5']) expect(limit(bad), String(bad)).toBe(false);
    const cursor = (value: unknown): boolean => validAs('Cursor', value);
    expect(cursor('c'.repeat(512))).toBe(true);
    expect(cursor('c'.repeat(513))).toBe(false);
  });

  it('TC-MC-034 (schema half): the lists take exactly limit and cursor; readDomain and review take no query parameter', () => {
    const queryOf = (path: string): unknown[] =>
      ((op(path, 'get')?.parameters ?? []) as Json[]).filter(
        (p) => p.$ref === LIMIT_PARAM.$ref || p.$ref === CURSOR_PARAM.$ref,
      );
    for (const path of [
      '/knowledge-domains',
      '/knowledge-domains/{D}/candidates',
      '/knowledge-domains/{D}/approval-records',
    ])
      expect(queryOf(path), path).toEqual([LIMIT_PARAM, CURSOR_PARAM]);
    for (const path of ['/knowledge-domains/{D}', '/memory/candidates/{id}'])
      expect(queryOf(path), path).toEqual([]);
  });
});

describe('BR-MC-01, 15; TC-MC-015, 025 (schema halves): the three request bodies, closed', () => {
  it('RegisterDomainRequest is { name }, a DomainName, closed', () => {
    expect(schemas()[REGISTER]).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['name'],
      properties: { name: { $ref: COMPONENT('DomainName') } },
    });
    const register = ok(REGISTER);
    expect(register({ name: 'tax' })).toBe(true);
    expect(register({})).toBe(false);
    expect(failingAt(REGISTER, { name: 'Tax' })).toContain('/name');
    expect(register({ name: 'tax', state: 'active' })).toBe(false);
  });

  it('ApproveCandidateRequest is { tier }, semantic or procedural, closed; TC-MC-025: episodic refused at /tier', () => {
    expect(schemas()[APPROVE]).toMatchObject({
      type: 'object',
      additionalProperties: false,
      required: ['tier'],
      properties: { tier: { type: 'string', enum: ['semantic', 'procedural'] } },
    });
    const approve = ok(APPROVE);
    expect(approve({ tier: 'semantic' })).toBe(true);
    expect(approve({ tier: 'procedural' })).toBe(true);
    expect(approve({ tier: 'episodic' })).toBe(false);
    expect(failingAt(APPROVE, { tier: 'episodic' })).toContain('/tier');
    expect(approve({})).toBe(false);
  });

  it('TC-MC-015 (schema half): an approval naming a scope or an environment is refused', () => {
    const approve = ok(APPROVE);
    expect(approve({ tier: 'semantic', scope: 'E2' })).toBe(false);
    expect(approve({ tier: 'semantic', environment: 'E2' })).toBe(false);
  });

  it('RejectCandidateRequest is { reason? }, at most 1024 characters, closed; TC-MC-025: 1025 refused at /reason', () => {
    expect(schemas()[REJECT]).toMatchObject({
      type: 'object',
      additionalProperties: false,
      properties: { reason: { type: 'string', maxLength: 1024 } },
    });
    expect(schemas()[REJECT]).not.toHaveProperty('required');
    const reject = ok(REJECT);
    expect(reject({})).toBe(true);
    expect(reject({ reason: 'r'.repeat(1024) })).toBe(true);
    expect(reject({ reason: 'r'.repeat(1025) })).toBe(false);
    expect(failingAt(REJECT, { reason: 'r'.repeat(1025) })).toContain('/reason');
    expect(reject({ reason: 3 })).toBe(false);
    expect(reject({ reason: 'r', scope: 'E2' })).toBe(false);
  });

  it("NFR-MC-17: the largest valid body of each fits S2's 16 KiB bound", () => {
    expect(Buffer.byteLength(JSON.stringify({ name: 'x'.repeat(64) }))).toBeLessThan(16 * 1024);
    expect(Buffer.byteLength(JSON.stringify({ tier: 'procedural' }))).toBeLessThan(16 * 1024);
    // At most four bytes a character as UTF-8.
    expect(Buffer.byteLength(JSON.stringify({ reason: '\u{1F600}'.repeat(1024) }))).toBeLessThan(
      16 * 1024,
    );
  });
});

describe('TC-MC-001, 002 (schema halves): KnowledgeDomain and its page, received side', () => {
  const of = ok('KnowledgeDomain');
  const page = ok('KnowledgeDomainPage');

  it('a domain: name, state, registeredBy (a HumanPrincipalReference) and attribution', () => {
    expect(of(domain())).toBe(true);
    for (const member of ['name', 'state', 'registeredBy', 'attribution']) {
      const d = domain();
      delete d[member];
      expect(of(d), member).toBe(false);
    }
    expect(of(domain({ registeredBy: 'h@example.com' }))).toBe(false);
  });

  it('is open to unknown fields and to states it does not know', () => {
    expect(of(domain({ state: 'retired' }))).toBe(true);
    expect(of(domain({ state: 'a_later_state', later: 1 }))).toBe(true);
  });

  it('a page: items, and nextCursor while more remain', () => {
    expect(page({ items: [domain()] })).toBe(true);
    expect(page({ items: [], nextCursor: 'abc' })).toBe(true);
    expect(page({})).toBe(false);
    expect(page({ items: [domain({ name: 3 })] })).toBe(false);
  });
});

describe('BR-MC-10, 11, 12; TC-MC-004, 019 (schema halves): CandidateSummary, CandidatePage and CandidateReview', () => {
  const ofSummary = ok('CandidateSummary');
  const page = ok('CandidatePage');
  const ofReview = ok('CandidateReview');

  it('a candidate summary: the candidacy id, record, domain, proposedAt, tier and writer', () => {
    expect(ofSummary(summary())).toBe(true);
    expect(page({ items: [summary()], nextCursor: 'abc' })).toBe(true);
    expect(page({})).toBe(false);
    for (const member of ['id', 'record', 'domain', 'proposedAt', 'tier', 'writer']) {
      const s = summary();
      delete s[member];
      expect(ofSummary(s), member).toBe(false);
    }
    expect(ofSummary(summary({ writer: { logicalAgent: 'support-bot' } }))).toBe(false);
    expect(ofSummary(summary({ tier: 'a_later_tier', later: 1 }))).toBe(true);
  });

  it('a review: content, tier, writer, proposer, domain, citations and the widening statement', () => {
    expect(ofReview(review())).toBe(true);
    for (const member of [
      'content',
      'tier',
      'writer',
      'proposer',
      'domain',
      'citations',
      'widening',
    ]) {
      const r = review();
      delete r[member];
      expect(ofReview(r), member).toBe(false);
    }
  });

  it("the proposer's origin and chain have the envelope's shapes (BR-MC-12; MC-Q4 A)", () => {
    const proposer = schemas().CandidateReview?.properties?.proposer as Json | undefined;
    expect(proposer?.properties?.origin?.properties?.originMode).toEqual({
      $ref: ENVELOPE_DEF('OriginMode'),
    });
    expect(proposer?.properties?.origin?.properties?.delegatingPrincipal).toEqual({
      $ref: ENVELOPE_DEF('DelegatingPrincipalReference'),
    });
    expect(proposer?.properties?.chain?.items).toEqual({ $ref: ENVELOPE_DEF('ActorReference') });
    expect(ofReview(review({ proposer: { origin: {}, chain: [] } }))).toBe(false);
    expect(ofReview(review({ proposer: { origin: { originMode: 'autonomous' } } }))).toBe(false);
    expect(
      ofReview(
        review({
          proposer: {
            origin: { originMode: 'delegated', delegatingPrincipal: human },
            chain: [
              { agent: 'a1', instance: 'i1' },
              { agent: 'a2', instance: 'i2' },
            ],
          },
        }),
      ),
    ).toBe(true);
  });

  it("TC-MC-019 (schema half): a rendered citation's item is S5's TraceItem; notRendered is open", () => {
    const citation = schemas().CandidateReview?.properties?.citations?.items as Json | undefined;
    expect(citation?.properties?.item).toEqual({ $ref: S5_SCHEMA('TraceItem') });
    expect(citation?.properties?.notRendered?.anyOf?.[0]?.enum).toEqual([
      'unreached',
      'over_budget',
      'not_recorded',
    ]);
    const marked = (notRendered: unknown) =>
      review({ citations: [{ traceId: TRACE, spanId: SPAN, notRendered }] });
    expect(ofReview(marked('a_later_marker'))).toBe(true);
    expect(ofReview(marked(3))).toBe(false);
    expect(ofReview(review({ citations: [{ traceId: TRACE }] }))).toBe(false);
    expect(ofReview(review({ citations: [{ traceId: TRACE, spanId: SPAN, item: 'x' }] }))).toBe(
      false,
    );
  });
});

describe('BR-MC-21, 22, 31, 33, 35; TC-MC-005, 007 (schema halves): ApprovalRecord and the history', () => {
  const of = ok('ApprovalRecord');
  const entry = ok('ApprovalHistoryEntry');
  const page = ok('ApprovalHistoryPage');

  it("an approval record: §7a's attributes, each required", () => {
    expect(of(record())).toBe(true);
    for (const member of [
      'id',
      'record',
      'candidacy',
      'outcome',
      'domain',
      'approver',
      'grantProvenance',
      'decidedBy',
      'recordedAt',
      'attribution',
    ]) {
      const r = record();
      delete r[member];
      expect(of(r), member).toBe(false);
    }
  });

  it('BR-MC-35 (GAP-MC-001): grantProvenance is a non-empty array; one grant is a list of one', () => {
    expect(of(record({ grantProvenance: [] }))).toBe(false);
    expect(of(record({ grantProvenance: provenance() }))).toBe(false);
    expect(
      of(
        record({
          grantProvenance: [
            provenance({ selfGrant: true }),
            provenance({ grant: 'g-0', grantedBy: { kind: 'configuration' } }),
          ],
        }),
      ),
    ).toBe(true);
    for (const member of ['grant', 'grantedBy', 'grantedAt', 'selfGrant']) {
      const p = provenance();
      delete p[member];
      expect(of(record({ grantProvenance: [p] })), member).toBe(false);
    }
  });

  it('a rejection, a candidacy and a decidedBy of null, and values it does not know are accepted', () => {
    expect(of(record({ outcome: 'rejected' }))).toBe(true);
    expect(of(record({ outcome: 'deprecated', candidacy: null, decidedBy: null }))).toBe(true);
    expect(of(record({ outcome: 'a_later_outcome', later: 1 }))).toBe(true);
    expect(
      of(record({ grantProvenance: [provenance({ grantedBy: { kind: 'a_later_kind' } })] })),
    ).toBe(true);
    expect(of(record({ approver: 'h@example.com' }))).toBe(false);
  });

  it('a history entry: an unchanged ApprovalRecord, and a rejection reason when one was given', () => {
    expect(schemas().ApprovalHistoryEntry?.properties?.approvalRecord).toEqual({
      $ref: LOCAL('ApprovalRecord'),
    });
    expect(entry({ approvalRecord: record() })).toBe(true);
    expect(
      entry({ approvalRecord: record({ outcome: 'rejected' }), rejectionReason: 'placeholder' }),
    ).toBe(true);
    expect(entry({ rejectionReason: 'placeholder' })).toBe(false);
    expect(page({ items: [{ approvalRecord: record() }], nextCursor: 'abc' })).toBe(true);
    expect(page({})).toBe(false);
  });
});

describe('S-2: each new definition on exactly one side, each with fixtures', () => {
  const at = (name: string) => `control-gateway.openapi.yaml#/components/schemas/${name}`;
  const REQUEST = [REGISTER, APPROVE, REJECT, 'CandidacyIdentifier', 'ListLimit'];
  const RECEIVED = [
    'KnowledgeDomain',
    'KnowledgeDomainPage',
    'MemoryTier',
    'MemoryWriter',
    'CandidateSummary',
    'CandidatePage',
    'CandidateReview',
    'GrantProvenanceEntry',
    'ApprovalRecord',
    'ApprovalHistoryEntry',
    'ApprovalHistoryPage',
  ];

  it('the requests, the identifier and the limit on the request side; the answers on the received side', () => {
    expect(requestSide).toEqual(expect.arrayContaining(REQUEST.map(at)));
    expect(receivedSide).toEqual(expect.arrayContaining(RECEIVED.map(at)));
  });

  it('has valid and invalid fixtures for each request body and each answer, each validating as labelled', () => {
    const fixtures = loadFixtures();
    for (const name of [
      REGISTER,
      APPROVE,
      REJECT,
      'KnowledgeDomain',
      'KnowledgeDomainPage',
      'CandidatePage',
      'CandidateReview',
      'ApprovalRecord',
      'ApprovalHistoryPage',
    ]) {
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

describe('BR-MC-01, 14, 15; MC-CG-A6 A: errors.md states the rules for U6’s bodies and query strings', () => {
  it("the unknown_field row names U6's three bodies, after U5's", () => {
    expect(errorsMd).toMatch(
      /\| `unknown_field` +\| 400 +\| [^|]*on S2, a member the body of `setTraceSettings` or `readTraces` does not define; and on S2, a member the body of `registerDomain`, `approveCandidate` or `rejectCandidate` does not define/,
    );
  });

  it("step 6 gives U6's three bodies the unknown_field precedence", () => {
    expect(errorsMd).toContain(
      'The bodies of `registerDomain`, `approveCandidate` and `rejectCandidate` (M2 U6) are judged the same way.',
    );
  });

  it('MC-CG-A6 A: the malformed_request row and step 6 name a query parameter an S2 GET does not define', () => {
    expect(errorsMd).toMatch(
      /\| `malformed_request` +\| 400 +\| [^|]*or, on an S2 GET, a query parameter the operation does not define[^|]*\|/,
    );
    expect(errorsMd).toContain(
      'On an S2 GET, a query parameter the operation does not define is `malformed_request`.',
    );
  });
});

describe('the change is recorded and passes every structural check', () => {
  it('under its own headings in CHANGELOG.md, at 0.2.0, after U5’s', () => {
    for (const heading of [
      '### Added by M2 U6 `memory-control` (for #66)',
      '### Changed by M2 U6 `memory-control` (for #66)',
    ]) {
      const at = changelog.indexOf(heading);
      expect(at, heading).toBeGreaterThan(
        changelog.indexOf('### Changed by M2 U5 `trace-control` (for #65)'),
      );
      expect(at, heading).toBeLessThan(changelog.indexOf('## 0.1.0'));
    }
  });

  it('no structural finding', () => {
    expect(contractFindings(contract)).toEqual([]);
  });
});
