// SPDX-License-Identifier: FSL-1.1-ALv2
//
// @soorma/trace: trace data (M2 U4 trace-data), S5's package, and trace
// control (M2 U5 trace-control), S2's. Span submission's judgement, sampling,
// capture, stamps and identity rule in one transaction (ingest); the read
// (readItems), for S5's agent and S2's human; Eval's trace facts
// (traceFactsForEval); the settings write and view (setSettings, settingsView);
// citation pins (pin, release, isKept) and the reaches answer (reachesSpan,
// spanExists) for later units; and, for Memory's review (M2 U6 memory-control),
// the rendering of cited spans within a byte budget (renderSpans). Every input
// span contract v1 decides is read from @soorma/contract; every query is keyed
// on the environment.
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
export { isKept, pin, release, type CitingRecord, type PinOutcome, type SpanRef } from './pins.ts';
export { reachesSpan, spanExists, type Containment } from './reach.ts';
export {
  CursorError,
  PAGE_BYTES,
  PAGE_ITEMS,
  readItems,
  renderSpans,
  type HumanReadRequest,
  type ReadDeps,
  type ReadPage,
  type ReadRequest,
  type RenderedSpan,
  type RenderedSpans,
  type Selection,
} from './read.ts';
export {
  DEFAULT_SETTINGS,
  setSettings,
  SettingsNotLaterError,
  settingsView,
  type SetBy,
  type SetSettingsDeps,
  type Settings,
  type SettingsChange,
  type SettingsHuman,
  type SettingsView,
} from './settings.ts';
export { type Environment, type Submitter } from './stamp.ts';
