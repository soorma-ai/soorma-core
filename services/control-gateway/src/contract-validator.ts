// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S2's request validation against the contract itself (NFR-EHA-17):
// @soorma/service-kit's validator over control-gateway.openapi.yaml, compiled
// once at start-up. The operations that take a body: grantToHuman, U5's two,
// and M2 U3's registerHuman.
import { ContractValidator as ServiceContractValidator } from '@soorma/service-kit/http';

export type RequestSchema =
  'GrantRequest' | 'RegistrationRequest' | 'RegistrationSecretRequest' | 'RegisterHumanRequest';

export class ContractValidator extends ServiceContractValidator<RequestSchema> {
  constructor() {
    super({
      document: 'control-gateway.openapi.yaml',
      schemas: [
        'GrantRequest',
        'RegistrationRequest',
        'RegistrationSecretRequest',
        'RegisterHumanRequest',
      ],
    });
  }
}
