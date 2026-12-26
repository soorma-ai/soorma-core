// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's request validation against the contract itself (as S2's and S3's):
// @soorma/service-kit's validator over plane-gateway.openapi.yaml, compiled
// once at start-up. Only readTraces' body is validated here: span
// submission's body is the parse boundary's and the judge's (BR-TD-03, 06).
import { ContractValidator as ServiceContractValidator } from '@soorma/service-kit/http';

export type RequestSchema = 'TraceReadRequest';

export class ContractValidator extends ServiceContractValidator<RequestSchema> {
  constructor() {
    super({ document: 'plane-gateway.openapi.yaml', schemas: ['TraceReadRequest'] });
  }
}
