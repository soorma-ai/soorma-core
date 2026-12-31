// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/memory: Memory's control face (M2 U6 memory-control), S2's package. Knowledge domains
// (registerDomain, readDomains, readDomain, and the domain reads' step 9 over U3's HumanAuthority);
// the memory family's grant validity (domainActive, memoryFamilyValidity); the record shape's
// data-access functions for U7 (insertAgentRecord, openCandidacy); listing and review
// (listCandidates, review, with U5's renderSpans); approve and reject behind the promotion-approval
// seam, with the single-actor default; the approval history; and the release-pending sweep's pass.
// Every statement keys on the environment; every principal's operation writes one attribution
// record in its transaction, and the internal paths none.
export {
  approve,
  MAX_REASON_CHARACTERS,
  reject,
  SEAM_DEADLINE_MS,
  type ActDeps,
  type ActOutcome,
} from './acts.ts';
export {
  listCandidates,
  review,
  REVIEW_BUDGET_BYTES,
  WIDENING,
  type CandidateReview,
  type CandidateSummary,
  type MemoryWriter,
  type ReviewCitation,
  type ReviewOutcome,
} from './candidates.ts';
export { CursorError } from './cursor.ts';
export {
  domainActive,
  domainReadAccess,
  domainReadScope,
  isDomainName,
  readDomain,
  readDomains,
  registerDomain,
  type DomainScope,
  type KnowledgeDomain,
  type ReadDomainOutcome,
  type RegisterOutcome,
} from './domains.ts';
export { approvalHistory, type ApprovalHistoryEntry } from './history.ts';
export type {
  ApprovalRecord,
  Environment,
  GrantedBy,
  GrantProvenanceEntry,
  Human,
  HumanRequest,
  MemoryDeps,
  Page,
  Paging,
} from './model.ts';
export { PAGE_BYTES, PAGE_ITEMS } from './paging.ts';
export {
  insertAgentRecord,
  MAX_CITATIONS,
  openCandidacy,
  type AgentRecordInput,
  type CandidacyOutcome,
  type CandidacyRefusal,
  type CitationInput,
  type InsertOutcome,
  type InsertRefusal,
} from './records.ts';
export {
  SINGLE_ACTOR,
  SINGLE_ACTOR_PROMOTION,
  singleActorDefault,
  type Promotion,
} from './single-actor.ts';
export { releasePending, SWEEP_BATCH, type SweepPass } from './sweep.ts';
export { memoryFamilyValidity } from './validity.ts';
