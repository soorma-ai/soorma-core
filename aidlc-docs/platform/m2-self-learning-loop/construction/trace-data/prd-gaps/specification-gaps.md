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
**Resolved by**: OBS @ `prd-observability-v1.2` (annotated tag on `fbf7be3dd7936c62da9bd43a499807bdd5908607`, PR #58's merge commit) §23 (GAP-TD-001-Q1 to Q7); §7a *Item Identity*; FR-001; FR-008; FR-011; FR-012; FR-014; FR-015; FR-024; §9 *Failure Modes*; §17 *Item Identity (v1.2)*; §19 R-11 (re-intake run 3, RV99)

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

**Status**: **Resolved — PRD amended** (PRD re-intake run 3, 2026-12-24, RV99). Open from 2026-12-23
(route A, TD-Q3 A, RV97; raised as soorma-prd#57), with no work-around (RV98-Q2 A); #57 closed
2026-12-24T21:22:56Z (COMPLETED, by PR #58).

### Resolution (re-intake run 3, Step 9.4)

Read in full at `prd-observability-v1.2`, the tag the slice now draws on (`prd.md` lines below). The
closed issue is not the evidence; the sections are. *What the build needs*, answered:

- **What is ingest's rule?** One item per identity, *(environment, trace, span)*, and **the first
  recorded wins**: a later item under a recorded identity is never written, and no recorded item is
  rewritten. *First* means first recorded, not first to arrive and not the span's own start (FR-001,
  :314; §7a *Item Identity*, :661 to :704; §23 *The identity*, :2473).
- **The same instance resubmitting (a retry)**: a **repeat** when the recorded item is **asserted**
  and the **logical agent** stamped on it submits the later item, from **any of its instances**, with
  **agent-asserted structure that matches** the recorded item's (the structure set less the reserved
  namespace: identifiers, parent, links, name, kind, start, end, status, the conventions' structure
  attributes, each event's name and time). Stamps and content are never compared. A repeat is counted
  ***already recorded***: nothing written, never rejected (FR-001, :314; FR-008, :377; §7a, :667 to
  :674; §9 *Failure Modes*, :1424).
- **Another instance submitting under that identity**: a repeat if it is the same logical agent with
  matching structure (a retry after a renewal or re-bootstrap); otherwise, and for another logical
  agent, rejected per item ***duplicate***, which discloses only that the identity is recorded or
  spent in E, never by whom, when or what (FR-008, :377; §7a, :675 to :678; §9, :1425). The
  pre-emption residual is an accepted risk, R-11 (:2279); a collision record is held out of core.
- **Two items sharing one identity in one submission** (the comment on #57): the same rule in
  submission order; a later item matching an earlier one the submission records is already recorded,
  one that differs is *duplicate*; a malformed earlier item is never recorded, so a well-formed later
  item under its identity is recorded (§7a, :679 to :682; §17 *Item Identity (v1.2)*, :2139 to :2161).
- **Which items meet the rule**: only an item that would otherwise be recorded; malformed,
  reserved-attribute, beyond-bound and sampled-out items are treated as before and spend no identity
  (FR-008, :377, "an item that the sampling rule keeps"; §7a, :683 to :685).
- **How it is reported**: *already recorded* is its own count in the response, beside accepted,
  rejected and dropped by the rule (FR-011, :404; §9 *Operations*, *Submit spans*); *duplicate* is a
  rejection reason, and rejection reasons are an **open set** every reader tolerates (§7b
  *Compatibility Policy*, :1041; §23 *Corrections found at review*, :2539).
- **Does the identity stay (environment, trace, span)?** Yes. The issue's option 3 (widen by instance)
  is rejected (§23, :2473 table). An identity **removed whole or expired stays spent**; a reference that
  outlives its item resolves to nothing (FR-001, :314; FR-014, :431; FR-015, :440; §7a, :688 to :693). A
  derived item's span identifier is platform-assigned (FR-012, :413; §7a, :694 to :698); a derived item is never matched (§7a, :686).
- **The SDK's retry**: already recorded is done; *duplicate*, an unrecognised reason, malformed and a
  reserved attribute are final; *beyond bound* may be submitted again (FR-024, :521).

**Against the reading this entry proposed** (option 1): the answer keeps first-recorded-wins and the
*duplicate* reason, and differs in three ways: a repeat is the same **logical agent**, not the same
instance (Q7; §23 *Q7's check*); it matches **agent-asserted structure**, not the item as submitted
(Q2); and it is counted ***already recorded***, not as accepted (Q3).

**What it leaves to technical design** (I11; §15 I11 at the tag): how an identity is kept spent, and how
a derived item's span identifier is assigned (OBS §7a *Item Identity*; §23 *Unchanged*: "The build's own
uniqueness of the identity (U4, BR-TD-20) is technology"). Both are U4's, at its Functional Design.

**Applied at U4's Functional Design** (RV104, 2026-12-25): the rule as BR-TD-20, the structure match as
BR-TD-33, and how an identity is kept spent as BR-TD-34 (`trace_identities`, a technology decision, TD-V12-1).
A derived item's span identifier stays *Out* in M2 (L1 row 18). Status unchanged: Resolved — PRD amended.
