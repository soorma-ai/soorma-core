// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/registry (P4): grants to human principals and the human GrantSource
// (U4), the accepted-identifier set (BR-ACC); registrations and registration
// secrets (U5): the secret's format and verifier, shared with U6's bootstrap.
export {
  accept,
  ACCEPTED_PERMISSIONS,
  DOMAIN_NAME,
  MAX_UNACCEPTED_POINTERS,
  PERMISSION_FAMILIES,
  unacceptedPositions,
  type Acceptance,
  type PermissionFamily,
} from './accepted.ts';
export {
  checkGrantCeiling,
  FAMILY_CHECK_DEADLINE_MS,
  PLANE_NOT_BUILT,
  type CeilingOutcome,
  type FamilyValidity,
  type FamilyWiring,
  type Validity,
} from './ceiling.ts';
export {
  applyFirstGrant,
  asStoredSet,
  createGrant,
  createHumanGrantSource,
  grantProvenance,
  type GrantedBy,
  type GrantProvenance,
  type GrantRecord,
  type GrantSource,
} from './grants.ts';
export {
  digestRegistrationSecret,
  generateRegistrationSecret,
  parseRegistrationSecret,
  REGISTRATION_SECRET_MAX_LENGTH,
  REGISTRATION_SECRET_PREFIX,
  registrationLockKey,
  registrationSecretMatches,
  type GeneratedRegistrationSecret,
  type ParsedRegistrationSecret,
} from './registration-secret.ts';
export {
  agentFactsFromStore,
  findRegistration,
  insertRegistration,
  insertSecretUnderCap,
  MAX_ACTIVE_SECRETS,
  registrationForBootstrap,
  sponsorForRecord,
  type RegistrationRecord,
  type RegistrationWrite,
  type SecretRecord,
  type SecretWrite,
  type StoredAgentFacts,
  type StoredAgentFactsSource,
} from './registrations.ts';
