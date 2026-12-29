// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U5 (CG-TC-E1 A): the validator's optional `references`, further documents
// of @soorma/contract that the service's document refers to. S2's
// HumanTraceReadRequest refers to S5's document (TraceItemKind), which the
// validator cannot resolve without it. Absent means none: every service builds
// the validator it built before, and only S2 names a reference.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ContractValidator } from '../src/http/contract-validator.ts';

const TRACE = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7e01';

describe('ContractValidator references (CG-TC-E1 A)', () => {
  it('without references, a schema referring to another document does not compile, as before', () => {
    expect(
      () =>
        new ContractValidator({
          document: 'control-gateway.openapi.yaml',
          schemas: ['HumanTraceReadRequest'],
        }),
    ).toThrow(/can't resolve reference plane-gateway\.openapi\.yaml#\/\$defs\/TraceItemKind/);
  });

  it('with S5’s document as a reference, S2’s HumanTraceReadRequest compiles and judges the referenced kinds', () => {
    const v = new ContractValidator({
      document: 'control-gateway.openapi.yaml',
      schemas: ['HumanTraceReadRequest'],
      references: ['plane-gateway.openapi.yaml'],
    });
    expect(v.validate('HumanTraceReadRequest', { traceId: TRACE })).toEqual([]);
    expect(v.validate('HumanTraceReadRequest', { traceId: TRACE, kinds: ['span'] })).toEqual([]);
    expect(
      v
        .validate('HumanTraceReadRequest', { traceId: TRACE, kinds: ['not-a-kind'] })
        .map((e) => e.pointer),
    ).toEqual(['/kinds/0']);
  });

  it('every service’s own request schemas compile with no references', () => {
    const services: [string, string[]][] = [
      [
        'org-gateway.openapi.yaml',
        ['FirstAuthenticateRequest', 'AuthenticateRequest', 'ChangeMaterialRequest'],
      ],
      [
        'control-gateway.openapi.yaml',
        [
          'GrantRequest',
          'RegistrationRequest',
          'RegistrationSecretRequest',
          'RegisterHumanRequest',
          'SetTraceSettingsRequest',
        ],
      ],
      ['data-gateway.openapi.yaml', ['BootstrapRequest']],
      ['plane-gateway.openapi.yaml', ['TraceReadRequest']],
    ];
    for (const [document, schemas] of services)
      expect(() => new ContractValidator({ document, schemas }), document).not.toThrow();
  });

  it('only S2’s validator names a reference; every other service passes none', () => {
    const root = join(import.meta.dirname, '../../../services');
    const named = readdirSync(root)
      .map((service) => join(root, service, 'src/contract-validator.ts'))
      .filter((file) => {
        try {
          return readFileSync(file, 'utf8').includes('references');
        } catch {
          return false;
        }
      })
      .map((file) => file.slice(root.length + 1));
    expect(named).toEqual(['control-gateway/src/contract-validator.ts']);
  });
});
