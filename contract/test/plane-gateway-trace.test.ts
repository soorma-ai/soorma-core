// SPDX-License-Identifier: Apache-2.0
// S5 plane-gateway's trace operations in the contract (M2 U4 trace-data):
// submitSpans and readTraces, their request and response definitions, and the
// shared settings definitions (DO-7). BR-TD-01, 07, 21, 22, 23, 25, 26, 27;
// NFR-TD-10, 14; the contract halves of TC-TD-001, 002, 003, 005, 008, 013,
// 025, 027.
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { contractFindings } from '../scripts/checks/rules.ts';
import { REASONS, SAMPLING_THRESHOLD } from '../scripts/checks/span-contract.ts';
import { COMPONENTS_ID } from '../scripts/validator.ts';
import { component, contract, contractFile, fixture, valid, validator } from './helpers.ts';

type Json = Record<string, any>;

const doc = parse(contractFile('plane-gateway.openapi.yaml')) as Json;
const SHARED = 'conventions/components.openapi.yaml#/components/';
const VERSION_PARAM = `${SHARED}parameters/SoormaContractVersion`;
const SPAN_VERSION_PARAM = `${SHARED}parameters/SoormaSpanContractVersion`;
const SUBMIT = '/spans';
const READ = '/trace-reads';
const op = (path: string): Json => doc.paths?.[path]?.post as Json;
const draft = fixture('draft/valid/sample');
const shared =
  (name: string) =>
  (value: unknown): boolean => {
    const fn = validator.ajv.getSchema(`${COMPONENTS_ID}#/$defs/${name}`);
    if (!fn) throw new Error(`no compiled ${name}`);
    return fn(value) as boolean;
  };
/** A copy of `value` without `member`. */
const without = (value: object, member: string): Json => {
  const out = { ...value } as Json;
  delete out[member];
  return out;
};
const openShape = (values: string[]) => ({
  anyOf: [{ enum: values }, { type: 'string' }],
});

/** U2's fixture reasons (kebab case) as the wire writes them (BR-TD-07, snake case). */
const WIRE_REASONS = [...REASONS.map((r) => r.replaceAll('-', '_')), 'beyond_bound', 'duplicate'];
const KINDS = [
  'agent_invocation',
  'model_call',
  'tool_call',
  'publish',
  'delivery_processing',
  'platform_call',
  'continuation',
  'unrecognised',
];

describe('BR-TD-01: submitSpans, POST /spans, credential-only', () => {
  it('names agentCredential, x-soorma-since 0.2.0, and both version headers', () => {
    const o = op(SUBMIT);
    expect(o.operationId).toBe('submitSpans');
    expect(o.security).toEqual([{ agentCredential: [] }]);
    expect(o['x-soorma-since']).toBe('0.2.0');
    expect(o.parameters).toEqual([{ $ref: VERSION_PARAM }, { $ref: SPAN_VERSION_PARAM }]);
  });

  it('takes an OTLP/HTTP JSON body, judged item by item against span contract v1, with no draft', () => {
    const body = op(SUBMIT).requestBody as Json;
    expect(body.required).toBe(true);
    expect(Object.keys(body.content as Json)).toEqual(['application/json']);
    expect(body.content['application/json'].schema).toEqual({
      $ref: 'span-contract/v1/span-item.schema.json#/$defs/ExportTraceServiceRequest',
    });
    expect(JSON.stringify(body)).not.toContain('Draft');
  });

  it('answers 200 SubmissionResult, and refuses with 400, 401, 413, 500 and 503; never 403', () => {
    const r = op(SUBMIT).responses as Json;
    expect(Object.keys(r).sort()).toEqual(['200', '400', '401', '413', '500', '503']);
    expect(r['200'].content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/SubmissionResult',
    });
    expect(r['503']).toEqual({ $ref: '#/components/responses/Unavailable' });
    expect(doc.components.responses.Unavailable.headers['Retry-After']).toBeDefined();
  });

  it('names the body bound and the span contract version refusal in its responses (TC-TD-008, 014)', () => {
    expect(String(doc.components.responses.PayloadTooLarge.description)).toContain('16777216');
    expect(String(doc.components.responses.BadRequest.description)).toContain(
      'supportedSpanContractVersions',
    );
  });
});

describe('BR-TD-21, 07: SubmissionResult and its rejected entries', () => {
  const result = {
    accepted: 3,
    rejected: [
      {
        pointer: '/resourceSpans/0/scopeSpans/0/spans/3',
        reason: 'reserved_attribute',
        traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
        spanId: '00f067aa0ba902b7',
      },
      { pointer: '/resourceSpans/0/scopeSpans/0/spans/4', reason: 'identifier_malformed' },
    ],
    droppedBySampling: 1,
    alreadyRecorded: 0,
    settings: { sampling: { threshold: '0' }, capture: 'keep_content' },
  };

  it('holds accepted, rejected, droppedBySampling, alreadyRecorded and settings, all required', () => {
    expect(valid('plane-gateway#SubmissionResult', result)).toBe(true);
    for (const member of Object.keys(result)) {
      const rest = without(result, member);
      expect(valid('plane-gateway#SubmissionResult', rest), member).toBe(false);
    }
  });

  it('is received side, open: an unknown member and an unknown reason are tolerated', () => {
    expect(valid('plane-gateway#SubmissionResult', { ...result, later: true })).toBe(true);
    expect(
      valid('plane-gateway#RejectedItem', {
        pointer: '/resourceSpans/0',
        reason: 'a_later_reason',
      }),
    ).toBe(true);
  });

  it("SpanRejectionReason is the open enumeration of the twelve wire reasons, U2's in snake case", () => {
    expect(doc.components.schemas.SpanRejectionReason).toMatchObject(openShape(WIRE_REASONS));
    expect(WIRE_REASONS).toHaveLength(12);
  });

  it('a rejected entry needs its pointer and reason; its identifiers are optional', () => {
    expect(valid('plane-gateway#RejectedItem', { reason: 'type' })).toBe(false);
    expect(valid('plane-gateway#RejectedItem', { pointer: '/resourceSpans/0' })).toBe(false);
  });
});

describe('BR-TD-22, DO-7: Settings, CaptureValue and SamplingThreshold in the shared components', () => {
  it('the defaults have one wire form: threshold "0", capture keep_content', () => {
    expect(shared('Settings')({ sampling: { threshold: '0' }, capture: 'keep_content' })).toBe(
      true,
    );
    expect(shared('Settings')({ sampling: { threshold: '0' } })).toBe(false);
    expect(shared('Settings')({ capture: 'keep_content' })).toBe(false);
  });

  it("SamplingThreshold's pattern is span contract v1 §Sampling's", () => {
    expect(component('schemas', 'SamplingThreshold').pattern).toBe(SAMPLING_THRESHOLD.source);
    const t = shared('SamplingThreshold');
    expect(t('0')).toBe(true);
    expect(t('ffffffffffffff')).toBe(true);
    for (const bad of ['', 'fffffffffffffff', 'A', '0x1', ' 0']) expect(t(bad), bad).toBe(false);
  });

  it('CaptureValue is an open enumeration of keep_content and drop_content', () => {
    expect(component('schemas', 'CaptureValue')).toMatchObject(
      openShape(['keep_content', 'drop_content']),
    );
    expect(shared('CaptureValue')('a_later_value')).toBe(true);
  });
});

describe('BR-TD-23, 25, 26; NFR-TD-10, 14: readTraces, POST /trace-reads, envelope-bearing', () => {
  it('names agentCredential, x-soorma-since 0.2.0, and the version parameter', () => {
    const o = op(READ);
    expect(o.operationId).toBe('readTraces');
    expect(o.security).toEqual([{ agentCredential: [] }]);
    expect(o['x-soorma-since']).toBe('0.2.0');
    expect(o.parameters).toEqual([{ $ref: VERSION_PARAM }]);
    expect(o.requestBody.content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/TraceReadRequest',
    });
  });

  it('answers 200 TracePage, and refuses with 400, 401, 403, 413, 500 and 503', () => {
    const r = op(READ).responses as Json;
    expect(Object.keys(r).sort()).toEqual(['200', '400', '401', '403', '413', '500', '503']);
    expect(r['200'].content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/TracePage',
    });
  });

  const R = 'plane-gateway#TraceReadRequest';
  const window = { draft, from: '2026-12-25T00:00:00Z', to: '2026-12-25T01:00:00.5+01:00' };

  it('accepts a trace selection, and a window narrowed by agents and kinds, with limit and cursor', () => {
    expect(valid(R, { draft, traceId: '4bf92f3577b34da6a3ce929d0e0e4736' })).toBe(true);
    expect(
      valid(R, {
        ...window,
        logicalAgents: ['planner'],
        kinds: KINDS,
        limit: 512,
        cursor: 'abc_-1',
      }),
    ).toBe(true);
  });

  it('refuses exactly one selection broken: both, neither, a half window (TC-TD-025 step 3)', () => {
    expect(valid(R, { ...window, traceId: '4bf92f3577b34da6a3ce929d0e0e4736' })).toBe(false);
    expect(valid(R, { draft })).toBe(false);
    expect(valid(R, { draft, from: window.from })).toBe(false);
    expect(valid(R, { draft, to: window.to })).toBe(false);
  });

  it('refuses the bounds: limit 0 and 513, 65 agents, 17 kinds (TC-TD-025 steps 1 and 2)', () => {
    expect(valid(R, { ...window, limit: 0 })).toBe(false);
    expect(valid(R, { ...window, limit: 513 })).toBe(false);
    expect(valid(R, { ...window, limit: 1 })).toBe(true);
    const agents = (n: number) => Array.from({ length: n }, (_, i) => `agent-${i}`);
    expect(valid(R, { ...window, logicalAgents: agents(64) })).toBe(true);
    expect(valid(R, { ...window, logicalAgents: agents(65) })).toBe(false);
    expect(valid(R, { ...window, kinds: [...KINDS, ...KINDS] })).toBe(true);
    expect(valid(R, { ...window, kinds: [...KINDS, ...KINDS, 'tool_call'] })).toBe(false);
  });

  it('is closed and requires its draft (TC-TD-027)', () => {
    const noDraft = without(window, 'draft');
    expect(valid(R, noDraft)).toBe(false);
    expect(valid(R, { ...window, environment: 'e2' })).toBe(false);
  });

  it('the recorded-at instants are RFC 3339 with an offset, and the kinds an open set', () => {
    for (const bad of ['2026-12-25', '2026-12-25T00:00:00', '2026-12-25 00:00:00Z'])
      expect(valid(R, { ...window, from: bad }), bad).toBe(false);
    expect(valid(R, { ...window, kinds: ['a_later_kind'] })).toBe(true);
    expect(doc.components.schemas.TraceItemKind).toMatchObject({
      anyOf: [{ enum: KINDS }, { type: 'string' }],
    });
  });
});

describe('BR-TD-27: TracePage and TraceItem, received side', () => {
  const item = {
    resource: { attributes: [] },
    scope: { name: 's' },
    span: { traceId: 't', spanId: 's', name: 'n', attributes: [] },
  };

  it('a page holds items and, while more remain, nextCursor; each item is { resource, scope, span }', () => {
    expect(valid('plane-gateway#TracePage', { items: [item] })).toBe(true);
    expect(valid('plane-gateway#TracePage', { items: [item], nextCursor: 'x' })).toBe(true);
    expect(valid('plane-gateway#TracePage', {})).toBe(false);
    for (const member of ['resource', 'scope', 'span']) {
      const rest = without(item, member);
      expect(valid('plane-gateway#TraceItem', rest), member).toBe(false);
    }
    expect(valid('plane-gateway#TraceItem', { ...item, later: 1 })).toBe(true);
  });

  it('names the seven soorma.* stamps, and the class and content state as open sets', () => {
    const text = String(doc.components.schemas.TraceItem.description);
    for (const stamp of [
      'soorma.environment',
      'soorma.logical_agent',
      'soorma.instance',
      'soorma.class',
      'soorma.content_state',
      'soorma.recorded_at',
      'soorma.span_contract_version',
    ])
      expect(text, stamp).toContain(stamp);
    expect(doc.components.schemas.ItemClass).toMatchObject(openShape(['asserted', 'observed']));
    expect(doc.components.schemas.ContentState).toMatchObject(
      openShape(['captured', 'not_captured']),
    );
  });
});

describe('the trace operations pass every structural contract check', () => {
  it('finds nothing', () => {
    expect(contractFindings(contract)).toEqual([]);
  });
});
