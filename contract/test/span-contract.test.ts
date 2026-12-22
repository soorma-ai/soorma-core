// SPDX-License-Identifier: Apache-2.0
// M2 U2 span-contract: the fixture judge (BR-SC-29 bullet 2; CG-SC-A5 A), then span contract v1's
// fixtures, one test per set, each titled by its TC-SC ID.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ValidateFunction } from 'ajv';
import { describe, expect, it } from 'vitest';
import { contractRoot } from '../scripts/checks/model.ts';
import {
  judgeFixture,
  loadSpanFixtures,
  SPAN_FIXTURES,
  SPAN_SCHEMA_ID,
  spanFixtureFindings,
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

  it('every fixture on disk is in exactly one set, and the judge finds nothing', () => {
    const listed = Object.values(SETS).flat();
    expect(listed.length).toBe(new Set(listed).size);
    expect(
      loadSpanFixtures()
        .map((f) => f.path)
        .filter((p) => !listed.includes(p)),
    ).toEqual([]);
    expect(spanFixtureFindings()).toEqual([]);
  });
});
