# Components: soorma-core M2

**Stage**: Application Design (comprehensive), from `inception/working/application-design-plan.md` (AD-Q1 to AD-Q5: A)
**Base**: M1's components (m1-walking-skeleton `inception/application-design/components.md` and the unit artifacts that added packages; `inception/reverse-engineering/baseline.md` @ `f6a433d`)
**Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3; OBS @ `prd-observability-v1.2`; AD-R3-Q1 B, RV102):
`packages/trace`'s responsibility, for the identity rule; marked *(run 3)*

Components are packages (`packages/`, `seams/`, `contract/`) and deployables (`services/`).
Business rules are Functional Design's; this document fixes boundaries, responsibilities and
interfaces.

---

## 1. Reused from M1, with what M2 changes

| Id | Component | M1 responsibility | M2 change | Requirements |
|---|---|---|---|---|
| P1 | `packages/perimeter` | Presenter checks: O1 to O4, the credential kinds, the check order | Used by S5 for agent requests and for span submission's credential-only path (O1 to O4 only) | M2-FR-03, 04 |
| P2 | `packages/envelope` | Draft validation, trace context | None; S5's envelope-bearing operations use it as S4 does | M2-FR-04 |
| P3 | `packages/authority` | Admission (O5 to O12), `evaluate`, `evaluateHuman`, the registration check, the human-only class | **The human-only class by shape** (*Check (a)*, below): `isHumanOnly(identifier)` adds `trace:configure`, `memory:domain-manage`, `eval:domain-manage`, `eval:define` by name and the families `memory:approve:{D}`, `eval:reference:{D}` by prefix; `HUMAN_ONLY_PERMISSIONS` stays the single definition, now with its family prefixes | M2-FR-05, 26 |
| P4 | `packages/registry` | Registrations, standing sets, ceiling snapshots, grants; the accepted-identifier set | **Acceptance widened** (RE-Q2 A): flat identifiers the planes declare for M2's operations; family members matched by prefix and judged by a **`FamilyValidity`** interface each declaring plane implements; "matched literally" kept for flat identifiers; tenant-defined identifiers still refused. **Grant provenance read** for Memory and Eval | M2-FR-05, 10, 27, 31 |
| P5 | `packages/credentials` | Agent credentials, revocation read and cache | None | — |
| P6 | `packages/identity-resolution` | Identity resolution (human and agent halves) | None | — |
| P7 | `packages/attribution` | Typed attribution records in E's store, written fail closed | New operation names and actor shapes: the instance alone for span submission (no chain, no origin), **only when accepted**: none for a refused or failed submission (OBS @ v1.1 FR-008; M1's BR-AT-09) *(run 2)*; agents with chain and origin for S5's other operations, humans for S2's; the internal paths write none (#28's work-around) | M2-FR-03, 04 |
| P8 | `packages/abuse-bound` | Bootstrap and sign-in attempt bounds | None | — |
| P9 | `packages/config` | Tenancy configuration, per-environment parts | Configuration for S5 per environment (keys, store role, ports) | M2-FR-04 |
| P10 | `packages/org-identity` | Human principals, materials, sign-ins at the organization level | **Register a human** (a `pending` principal with enrollment material) and an **organization-scoped attribution record** (a new organization-store table), called through S1's internal listener (AD-Q2 A) | M2-FR-06 to 09 |
| P11 | `packages/policy-decision` | The policy-decision seam's default implementation (containment) | None; Memory's and Eval's citation checks ask it whether a trace read reaching the span is contained (MEM FR-010, EVAL FR-020) | M2-FR-19, 37 |
| — | `packages/env-store` | E's store and its one migration sequence (`0001` to `0006`) | M2's migrations after `0006`: the plane tables, the per-plane role grants, and the widening of `0005`'s constraint to span submission (RE-Q2 A; `0005` never edited) | M2-FR-03; M2-TECH-05 |
| — | `packages/jcs`, `packages/agent-identity`, `packages/service-kit` | JCS canonicalisation; the agent half of identity resolution; shared runtime | None (S5 uses `jcs` and `service-kit` as S4 does) | — |
| — | `seams/policy-decision`, `seams/identity-resolution` | Type-only, unpublished seam interfaces | None | — |
| — | `contract/` | The wire contract `0.1.0`: four surface documents, the envelope and Delivery schemas, conventions | The wire contract `0.2.0` (a fifth surface document for S5; S2's and S1's internal additions) and span contract v1 (`contract-design.md`) | M2-FR-01, 02 |

---

## 2. New in M2

### `packages/trace` (the Observability plane; AD-Q5 A)
- **Responsibility**: the trace record and its identity (OBS FR-001), with **the identity rule**: one item per
  identity, the first recorded wins, a later item a repeat counted *already recorded* or else rejected
  *duplicate*, applied after sampling, per item, in submission order, within one environment; how a spent
  identity is kept, and the store's own uniqueness, are U4's Functional Design (BR-TD-20) *(run 3; OBS @ v1.2
  FR-001, `prd.md`:314; FR-008, :377; §7a *Item Identity*, :661 to :704)*; the class and the stamped
  identifiers (FR-002, FR-003); per-item validation against span contract v1 (FR-008), under its item and
  member bounds, items beyond the item bound rejected *beyond bound* (OBS @ v1.1 FR-008, §7b)
  *(run 2)*; the
  sampling and capture settings and their enforcement at ingest (FR-009 to FR-011, FR-018);
  citation pins with ancestors (FR-013); the human's and the agent's reads (FR-016, FR-017); the
  one ***reaches*** predicate that Memory and Eval's citation checks use (FR-022); Eval's internal
  read (FR-025); environment keying (FR-023)
- **Interfaces**: `ingest`, `readItems`, `settings`, `pin`/`release`, `reachesSpan`,
  `traceFactsForEval` (`component-methods.md`, §3)
- **Used by**: S5 (ingest, the agent's read), S2 (settings, the human's read), `packages/memory`
  and `packages/eval` in-process (pins, reach, Eval's read; AD-Q3 A)

### `packages/memory` (the Memory plane; AD-Q5 A)
- **Responsibility**: the memory record, provenance and Rule 1, scope, platform-set attributes,
  record lifetime, content opaque (MEM FR-001 to FR-003, FR-005, FR-024, FR-032); agent writes with
  citations (FR-006, FR-010, FR-011); recall through the **ranking interface** (FR-008; RA-Q4 A);
  knowledge domains (FR-015); propose with pins (FR-012, FR-014); the approval-state machine
  (FR-016); list and review (FR-017); approve and reject through the **promotion-approval seam**,
  whose **single-actor default** lives here (FR-018, FR-030; PI-Q1 B); approval records with grant
  provenance (FR-021, FR-022); the grant-validity query as P4's `FamilyValidity` for
  `memory:approve:{D}` (FR-026); isolation (FR-027); Eval's internal read and domain query
  (FR-028)
- **Interfaces**: §4 of `component-methods.md`; `Ranker` (default: PostgreSQL full-text ranking);
  `FamilyValidity` (for P4); `domainActive` and `promotedForEval` (for `packages/eval`)
- **Used by**: S5 (writes, recall, propose), S2 (domains, review, approve, reject, history, the
  grant-validity query), `packages/eval` in-process

### `packages/eval` (the Eval plane; AD-Q5 A)
- **Responsibility**: Eval's domain record (EVAL FR-001); datasets, items, references with
  provenance, items drawn from a run (FR-002 to FR-004); evaluations (FR-005); offline runs and
  trial binding against OBS's stamped identifiers (FR-006, FR-007); scores from named evaluators
  (FR-008); comparisons by **method default v1**, server-side, in a named, versioned method
  registry (FR-009, FR-010); reads and no laundering (FR-013, FR-014); the record rules (FR-017);
  internal reads (FR-018); the answer to ID's ceiling check as P4's `FamilyValidity` for
  `eval:reference:{D}` (FR-019); citations and pins (FR-020, FR-021); isolation (FR-022); span
  content removal never reaching an item (FR-023); computing no score (FR-027)
- **Interfaces**: §5 of `component-methods.md`; `FamilyValidity` (for P4); `ComparisonMethod`
  (registry; `default-v1`)
- **Used by**: S5 (runs, trials, scores, agent comparisons and reads), S2 (domain records,
  datasets, evaluations, human comparisons and reads, the ceiling answer)

### `seams/promotion-approval` (PI-Q1 B; AD-Q5 A)
- **Responsibility**: the promotion-approval seam's **interface only**: type definitions, Apache
  2.0, **unpublished**, beside `seams/policy-decision` and `seams/identity-resolution` (M1's
  BR-SEAM-03 pattern: no configuration selection, no published interface)
- **Interface**: `PromotionApproval.settle(input) → 'settled-approved' | 'settled-rejected' |
  'not-settled'`; input as MEM §12 lists it, references and platform facts only, **never content**
- **Implemented by**: `packages/memory`'s single-actor default (every authorized act settles in
  its own direction), named on each approval record's *Decided by* by a stable identifier
- **Never decides** anything MEM §12's containment table keeps in core (authority, direction,
  tier and scope, the approval record, the state machine, the environment, fail closed, content)

### The ranking interface (inside `packages/memory`; RA-Q4 A)
- `Ranker.rank(query, reachable) → ordered references`, called only after governance filters, over
  records the presenter can read (MEM FR-008, FR-032). Default: PostgreSQL full-text ranking in E's
  store. A replacement ranker changes no contract (ranking order is outside the compatibility
  guarantee)

### S5 `plane-gateway` (a new per-environment deployable; AD-Q1 A)
- **Responsibility**: the Gateway's **data face for M2's agent operations**: span submission
  (credential-only) and every envelope-bearing agent operation of Observability, Memory and Eval.
  For span submission it refuses a body over span contract v1's body bound **first**
  (`payload_too_large`, M2-TECH-10), through M1's per-route body limit in `service-kit`
  (`routeBodyLimits`, M1's U7, NP-ET-04), the value read from what the span contract publishes
  *(run 2)*
- **Face and NFR**: environment, data; OBS §9, MEM §9 and EVAL §9 profiles (each operation keeps
  its plane's frequency class; `services.md`)
- **Closure**: `component-dependency.md`, §2, checked by CI like S2 to S4

### S1, S2: extended
- **S2 `control-gateway`**: the control face for every M2 **human** operation (Observability,
  Memory, Eval, registering a human) and M1's extended grant and registration checks
- **S1 `org-gateway`**: a fourth **internal** operation, `registerHuman`, on its internal
  listener, called only by S2 (AD-Q2 A)

---

## 3. Check (a): Human-Only Membership by Shape

**Sources**: MEM FR-025 and EVAL FR-016 declare the **families** `memory:approve:{D}` and
`eval:reference:{D}` human-only; PF §8b: the plane PRDs declare the human-only class, never in an
agent's standing set. Validity (ID FR-015 v1.1: a member is valid while its parameter is registered
and active) is a separate property.

**The predicate** (P3, beside `HUMAN_ONLY_PERMISSIONS`, which stays the class's one definition):

```
isHumanOnly(identifier) =
     identifier ∈ { grant:human, human:manage, agent:delegate,             (M1)
                    trace:configure, memory:domain-manage,                 (M2)
                    eval:domain-manage, eval:define,
                    memory:inspect }                                       (M2, RV14-Q1 A)
  or identifier starts with "memory:approve:"                              (family)
  or identifier starts with "eval:reference:"                              (family)
```

It reads no store, asks no plane, and is true for every member whatever its parameter:
registered, active, retired, never seen, or not well formed. **`memory:inspect`** is human-only
by MEM FR-025 and is in the set now (RV14-Q1 A), so a later milestone that accepts it cannot
leave it agent-holdable. It **stays outside the accepted set** (M2-FR-05): its operations are
*Out*. On a grant, P4 refuses it as `unknown_permission`, as before. On registration or
sponsorship, `isHumanOnly` runs first, so it refuses as `human_only_permission`, as every
human-only identifier does.

**Every path that evaluates the human-only class calls it, never a copy**:

| Path | Where | Effect |
|---|---|---|
| Registration: the standing set | P3's registration check, called by S2's `registerAgent` | Any member refused as `human_only_permission`, **before** acceptance or validity is asked |
| Registration: the re-broadening declaration | The same check | As above |
| Sponsorship | The same check (an agent's permissions come only through its standing set) | As above |
| The act | P3's `evaluate` for an agent's request (S4, S5) | Refused when the required authority is a member, before containment is asked (M1 BR-AU-03); *done when* 6 |
| A grant | S2's `grantToHuman` | **Not applied**: `grant:human` grants to humans only. The grant asks **validity** instead (P4's `FamilyValidity`), the other property |

---

## 4. Seams for *Out* Scope (check (b))

Every *Out* row of `requirements.md` (*Absent from M2*, 27 rows) and the component or interface its
additive path attaches to. Re-checked against AD-Q1 to AD-Q5 (all A): **no attachment changed**
from the plan's table; the names it proposed are the ones the answers adopted (`packages/trace`,
`packages/memory`, `packages/eval`, `seams/promotion-approval`, S2 and S5).

| *Out* item | Attaches to |
|---|---|
| PF FR-004 transition machinery | `contract/` envelope schemas; P2's version dispatch (`envelopeVersion`) |
| PF FR-008 rotation and retirement | P4's registration-secret records; new S2 control operations |
| PF FR-011; ID FR-016 revoking a grant | P5's revocation (M1's revocation read) and new S2 control operations; P3 evaluates at the act (O3) |
| PF FR-013 retention | P7 (dependents prunable); P4 never pruned |
| PF FR-019 | `seams/policy-decision` |
| PF FR-024 Portal | The contract's S1 and S2 surface documents, consumed by a separate deployable |
| PF FR-025 read surface | P7's read path; a new S2 operation under `attribution:read`; P10's organization-scoped record |
| ID FR-003, FR-005, FR-012, FR-017 | P10; new S1 and S2 control operations |
| ID FR-019 to FR-021, FR-028 (delegation) | P1 (the reserved `Soorma-Delegation` header, pre-release statement 6); P3's origin table (delegated rows); S5 and S4 admission |
| ID FR-024 to FR-027 (external types), FR-029 | `seams/identity-resolution` |
| OBS FR-012 derived traces | `packages/trace`'s item writer (class `observed`); S4's per-environment exposure as its source |
| OBS FR-014, FR-018 for the window | `packages/trace`'s settings record and pin store; an expiry job that honours pins |
| OBS FR-015 removal | `packages/trace`'s content state; a new S2 operation under `trace:remove` |
| `trace:read-sponsored` | P4's acceptance (a flat identifier); `packages/trace`'s `reachesSpan` |
| OBS FR-020 actors | P7's reference rendering |
| OBS FR-021 derived health; FR-027 commercial | `packages/trace` reads over P7; commercial through the contract's APIs |
| MEM FR-004 sessions | `packages/memory`'s scope key; an optional field on S5's write and recall |
| MEM FR-007, FR-013 | `packages/memory`'s state machine; new S5 operations |
| MEM FR-009 | `packages/memory`'s reach predicate; a new S2 operation; `memory:inspect` added to P4's accepted set (it is already in `isHumanOnly`, RV14-Q1 A) |
| MEM FR-015 retirement | `packages/memory`'s domain state; a new S2 operation |
| MEM FR-019, FR-020 | `packages/memory`'s approval-record writer (*Decided by* absent); new S2 operations |
| MEM FR-023 | `packages/memory`'s selector over platform-set fields; new S2 and S5 operations |
| MEM FR-031 | `seams/promotion-approval` |
| EVAL FR-001 retirement | `packages/eval`'s domain record state |
| EVAL FR-012; online halves of FR-006, FR-007 | `packages/eval`'s run kind and binding; its method registry |
| EVAL FR-015 | `packages/eval`'s content state and discard flag; new S2 and S5 operations |
| EVAL FR-026 | The contract's APIs; a ground-truth seam later under `seams/` |
