# Specification Gaps: U4 `trace-data`

Gaps found while building U4, classified under `prd-gap-classification.md`. A Team artifact.

---

## GAP-TD-001: What does ingest do with an item whose identity is already recorded?

**Raised**: 2026-12-23T08:23:12Z
**Stage**: CONSTRUCTION, U4 `trace-data`, Functional Design (the L1 Domain Coverage Gate, row 1b; raised as TD-Q3, routed A by the human, RV97)
**Raised against**: OBS — soorma-ai/soorma-prd/`aiprd-docs/observability/requirements/prd.md` @ `prd-observability-v1.1` (`f3bc2db7a8254ecefe2151bfef78a0cd69fe84d3`)
**PRD section**: OBS FR-001; OBS FR-008; OBS FR-024; OBS §7a *Record: Trace Item* (its attributes and *State transitions*); OBS §9 *Failure Modes*. No section addresses this
**Owner**: Observability (OBS)
**Unit**: U4 `trace-data`
**Issue**: https://github.com/soorma-ai/soorma-prd/issues/57 (raised 2026-12-23, RV97, linking this entry at `ad24660`); the in-submission case added as a comment, https://github.com/soorma-ai/soorma-prd/issues/57#issuecomment-7986011064 (RV98-Q1 A)
**Resolved by**: —

### What the build needs

Span ingest records each accepted item under its identity, *(environment, trace, span)*. The trace and
span identifiers are agent-asserted (OBS §7a). The build needs to know what ingest does when an item
arrives whose identity is already recorded in that environment. Two cases occur in practice:

- **The same instance submits it again.** The SDK may retry within its own bound (FR-024; §9 *Failure
  Modes*). A submission whose answer was lost, or that failed after its transaction committed, is
  retried with items already recorded.
- **Another instance submits that identity.** By a bug, or deliberately. A receiving instance sees the
  sender's span identifier in the trace context it is handed, so it can submit a span under that
  identifier, in the same trace, before or after the sender's own export arrives.

Without an answer, ingest cannot say whether such an item is recorded, rejected or accepted with
nothing written, and the submission response cannot report it. soorma-sdk's retry depends on the
answer.

### What the PRD says

- **FR-001** (`prd.md`:291): "a trace is the set of items sharing *(environment, trace identifier)*; an
  item is identified by *(environment, trace, span)*."
- **§7a *Record: Trace Item*** (`prd.md`:589 to 642): the trace and span identifiers are
  "**Agent-asserted, platform-validated** for well-formedness" (:604, :605). Its *State transitions*
  (:635 to :642) move a recorded item only to content `removed`, to *removed whole*, or to *expired*.
  No transition rewrites a recorded item, and none records a second item under a recorded identity.
- **FR-008** (`prd.md`:354): an item is rejected only when it is **malformed** (a required attribute
  missing, an identifier not well-formed, a member beyond its bound), sets a reserved attribute, or is
  **beyond the item bound**. "The rest of the submission is recorded." A second item with a recorded
  identity is none of these, and it cannot be recorded a second time under the same identity.
- **FR-024** (`prd.md`:498) and **§9 *Failure Modes*** (`prd.md`:1331): the SDK "may buffer and retry
  within its own bound". Nothing says what a retried item that was already recorded becomes.
- Nothing addresses the case. The PRD was searched at the tag for *duplicate*, *idempot*, *resubmi*,
  *retry*, *twice* and *unique*. The only related text is *beyond bound*'s "can be submitted again"
  (§7b *Submission Bounds* :971; §18 :2086), which concerns items that were never recorded.

### Why this is specification, not technology

One answer is required, and two competent engineers would choose differently: first recorded wins,
last recorded wins, rejected, or accepted silently. Two of these break the PRD's text: last recorded
wins rewrites a recorded item, which §7a's transitions exclude, and silent acceptance reports as
recorded an item that was not, which FR-008's "the rest of the submission is recorded" excludes. The
remaining choices decide whose span the record holds under an agent-asserted identity. That is an
integrity rule the attribution invariant (I4) and the isolation of one instance's spans from
another's rest on. `prd-gap-classification.md` Step 1 classes an integrity rule with an unspecified
case as specification.

### Options considered

The reading I would choose is option 1. It is an option here, not the answer.

1. **First recorded wins; an identical retry is idempotent.** A later item with a recorded identity is
   never written. If it comes from the same instance and is identical to the recorded item as submitted,
   it is reported as accepted (a retry succeeds). Any other is rejected per item and listed with a new
   reason, *duplicate*, distinct from *malformed*. Effect: no recorded item changes (§7a); a retry after
   a lost answer is safe (FR-024); a collision or a squatted identifier is visible, never silent
   (FR-008 lists it). FR-008 would name *duplicate* beside *beyond bound*.
2. **First recorded wins, uniformly.** Every later item with a recorded identity is rejected per item as
   *duplicate*, a same-instance retry included. The SDK treats *duplicate* on a retry as done. Effect:
   one rule with no case on the submitter, but a retry reports a rejection for an item that is
   recorded, and the SDK must tell its own retry from a collision.
3. **The identity includes the submitting instance.** Two instances' spans under one identifier are two
   items. Effect: FR-001's identity changes, and a parent reference, a citation (FR-013) or a removal
   naming *(trace, span)* may resolve to more than one item.

### What U4 builds meanwhile

- The identity's uniqueness, held in the store: the trace items table has a unique key on
  *(environment, trace, span)*, so no reading can record two items under one identity. This holds under
  options 1 and 2. Option 3 would widen the key.
- Everything else in U4's Functional Design proceeds (TD-Q1, TD-Q2, TD-Q4 to TD-Q7 answered, RV97).
- **What waits for the answer**: the reported outcome of an item whose identity is recorded (accepted,
  or rejected with which reason), the business rule that states it, its wire reason in TD-Q2's set,
  and its tests. L1 row 1b reads *Awaiting PRD: GAP-TD-001*.

### Noted after raising (RV97, Part B)

**Two items sharing one identity within one submission** are the same question: the second meets an
identity the first records in the same transaction. Each option above applies to it unchanged (under
option 1, an identical repeat from the one instance is accepted once). Found while drafting
`business-rules.md` BR-TD-20; it is not in soorma-prd#57 as raised. **Added to the issue as one comment** (RV98-Q1 A), with how each
option treats it, including that option 3 does not separate the two items, since one submission carries
one instance's items (OBS FR-007, `prd.md`:345; §7a *Span Semantics* §5, `prd.md`:888): https://github.com/soorma-ai/soorma-prd/issues/57#issuecomment-7986011064

### Blocked

- U4 Functional Design: its completion (Step 7) waits for this answer. Parts B1 to B5 are drafted with
  row 1b *Awaiting PRD: GAP-TD-001*.
- U4 Code Generation: the duplicate outcome in `ingest` and its tests.

**Status**: Open (route A, TD-Q3 A, RV97; raised as soorma-prd#57). U4 waits for the answer, no work-around (RV98-Q2 A); it is resolved by a new OBS tag and re-intake (`prd-intake.md` Step 9)
