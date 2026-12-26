// SPDX-License-Identifier: Apache-2.0
// The contract rules G2 adds, M2 U1 wire-contract: TC-WC-022; NFR-WC2-10, 11;
// RV28-Q1 A; CG-WC-A7 A.
import { describe, expect, it } from 'vitest';
import { cloneContract, documentAt, type Contract } from '../scripts/checks/model.ts';
import {
  S5_DRAFT_EXEMPT,
  checkClassification,
  checkFamilyFits,
  checkS5Draft,
} from '../scripts/checks/rules.ts';
import { receivedSide, requestSide } from '../scripts/checks/sides.ts';
import { contract } from './helpers.ts';

type Json = Record<string, any>;

const S5 = 'plane-gateway.openapi.yaml';
const C = 'conventions/components.openapi.yaml#/components/schemas/';
const located = (c: Contract, check: (c: Contract) => { location: string; message: string }[]) =>
  check(c).map((f) => `${f.location}: ${f.message}`);

function withS5Operation(operation: Json): Contract {
  const c = cloneContract(contract);
  (documentAt(c, S5).data as Json).paths['/trial-things'] = { post: operation };
  return c;
}

const body = (schema: Json): Json => ({ content: { 'application/json': { schema } } });
const withDraft = body({
  type: 'object',
  required: ['draft'],
  properties: {
    draft: { $ref: `${C.replace('#/components/schemas/', '')}#/components/schemas/Draft` },
  },
});
const withoutDraft = body({ type: 'object', properties: { x: { type: 'string', maxLength: 8 } } });

describe('TC-WC-022: every S5 operation requires a draft, unless explicitly exempt', () => {
  // M2 U4 (DO-5; CG-TD-A3 A, E-2, class 1): span submission's operationId is the one entry.
  it('exempts only submitSpans, frozen, and finds nothing on the real contract', () => {
    expect([...S5_DRAFT_EXEMPT]).toEqual(['submitSpans']);
    expect(Object.isFrozen(S5_DRAFT_EXEMPT)).toBe(true);
    expect(checkS5Draft(contract)).toEqual([]);
  });

  it('DO-5: the listed submitSpans passes with no draft; the same body unlisted still fails', () => {
    expect(
      checkS5Draft(withS5Operation({ operationId: 'submitSpans', requestBody: withoutDraft })),
    ).toEqual([]);
    expect(
      located(
        withS5Operation({ operationId: 'submitSpansLater', requestBody: withoutDraft }),
        checkS5Draft,
      ),
    ).toEqual([
      'plane-gateway.openapi.yaml#/paths/~1trial-things/post: its request body does not require draft',
    ]);
  });

  it('passes an S5 operation whose body requires draft', () => {
    expect(
      checkS5Draft(withS5Operation({ operationId: 'tryThing', requestBody: withDraft })),
    ).toEqual([]);
  });

  it('flags an S5 operation whose body does not require draft', () => {
    expect(
      located(
        withS5Operation({ operationId: 'tryThing', requestBody: withoutDraft }),
        checkS5Draft,
      ),
    ).toEqual([
      'plane-gateway.openapi.yaml#/paths/~1trial-things/post: its request body does not require draft',
    ]);
  });

  it('flags an operation naming the span contract version header but not on the list (RV28-Q1 A)', () => {
    const op = {
      operationId: 'submitSomething',
      parameters: [
        {
          $ref: 'conventions/components.openapi.yaml#/components/parameters/SoormaSpanContractVersion',
        },
      ],
      requestBody: withoutDraft,
    };
    expect(located(withS5Operation(op), checkS5Draft)).toEqual([
      'plane-gateway.openapi.yaml#/paths/~1trial-things/post: its request body does not require draft',
    ]);
  });
});

describe('NFR-WC2-11: the longest family member fits PermissionIdentifier', () => {
  it('finds nothing on the real contract', () => {
    expect(checkFamilyFits(contract)).toEqual([]);
  });

  it('flags a DomainName too long for its family members', () => {
    const c = cloneContract(contract);
    const schemas = (documentAt(c, 'conventions/components.openapi.yaml').data as Json).components
      .schemas;
    schemas.DomainName.maxLength = 120;
    expect(located(c, checkFamilyFits)).toEqual([
      "conventions/components.openapi.yaml#/components/schemas/DomainName: memory:approve: plus a 120-character DomainName exceeds PermissionIdentifier's 128",
      "conventions/components.openapi.yaml#/components/schemas/DomainName: eval:reference: plus a 120-character DomainName exceeds PermissionIdentifier's 128",
    ]);
  });
});

describe('CG-WC-A7 A: the eight new definitions are classified', () => {
  it('lists five on the request side and three on the received side, and classification passes', () => {
    for (const n of [
      'DomainName',
      'TraceIdentifier',
      'SpanIdentifier',
      'SpanReferenceInput',
      'Cursor',
    ])
      expect(requestSide).toContain(`${C}${n}`);
    for (const n of ['UnmetCondition', 'SpanReference', 'NextCursor'])
      expect(receivedSide).toContain(`${C}${n}`);
    expect(checkClassification(contract)).toEqual([]);
  });
});
