# Divergence Assessment

**Target**: PF @ `prd-platform-foundations-v1.4`, ID @ `prd-identity-v1.1`, OBS @ `prd-observability-v1.0`, MEM @ `prd-memory-v1.1`, EVAL @ `prd-eval-v1.0`; scope: the In rows of the slice brief (`soorma-prd/backlog/m2-self-learning-loop.md` @ `57b1cf6`), `soorma-core`'s column
**As-built source**: `baseline.md` @ `f6a433d742186664efd2886fb110fadc9b78bfe2`, sources `aidlc-docs/platform/m1-walking-skeleton/` @ `0b19457` and `aidlc-docs/tooling/ci-image-job/` @ `596376c`; every As-Built State below verified against the code at `f6a433d`
**Written**: 2026-12-18 (Reverse Engineering, Baseline and delta)

| PRD Requirement | Source | As-Built State | Divergence | Migration Implication |
|---|---|---|---|---|
| The credential-only class, span submission in it | PF FR-001; §8b O9, O12 (PF §25) | Bootstrap and renewal carry no envelope and are attributed with an agent actor and no chain (S3, `services/data-gateway/src/edge/edge-handlers.ts`). The class is two named operations: the CHECK constraints in `packages/env-store/migrations/0004` and `0005`. O12 runs only where an envelope is admitted (`packages/authority/src/origin.ts`). No span submission | **Partial** | Add span submission to the class. `0005` refuses an agent attribution record with no chain for any other operation, so a new migration widens it (see *Contradictory Findings*) |
| O1 to O12 and attribution recording at every new operation | PF FR-020, FR-021, FR-025 | The mechanisms exist for M1's 15 operations: P1 `packages/perimeter`, P3 `packages/authority` (agent envelope admission at S4; `evaluateHuman` at S2), P7 `packages/attribution` (typed `attribution_records`, `0001`). Fail closed (D-ET-09) and no record for internal reads (D-AC-17) are in place | **Partial** | Apply them to every M2 operation; no new mechanism, but new operation names and actor shapes in `attribution_records` |
| Standing sets and grants holding the new planes' permissions | PF FR-016, FR-018 | Registration checks a standing set against the accepted set and the human-only class (`services/control-gateway/src/edge/edge-handlers.ts` line 362; `packages/authority/src/registration.ts`). Grants are `text[]` (`0001` `grants`) | **Partial** | Widen the accepted set and the human-only class (next two rows) |
| The accepted set, widened for M2's declared permissions | PF FR-018; brief *How the cut is drawn*; C-3 | Exactly nine literal identifiers, "matched literally, never by pattern" (`packages/registry/src/accepted.ts`; BR-ACC-01) | **Partial** | Add OBS's, MEM's and EVAL's permissions for the In operations, and the two families (next row) |
| Family members valid while the declaring plane says so; the ceiling asks it | ID FR-015 (ID §22); MEM FR-026; EVAL FR-019 | `grantToHuman`'s ceiling is the literal accepted set (`unacceptedPositions`, `edge-handlers.ts` line 278); no family, no query to another plane | **Contradictory** in rule (see below); the operation itself Partial | Replace literal-only matching for the two families with a parameterised check that asks Memory (`memory:approve:{D}`) or Eval (`eval:reference:{D}`), refusing on *no* or no answer |
| The human-only class, widened | PF §8b; OBS FR-018; MEM FR-025; EVAL FR-016 | Three literal permissions, "matched literally, never by pattern" (`packages/authority/src/human-only.ts`) | **Contradictory** in rule (see below) | Add `trace:configure`, `memory:domain-manage`, `eval:domain-manage`, `eval:define`, and the families `memory:approve:{D}`, `eval:reference:{D}` |
| Register a second human | ID FR-002; ID §8a *Register a human* | No operation creates a principal. `principals` (`packages/org-identity/migrations/0001`) has `pending` and `active`; enrollment material exists only through configuration, for a configured first Admin (`packages/config/src/tenancy.ts` line 333) | **Absent** | A control operation under `human:manage` in some environment (ID FR-014 coverage), creating a `pending` principal with enrollment material |
| Enrollment material at registration; the human replaces it | ID FR-007 | `materials` has `enrollment`; `firstAuthenticate` (S1) consumes it for a configured first Admin | **Partial** | Issue enrollment material at registration; the second human enrolls and signs in through M1's path (PI-Q4 note: no new self-service operation) |
| Coverage, as it reaches registration | ID FR-014 | Not built (Out in M1); M1's control operations act within one E | **Absent** | One check per affected environment, aggregated outside every environment; a denial names no environment |
| Organization-level attribution, as it reaches registration | ID FR-018 | No organization-scoped attribution record: the organization store has `principals`, `materials`, `pending_second_factors`, `sign_ins`, `failed_attempts`, `attempt_slots` only | **Absent** | An organization-scoped record naming actor, target, operation and the environments checked, plus the per-environment record (PF FR-025) |
| The trace record, class, stamped identifiers | OBS FR-001 to FR-003 | None. The envelope carries W3C trace context, validated for form (`packages/envelope/src/trace-context.ts`; `contract/envelope.schema.json`) | **Absent** | A trace store per environment, keyed (environment, trace, span) |
| Span contract v1; parenting; span events | OBS FR-004 to FR-006, FR-026 | None in `soorma-core` (M1's span shape is `soorma-sdk`'s) | **Absent** | `soorma-core` owns span contract v1 (brief, *Owns*); ingest validates against it |
| Span submission; validation; sampling; capture; settings returned | OBS FR-007 to FR-011, FR-018 (capture and sampling) | None | **Absent** | Ingest at the Gateway on the credential alone (credential-only class, above); settings per environment, human-only configuration |
| Citation pins | OBS FR-013 | None | **Absent** | Internal pin and release, spans with ancestors |
| Reads: human and agent; Eval's internal read | OBS FR-016, FR-017, FR-025 | None | **Absent** | Under `trace:read`; the agent's read out of the request path |
| No laundering; isolation | OBS FR-022, FR-023 | Isolation by environment exists for M1's records (O4; four environment columns in `0001`) | **Absent** for traces; the pattern Conformant | Key every trace item, pin and setting on environment |
| The memory record; write paths; agent writes with citations; recall | MEM FR-001 to FR-003, FR-005, FR-006, FR-008, FR-010, FR-011, FR-024, FR-027, FR-032 | None | **Absent** | A memory store per environment; ranking technique is technology (N-4) |
| Propose with pins; domains; review; approve and reject; the state machine | MEM FR-012, FR-014 to FR-018 | None | **Absent** | Atomic proposal with pins; serialised transitions |
| The promotion-approval seam | MEM FR-030 (PI-Q1 B) | The seam pattern exists: type-only, unpublished packages `seams/policy-decision`, `seams/identity-resolution` (Apache 2.0; "no configuration selection, no published interface", BR-SEAM-03) | **Absent**; the pattern Conformant | A third type-only package under `seams/`, as PI-Q1 B decided |
| Approval records with grant provenance; reading them | MEM FR-021, FR-022; EVAL FR-003 | No approval record. The grant record provenance needs exists: `grants` has `id`, `granted_by_principal`, `granted_at`, `self_grant` (`0001`) | **Absent**; its source **Conformant** | Capture provenance at the act from `grants`, read internally (an internal path: #28's work-around applies) |
| The grant-validity query; Eval's internal read and domain query; permissions | MEM FR-025, FR-026, FR-028 | None | **Absent** | Internal queries, per environment, no principal |
| Eval: domain records, datasets, items, references, evaluations | EVAL FR-001 to FR-005, FR-016, FR-017 | None | **Absent** | Domain records validated by asking Memory |
| Eval: offline runs, trials, scores, comparisons (method v1) | EVAL FR-006 to FR-010 | None | **Absent** | Trial binding checks OBS's stamped identifiers; the comparison computes server-side |
| Eval: reads, no laundering, internal reads, ceiling answer, citations, pins, isolation, human surface, judges nothing | EVAL FR-013, FR-014, FR-018 to FR-023, FR-025, FR-027 | None | **Absent** | As stated in the PRD |
| The wire contract at a new version | Brief, *Owns*; `contract/conventions/versioning.md` | `0.1.0` at `contract-v0.1.0+core.2`; accepted versions `{0.1.0}`; four surface documents (`org-gateway`, `control-gateway`, `data-gateway`, `event-ingest`) | **Partial** | A new contract version (not `+core.N`): new operations, permissions, and pre-release statements extended (statement 3 to span submission; statement 4's widening) |

**Divergence values**: `Conformant` / `Partial` / `Absent` / `Contradictory`. Of 25 rows: 0 Conformant, 6 Partial, 17 Absent, 2 Contradictory (three Absent rows have a Conformant pattern or source to build on: environment isolation, the seam package pattern, the grant record).

## Contradictory Findings

Cases where the existing implementation does something a PRD at its built-against tag forbids.
Each implies replacing a rule, not adding beside it.

1. **Literal-only permission matching.** `packages/registry/src/accepted.ts` and
   `packages/authority/src/human-only.ts` each state "matched literally, never by pattern", a
   recorded M1 delivery limit for #24 (BR-ACC-01 to 03; U3 D-AE-03). ID FR-015 at
   `prd-identity-v1.1` makes `memory:approve:{D}` valid in E while D is registered and active,
   and EVAL FR-016 does the same for `eval:reference:{D}`; MEM FR-025 and EVAL FR-016 make both
   families human-only. A literal list cannot hold a family. The rule is replaced for
   plane-declared families, asked of the declaring plane; tenant-defined permissions stay
   refused (#24 open). Not a specification gap: ID §22 specifies the answer, and MEM R-4 and
   EVAL R-3 assign this change to `soorma-core` builds
2. **The attribution constraint for envelope-free operations.** `0005`
   (`attribution_envelope_bearing_operations`) requires a chain on every agent attribution
   record except `exchangeBootstrap` and `renewAgentCredential`. PF FR-001 at v1.4 puts span
   submission in the credential-only class, attributed with the instance as actor and no
   origin (PF §25), and OBS FR-008 records one attribution record per submission. A span
   submission's record would violate `0005`. A new migration widens the constraint; `0005` is
   never edited

## Constraints the As-Built Places on Placement

For Application Design, not decided here:
- **S3 never links `@soorma/authority`** (agent-credentials NP-AC-10; CI's S3 image check).
  Span submission needs no authority beyond the credential, so it fits S3's profile. M2's
  envelope-bearing agent operations (memory writes, recall and proposals; the agent's trace
  read; Eval's runs, trials, scores and comparisons) need authority evaluation, so they cannot
  land in S3 without reversing NP-AC-10. Today only S4 admits agent envelopes
- **S1 holds the organization-level records** (principals, materials, sign-ins); S2 does not
  link `@soorma/org-identity` (CI's S2 image check). Registering a human is organization-level
  and reached by a human holding `human:manage` in some environment (ID FR-014)
- **ci-image-job's follow-up**: CI's image job runs the images serially; add parallel legs
  when a fifth service is added. M2 may add services

## Migration Sequence

1. **The contracts' design**: the wire contract's new version (M2's operations, permissions,
   pre-release statements) and span contract v1. The brief runs `soorma-core` first, at least
   through the contracts' design; `soorma-sdk` waits on them
2. **PF and ID mechanisms**: the credential-only class widened to span submission (a new
   migration after `0006`); the accepted set and human-only class widened, with family members
   checked by asking the declaring plane (replacing literal-only matching); registering a human
   with coverage and organization-level attribution. The family check depends on step 4's and
   step 5's queries, so its asking side lands with them
3. **Observability**: the trace store, span ingest (credential-only), settings and their
   configuration, the human's and the agent's reads, pins, Eval's internal read
4. **Memory**, after 3 (citations read traces; proposals pin spans): records, writes with
   citations, domains, the grant-validity query, propose with pins, list and review, approve
   and reject through the seam's single-actor default, approval records with grant provenance,
   recall, Eval's internal read and domain query
5. **Eval**, after 3 and 4: domain records (asking Memory), the ceiling answer, datasets and
   items with citations and pins, evaluations, offline runs and trials (bound through OBS's
   stamped identifiers), scores, comparisons (reading Memory's approval records)
6. **Proves**: *done when* 1 to 9 with raw calls and no SDK (brief, *Proves*)

## Irreversibility Warnings

- **The wire contract's new version and span contract v1**: tenants and `soorma-sdk` build
  against them (I7). Pre-release (`0.y.z`) loosens compatibility but not the cost of a change
  others have built on
- **Permission identifiers**: once accepted, tenants grant them (`trace:*`, `memory:*`,
  `eval:*` and the two families); renaming one later breaks every grant holding it
- **The environment store's migrations** are append-only: `0005` is widened by a new
  migration, never edited
- **Attribution operation names** are stored in records; they become part of the audit history
- **Reversible by design**: the promotion-approval seam stays unpublished (PI-Q1 B), so its
  interface may change until it is published
