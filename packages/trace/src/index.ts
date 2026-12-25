// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/trace: trace data (M2 U4 trace-data), S5's one package. Span
// submission's judgement, sampling, capture, stamps and identity rule in one
// transaction (ingest); the agent's read (readItems); Eval's trace facts
// (traceFactsForEval). Every input span contract v1 decides is read from
// @soorma/contract; every query is keyed on the environment.
export { BOUNDS, type Bounds } from './bounds.ts';
export { type ContentState } from './capture.ts';
export { traceFactsForEval, type TraceFacts } from './facts.ts';
export {
  ingest,
  type IngestDeps,
  type IngestLog,
  type RejectedEntry,
  type Submission,
  type SubmissionResult,
} from './ingest.ts';
export {
  createJudge,
  JudgeError,
  type DropWarning,
  type Judge,
  type RecognisedKind,
} from './judge.ts';
export {
  CursorError,
  PAGE_BYTES,
  PAGE_ITEMS,
  readItems,
  type ReadDeps,
  type ReadPage,
  type ReadRequest,
  type Selection,
} from './read.ts';
export { DEFAULT_SETTINGS, type Settings } from './settings.ts';
export { type Environment, type Submitter } from './stamp.ts';
