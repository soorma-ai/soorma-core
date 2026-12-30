# Domain Entities: U6 `memory-control`

**Rules**: `business-rules.md` (BR-MC-nn). **Flows**: `business-logic-model.md`. **Status**: awaiting
approval. The open points MC-FD-1 to MC-FD-4 are resolved (RV177-Q1 to Q4 A).
**PRDs**: MEM @ `prd-memory-v1.1` (`1758908`), ID @ `prd-identity-v1.1` (`f16e179`), PF @
`prd-platform-foundations-v1.4` (`3bba87f`); EVAL @ `prd-eval-v1.0` (`1758908`) for GAP-MC-001's other half.
**Answers applied**: MC-Q1 to MC-Q13 (RV174), MC-Q7 as RV175-Q1 B, MC-Q8's class as RV175-Q2 A, MC-Q2 and
MC-Q3 as corrected by RV176-Q1 A, RV176-Q2 A, RV176-Q3 A, RV176-Q4 A; RV177-Q1 to Q4 A.

Every entity keys on its environment, the triple *(organization, project, environment)* every env-store
table carries (`environmentParams`). An identifier is unique within its environment only (MEM §6, *Record
identifier*). Nothing here is global.

## 1. The record shape (the fixture rule)

The unit definition's fixture rule (UG-Q1 A, RV15) binds U7 to "the record shape this unit's own design
defines". **The record shape is the attribute columns of `memory_records` listed in §1.1, with their
CHECKs (§1.2)** (RV176-Q3 A). U7 checks its work against this section:

- A **new column on `memory_records`**, a column removed or renamed, a type changed, or a CHECK narrowed
  or widened, is a change to the record shape. Under the fixture rule that is **a stop**, raised to the
  human, and not made within U7
- A **retrieval index U7 adds** for ranking, in **its own table keyed on the record**
  (`(organization, project, environment, record)`), in U7's own migration, **is not** a shape change.
  Nor is an ordinary B-tree index on existing columns
- `memory_citations` (§1.3) and the two data-access functions (BR-MC-40, 41) are U6's too. A change to
  their columns or signatures is the same stop

### 1.1 `memory_records`

| Column | Type | Null | Meaning (MEM §7a *Memory Record*) | Set by |
|---|---|---|---|---|
| `organization`, `project`, `environment` | text | no | The environment (O4) | Platform, from the presenting credential; never from a caller (OB-10) |
| `id` | text | no | Record identifier, unique in E (`newRecordId`) | Platform |
| `tier` | text | no | `working`, `episodic`, `semantic`, `procedural` | Agent-asserted, platform-validated on write (working or episodic); Platform at promotion (as the approver states) |
| `provenance` | text | no | `agent-written`, `human-curated` | Platform, from the credential's principal type |
| `scope` | text | no | `session`, `agent`, `environment` | Agent-asserted, platform-validated on write (session or agent); Platform at promotion (environment) |
| `session_id` | text | yes | The session key, for `session` scope only: the session is *(environment, logical agent, session identifier)* (MEM §17) | Agent-asserted, platform-validated (U7) |
| `approval_state` | text | no | `none`, `candidate`, `approved`, `deprecated` | Platform only |
| `domain` | text | yes | D: present on a candidate and on an approved or curated record; absent otherwise | Platform, from the open candidacy (U6) |
| `content` | text | yes | The body: a UTF-8 string, opaque, **never interpreted** for governance (FR-032; RV176-Q2 A). Null only once content removal exists | Tenant |
| `content_removed_at` | timestamptz | yes | Seam for content removal (FR-023, *Out*): null in M2 | Platform (later) |
| `writer_registration`, `writer_instance` | text | yes | Agent-written: the logical agent and the instance | Platform, from the credential |
| `writer_principal` | text | yes | Human-curated: the human principal | Platform, from the credential |
| `attribution_ref` | text | no | The PF attribution record of the write; FK to `attribution_records` | Platform |
| `created_at` | timestamptz | no | The write's transaction time | Platform |
| `current_candidacy` | text | yes | The candidacy now open, or the one that approved the record; FK to `memory_candidacies` | Platform |

The scope key of `agent` scope is the writer's logical agent (`writer_registration`), so it needs no
column of its own (MEM §6, *Agent-scoped records*: "(environment, logical agent) — never the instance").
**Approval reference** (§7a) is the set of approval records naming the record (§1.5), not a column.

### 1.2 CHECKs on `memory_records`

| # | Rule | Source |
|---|---|---|
| R1 | Every enumerated column holds one of its listed values | MEM §17 *Recognised Kinds* (the store's CHECK; the wire tolerates unknown values) |
| R2 | **While `approval_state` is `none` or `candidate` and `provenance` is `agent-written`**: `tier` is `working` or `episodic`, and `scope` is `session` or `agent` (RV176-Q1 A) | §7a *Memory Record*, *Set by*; Rule 1 |
| R3 | `approval_state` `approved`: `tier` is `semantic` or `procedural`, `scope` is `environment`, `domain` and `current_candidacy` are set (for an agent-written record), **whatever the provenance** (RV176-Q1 A) | §7a *State transitions* |
| R4 | `approval_state` `candidate`: `tier` is `episodic`, `domain` and `current_candidacy` are set | §7a *State transitions* (none → candidate) |
| R5 | `approval_state` `none`: `domain` and `current_candidacy` are null | §7a *Knowledge domain*, "absent otherwise" |
| R6 | `scope` `session` exactly when `session_id` is set | §6; §17 |
| R7 | `agent-written`: `writer_registration` and `writer_instance` set, `writer_principal` null. `human-curated`: the reverse; `tier` `semantic` or `procedural`, `scope` `environment` | §7a *Writer*, *Provenance*; Rule 1 |
| R8 | `content` is null only when `content_removed_at` is set | FR-023 seam |

`deprecated` and `human-curated` are admitted by the CHECKs and **written by nothing in M2** (deprecation
and curated write are *Out*, M2-FR-23). They are present so that adding them later adds behavior, not
columns.

### 1.3 `memory_citations` (the record's citations, RV176-Q1 A)

| Column | Type | Null | Meaning (§7a *Citation*) |
|---|---|---|---|
| triple; `record` | text | no | The citing record, FK to `memory_records` |
| `trace_id`, `span_id` | text | no | The span reference; the environment is the record's |
| `accepted_at` | timestamptz | no | *Accepted under*: when the citer's effective authority was found to reach the span (U7's check; OBS FR-022) |

Key `(triple, record, trace_id, span_id)`. **No foreign key to `trace_items`**: a citation on an episodic
record never proposed requests no pin, and its spans follow the environment's window (MEM FR-014), so
the span may later expire. Existence is checked when the citation is written and again when a candidacy
opens (BR-MC-40, 41). *Pin state* is derived, not stored: U5's `trace_pins` holds a pin for the candidacy
while it is open or approved (§1.4).

### 1.4 `memory_candidacies`

| Column | Type | Null | Meaning |
|---|---|---|---|
| triple; `id` | text | no | The candidacy identifier; the pins' citing identifier (`{plane: 'memory', id}`) |
| `record` | text | no | FK to `memory_records` |
| `domain` | text | no | D, as proposed; FK to `knowledge_domains` |
| `proposal_attribution_ref` | text | no | The proposal's PF attribution record (MC-Q4 A); FK |
| `proposed_at` | timestamptz | no | The proposal's transaction time |
| `outcome` | text | no | `open`, `approved`, `rejected` (withdrawn is a later value) |
| `settled_at` | timestamptz | yes | Set with the outcome |
| `reject_reason` | text | yes | The rejection's optional reason, at most 1024 characters, never interpreted; set only on `rejected` (MC-Q8 C, the interim build of GAP-MC-002). Content removal later clears it with the content |
| `release_pending` | boolean | no | True only on a `rejected` candidacy whose pin release failed and awaits the sweep (RV175-Q1 B) |

At most **one `open` candidacy per record** (a unique partial index). A rejected record may be proposed
again as a new candidacy (§7a); the old row stays, with its outcome and reason.

### 1.5 `knowledge_domains` and `approval_records`

| Entity | Columns | Rules |
|---|---|---|
| **Knowledge domain** (§7a) | triple; `name` (the contract's `DomainName`: `/^[a-z][a-z0-9._-]*$/`, 1 to 64, U3's `DOMAIN_NAME`); `state` (`active`, `retired`); `registered_by` (the human principal); `attribution_ref` (FK); `registered_at` | Key `(triple, name)`. **Never deleted** and never renamed, so a name is never registered twice in E, retired ones included later. Only `active` is written in M2 (retirement *Out*) |
| **Approval record** (§7a; FR-021) | triple; `id`; `record` (FK); `candidacy` (FK; null on a later curated-write or deprecation record); `outcome` (`approved`, `rejected`, `deprecated`); `domain`; `approver` (the human principal); `grant_provenance` (jsonb, §1.6); `decided_by` (text; set on `approved` and `rejected`, null on `deprecated`); `recorded_at`; `attribution_ref` (FK) | **Immutable**: inserted only, never updated or deleted (the role has neither privilege). §7a's attributes only, no reason (RV176-Q4 A) |

### 1.6 Value types

| Value | Shape | Source |
|---|---|---|
| **Grant provenance** (interim build, **GAP-MC-001**) | A **non-empty array**, ordered by `grantedAt`, then `grant`, of `{ grant, grantedBy, grantedAt, selfGrant }`; `grantedBy` is `{kind: 'configuration'}` or `{kind: 'principal', principal, credential}`. Exactly what U3's `grantProvenance` returns for `memory:approve:{D}` at the act | MC-Q1 A; `packages/registry/src/grants.ts` |
| **Decided by** | `core.single-actor.v1`: the built-in default's stable identifier | MC-Q9 A |
| **Settlement** (the seam's answer) | `'settled-approved' \| 'settled-rejected' \| 'not-settled'` | MEM §12; M2-FR-25 |
| **Settle input** (the seam's) | environment; candidacy reference, record reference and D; the act, `{approve, tier}` or `{reject, reason?}`; the acting human; the act's attribution reference; the writer's logical agent and its sponsor; the proposal's attribution reference. **No content** | MEM §12 *Interface* |

## 2. Wire entities (S2, `control-gateway.openapi.yaml`; names fixed at Code Generation)

| Entity | Fields | Notes |
|---|---|---|
| `KnowledgeDomain` | `name`, `state`, `registeredBy` (principal), `attribution` (reference) | MEM §10 *Read domains* |
| `CandidateSummary` (a list item) | candidacy `id`, `record`, `domain`, `proposedAt`, `tier`, `writer` `{logicalAgent, instance}` | MC-Q11 A; the `{id}` the candidate paths carry is the **candidacy's** (RV177-Q2 A, BR-MC-15a) |
| `CandidateReview` | `content`; `tier`; `writer`; `proposer` `{origin, chain}` (from the proposal's attribution record); `domain`; `citations[]`, each `{traceId, spanId}` and, where the reviewer's trace read reaches it, `item` (its structure, content and class, rendered by `packages/trace` `renderSpans`, BR-MC-12a; absent for an unreached span, RV177-Q1 A). *Amended (MC-NFR-Q4), 2026-12-30*: a citation without `item` carries `notRendered`, an open enum: `unreached` (the reviewer's trace read does not reach it), `over_budget` (reached, beyond review's 4 MiB rendering budget; read it with `readTraces`) or `not_recorded` (reached, its span not recorded in E, so `renderSpans` omits it; MC-NFR-B1 A, RV186); `widening`: the fixed statement that approval makes the record environment-scoped, readable by every agent in E holding `memory:read` | MEM FR-017; §10 *Review* |
| `ApprovalRecord` | `id`, `record`, `candidacy`, `outcome`, `domain`, `approver`, `grantProvenance` (**array**, GAP-MC-001), `decidedBy`, `recordedAt`, `attribution` | §7a's attributes only (RV176-Q4 A) |
| `ApprovalHistoryEntry` | `approvalRecord` (an unchanged `ApprovalRecord`), `rejectionReason` (optional, from the candidacy) | RV176-Q4 A; interim build of GAP-MC-002 |

Every enumerated wire value is **open** for readers: a consumer tolerates unknown values (MEM §17).

## 3. Relationships

- A record has **zero or more** citations (none on a working record). A candidate has at least one
  (BR-MC-41).
- A record has **zero or more** candidacies, at most one `open`. An approved record has exactly one
  `approved` candidacy, its `current_candidacy`.
- A candidacy **holds** one pin per citation of its record while `open` or `approved` (U5's `trace_pins`,
  citing `{memory, candidacy id}`). A `rejected` candidacy holds none once its release is done.
- A candidacy names exactly one domain. A domain has zero or more candidacies.
- An approval record names exactly one record and, for an approval or rejection, one candidacy. A
  record's approval records are its *approval reference* (§7a).
- Every write, act and read is attributed by one PF attribution record (MEM §10 *Auditability*; PF FR-025).
  Internal paths write none (C-2, M1 GAP-INT-009).
