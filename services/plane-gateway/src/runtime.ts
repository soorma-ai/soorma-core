// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's components, wired once (as S4's). assembleRuntime takes the already
// built store, E's verify-only agent ring, E's seal ring (verify only,
// seal-verify.ts), the clock and the log, so tests wire the same graph over a
// test store; start (main.ts) builds them from configuration.
//
// **One bound**: PROPAGATION_BOUND_MS, imported from @soorma/credentials, is
// the `ttl` of both caches, P5's revocation cache and U3's agent-facts cache,
// as on S4. No configuration key names a bound.
//
// S5 holds no organization-level client, no signing key, no human key ring,
// and of P2 and P3 only the entry point and its construction helpers.
import {
  createCachingAgentFacts,
  createEnvelopeAdmission,
  type AgentFactsSource,
  type CacheOptions,
  type EnvelopeAdmission,
  type GrantSource,
  type SealKeyRing,
} from '@soorma/authority';
import {
  createRevocationCache,
  directRevocationSource,
  PROPAGATION_BOUND_MS,
  type RevocationCacheOptions,
  type RevocationSource,
  type VerifyKeyRing,
} from '@soorma/credentials';
import { createPolicyDecision } from '@soorma/policy-decision';
import type { EnvironmentRef } from '@soorma/policy-decision-seam';
import { agentFactsFromStore } from '@soorma/registry';
import { Semaphore, type Clock, type Store } from '@soorma/service-kit';
import { createJudge, type Judge } from '@soorma/trace';
import { ByteBudget } from './budget.ts';
import { ContractValidator } from './contract-validator.ts';
import type { SecurityLog } from './security-log.ts';
import {
  BUDGET_WAIT_MS,
  BYTE_BUDGET,
  INGEST_DEADLINE_MS,
  PERMIT_WAIT_MS,
  READ_PERMITS,
  READ_WAIT_MS,
  REQUEST_PERMITS,
  RETRY_AFTER_SECONDS,
} from './settings.ts';

/**
 * Human grants at S5: the empty set for any principal, as on S4. No human
 * enters an agent's chain in M2, so it never decides; if one did, deny by
 * default holds. S5's role has no privilege on `grants`.
 */
export const humanGrants: GrantSource = Object.freeze({
  grantsOf: (): Promise<Iterable<string>> => Promise.resolve([]),
});

/** The two cache factories, injectable for the composition test. */
export interface CacheFactories {
  readonly createRevocationCache: (
    source: RevocationSource,
    options: RevocationCacheOptions,
  ) => RevocationSource;
  readonly createCachingAgentFacts: (
    source: AgentFactsSource,
    options: CacheOptions,
  ) => AgentFactsSource;
}

export const DEFAULT_FACTORIES: CacheFactories = Object.freeze({
  createRevocationCache,
  createCachingAgentFacts,
});

/** S5's operations, by operationId (plane-gateway.openapi.yaml). */
export type PlaneOperation = 'submitSpans' | 'readTraces';

/** The limits, injectable so a test need not wait their full values. */
export interface Limits {
  readonly requests: Semaphore;
  readonly budget: ByteBudget;
  readonly reads: Semaphore;
  readonly deadlineMs: number;
}

export function defaultLimits(): Limits {
  return {
    requests: new Semaphore({
      permits: REQUEST_PERMITS,
      waitMs: PERMIT_WAIT_MS,
      reason: 'requests',
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    }),
    budget: new ByteBudget({ capacity: BYTE_BUDGET, waitMs: BUDGET_WAIT_MS }),
    reads: new Semaphore({
      permits: READ_PERMITS,
      waitMs: READ_WAIT_MS,
      reason: 'reads',
      retryAfterSeconds: RETRY_AFTER_SECONDS,
    }),
    deadlineMs: INGEST_DEADLINE_MS,
  };
}

export interface Runtime {
  /** E's configured identity: S5 serves this environment only (O4; BR-TD-28). */
  readonly environment: EnvironmentRef;
  /** E's store, as soorma_env_plane (Infra §5). */
  readonly store: Store;
  /** E's agent verify halves: S5 holds no signing key. */
  readonly ring: VerifyKeyRing;
  /** P5's fail-closed cache, ttl PROPAGATION_BOUND_MS. */
  readonly revocation: RevocationSource;
  /** U3's entry point for readTraces, with the contract versions its x-soorma-since admits (DO-4). */
  readonly admission: EnvelopeAdmission;
  /** Each operation's accepted contract versions, for its refusal's supportedVersions. */
  readonly versions: Readonly<Record<PlaneOperation, readonly string[]>>;
  /** The judge, its schema compiled once (packages/trace). */
  readonly judge: Judge;
  /** readTraces' body against the contract (CG-TD-D2 B). */
  readonly validator: ContractValidator;
  readonly clock: Clock;
  readonly log: SecurityLog;
  readonly limits: Limits;
}

export function assembleRuntime(parts: {
  environment: EnvironmentRef;
  store: Store;
  ring: VerifyKeyRing;
  sealKeys: SealKeyRing;
  clock: Clock;
  log: SecurityLog;
  limits?: Limits;
  factories?: CacheFactories;
}): Runtime {
  const environment: EnvironmentRef = Object.freeze({
    organization: parts.environment.organization,
    project: parts.environment.project,
    environment: parts.environment.environment,
  });
  const factories = parts.factories ?? DEFAULT_FACTORIES;
  const { clock, log } = parts;
  const revocation = factories.createRevocationCache(directRevocationSource(parts.store), {
    ttl: PROPAGATION_BOUND_MS,
    clock,
  });
  const facts = factories.createCachingAgentFacts(agentFactsFromStore(parts.store), {
    ttl: PROPAGATION_BOUND_MS,
    clock: { now: () => clock.now().getTime() },
  });
  // Each operation gated by its own marker: an unmarked operation stops start-up (DO-4).
  const validator = new ContractValidator();
  const versions = {
    submitSpans: validator.versionsFor('submitSpans'),
    readTraces: validator.versionsFor('readTraces'),
  };
  const admission = createEnvelopeAdmission({
    acceptedVersions: versions.readTraces,
    scope: environment,
    keyRing: parts.sealKeys,
    facts,
    policyFactory: createPolicyDecision,
    humanGrants,
    securityLog: log,
  });
  return {
    environment,
    store: parts.store,
    ring: parts.ring,
    revocation,
    admission,
    versions,
    judge: createJudge(),
    validator,
    clock,
    log,
    limits: parts.limits ?? defaultLimits(),
  };
}
