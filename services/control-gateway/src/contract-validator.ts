// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S2's request validation against the contract itself (NFR-EHA-17):
// @soorma/service-kit's validator over control-gateway.openapi.yaml, compiled
// once at start-up. The operations that take a body: grantToHuman, U5's two,
// M2 U3's registerHuman, and M2 U5's setTraceSettings and readTraces. M2 U5's
// HumanTraceReadRequest refers to S5's document (TraceItemKind), so it is named
// as a reference (CG-TC-E1 A).
import { ContractValidator as ServiceContractValidator } from '@soorma/service-kit/http';

export type RequestSchema =
  | 'GrantRequest'
  | 'RegistrationRequest'
  | 'RegistrationSecretRequest'
  | 'RegisterHumanRequest'
  | 'SetTraceSettingsRequest'
  | 'HumanTraceReadRequest';

export class ContractValidator extends ServiceContractValidator<RequestSchema> {
  constructor() {
    super({
      document: 'control-gateway.openapi.yaml',
      schemas: [
        'GrantRequest',
        'RegistrationRequest',
        'RegistrationSecretRequest',
        'RegisterHumanRequest',
        'SetTraceSettingsRequest',
        'HumanTraceReadRequest',
      ],
      references: ['plane-gateway.openapi.yaml'],
    });
  }
}
