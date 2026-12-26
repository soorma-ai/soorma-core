// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/authority (P3): step 9 (origin and effective authority), and the
// one entry point a surface imports, createEnvelopeAdmission(dependencies)
// .admit(request), which runs check-order steps 5 to 10 in order (U3 D-AE-04).
//
// Effective authority is computed in one place (I5): evaluateAgent for an
// agent, evaluateHuman and holdsAnyGrant for a direct human operation (U4),
// both through evaluateHeld, the one evaluator of a human's held set (U5). P3
// depends on P2 and the policy-decision seam, never on P1 or P11 (NP-05;
// D-AE-25): P11 arrives as an injected factory. Framework-free.
export {
  createEnvelopeAdmission,
  type AdmissionDependencies,
  type AdmissionResult,
  type Admitted,
  type BodyForm,
  type BodyFormMember,
  type BodyValidator,
  type MemberMeasure,
  type CheckedAgentContext,
  type EnvelopeAdmission,
  type EnvelopeRefusedEvent,
  type EnvelopeRequest,
  type Refused,
  type SecurityLog,
} from './admission.ts';
export {
  cacheKey,
  createCachingAgentFacts,
  requestGrantSource,
  requestSnapshot,
  type AgentFacts,
  type AgentFactsSource,
  type CacheOptions,
  type Clock,
  type GrantSource,
  type RegistrationView,
  type RequestSnapshot,
} from './agent-facts.ts';
export {
  evaluateAgent,
  type Evaluation,
  type EvaluationInput,
  type EvaluationReason,
} from './evaluate.ts';
export { HUMAN_ONLY_PERMISSIONS, HUMAN_ONLY_PREFIXES, isHumanOnly } from './human-only.ts';
export {
  evaluateHeld,
  evaluateHuman,
  holdsAnyGrant,
  readHumanAuthority,
  type HeldEvaluationInput,
  type HumanAuthority,
  type HumanAuthorityInput,
} from './human.ts';
export { checkRegistrationRequest, type RegistrationRequestCheck } from './registration.ts';
export { resolveOrigin, type Origin } from './origin.ts';
// U7 (D-CG-ET-19): the seal ring's loader, re-exported so S4 builds the entry
// point's key ring without importing P2 (TC-AE-039: no service imports P2).
export {
  loadSealKeyRing,
  SealKeyRingError,
  type SealKeyInput,
  type SealKeyRing,
} from '@soorma/envelope';
