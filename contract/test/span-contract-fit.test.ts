// SPDX-License-Identifier: Apache-2.0
// M2 U2 span-contract, G1: the proofs span contract v1 rests on, before its schema is written.
// TC-SC-021 (U1's checks accept U2's constructs), TC-SC-023 (the F3 red test), TC-SC-025 (the cap).
import { describe, expect, it, vi } from 'vitest';
import { cloneContract, type Contract } from '../scripts/checks/model.ts';
import { contractFindings } from '../scripts/checks/rules.ts';
import { createValidator } from '../scripts/validator.ts';
import { contract } from './helpers.ts';

// The proof document's definitions are request-side, as span contract v1's will be (BR-SC-31).
// sides.ts is not edited here (F1 is G2's), so this file lists them in its own view of it.
vi.mock('../scripts/checks/sides.ts', async (importOriginal) => {
  const sides = await importOriginal<typeof import('../scripts/checks/sides.ts')>();
  return {
    ...sides,
    requestSide: [
      ...sides.requestSide,
      'span-contract/v1/fit-proof.schema.json#/$defs/CappedSpan',
      'span-contract/v1/fit-proof.schema.json#/$defs/Attribute',
    ],
  };
});

const PROOF_ID = 'https://soorma.ai/contract/span-contract/v1/fit-proof.schema.json';
const CAPPED_KEY = 'gen_ai.operation.name';

/**
 * The cap BR-SC-11b puts on a span's attributes: the key at most once, never required. It sits in an
 * allOf on the attributes array schema itself, which carries type and maxItems (CG-SC-A8 D).
 */
const cap = {
  contains: {
    type: 'object',
    properties: { key: { const: CAPPED_KEY } },
    required: ['key'],
  },
  minContains: 0,
  maxContains: 1,
};

function proofDocument(attributesMaxItems: number | undefined): object {
  const attributes: Record<string, unknown> = {
    type: 'array',
    items: { $ref: '#/$defs/Attribute' },
    allOf: [cap],
  };
  if (attributesMaxItems !== undefined) attributes.maxItems = attributesMaxItems;
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    $id: PROOF_ID,
    $comment: 'SPDX-License-Identifier: Apache-2.0',
    $defs: {
      CappedSpan: {
        type: 'object',
        properties: { attributes },
      },
      Attribute: {
        type: 'object',
        properties: { key: { type: 'string', maxLength: 128 } },
        required: ['key'],
      },
    },
  };
}

function withDocument(data: object): Contract {
  const c = cloneContract(contract);
  c.documents.push({ path: 'span-contract/v1/fit-proof.schema.json', data });
  return c;
}

// The fragment, inside a span whose attributes carry the bound checkBounds requires.
const fragment = withDocument(proofDocument(128));
// The control: the same fragment without that maxItems, so U1's checks must give a finding.
const control = withDocument(proofDocument(undefined));

const span = (keys: string[]): object => ({ attributes: keys.map((key) => ({ key })) });

describe('TC-SC-021, TC-SC-025: U1 checks accept minContains and maxContains (BR-SC-11b)', () => {
  it('the control: the fragment without its maxItems gives U1 a bounds finding', () => {
    expect(contractFindings(control)).toEqual([
      {
        check: 'bounds',
        location: 'span-contract/v1/fit-proof.schema.json#/$defs/CappedSpan/properties/attributes',
        message: 'request-side array has no maxItems',
      },
    ]);
  });

  it('U1 contract checks give no finding on the fragment', () => {
    expect(contractFindings(fragment)).toEqual([]);
  });

  it('the fragment compiles under the strict validator', () => {
    const { ajv } = createValidator(fragment);
    expect(() => ajv.getSchema(`${PROOF_ID}#/$defs/CappedSpan`)).not.toThrow();
    expect(ajv.getSchema(`${PROOF_ID}#/$defs/CappedSpan`)).toBeDefined();
  });

  it('the capped key 0 or 1 times is accepted', () => {
    const validate = createValidator(fragment).ajv.getSchema(`${PROOF_ID}#/$defs/CappedSpan`)!;
    expect(validate(span(['other']))).toBe(true);
    expect(validate(span([CAPPED_KEY, 'other']))).toBe(true);
  });

  // Ajv stops counting at the second match, so a non-matching item before it adds a const error under
  // the cap's contains, and one after it adds none (CG-SC-A9 A). Both orders give the same reason.
  const CAP_PATH = '#/properties/attributes/allOf/0/contains';
  it.each([
    ['[cap, other, cap]', [CAPPED_KEY, 'other', CAPPED_KEY]],
    ['[cap, cap, other]', [CAPPED_KEY, CAPPED_KEY, 'other']],
  ])(
    'twice, as %s: one contains error at maxContains, any other error a const under it',
    (_, keys) => {
      const validate = createValidator(fragment).ajv.getSchema(`${PROOF_ID}#/$defs/CappedSpan`)!;
      expect(validate(span(keys))).toBe(false);
      const errors = validate.errors ?? [];
      // Ajv reports the cap as keyword contains with params.maxContains, never maxContains (CG-SC-A5).
      expect(
        errors
          .filter((e) => e.keyword === 'contains')
          .map(({ instancePath, schemaPath, params }) => ({ instancePath, schemaPath, params })),
      ).toEqual([
        {
          instancePath: '/attributes',
          schemaPath: CAP_PATH,
          params: { minContains: 0, maxContains: 1 },
        },
      ]);
      for (const e of errors.filter((e) => e.keyword !== 'contains')) {
        expect(e.keyword).toBe('const');
        expect(e.schemaPath.startsWith(`${CAP_PATH}/`)).toBe(true);
      }
    },
  );
});

// F3: a span-contract schema refers to U1's components as OpenAPI writes them, by
// #/components/schemas/, which U1 registers as #/$defs/. F3 rewrites such refs in *.schema.json
// documents before registering them, as U1 already does for the surfaces' components.
const F3_ID = 'https://soorma.ai/contract/span-contract/v1/f3-proof.schema.json';

describe('TC-SC-023: a *.schema.json ref to U1 components resolves (F3)', () => {
  it('a property referring to components.openapi.yaml#/components/schemas/TraceIdentifier compiles', () => {
    const c = cloneContract(contract);
    c.documents.push({
      path: 'span-contract/v1/f3-proof.schema.json',
      data: {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        $id: F3_ID,
        $comment: 'SPDX-License-Identifier: Apache-2.0',
        type: 'object',
        properties: {
          traceId: {
            $ref: '../../conventions/components.openapi.yaml#/components/schemas/TraceIdentifier',
          },
        },
      },
    });
    const { ajv } = createValidator(c);
    expect(() => ajv.getSchema(F3_ID)).not.toThrow();
    expect(ajv.getSchema(F3_ID)).toBeDefined();
  });
});
