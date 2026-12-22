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
