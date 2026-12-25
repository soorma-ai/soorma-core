# Domain Entities: U4 `trace-data`

**Rules**: `business-rules.md` (BR-TD-nn). Records owned by OBS @ `prd-observability-v1.2` §7a *(v1.2)* and PF @
`prd-platform-foundations-v1.4` §7a and §25. **Status**: revised under v1.2 (RV104), awaiting approval; GAP-TD-001
Resolved — PRD amended.

| Entity | Scope and store | Attributes U4 reads or writes | Lifecycle | Source |
|---|---|---|---|---|
| **Trace Identity** *(v1.2)* | Environment; E's store (`trace_identities`, `0007`) | Environment, trace, span (the primary key); recorded at. Only the identifiers: no structure, no content (BR-TD-34) | Created with its item, in its transaction; **never deleted**. In M2 every identity has its item; whole removal and expiry, when added, delete the item and leave the identity *spent* | OBS @ v1.2 FR-001; §7a *Item Identity* (`prd.md`:661 to :704); §6 (:562) |
| **Trace Item** (emitted) | Environment; E's store (`trace_items`, migration `0007`) | Identity: environment, trace, span (unique, a foreign key to its Trace Identity *(v1.2)*, BR-TD-20, 34); parent; links; name; kind; start, end, status; recognised kind (stored for the read's filter); **stamps**: logical agent, instance, class `asserted`, content state, recorded at, span contract version (BR-TD-13); content: span, event, link, resource and scope attributes outside the structure list, as recorded after capture (BR-TD-15) | `recorded` at ingest, never rewritten (OBS §7a); a repeat makes no transition *(v1.2)* (§7a *State transitions*, `prd.md`:716 to :718). Content removal, whole removal and expiry are U5's or *Out* | OBS FR-001 to FR-003, FR-010; §7a *Trace Item* |
| **Trace** | Not stored | The set of items sharing (environment, trace identifier) (CF-28) | — | OBS FR-001 |
| **Capture setting**, **Sampling setting** | Environment; E's store (`trace_settings`, `0007`), one history table | Sampling threshold (`SamplingThreshold`); capture value (`keep_content`, `drop_content`); effective from; set-by reference (the attribution record of the change). Empty at U4: the built-in defaults `th = 0`, `keep_content` apply (BR-TD-16) | Rows added by U5's `setSettings`; a row applies from its own effective from, never retroactively | OBS §7a *Capture Setting*, *Sampling Setting*; FR-009, FR-010 |
| **Submission** | Per request, not stored | Body (OTLP/HTTP JSON); declared span contract version (header); the credential's environment, logical agent and instance | Exists for the request only | OBS FR-007; `spans.md` |
| **Rejected item** | Per response, not stored | `pointer`; `reason` (`SpanRejectionReason`, open; `duplicate` among them *(v1.2)*); `traceId`, `spanId` when well-formed, always on `duplicate` (BR-TD-07) | — | OBS FR-008; §9 |
| **SubmissionResult** | Per response | `accepted`; `rejected[]`; `droppedBySampling`; `alreadyRecorded` *(v1.2)*; `settings` (BR-TD-21, 22) | Only on an accepted submission | OBS FR-011; `spans.md` |
| **Attribution record** (span submission) | Environment; E's store (`attribution_records`, M1) | Operation `submitSpans`; actor kind `agent`: registration, instance, sponsor as of the write, credential; no chain, origin or re-broadening (BR-TD-18) | Written once per accepted submission, in its transaction; never for a refused or failed one | PF FR-025, §25; OBS FR-008 |
| **Attribution record** (read) | As above | Operation `readTraces`; the agent with chain and origin (BR-TD-29) | Written once per read that returns | PF FR-025 |
| **Trace read selection** | Per request | `traceId`, or `from`, `to` over recorded at with optional `logicalAgents[]` and `kinds[]`; `cursor`; `limit` (amended, TD-NFR-Q9 A) (BR-TD-25, 26) | — | OBS FR-017; §9 |
| **Returned trace item** | Per response | `{resource, scope, span}` in OTLP JSON; the stamps as `soorma.*` span attributes (BR-TD-27) | — | OBS FR-017 |
| **Trace facts for Eval** | Per call, internal | `rootSubmittingInstance`; `actingAgents[]`; `ingested` (earliest recorded at) (BR-TD-30) | Never stored by U4; no attribution record | OBS FR-025; EVAL FR-018 (consumer, U9) |

## Relationships

- Each **Trace Item** has exactly one **Trace Identity**; a Trace Identity has at most one item, and in M2
  exactly one *(v1.2)* (BR-TD-34).
- A **Trace Item** belongs to exactly one environment; its parent and links resolve only within that
  environment (OBS §7a). The store keys every row on the environment.
- Each **accepted Submission** produces one **Attribution record** and zero or more **Trace Items**,
  all with one recorded at; a repeat produces neither an item nor an identity *(v1.2)*.
- The **settings** in effect at a submission's transaction decide its items' sampling and content
  state; each item keeps the content state it was recorded with.
- A **Trace** is derived from its items; `traceFactsForEval` reads it, never content.

## Constraints

| Constraint | Where held |
|---|---|
| One item per (environment, trace, span), the first recorded winning *(v1.2)* | `trace_identities` primary key and `trace_items`' key (`0007`); a later item is a repeat or `duplicate` (BR-TD-20) |
| An identity, once recorded, stays recorded or spent *(v1.2)* | No `DELETE` of `trace_identities` in `packages/trace` (BR-TD-34) |
| Stamps platform-set only | Columns written by `stamp.ts`; any `soorma.` key from the agent rejects its item (BR-TD-06) |
| Class `asserted` for every emitted item | `stamp.ts`; readers tolerate unknown values |
| Content state one of the open set, `captured` or `not_captured` at ingest | `capture.ts` |
| A `submitSpans` attribution record carries no envelope facts | P7's writer and the store's CHECKs after `0008` |
| No item rewritten after recording | No `UPDATE` path in `packages/trace`; S5's role is granted no `UPDATE` (Infrastructure Design) |
| Every read and internal path keyed on E | `environmentParams` on every query |
