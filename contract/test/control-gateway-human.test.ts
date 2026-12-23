// SPDX-License-Identifier: Apache-2.0
// S2's registerHuman in the contract, M2 U3 identity-control (for #63):
// BR-IC-17 to 19, 24; Departures 2 (EnrollmentMaterial in the components,
// CG-IC-A6 A); TC-IC-011 (the schema half).
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { component, contractFile, valid } from './helpers.ts';

type Json = Record<string, any>;

const doc = parse(contractFile('control-gateway.openapi.yaml')) as Json;
const org = parse(contractFile('org-gateway.openapi.yaml')) as Json;
const changelog = contractFile('CHANGELOG.md');
const VERSION_PARAM =
  'conventions/components.openapi.yaml#/components/parameters/SoormaContractVersion';
const COMPONENT = (name: string) =>
  `conventions/components.openapi.yaml#/components/schemas/${name}`;

const operation = (): Json => doc.paths['/humans']?.post as Json;
const response = (op: Json, status: string): Json => {
  const r = op.responses[status] as Json;
  return typeof r.$ref === 'string'
    ? (doc.components.responses[r.$ref.split('/').pop()!] as Json)
    : r;
};

const registered = (overrides: Json = {}): Json => ({
  principal: { organization: 'o1', principal: 'h@example.com' },
  state: 'pending',
  registeredAt: '2026-12-23T00:00:00Z',
  enrollmentMaterial: `soorma_em_${'A'.repeat(43)}`,
  ...overrides,
});

describe('BR-IC-17 to 19: registerHuman is POST /humans on S2, since 0.2.0', () => {
  it('names environmentCredential only, the version parameter, a closed body, and 200', () => {
    const op = operation();
    expect(op.operationId).toBe('registerHuman');
    expect(op['x-soorma-since']).toBe('0.2.0');
    expect(op.security).toEqual([{ environmentCredential: [] }]);
    expect(op.parameters).toEqual([{ $ref: VERSION_PARAM }]);
    expect(op.requestBody.required).toBe(true);
    expect(op.requestBody.content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/RegisterHumanRequest',
    });
    const statuses = Object.keys(op.responses as Json);
    expect(statuses.sort()).toEqual(['200', '400', '401', '403', '409', '413', '500', '503']);
    expect(op.responses['200'].content['application/json'].schema).toEqual({
      $ref: '#/components/schemas/RegisteredHuman',
    });
  });

  it('answers 200 not cacheable (Cache-Control: no-store), and every response carries the Soorma headers', () => {
    const op = operation();
    expect(Object.keys(op.responses['200'].headers as Json)).toContain('Cache-Control');
    for (const status of Object.keys(op.responses as Json)) {
      const headers = Object.keys((response(op, status).headers ?? {}) as Json);
      expect(headers, status).toEqual(
        expect.arrayContaining(['Soorma-Contract-Version', 'Soorma-Request-Id']),
      );
      if (status === '401') expect(headers).toContain('WWW-Authenticate');
      else expect(headers).not.toContain('WWW-Authenticate');
      if (status === '503') expect(headers).toContain('Retry-After');
    }
  });

  it("the 409 names condition_not_met for registerHuman's principal_exists (BR-IC-24)", () => {
    expect(response(operation(), '409').description).toContain('condition_not_met');
    expect(component('schemas', 'UnmetCondition').description).toContain('principal_exists');
    expect(
      (component('schemas', 'UnmetCondition').anyOf as { enum: unknown[] }[])[0]?.enum,
    ).toContain('principal_exists');
  });
});

describe('BR-IC-18, TC-IC-011 (schema half): RegisterHumanRequest is { principal }, closed', () => {
  const ok = (body: unknown) => valid('control-gateway#RegisterHumanRequest', body);

  it('accepts a principal identifier, up to 256 characters', () => {
    expect(ok({ principal: 'h@example.com' })).toBe(true);
    expect(ok({ principal: 'a'.repeat(256) })).toBe(true);
    expect(doc.components.schemas.RegisterHumanRequest.properties.principal).toEqual({
      $ref: COMPONENT('HumanPrincipalIdentifier'),
    });
  });

  it('refuses an empty body, an empty or 257-character identifier, and an extra member', () => {
    expect(ok({})).toBe(false);
    expect(ok({ principal: '' })).toBe(false);
    expect(ok({ principal: 'a'.repeat(257) })).toBe(false);
    expect(ok({ principal: 'h@example.com', organization: 'o1' })).toBe(false);
  });
});

describe('BR-IC-19: RegisteredHuman, the received answer', () => {
  const ok = (body: unknown) => valid('control-gateway#RegisteredHuman', body);

  it('holds the principal reference, pending, registeredAt and the material; open to more', () => {
    expect(ok(registered())).toBe(true);
    expect(ok(registered({ later: 1 }))).toBe(true);
    expect(ok(registered({ state: 'a-later-state' }))).toBe(true);
    for (const member of ['principal', 'state', 'registeredAt', 'enrollmentMaterial']) {
      const body = registered();
      delete body[member];
      expect(ok(body), member).toBe(false);
    }
  });
});

describe('Departures 2, CG-IC-A6 A: EnrollmentMaterial in the components, reachable from both documents', () => {
  it('is defined once in the components, with M1’s bounds', () => {
    expect(component('schemas', 'EnrollmentMaterial')).toEqual({
      description: 'Single-use enrollment material. Material, not a credential.',
      type: 'string',
      maxLength: 256,
      pattern: '^soorma_em_[A-Za-z0-9_-]+$',
    });
  });

  it('org-gateway keeps the name as a $ref, its first-authentication use unchanged', () => {
    expect(org.components.schemas.EnrollmentMaterial).toEqual({
      $ref: COMPONENT('EnrollmentMaterial'),
    });
    expect(org.components.schemas.FirstAuthenticateRequest.properties.enrollmentMaterial).toEqual({
      $ref: '#/components/schemas/EnrollmentMaterial',
    });
    expect(valid('org-gateway#EnrollmentMaterial', `soorma_em_${'a'.repeat(246)}`)).toBe(true);
    expect(valid('org-gateway#EnrollmentMaterial', `soorma_em_${'a'.repeat(247)}`)).toBe(false);
  });

  it('control-gateway’s answer references the components definition, with its bounds', () => {
    expect(doc.components.schemas.RegisteredHuman.properties.enrollmentMaterial).toEqual({
      $ref: COMPONENT('EnrollmentMaterial'),
    });
    const ok = (material: string) =>
      valid('control-gateway#RegisteredHuman', registered({ enrollmentMaterial: material }));
    expect(ok(`soorma_em_${'a'.repeat(246)}`)).toBe(true);
    expect(ok(`soorma_em_${'a'.repeat(247)}`)).toBe(false);
    expect(ok('soorma_si_abc')).toBe(false);
  });
});

describe('the change is recorded', () => {
  it('under its own heading in CHANGELOG.md, at 0.2.0', () => {
    const at = changelog.indexOf('### Added by M2 U3 `identity-control` (for #63)');
    expect(at).toBeGreaterThan(changelog.indexOf('## 0.2.0'));
    expect(at).toBeLessThan(changelog.indexOf('## 0.1.0'));
  });
});
