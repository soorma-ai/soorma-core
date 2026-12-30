// SPDX-License-Identifier: Apache-2.0
// The shared primitives M2 adds to the components, M2 U1 wire-contract: TC-WC-015, 016,
// 019, 020, 021; BR-WC2-18, 27 to 31; NFR-WC2-12, 13; CG-WC-A1 A.
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { COMPONENTS_ID } from '../scripts/validator.ts';
import { component, valid, validator } from './helpers.ts';

/** Validates a value against a definition in the shared components, by name. */
function validAs(name: string, value: unknown): boolean {
  const fn = validator.ajv.getSchema(`${COMPONENTS_ID}#/$defs/${name}`);
  if (!fn) throw new Error(`no components definition ${name}`);
  return fn(value) as boolean;
}

describe('CG-WC-A1: Ajv strict refuses an empty enum, so UnmetCondition took the open-enumeration shape with its first value', () => {
  it('refuses an open enumeration with no known value', () => {
    expect(() =>
      new Ajv2020({ strict: true }).compile({ anyOf: [{ enum: [] }, { type: 'string' }] }),
    ).toThrow('enum must have non-empty array');
  });

  // M2 U3 (RV93-Q1 A; E-24): principal_exists, registerHuman's, is the first value, so
  // UnmetCondition takes NFR-WC-06's one shape, as CG-WC-A1 A says.
  // M2 U5 (CG-TC-A4 A; P-1): settings_not_later, setTraceSettings', is the second.
  // M2 U6 (P-1): not_registered (readDomain) and not_a_candidate (review and the acts).
  it('defines UnmetCondition as an open enumeration, carried in ProblemFieldError.reason', () => {
    expect(component('schemas', 'UnmetCondition')).toEqual({
      description: expect.any(String),
      anyOf: [
        { enum: ['principal_exists', 'settings_not_later', 'not_registered', 'not_a_candidate'] },
        { type: 'string' },
      ],
    });
    const problem = (reason: unknown): boolean =>
      valid('Problem', { code: 'condition_not_met', status: 409, errors: [{ reason }] });
    expect(problem('no_citation')).toBe(true);
    expect(problem('a_future_condition')).toBe(true);
    expect(problem(3)).toBe(false);
  });
});

describe('TC-WC-015: a well-formed domain name, and its longest family member', () => {
  it('accepts tax, legal and a 64-character name', () => {
    expect(validAs('DomainName', 'tax')).toBe(true);
    expect(validAs('DomainName', 'legal')).toBe(true);
    expect(validAs('DomainName', 'a'.repeat(64))).toBe(true);
  });

  it('makes the longest member of either family a valid permission identifier', () => {
    expect(valid('PermissionIdentifier', `eval:reference:${'a'.repeat(64)}`)).toBe(true);
    expect(valid('PermissionIdentifier', `memory:approve:${'a'.repeat(64)}`)).toBe(true);
  });
});

describe('TC-WC-016: a malformed domain name is rejected', () => {
  it.each([['Tax'], ['1tax'], [''], ['a'.repeat(65)]])('rejects %j', (name) => {
    expect(validAs('DomainName', name)).toBe(false);
  });
});

describe('TC-WC-019: a cursor outside its bound or alphabet is rejected', () => {
  it('accepts a 512-character base64url cursor', () => {
    expect(validAs('Cursor', 'A'.repeat(512))).toBe(true);
    expect(validAs('Cursor', 'aZ09_-')).toBe(true);
  });

  it.each([['A'.repeat(513)], ['ab+c'], ['abc='], ['']])(
    'rejects a cursor of length %#',
    (cursor) => {
      expect(validAs('Cursor', cursor)).toBe(false);
    },
  );

  it('receives nextCursor as a plain string', () => {
    expect(component('schemas', 'NextCursor')).toEqual({
      description: expect.any(String),
      type: 'string',
    });
  });
});

describe('TC-WC-020: a malformed trace or span identifier is rejected', () => {
  it('accepts 32 and 16 lowercase hex characters', () => {
    expect(validAs('TraceIdentifier', '4bf92f3577b34da6a3ce929d0e0e4736')).toBe(true);
    expect(validAs('SpanIdentifier', '00f067aa0ba902b7')).toBe(true);
  });

  it.each([
    ['TraceIdentifier', '4BF92F3577B34DA6A3CE929D0E0E4736'],
    ['TraceIdentifier', '4bf92f3577b34da6a3ce929d0e0e473'],
    ['SpanIdentifier', '00f067aa0ba902b71'],
    ['SpanIdentifier', '00F067AA0BA902B7'],
  ])('rejects %s %s', (name, value) => {
    expect(validAs(name, value)).toBe(false);
  });
});

describe('TC-WC-021: a span reference carrying an environment is rejected', () => {
  const ref = { trace: '4bf92f3577b34da6a3ce929d0e0e4736', span: '00f067aa0ba902b7' };

  it('accepts { trace, span }', () => {
    expect(validAs('SpanReferenceInput', ref)).toBe(true);
  });

  it('rejects an environment member, and a missing span', () => {
    expect(validAs('SpanReferenceInput', { environment: 'e2', ...ref })).toBe(false);
    expect(validAs('SpanReferenceInput', { trace: ref.trace })).toBe(false);
  });

  it('receives SpanReference with its stamped environment, its identifiers unpatterned', () => {
    expect(validAs('SpanReference', { environment: 'e', ...ref, extra: 1 })).toBe(true);
    expect(validAs('SpanReference', { environment: 'e', trace: 'X', span: 'Y' })).toBe(true);
  });
});
