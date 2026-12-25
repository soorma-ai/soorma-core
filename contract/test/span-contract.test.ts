// SPDX-License-Identifier: Apache-2.0
// M2 U2 span-contract: the fixture judge (BR-SC-29 bullet 2; CG-SC-A5 A), then span contract v1's
// fixtures, one test per set, each titled by its TC-SC ID.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ValidateFunction } from 'ajv';
import { describe, expect, it } from 'vitest';
import { contractRoot, documentAt, loadContract } from '../scripts/checks/model.ts';
import {
  judgeFixture,
  loadSpanFixtures,
  SPAN_FIXTURES,
  SPAN_SCHEMA_ID,
  spanContractFindings,
  publicationFindings,
  publicationFindingsOnDisk,
  floorFindings,
  floorFindingsOnDisk,
  measureFloor,
  samplingKeeps,
  SAMPLING_VECTORS_FILE,
  vectorFindings,
  vectorFindingsOnDisk,
  orderFindings,
  orderFindingsOnDisk,
  loadOrderFixtures,
  spanFreezeFindings,
  spanFreezeFindingsOnDisk,
  contentKeysOf,
  boundsTableFindings,
  SPAN_CONTRACT_TEXT,
} from '../scripts/checks/span-contract.ts';
import { createValidator } from '../scripts/validator.ts';

const validate = createValidator().ajv.getSchema(SPAN_SCHEMA_ID) as ValidateFunction;

/** A span well-formed under every rule of v1: an unrecognised INTERNAL span. */
const wellFormedSpan = {
  traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
  spanId: '00f067aa0ba902b7',
  name: 'judge',
  kind: 1,
  startTimeUnixNano: '1798000000000000000',
  endTimeUnixNano: '1798000000000001000',
};

/** One resource group holding one scope group with these spans. */
function request(spans: unknown[], resource: unknown = {}): unknown {
  return { resourceSpans: [{ resource, scopeSpans: [{ scope: {}, spans }] }] };
}

const messages = (findings: { message: string }[]): string =>
  findings.map((f) => f.message).join('\n');

describe('the fixture judge (CG-SC-A5 A)', () => {
  it('passes a valid fixture whose items are well-formed', () => {
    expect(
      judgeFixture({ path: 'valid/01-judge.json', data: request([wellFormedSpan]) }, validate),
    ).toEqual([]);
  });

  it('gives a finding for a valid fixture that fails', () => {
    const findings = judgeFixture({ path: 'valid/01-judge.json', data: request([1]) }, validate);
    expect(findings).toHaveLength(1);
    expect(messages(findings)).toMatch(/valid fixture fails/);
  });

  it('gives a finding for an invalid fixture that passes', () => {
    const findings = judgeFixture(
      { path: 'invalid/missing-member--judge.json', data: request([wellFormedSpan]) },
      validate,
    );
    expect(findings).toHaveLength(1);
    expect(messages(findings)).toMatch(
      /item \/resourceSpans\/0\/scopeSpans\/0\/spans\/0 is not rejected/,
    );
  });

  it('gives a finding for an invalid fixture rejected for a second reason', () => {
    const findings = judgeFixture(
      { path: 'invalid/missing-member--judge.json', data: request([1]) },
      validate,
    );
    expect(findings).toHaveLength(1);
    expect(messages(findings)).toMatch(
      /item \/resourceSpans\/0\/scopeSpans\/0\/spans\/0 is rejected for type, not missing-member/,
    );
  });

  it('gives a finding for a resource-level fixture where one of two spans is not rejected', () => {
    const findings = judgeFixture(
      { path: 'invalid/type--judge-resource.json', data: request([1, wellFormedSpan]) },
      validate,
    );
    expect(findings).toHaveLength(1);
    expect(messages(findings)).toMatch(
      /item \/resourceSpans\/0\/scopeSpans\/0\/spans\/1 is not rejected/,
    );
  });

  it('rejects every item under a resource for an error on the resource', () => {
    expect(
      judgeFixture(
        {
          path: 'invalid/type--judge-resource.json',
          data: request([wellFormedSpan, wellFormedSpan], 5),
        },
        validate,
      ),
    ).toEqual([]);
  });

  it('gives a finding for a file name that states no known reason', () => {
    const findings = judgeFixture(
      { path: 'invalid/no-such-reason--judge.json', data: request([1]) },
      validate,
    );
    expect(messages(findings)).toMatch(/not a fixture reason/);
  });
});

/** The fixture sets, one per TC-SC test, as paths relative to SPAN_FIXTURES. */
const SETS: Record<string, readonly string[]> = {
  'TC-SC-001': [
    'valid/01-well-formed-item.json',
    'valid/49-unknown-member.json',
    'valid/53-resource-entity-refs.json',
    'valid/54-span-type.json',
  ],
  'TC-SC-006': [
    'invalid/missing-member--span-name.json',
    'invalid/missing-member--span-kind.json',
    'invalid/missing-member--span-start-time.json',
    'invalid/missing-member--span-end-time.json',
    'invalid/missing-member--trace-id.json',
    'invalid/missing-member--span-id.json',
    'invalid/missing-member--event-name.json',
    'invalid/missing-member--event-time.json',
    'invalid/missing-member--link-trace-id.json',
    'invalid/missing-member--link-span-id.json',
    'invalid/missing-member--span-name-empty.json',
    'invalid/missing-member--event-name-empty.json',
    'invalid/missing-member--span-start-time-zero-number.json',
    'invalid/missing-member--span-start-time-zero-string.json',
    'invalid/missing-member--span-end-time-zero-number.json',
    'invalid/missing-member--span-end-time-zero-string.json',
    'invalid/missing-member--event-time-zero-number.json',
    'invalid/missing-member--event-time-zero-string.json',
  ],
  'TC-SC-023': [
    'valid/02-root-parent-empty.json',
    'invalid/identifier-zero--trace.json',
    'invalid/identifier-zero--span.json',
    'invalid/identifier-zero--parent.json',
    'invalid/identifier-zero--link-trace.json',
    'invalid/identifier-zero--link-span.json',
    'invalid/identifier-malformed--trace.json',
    'invalid/identifier-malformed--span.json',
    'invalid/identifier-malformed--parent.json',
    'invalid/identifier-malformed--link-trace.json',
    'invalid/identifier-malformed--link-span.json',
    'invalid/identifier-malformed--trace-empty.json',
  ],
  'TC-SC-016': [
    'valid/03-encodings-both-forms.json',
    'valid/04-fixed64-string-limits.json',
    'valid/05-fixed64-number-limits.json',
    'valid/06-int64-string-limits.json',
    'valid/07-int64-number-limits.json',
    'valid/08-timestamp-number-above-2-53.json',
    'valid/09-fixed32-limits.json',
    'valid/10-uint32-limits.json',
    'valid/11-int32-limits.json',
    'valid/12-status-code-error.json',
    'valid/13-any-value-empty.json',
    'valid/14-any-value-array-of-primitives.json',
    'valid/50-bool-and-double.json',
    'valid/51-double-special-strings.json',
    'valid/58-content-bool-and-double.json',
  ],
  'TC-SC-024': [
    'invalid/type--fixed64-string-over-max.json',
    'invalid/type--fixed64-string-under-min.json',
    'invalid/type--fixed64-number-over-max.json',
    'invalid/type--fixed64-number-under-min.json',
    'invalid/type--int64-string-over-max.json',
    'invalid/type--int64-string-under-min.json',
    'invalid/type--int64-number-over-max.json',
    'invalid/type--int64-number-under-min.json',
    'invalid/type--fixed32-number-over-max.json',
    'invalid/type--fixed32-string-over-max.json',
    'invalid/type--fixed32-number-under-min.json',
    'invalid/type--fixed32-string-under-min.json',
    'invalid/type--uint32-number-over-max.json',
    'invalid/type--uint32-string-over-max.json',
    'invalid/type--uint32-number-under-min.json',
    'invalid/type--uint32-string-under-min.json',
    'invalid/type--int32-number-over-max.json',
    'invalid/type--int32-string-over-max.json',
    'invalid/type--int32-number-under-min.json',
    'invalid/type--int32-string-under-min.json',
    'invalid/type--uint32-exponent-string.json',
    'invalid/type--fixed32-leading-zero-string.json',
    'invalid/type--exponent-string.json',
    'invalid/type--fractional-string.json',
    'invalid/type--leading-zero-string.json',
    'invalid/type--plus-sign-string.json',
    'invalid/type--negative-zero-string.json',
    'invalid/type--kind-string.json',
    'invalid/type--kind-unspecified.json',
    'invalid/type--kind-out-of-range.json',
    'invalid/type--status-code-out-of-range.json',
    'invalid/type--any-value-two-members.json',
    'invalid/type--bool-string.json',
    'invalid/type--bool-number.json',
    'invalid/type--double-object.json',
    'invalid/type--double-numeric-string.json',
    'invalid/type--double-special-misspelled.json',
    'invalid/type--content-bool-string.json',
    'invalid/type--content-double-numeric-string.json',
  ],
  'TC-SC-015': [
    'valid/15-agent-invocation.json',
    'valid/16-model-call-chat.json',
    'valid/17-model-call-generate-content.json',
    'valid/18-model-call-text-completion.json',
    'valid/19-model-call-realtime-inference.json',
    'valid/20-tool-call.json',
    'valid/21-publish.json',
    'valid/22-delivery-processing.json',
    'valid/23-platform-call-subscribe.json',
    'valid/24-platform-call-subscribe-destination.json',
    'valid/25-platform-call-acquire-credential.json',
    'valid/26-platform-call-renew-credential.json',
    'valid/27-platform-call-operation-id.json',
    'valid/28-client-name-unrecognised.json',
    'valid/29-unrecognised-span.json',
    'valid/30-embeddings-unrecognised.json',
  ],
  'TC-SC-022': [
    'invalid/required-attribute-missing--agent-name.json',
    'invalid/required-attribute-missing--model.json',
    'invalid/required-attribute-missing--tool-name.json',
    'invalid/required-attribute-missing--publish-destination.json',
    'invalid/required-attribute-missing--delivery-destination.json',
  ],
  'TC-SC-002': [
    'valid/31-event-decision.json',
    'valid/32-event-human-override.json',
    'valid/33-event-human-feedback.json',
    'valid/38-forwarded-hop.json',
    'valid/39-batch.json',
  ],
  'TC-SC-005': [
    'invalid/reserved-event-name--event.json',
    'invalid/reserved-attribute--span.json',
    'invalid/reserved-attribute--event.json',
    'invalid/reserved-attribute--link.json',
    'invalid/reserved-attribute--resource.json',
    'invalid/reserved-attribute--scope.json',
  ],
  'TC-SC-017': [
    'valid/34-attribute-key-empty.json',
    'valid/35-key-strindex.json',
    'valid/36-capped-key-absent.json',
    'valid/37-attribute-key-repeated-uncapped.json',
  ],
  'TC-SC-025': [
    'invalid/attribute-key-repeated--operation.json',
    'invalid/attribute-key-repeated--required.json',
    'invalid/attribute-key-repeated--content.json',
  ],
  'TC-SC-011': ['valid/40-continuation-events.json', 'valid/41-continuation-links.json'],
  'TC-SC-026': [
    'invalid/missing-member--continuation-parent.json',
    'invalid/continuation-member--attribute.json',
    'invalid/continuation-member--unnamed-event.json',
    'invalid/member-over-bound--span-name.json',
  ],
  'TC-SC-010': [
    'valid/42-one-of-each-agent-invocation.json',
    'valid/43-one-of-each-model-call.json',
    'valid/44-one-of-each-tool-call.json',
    'valid/45-one-of-each-publish.json',
    'valid/46-one-of-each-delivery-processing.json',
    'valid/47-one-of-each-platform-call.json',
    'valid/48-one-of-each-continuation.json',
  ],
  'TC-SC-012': [
    'invalid/member-over-bound--attribute-count.json',
    'invalid/member-over-bound--string-value.json',
    'invalid/member-over-bound--inner-string.json',
    'invalid/member-over-bound--depth.json',
    'valid/52-kvlist-key-at-bound.json',
    'invalid/member-over-bound--kvlist-key.json',
  ],
  'TC-SC-018': [
    'valid/55-content-output-messages-reasoning.json',
    'valid/56-content-nested-empty.json',
    'valid/57-content-at-depth-8.json',
    'valid/59-content-at-budget.json',
  ],
  'TC-SC-027': [
    'invalid/type--content-top-level-primitive.json',
    'invalid/type--content-container-kind.json',
    'invalid/type--content-empty-value.json',
    'invalid/missing-member--content-value.json',
  ],
  'TC-SC-028': [
    'invalid/member-over-bound--content-depth.json',
    'invalid/member-over-bound--content-budget.json',
  ],
};

/** Every finding the judge gives on a set, one line each; a listed file not on disk is one too. */
function judgeSet(set: readonly string[]): string {
  const dir = join(contractRoot, SPAN_FIXTURES);
  return set
    .flatMap((path) => {
      const file = join(dir, path);
      if (!existsSync(file)) return [`${path}: not on disk`];
      const data = JSON.parse(readFileSync(file, 'utf8')) as unknown;
      return judgeFixture({ path, data }, validate).map((f) => `${path}: ${f.message}`);
    })
    .join('\n');
}

describe('span contract v1 fixtures, each judged for the reason its name states', () => {
  it('TC-SC-001: a well-formed item validates, with members the contract does not name', () => {
    expect(judgeSet(SETS['TC-SC-001']!)).toBe('');
  });

  it('TC-SC-006: an item missing a required member, or with a name or time at its default, is invalid', () => {
    expect(judgeSet(SETS['TC-SC-006']!)).toBe('');
  });

  it('TC-SC-023: an item with a malformed or zero identifier is invalid; "" as parent marks a root', () => {
    expect(judgeSet(SETS['TC-SC-023']!)).toBe('');
  });

  it('TC-SC-016: the OTLP encodings are accepted in both forms, up to their limits', () => {
    expect(judgeSet(SETS['TC-SC-016']!)).toBe('');
  });

  it('TC-SC-024: a value outside its type, its range or plain digits is invalid as type', () => {
    expect(judgeSet(SETS['TC-SC-024']!)).toBe('');
  });

  it('TC-SC-015: each recognised kind, each platform-call name and an unrecognised span are valid', () => {
    expect(judgeSet(SETS['TC-SC-015']!)).toBe('');
  });

  it('TC-SC-022: a recognised kind without an attribute it requires is invalid', () => {
    expect(judgeSet(SETS['TC-SC-022']!)).toBe('');
  });

  it('TC-SC-002: the three soorma events, a forwarded hop and a batch are valid', () => {
    expect(judgeSet(SETS['TC-SC-002']!)).toBe('');
  });

  it('TC-SC-005: a reserved event name or attribute key outside the contract is invalid', () => {
    expect(judgeSet(SETS['TC-SC-005']!)).toBe('');
  });

  it('TC-SC-017: attribute keys the contract does not judge are accepted', () => {
    expect(judgeSet(SETS['TC-SC-017']!)).toBe('');
  });

  it('TC-SC-025: a key the contract caps, repeated on a span, is invalid', () => {
    expect(judgeSet(SETS['TC-SC-025']!)).toBe('');
  });

  it('TC-SC-011: a continuation span is a well-formed v1 item', () => {
    expect(judgeSet(SETS['TC-SC-011']!)).toBe('');
  });

  it('TC-SC-026: a continuation without its parent, or carrying a member it may not, is invalid', () => {
    expect(judgeSet(SETS['TC-SC-026']!)).toBe('');
  });

  it('TC-SC-010: each bound admits one of each member a kind requires or names', () => {
    expect(judgeSet(SETS['TC-SC-010']!)).toBe('');
  });

  it('TC-SC-012: an item with a member beyond its bound is invalid', () => {
    expect(judgeSet(SETS['TC-SC-012']!)).toBe('');
  });

  it('TC-SC-018: structured content on a span is accepted within its budget and depth', () => {
    expect(judgeSet(SETS['TC-SC-018']!)).toBe('');
  });

  it('TC-SC-027: a content key whose top level is not the container its schema names is invalid', () => {
    expect(judgeSet(SETS['TC-SC-027']!)).toBe('');
  });

  it('TC-SC-028: a content value over its budget or depth is invalid', () => {
    expect(judgeSet(SETS['TC-SC-028']!)).toBe('');
  });

  it('every fixture on disk is in exactly one set, and the judge finds nothing', () => {
    const listed = Object.values(SETS).flat();
    expect(listed.length).toBe(new Set(listed).size);
    expect(
      loadSpanFixtures()
        .map((f) => f.path)
        .filter((p) => !listed.includes(p)),
    ).toEqual([]);
    expect(spanContractFindings()).toEqual([]);
  });
});

describe('the publication check (NFR-SC-11; BR-SC-35)', () => {
  const read = (file: string): string => readFileSync(join(contractRoot, file), 'utf8');
  const schemaText = read('span-contract/v1/span-item.schema.json');
  const boundsText = (): string => read('span-contract/v1/bounds.json');
  type Json = Record<string, any>;
  const mutated = (text: string, change: (o: Json) => void): string => {
    const o = JSON.parse(text) as Json;
    change(o);
    return JSON.stringify(o);
  };
  const KV_KEY = '/$defs/KeyValueList/properties/values/items/properties/key/maxLength';
  const CONTINUATION_NAME = '/$defs/Span/if/properties/name/maxLength';

  it('TC-SC-008: bounds.json publishes every schema bound with the NFR values, and the files agree', () => {
    expect(publicationFindingsOnDisk()).toEqual([]);
    const b = JSON.parse(boundsText()) as Json;
    expect(b.$comment).toBe('SPDX-License-Identifier: Apache-2.0');
    expect([
      b.spanContractVersion,
      b.itemBound,
      b.bodyBound,
      b.contentBudget,
      b.contentDepth,
    ]).toEqual([1, 512, 16_777_216, 98_304, 8]);
    expect(b.members[KV_KEY]).toBe(128);
    expect(b.members['/$defs/KeyValue/properties/key/maxLength']).toBe(128);
    expect(b.members['/$defs/ExportTraceServiceRequest/properties/resourceSpans/maxItems']).toBe(
      8_388_608,
    );
    expect(b.members[CONTINUATION_NAME]).toBe(1097);
    expect(b.members['/$defs/Span/else/properties/name/maxLength']).toBe(1088);
    expect(b.members['/$defs/Span/then/properties/attributes/maxItems']).toBeUndefined();
  });

  it('TC-SC-030: a schema maxLength that differs from its entry is a finding', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.KeyValue.properties.key.maxLength = 127;
    });
    expect(publicationFindings(schema, boundsText()).map((f) => f.message)).toEqual([
      '/$defs/KeyValue/properties/key/maxLength is 127 in the schema and 128 in bounds.json',
    ]);
  });

  it('TC-SC-030: a schema bound with no entry is a finding', () => {
    const bounds = mutated(boundsText(), (o) => {
      delete o.members[KV_KEY];
    });
    expect(publicationFindings(schemaText, bounds).map((f) => f.message)).toEqual([
      `${KV_KEY} is 128 in the schema and has no bounds.json entry`,
    ]);
  });

  it('TC-SC-030: an entry with no schema bound is a finding', () => {
    const bounds = mutated(boundsText(), (o) => {
      o.members['/$defs/Span/properties/flags/maxLength'] = 10;
    });
    expect(publicationFindings(schemaText, bounds).map((f) => f.message)).toEqual([
      '/$defs/Span/properties/flags/maxLength is in bounds.json and not in the schema',
    ]);
  });

  it('TC-SC-030: the continuation branch name bound differing from bounds.json is a finding', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.Span.if.properties.name.maxLength = 1098;
    });
    expect(publicationFindings(schema, boundsText()).map((f) => f.message)).toEqual([
      `${CONTINUATION_NAME} is 1098 in the schema and 1097 in bounds.json`,
    ]);
  });

  it('TC-SC-030: a maxItems 0 other than the continuation rule is a bound with no entry', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.Span.else.properties.events = { type: 'array', maxItems: 0 };
    });
    expect(publicationFindings(schema, boundsText()).map((f) => f.message)).toEqual([
      '/$defs/Span/else/properties/events/maxItems is 0 in the schema and has no bounds.json entry',
    ]);
  });

  it('TC-SC-030: a content budget differing from the judge is a finding', () => {
    const bounds = mutated(boundsText(), (o) => {
      o.contentBudget = 98_305;
    });
    expect(publicationFindings(schemaText, bounds).map((f) => f.message)).toEqual([
      'contentBudget is 98305 in bounds.json and 98304 in the budget judge',
    ]);
  });

  it('TC-SC-030: bounds.json missing or unparseable fails closed, and so does the schema', () => {
    expect(publicationFindings(schemaText, undefined).map((f) => f.message)).toEqual([
      'bounds.json is missing',
    ]);
    expect(publicationFindings(schemaText, '{ not json').map((f) => f.message)).toEqual([
      'bounds.json is not JSON',
    ]);
    expect(publicationFindings('{ not json', boundsText()).map((f) => f.message)).toEqual([
      'span-item.schema.json is not JSON',
    ]);
  });
});

describe('the floor check (NFR-SC-12; BR-SC-35; CG-SC-A15 A)', () => {
  const read = (file: string): string => readFileSync(join(contractRoot, file), 'utf8');
  const schemaText = read('span-contract/v1/span-item.schema.json');
  const boundsText = read('span-contract/v1/bounds.json');
  const components = (
    documentAt(loadContract(), 'conventions/components.openapi.yaml').data as {
      components: { schemas: unknown };
    }
  ).components.schemas;
  type Json = Record<string, any>;
  const mutated = (text: string, change: (o: Json) => void): string => {
    const o = JSON.parse(text) as Json;
    change(o);
    return JSON.stringify(o);
  };
  const messages = (schema: string, bounds: string | undefined = boundsText): string[] =>
    floorFindings(schema, bounds, components).map((f) => f.message);

  it('TC-SC-009: the maximum-size well-formed item is 16,273,652 bytes, headroom 503,564', () => {
    const { floor, problems } = measureFloor(JSON.parse(schemaText), components);
    expect(problems).toEqual([]);
    expect(floor).toBe(16_273_652);
    expect(16_777_216 - floor).toBe(503_564);
    expect(floorFindingsOnDisk()).toEqual([]);
  });

  it('TC-SC-009: a 1097 name on a span with attributes is never counted, and Ajv rejects it', () => {
    const withoutElse = JSON.parse(schemaText) as Json;
    delete withoutElse.$defs.Span.else.properties.name;
    expect(measureFloor(withoutElse, components).floor).toBe(16_273_706);
    const span = {
      traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
      spanId: '00f067aa0ba902b7',
      name: 'x'.repeat(1097),
      kind: 1,
      startTimeUnixNano: '1798000000000000000',
      endTimeUnixNano: '1798000000001000000',
      attributes: [{ key: 'order.id', value: { stringValue: 'o-1' } }],
    };
    const validate = createValidator().ajv.getSchema(SPAN_SCHEMA_ID)!;
    expect(
      validate({ resourceSpans: [{ resource: {}, scopeSpans: [{ scope: {}, spans: [span] }] }] }),
    ).toBe(false);
    expect(validate.errors?.map((e) => `${e.keyword} ${e.schemaPath}`)).toContain(
      'maxLength #/else/properties/name/maxLength',
    );
  });

  it('TC-SC-030: the floor above the body bound is a finding', () => {
    const bounds = mutated(boundsText, (o) => {
      o.bodyBound = 16_273_651;
    });
    expect(messages(schemaText, bounds)).toContain(
      'the maximum-size item is 16273652 bytes, over the body bound 16273651',
    );
  });

  it('TC-SC-030: a group maxItems below the body bound ÷ 2 is a finding', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.ScopeSpans.properties.spans.maxItems = 8_388_607;
    });
    expect(messages(schema)).toEqual([
      '/$defs/ScopeSpans/properties/spans/maxItems is 8388607, below the body bound ÷ 2 (8388608)',
    ]);
  });

  it('TC-SC-030: a continuation name bound other than the span name bound + 9 is a finding', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.Span.if.properties.name.maxLength = 1096;
    });
    expect(messages(schema)).toEqual([
      'the continuation name bound 1096 is not the span name bound 1088 + 9',
    ]);
  });

  it('TC-SC-030: a span name bound below the longest operation + 1 + S is a finding', () => {
    const schema = mutated(schemaText, (o) => {
      o.$defs.Span.else.properties.name.maxLength = 1040;
      o.$defs.Span.if.properties.name.maxLength = 1049;
    });
    expect(messages(schema)).toEqual([
      'the span name bound 1040 is below the longest operation 18 + 1 + S 1024',
    ]);
  });

  it('TC-SC-030: a one-of-each bound too small is a finding', () => {
    const cases: [(o: Json) => void, string][] = [
      [
        (o) => {
          o.$defs.Span.properties.attributes.maxItems = 14;
        },
        'span attributes 14 is below the 15 keys the contract names',
      ],
      [
        (o) => {
          o.$defs.Span.properties.events.maxItems = 2;
        },
        'span events 2 is below the 3 reserved events',
      ],
      [
        (o) => {
          o.$defs.KeyValue.properties.key.maxLength = 25;
        },
        'the attribute key bound 25 is below the longest named key 26',
      ],
      [
        (o) => {
          o.$defs.SpanEvent.properties.name.maxLength = 20;
        },
        'the event name bound 20 is below the longest reserved event name 21',
      ],
    ];
    for (const [change, message] of cases) {
      expect(messages(mutated(schemaText, change))).toContain(message);
    }
  });

  it('TC-SC-030: a content ceiling binding before the budget is a finding', () => {
    const strings = mutated(schemaText, (o) => {
      o.$defs.ContentAnyValue3.properties.stringValue.maxLength = 1000;
    });
    expect(messages(strings)).toEqual([
      '/$defs/ContentAnyValue3/properties/stringValue/maxLength 1000 binds before the content budget 98304',
    ]);
    const entries = mutated(schemaText, (o) => {
      o.$defs.ContentAnyValue3.properties.arrayValue.properties.values.maxItems = 100;
    });
    expect(messages(entries)).toEqual([
      '/$defs/ContentAnyValue3/properties/arrayValue/properties/values/maxItems 100 binds before the content budget 98304',
    ]);
  });

  it('TC-SC-030: an unreadable input or an unbounded member fails closed', () => {
    expect(messages('{ not json')).toEqual(['span-item.schema.json is not JSON']);
    expect(floorFindings(schemaText, undefined, components).map((f) => f.message)).toEqual([
      'bounds.json is missing',
    ]);
    const unbounded = mutated(schemaText, (o) => {
      delete o.$defs.KeyValue.properties.key.maxLength;
    });
    expect(messages(unbounded)).toContain('no bound at /$defs/KeyValue/properties/key');
  });
});

describe('the sampling vectors (BR-SC-20, 21; CG-SC-A7 A)', () => {
  const read = (): string => readFileSync(join(contractRoot, SAMPLING_VECTORS_FILE), 'utf8');
  type Vector = { id: string; traceId: string; th: string; decision: string };
  /**
   * The reference computation, by the reading business-logic-model.md section 3 gives: th is
   * lowercase hex right-padded to a fixed width, so R >= T is the comparison of the two 14-character
   * strings. The check computes it on integers, so the two readings check each other.
   */
  const reference = (traceId: string, th: string): string =>
    traceId.slice(-14) >= th.padEnd(14, '0') ? 'keep' : 'drop';
  /** BR-SC-21's table: (vector, trace identifier, th, decision). */
  const TABLE = [
    ['V1', '4bf92f3577b34da6a300000000000000', '0', 'keep'],
    ['V2', '4bf92f3577b34da6a3ffffffffffffff', '0', 'keep'],
    ['V3', '4bf92f3577b34da6a3ffffffffffffff', 'ffffffffffffff', 'keep'],
    ['V4', '4bf92f3577b34da6a3fffffffffffffe', 'ffffffffffffff', 'drop'],
    ['V5', '4bf92f3577b34da6a380000000000000', '8', 'keep'],
    ['V6', '4bf92f3577b34da6a37fffffffffffff', '8', 'drop'],
    ['V7', '4bf92f3577b34da6a380000000000000', '80', 'keep'],
    ['V8', '4bf92f3577b34da6a3fd70a400000000', 'fd70a4', 'keep'],
    ['V9', '4bf92f3577b34da6a3fd70a3ffffffff', 'fd70a4', 'drop'],
    ['V10', 'ffffffffffffffffff7fffffffffffff', '8', 'drop'],
    ['V11', '00000000000000000080000000000000', '8', 'keep'],
  ];
  const withVector = (id: string, change: (v: Vector) => void): string => {
    const o = JSON.parse(read()) as { vectors: Vector[] };
    const v = o.vectors.find((x) => x.id === id);
    if (v) change(v);
    return JSON.stringify(o);
  };

  it("TC-SC-019: vectors.json holds V1 to V11 as BR-SC-21 states them, each the rule's decision", () => {
    const { vectors } = JSON.parse(read()) as { vectors: Vector[] };
    expect(vectors.map((v) => [v.id, v.traceId, v.th, v.decision])).toEqual(TABLE);
    for (const v of vectors) {
      expect(v.th).toMatch(/^[0-9a-f]{1,14}$/);
      expect(reference(v.traceId, v.th)).toBe(v.decision);
      expect(samplingKeeps(v.traceId, v.th)).toBe(v.decision === 'keep');
    }
    expect(vectorFindingsOnDisk()).toEqual([]);
  });

  it('TC-SC-029: a changed decision is a finding', () => {
    const changed = withVector('V4', (v) => {
      v.decision = 'keep';
    });
    expect(vectorFindings(changed).map((f) => f.message)).toEqual([
      'V4: the decision is keep, and the rule gives drop',
    ]);
  });

  it('TC-SC-019: a th outside SamplingThreshold is a finding', () => {
    for (const th of ['', 'FF', '8000000000000000', '0x8']) {
      const changed = withVector('V5', (v) => {
        v.th = th;
      });
      expect(vectorFindings(changed).map((f) => f.message)).toEqual([
        `V5: th ${JSON.stringify(th)} is not a SamplingThreshold (^[0-9a-f]{1,14}$)`,
      ]);
    }
  });

  it('TC-SC-019: a malformed or zero trace identifier is a finding', () => {
    for (const traceId of ['4BF92F3577B34DA6A380000000000000', '80000000000000', '0'.repeat(32)]) {
      const changed = withVector('V5', (v) => {
        v.traceId = traceId;
      });
      expect(vectorFindings(changed).map((f) => f.message)).toEqual([
        `V5: traceId ${JSON.stringify(traceId)} is not a well-formed non-zero trace identifier`,
      ]);
    }
  });

  it('TC-SC-019: vectors.json missing, unparseable or without vectors fails closed', () => {
    expect(vectorFindings(undefined).map((f) => f.message)).toEqual(['vectors.json is missing']);
    expect(vectorFindings('{ not json').map((f) => f.message)).toEqual([
      'vectors.json is not JSON',
    ]);
    expect(vectorFindings('{}').map((f) => f.message)).toEqual([
      'vectors.json has no vectors array',
    ]);
  });
});

describe('the submission-order check (BR-SC-18, 29; SC-FD-A17 A)', () => {
  const span = (n: number): unknown => ({ ...wellFormedSpan, name: `order ${n}` });
  const p = (r: number, s: number, i: number): string =>
    `/resourceSpans/${r}/scopeSpans/${s}/spans/${i}`;
  const shaped = {
    resourceSpans: [
      { resource: {}, scopeSpans: [{ scope: {}, spans: [span(1), span(2)] }, { spans: [] }] },
      { resource: {}, scopeSpans: [] },
      { resource: {}, scopeSpans: [{ scope: {}, spans: [null, 7, span(3)] }] },
    ],
  };
  const walk = [p(0, 0, 0), p(0, 0, 1), p(2, 0, 0), p(2, 0, 1), p(2, 0, 2)];
  const fixture = (itemPointers: unknown): { path: string; data: unknown } => ({
    path: '01-shaped.json',
    data: { description: 'test', request: shaped, itemPointers },
  });
  const messages = (fs: { message: string }[]): string[] => fs.map((f) => f.message);

  it('TC-SC-008: each order fixture on disk lists its items in submission order, with no bound or outcome', () => {
    const fixtures = loadOrderFixtures();
    expect(fixtures.map((f) => f.path)).toEqual([
      '01-several-resource-groups.json',
      '02-empty-groups.json',
      '03-malformed-entries.json',
    ]);
    for (const f of fixtures)
      expect(Object.keys(f.data as object).sort()).toEqual([
        'description',
        'itemPointers',
        'request',
      ]);
    expect(orderFindingsOnDisk()).toEqual([]);
  });

  it('TC-SC-008: a list equal to the depth-first walk passes', () => {
    expect(orderFindings([fixture(walk)])).toEqual([]);
  });

  it('TC-SC-029: a list that differs from the depth-first walk is a finding', () => {
    const swapped = [walk[0], walk[2], walk[1], walk[3], walk[4]];
    expect(messages(orderFindings([fixture(swapped)]))).toEqual([
      `pointer 1 is "${p(2, 0, 0)}", and the depth-first walk gives ${p(0, 0, 1)}`,
    ]);
  });

  it('TC-SC-029: a list missing an item is a finding', () => {
    expect(messages(orderFindings([fixture(walk.slice(0, 4))]))).toEqual([
      'the list holds 4 pointers, and the depth-first walk gives 5',
    ]);
  });

  it('TC-SC-029: an order fixture without a request or a list, or no order fixture at all, fails closed', () => {
    expect(
      messages(orderFindings([{ path: '01-shaped.json', data: { request: shaped } }])),
    ).toEqual(['no itemPointers array']);
    expect(
      messages(orderFindings([{ path: '01-shaped.json', data: { itemPointers: walk } }])),
    ).toEqual(['no request object']);
    expect(messages(orderFindings([]))).toEqual(['no submission-order fixture']);
  });
});

describe('the freeze (BR-SC-29; SECURITY-15)', () => {
  const b = (text: string): Buffer => Buffer.from(text, 'utf8');
  const TAG = 'contract-v0.2.0';
  /** A baseline at which span contract v1 is released. */
  const released = (): Map<string, Buffer> =>
    new Map([
      [
        'span-contract/v1/structure.json',
        b('{"attributeKeys":["gen_ai.operation.name","gen_ai.request.model"]}'),
      ],
      ['span-contract/v1/fixtures/valid/01-a.json', b('{"a":1}')],
      ['span-contract/v1/fixtures/invalid/type--a.json', b('{"a":2}')],
      ['span-contract/v1/fixtures/sampling/vectors.json', b('{"v":1}')],
      ['span-contract/v1/fixtures/submission-order/01-a.json', b('{"o":1}')],
      ['span-contract/v1/span-item.schema.json', b('{}')],
      ['span-contract/v1/bounds.json', b('{}')],
      ['span-contract/v1/span-contract.md', b('text')],
    ]);
  const asked: string[] = [];
  const source = (files: Map<string, Buffer>, reachable: string[] = [TAG]) => ({
    allTags: reachable,
    reachable,
    filesAt: (tag: string): Map<string, Buffer> => {
      asked.push(tag);
      return files;
    },
  });
  const run = (now: Map<string, Buffer>): string[] =>
    spanFreezeFindings(source(released()), now).map((f) => `${f.location}: ${f.message}`);
  const changed = (change: (m: Map<string, Buffer>) => void): Map<string, Buffer> => {
    const m = released();
    change(m);
    return m;
  };

  it('TC-SC-029: nothing changed since the baseline passes', () => {
    expect(run(released())).toEqual([]);
  });

  it('TC-SC-029: an edit, an addition or a removal of a released fixture is a finding', () => {
    expect(
      run(
        changed((m) => {
          m.set('span-contract/v1/fixtures/valid/01-a.json', b('{"a":3}'));
          m.set('span-contract/v1/fixtures/valid/02-b.json', b('{}'));
          m.delete('span-contract/v1/fixtures/invalid/type--a.json');
        }),
      ),
    ).toEqual([
      'span-contract/v1/fixtures/valid/01-a.json: a released fixture edited since the baseline: released fixtures are frozen',
      'span-contract/v1/fixtures/invalid/type--a.json: a released fixture removed since the baseline: released fixtures are frozen',
      'span-contract/v1/fixtures/valid/02-b.json: a released fixture added since the baseline: released fixtures are frozen',
    ]);
  });

  it('TC-SC-029: a changed sampling vector or order fixture is a finding', () => {
    expect(
      run(
        changed((m) => {
          m.set('span-contract/v1/fixtures/sampling/vectors.json', b('{"v":2}'));
          m.set('span-contract/v1/fixtures/submission-order/01-a.json', b('{"o":2}'));
        }),
      ),
    ).toEqual([
      'span-contract/v1/fixtures/sampling/vectors.json: a released fixture edited since the baseline: released fixtures are frozen',
      'span-contract/v1/fixtures/submission-order/01-a.json: a released fixture edited since the baseline: released fixtures are frozen',
    ]);
  });

  it('TC-SC-029: structure.json released and changed (a key moved across the line) is a finding', () => {
    expect(
      run(
        changed((m) => {
          m.set(
            'span-contract/v1/structure.json',
            b('{"attributeKeys":["gen_ai.operation.name"]}'),
          );
        }),
      ),
    ).toEqual([
      'span-contract/v1/structure.json: a released fixture edited since the baseline: released fixtures are frozen',
    ]);
  });

  it('TC-SC-029: the schema, bounds.json and the text are not frozen, nor is an unreleased version', () => {
    expect(
      run(
        changed((m) => {
          m.set('span-contract/v1/span-item.schema.json', b('{"x":1}'));
          m.set('span-contract/v1/bounds.json', b('{"x":1}'));
          m.set('span-contract/v1/span-contract.md', b('more text'));
          m.set('span-contract/v2/structure.json', b('{}'));
          m.set('span-contract/v2/fixtures/valid/01-a.json', b('{}'));
        }),
      ),
    ).toEqual([]);
  });

  it('TC-SC-029: the baseline is the highest reachable contract tag', () => {
    asked.length = 0;
    spanFreezeFindings(
      source(released(), ['contract-v0.1.0', TAG, 'contract-v0.1.0+core.2']),
      released(),
    );
    expect(asked).toEqual([TAG]);
  });

  it('TC-SC-029: no baseline reachable fails closed', () => {
    const findings = spanFreezeFindings(source(released(), []), released());
    expect(findings.map((f) => `${f.check}: ${f.location}: ${f.message}`)).toEqual([
      'span-freeze: contract-v*: no contract-v* tag is reachable from HEAD, so the span freeze has no baseline; it fails closed and never skips',
    ]);
  });

  it('TC-SC-021: on the real tree no span version is released at the baseline, so the freeze gives nothing', () => {
    expect(spanFreezeFindingsOnDisk()).toEqual([]);
  });
});

describe('structure.json (BR-SC-09, 13, 14; CG-SC-A19 A)', () => {
  const STRUCTURE = 'span-contract/v1/structure.json';
  const STAMPED = [
    'soorma.environment',
    'soorma.logical_agent',
    'soorma.instance',
    'soorma.class',
    'soorma.content_state',
    'soorma.recorded_at',
    'soorma.span_contract_version',
  ];
  /** The GenAI roles at semantic-conventions-genai v0.1.0, error.type and the messaging roles at v1.46.0. */
  const ROLE_KEYS = [
    'gen_ai.operation.name',
    'gen_ai.provider.name',
    'gen_ai.request.model',
    'gen_ai.response.model',
    'gen_ai.agent.name',
    'gen_ai.agent.id',
    'gen_ai.tool.name',
    'gen_ai.tool.type',
    'gen_ai.tool.call.id',
    'gen_ai.usage.input_tokens',
    'gen_ai.usage.output_tokens',
    'gen_ai.usage.cache_read.input_tokens',
    'gen_ai.usage.cache_write.input_tokens',
    'gen_ai.usage.reasoning.output_tokens',
    'gen_ai.usage.audio.input_tokens',
    'gen_ai.usage.audio.output_tokens',
    'gen_ai.usage.audio.cache_read.input_tokens',
    'gen_ai.usage.image.input_tokens',
    'gen_ai.usage.image.output_tokens',
    'gen_ai.usage.image.cache_read.input_tokens',
    'gen_ai.usage.text.input_tokens',
    'gen_ai.usage.text.output_tokens',
    'gen_ai.usage.text.cache_read.input_tokens',
    'gen_ai.response.finish_reasons',
    'gen_ai.conversation.id',
    'error.type',
    'messaging.operation.type',
    'messaging.operation.name',
    'messaging.destination.name',
    'messaging.message.id',
  ];
  const read = (): string => readFileSync(join(contractRoot, STRUCTURE), 'utf8');

  it('TC-SC-020: lists the structure members, every reserved name and the pinned role keys, keys only', () => {
    const text = read();
    expect(text.split('\n').slice(0, 10).join('\n')).toContain(
      'SPDX-License-Identifier: Apache-2.0',
    );
    expect(JSON.parse(text)).toEqual({
      $comment: 'SPDX-License-Identifier: Apache-2.0',
      spanContractVersion: 1,
      members: {
        span: [
          'traceId',
          'spanId',
          'parentSpanId',
          'name',
          'kind',
          'startTimeUnixNano',
          'endTimeUnixNano',
          'status',
          'events',
          'links',
        ],
        event: ['name', 'timeUnixNano'],
        link: ['traceId', 'spanId'],
      },
      attributeKeys: [...STAMPED, ...ROLE_KEYS],
      reservedPrefix: 'soorma.',
    });
  });

  it('TC-SC-020: every key the schema recognises or requires is structure, and no content key is', () => {
    const { attributeKeys } = JSON.parse(read()) as { attributeKeys: string[] };
    const schemaText = readFileSync(
      join(contractRoot, 'span-contract/v1/span-item.schema.json'),
      'utf8',
    );
    const named = new Set(
      [...schemaText.matchAll(/"((?:gen_ai|messaging)\.[a-z_.]+)"/g)].map((m) => m[1] as string),
    );
    const content = new Set(contentKeysOf(JSON.parse(schemaText)));
    expect(content.size).toBe(9);
    for (const key of named) expect(attributeKeys.includes(key) || content.has(key)).toBe(true);
    for (const key of content) expect(attributeKeys).not.toContain(key);
    expect(new Set(attributeKeys).size).toBe(attributeKeys.length);
  });
});

describe('the publication check, the table half (NFR-SC-11; CG-SC-A20 A)', () => {
  const read = (file: string): string => readFileSync(join(contractRoot, file), 'utf8');
  const text = (): string => read(SPAN_CONTRACT_TEXT);
  const boundsText = (): string => read('span-contract/v1/bounds.json');
  const messages = (md: string | undefined, bounds: string | undefined = boundsText()): string[] =>
    boundsTableFindings(md, bounds).map((f) => f.message);
  const POINTER = '/$defs/SpanEvent/properties/attributes/maxItems';

  it('TC-SC-008: the §Bounds table has one row per bounds.json value, each agreeing', () => {
    expect(messages(text())).toEqual([]);
    const bounds = JSON.parse(boundsText()) as { members: Record<string, number> };
    const bounds_ = text().slice(text().indexOf('\n## Bounds\n'));
    const section = bounds_.slice(0, bounds_.indexOf('\n## ', 1));
    const rows = [...section.matchAll(/^\|[^|\n]*\|\s*`([^`]+)`\s*\|/gm)].length;
    expect(rows).toBe(6 + Object.keys(bounds.members).length);
  });

  it('TC-SC-030: a table row differing from bounds.json is a finding', () => {
    const md = text().replace(/^(\|[^|\n]*\|\s*`itemBound`\s*\|\s*)512(\s*\|)$/m, '$1511$2');
    expect(md).not.toBe(text());
    expect(messages(md)).toEqual([
      '`itemBound` is 511 in the §Bounds table and 512 in bounds.json',
    ]);
  });

  it('TC-SC-030: a bounds.json value with no row is a finding', () => {
    const md = text()
      .split('\n')
      .filter((line) => !line.includes(`\`${POINTER}\``))
      .join('\n');
    expect(messages(md)).toEqual([`\`${POINTER}\` has no row in the §Bounds table`]);
  });

  it('TC-SC-030: a row naming no bounds.json value, or a value with two rows, is a finding', () => {
    const extra = text().replace(
      /^(\|[^|\n]*\|\s*`itemBound`\s*\|[^\n]*)$/m,
      '$1\n| A bound | `/$defs/Nowhere/maxItems` | 1 |\n| Item bound | `itemBound` | 512 |',
    );
    expect(messages(extra)).toEqual([
      '`/$defs/Nowhere/maxItems` in the §Bounds table is not a bounds.json value',
      '`itemBound` has 2 rows in the §Bounds table',
    ]);
  });

  it('TC-SC-030: span-contract.md missing, with no §Bounds section, or bounds.json missing fails closed', () => {
    expect(messages(undefined)).toEqual(['span-contract.md is missing']);
    expect(messages('# Span contract v1\n')).toEqual(['span-contract.md has no ## Bounds section']);
    expect(boundsTableFindings(text(), undefined).map((f) => f.message)).toEqual([
      'bounds.json is missing',
    ]);
  });
});

describe('span-contract.md, the normative text (G4.5)', () => {
  const doc = (): string => readFileSync(join(contractRoot, SPAN_CONTRACT_TEXT), 'utf8');
  /** The text of `## {title}`, up to the next `## ` heading; a missing section fails the test. */
  const section = (title: string): string => {
    const text = doc();
    const start = text.indexOf(`\n## ${title}\n`);
    expect(start, `## ${title}`).toBeGreaterThanOrEqual(0);
    const end = text.indexOf('\n## ', start + 1);
    return text.slice(start, end < 0 ? undefined : end);
  };
  const structure = (): { attributeKeys: string[] } =>
    JSON.parse(readFileSync(join(contractRoot, 'span-contract/v1/structure.json'), 'utf8')) as {
      attributeKeys: string[];
    };

  it('TC-SC-001: carries its SPDX header, its version and the OTLP version, and every section the design names', () => {
    const text = doc();
    expect(text.split('\n')[0]).toBe('<!-- SPDX-License-Identifier: Apache-2.0 -->');
    expect(text).toContain('**Span contract version**: `1`');
    expect(text).toContain('OTLP 1.12.0');
    expect([...text.matchAll(/^## (.+)$/gm)].map((m) => m[1])).toEqual([
      'Files',
      'Version and window',
      'Kinds',
      'Platform calls',
      'Continuation',
      'Events',
      'Attributes',
      'Conventions pin',
      'Reserved names',
      'Class',
      'Structure and content',
      'Parenting',
      'Sampling',
      'Encodings',
      'Item judgement',
      'Bounds',
      'Submission',
      'Obligations',
      'Compatibility',
      'Departures',
      'Changelog',
    ]);
  });

  it('TC-SC-001, 004, 007: §Version and window states the header, the first version, the set and the window', () => {
    const v = section('Version and window');
    for (const phrase of [
      '`Soorma-Span-Contract-Version`',
      'an integer',
      'The first version is `1`',
      'distinct from the envelope version and from the client contract version',
      'The accepted set is `{1}`',
      'the current version and the previous one',
      'versioning.md',
      'window length: set with v2',
      '`unsupported_contract_version`',
      '`supportedSpanContractVersions`',
      'nothing in it is judged per item',
    ]) {
      expect(v).toContain(phrase);
    }
  });

  it('TC-SC-001: kinds, the model-call operations and the span-kind statement (CG-SC-A3 B); no span for span submission', () => {
    const k = section('Kinds');
    for (const phrase of [
      '`invoke_agent`',
      '`chat`, `generate_content`, `text_completion` or `realtime_inference`',
      '`execute_tool`',
      '`send`',
      '`receive`',
      '`embeddings`',
      'span kind is not judged',
      'No span for span submission',
      'recorded as asserted',
    ]) {
      expect(k).toContain(phrase);
    }
    const pc = section('Platform calls');
    for (const phrase of [
      '`subscribe {destination}`',
      '`acquire credential`',
      '`renew credential`',
      '`operationId`',
    ]) {
      expect(pc).toContain(phrase);
    }
  });

  it('TC-SC-002, 011: §Events, §Continuation, §Parenting and the continue prefix', () => {
    const e = section('Events');
    for (const name of [
      '`soorma.decision`',
      '`soorma.human_override`',
      '`soorma.human_feedback`',
    ]) {
      expect(e).toContain(name);
    }
    expect(e).toContain("take the span's places first");
    const c = section('Continuation');
    for (const phrase of [
      '`continue {name}`',
      'the span name bound plus 9',
      'advisory',
      '`continuation-member`',
    ]) {
      expect(c).toContain(phrase);
    }
    const p = section('Parenting');
    expect(p).toContain('departs from');
    expect(p).toContain('one trace follows the event across hops');
    expect(section('Reserved names')).toContain('`continue `');
  });

  it('TC-SC-003: §Conventions pin names both pins with their commits; §Changelog lists the named breaks', () => {
    const pin = section('Conventions pin');
    for (const phrase of [
      'semantic-conventions-genai `v0.1.0`',
      '`d0e74ba6c48bcc4ded473b1828a8212f06b23753`',
      'Development',
      'semantic-conventions `v1.46.0`',
      '`e89c49e8010fc5e370b25dbd0b0e038b0bab21e2`',
    ]) {
      expect(pin).toContain(phrase);
    }
    const log = section('Changelog');
    for (const phrase of [
      '`messaging.system` becomes `messaging.system.name`',
      '`gen_ai.usage.cache_creation.input_tokens` becomes `gen_ai.usage.cache_write.input_tokens`',
      '`mistral_ai` becomes `mistral`',
      '`gen_ai.agent.id`, `gen_ai.provider.name` and the cache token counts',
    ]) {
      expect(log).toContain(phrase);
    }
  });

  it('TC-SC-020: §Reserved names, §Class, and the structure keys in §Attributes and §Structure and content', () => {
    const r = section('Reserved names');
    const { attributeKeys } = structure();
    const stamped = attributeKeys.filter((k) => k.startsWith('soorma.'));
    expect(stamped).toHaveLength(7);
    for (const key of stamped) expect(r).toContain(`\`${key}\``);
    const cls = section('Class');
    for (const phrase of ['`asserted`', '`observed`', 'tolerate unknown values'])
      expect(cls).toContain(phrase);
    const sc = section('Structure and content');
    const at = section('Attributes');
    for (const key of attributeKeys) expect(sc).toContain(`\`${key}\``);
    for (const key of attributeKeys.filter((k) => !k.startsWith('soorma.'))) {
      expect(at).toContain(`\`${key}\``);
    }
  });

  it('TC-SC-008: §Bounds states the measure, the bounds below a default, the order, beyond_bound and the floor', () => {
    const b = section('Bounds');
    for (const phrase of [
      '`2 + 6n`',
      'raw byte count',
      'submission order',
      '`beyond_bound`',
      'at least the body bound divided by 2',
      '16,273,652',
      '503,564',
      'attributes per event 8 (default 128)',
      'rejected per item',
    ]) {
      expect(b).toContain(phrase);
    }
  });

  it('TC-SC-013: §Compatibility has the nine rows, the continuation and operation statements, and the evolution', () => {
    const c = section('Compatibility');
    const rows = c.split('\n').filter((l) => /^\| (?!-)/.test(l) && !/^\|\s*Change\s*\|/.test(l));
    expect(rows).toHaveLength(9);
    for (const phrase of [
      'provided the floor still holds',
      "Lower a published bound's value",
      'changing which members a continuation carries is breaking',
      'Adding an operation to a recognised kind is breaking',
      'a review obligation',
      '154,255',
      'at least half of it',
    ]) {
      expect(c).toContain(phrase);
    }
  });

  it('TC-SC-014: §Obligations states what a conforming SDK owes the bounds and content', () => {
    const o = section('Obligations');
    for (const phrase of [
      "span limits equal the contract's bounds",
      'sends no member the contract does not define',
      'never retries an over-size body as it was',
      'never a structure member or a contract-named event',
      'continuation spans',
      'within Bc and depth 8',
      '`kvlistValue`',
      'leaves the attribute out',
      'seams',
      // M2 U4 (DO-11, BR-TD-35; E-4, class 1): one span per identifier.
      'names one span, never reused within its trace',
      'already recorded or `duplicate`',
    ]) {
      expect(o).toContain(phrase);
    }
  });

  it('TC-SC-001: §Departures states each departure with its source (CG-SC-A11 B, A13 A, A14 A)', () => {
    const d = section('Departures');
    for (const phrase of [
      'ignored',
      'lowercase',
      'plain canonical digits',
      '`doubleValue`',
      '`"NaN"`, `"Infinity"` and `"-Infinity"`',
      '`d75b49a09168103d132dcccf7dc9d6e126ba1f98`',
      '`content/programming-guides/json.md`:143 to 150',
      '`Resource.entityRefs`',
      '`Span.type`',
      'the contract version is the seam',
      '`kind`',
      '`status.code`',
      'MUST be stored and passed on',
    ]) {
      expect(d).toContain(phrase);
    }
  });

  it("TC-SC-021: CHANGELOG.md has U2's heading under 0.2.0 with one row, and no diff or fixture line", () => {
    const log = readFileSync(join(contractRoot, 'CHANGELOG.md'), 'utf8');
    const heading = '### Added by M2 U2 `span-contract` (for #62)';
    const at = log.indexOf(`\n${heading}\n`);
    expect(at).toBeGreaterThan(log.indexOf('\n## 0.2.0'));
    expect(at).toBeLessThan(log.indexOf('\n## 0.1.0'));
    const end = log.indexOf('\n#', at + 1);
    const part = log.slice(at, end);
    const rows = part
      .split('\n')
      .filter((l) => /^\| (?!-)/.test(l) && !/^\|\s*Change\s*\|/.test(l));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain('span contract v1');
    expect(part).not.toMatch(/^- (diff|fixture) /m);
  });

  it('TC-SC-021: conventions/README.md indexes span contract v1 in one row', () => {
    const readme = readFileSync(join(contractRoot, 'conventions/README.md'), 'utf8');
    const rows = readme
      .split('\n')
      .filter((l) => l.startsWith('|') && l.includes('../span-contract/v1/span-contract.md'));
    expect(rows).toHaveLength(1);
  });
});
