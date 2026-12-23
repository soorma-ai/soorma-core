// SPDX-License-Identifier: FSL-1.1-ALv2
//
// What P10's flows need from P8 (the abuse bound) and its Failed Attempt
// writer. Declared here, satisfied structurally by @soorma/abuse-bound, which
// itself builds on this package, so neither imports the other's classes.
import type { PrincipalReference } from '@soorma/service-kit';

export type BoundAdmission<R> =
  { admitted: true; reservation: R } | { admitted: false; retryAfterSeconds: number };

/** P8: admit before any material is checked; settle after (P-04). */
export interface AttemptBound<R = unknown> {
  admit(reference: PrincipalReference): Promise<BoundAdmission<R>>;
  settleFailure(reservation: R): Promise<void>;
  settleSuccess(reservation: R): Promise<void>;
}

export type Surface = 'authenticate' | 'firstAuthenticate' | 'changeMaterial';

/**
 * M2 U3 (BR-IC-22): a human registration, as the internal listener received it
 * from an environment whose signature it verified.
 */
export interface HumanRegistration {
  /** The calling environment: the one that checked `human:manage` (environments checked). */
  environment: string;
  /** The new principal's identifier, in this organization. */
  principal: string;
  /** The registrar, and the identifier of the environment credential it presented. */
  registrar: { principal: string; credential: string };
  /** The environment's request identifier, for correlation with its own record (BR-IC-28). */
  requestId: string;
}

/**
 * `created` carries the enrollment material, returned once and never stored;
 * `principalExists` wrote nothing (BR-IC-24); `refused` (the registrar is not
 * an active principal of the organization) wrote nothing and has no detail.
 */
export type HumanRegistrationOutcome =
  | {
      outcome: 'created';
      principal: PrincipalReference;
      registeredAt: Date;
      enrollmentMaterial: string;
    }
  | { outcome: 'principalExists' }
  | { outcome: 'refused' };

/** P8's writer: queues a record and returns at once (D-OI-27). */
export interface FailureRecorder {
  record(attempt: {
    organization: string;
    principal: string;
    surface: Surface;
    at: Date;
    refusedByBound: boolean;
  }): void;
}
