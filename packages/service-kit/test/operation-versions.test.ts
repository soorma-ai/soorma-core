// SPDX-License-Identifier: FSL-1.1-ALv2
// The per-operation contract version gate (M2 U3 BR-IC-32; DO-4): each
// operation accepts the supported versions from its x-soorma-since on, read
// from the contract document itself. TC-WC-007 (unit half) in G1.5.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  checkOperationVersion,
  loadOperationVersions,
  operationVersions,
} from '../src/http/operation-versions.ts';
import { ProblemError, problemBody } from '../src/http/problems.ts';

const require = createRequire(import.meta.url);
const document = (name: string): Record<string, any> =>
  parse(readFileSync(require.resolve(`@soorma/contract/${name}`), 'utf8')) as Record<string, any>;

/** A copy of org-gateway's document with one more operation, since `since`. */
function withSynthetic(since: unknown): Record<string, any> {
  const doc = structuredClone(document('org-gateway.openapi.yaml'));
  doc.paths['/synthetic'] = {
    post: { operationId: 'synthetic', ...(since === undefined ? {} : { 'x-soorma-since': since }) },
  };
  return doc;
}

describe('BR-IC-32: an operation accepts the supported versions from its x-soorma-since on', () => {
  it('a 0.1.0 operation accepts 0.1.0 and 0.2.0', () => {
    expect(operationVersions(document('org-gateway.openapi.yaml'), 'firstAuthenticate')).toEqual([
      '0.1.0',
      '0.2.0',
    ]);
  });

  it('a 0.2.0 operation accepts only 0.2.0', () => {
    expect(operationVersions(withSynthetic('0.2.0'), 'synthetic')).toEqual(['0.2.0']);
  });

  it('refuses to answer for an operation that is missing, unmarked, or marked unsupported', () => {
    expect(() => operationVersions(document('org-gateway.openapi.yaml'), 'nope')).toThrow(
      'no operation nope',
    );
    expect(() => operationVersions(withSynthetic(undefined), 'synthetic')).toThrow(
      'synthetic has no x-soorma-since',
    );
    expect(() => operationVersions(withSynthetic('0.3.0'), 'synthetic')).toThrow(
      'synthetic is since 0.3.0, not a supported version',
    );
  });

  it("loads a service's own document once and answers for each of its operations", () => {
    const versionsFor = loadOperationVersions('event-ingest.openapi.yaml');
    for (const id of ['publish', 'subscribe']) expect(versionsFor(id)).toEqual(['0.1.0', '0.2.0']);
    expect(() => versionsFor('registerHuman')).toThrow('no operation registerHuman');
  });
});

describe('TC-WC-007 (unit half): a client declaring a version before the operation is refused', () => {
  const since020 = operationVersions(withSynthetic('0.2.0'), 'synthetic');

  it("refuses 0.1.0, a missing version and an unknown one, listing the operation's versions", () => {
    for (const declared of ['0.1.0', undefined, '9.9.9']) {
      let thrown: unknown;
      try {
        checkOperationVersion(declared, since020);
      } catch (e) {
        thrown = e;
      }
      expect(thrown, String(declared)).toBeInstanceOf(ProblemError);
      expect(problemBody(thrown as ProblemError, 'r-1')).toMatchObject({
        code: 'unsupported_contract_version',
        supportedVersions: ['0.2.0'],
      });
    }
  });

  it('admits 0.2.0', () => {
    expect(() => checkOperationVersion('0.2.0', since020)).not.toThrow();
  });
});
