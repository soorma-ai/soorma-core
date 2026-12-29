# Specification Gaps: U6 `memory-control`

Gaps found while building U6, classified under `prd-gap-classification.md`. A Team artifact.

---

## GAP-MC-001: Which grant does an approval record's grant provenance name, when the approver holds the permission through more than one grant?

**Raised**: 2026-12-29T20:48:54Z
**Stage**: CONSTRUCTION, U6 `memory-control`, Functional Design (the L1 Domain Coverage Gate, row 4b; carried as DO-10 from U3, IC-Q8 A; asked as MC-Q1, routed A by the human, RV174)
**Raised against**: MEM — soorma-ai/soorma-prd/`aiprd-docs/memory/requirements/prd.md` @ `prd-memory-v1.1` (`1758908ad5b45bd814d01162b8dd85efeea2eb7e`); and EVAL — soorma-ai/soorma-prd/`aiprd-docs/eval/requirements/prd.md` @ `prd-eval-v1.0` (`1758908ad5b45bd814d01162b8dd85efeea2eb7e`), for the same question in Eval's reference provenance
**PRD section**: MEM FR-021; MEM §7a *Record: Approval Record* (*Grant provenance*); EVAL FR-003. No section says which grant when several hold the permission
**Owner**: Memory (MEM), and Eval (EVAL) for its half
**Unit**: U6 `memory-control` (MEM FR-021); U8 `eval-control` inherits the EVAL FR-003 half
**Issue**: https://github.com/soorma-ai/soorma-prd/issues/60 (raised 2026-12-29, RV175, one issue for both gaps, linking this file at `9dc350f`)
**Resolved by**: —

### What the build needs

Every approval and rejection writes an immutable approval record carrying **grant provenance
captured at the moment of approval**: a reference to "the grant" the approver acted under, who
granted it, when, and whether it was a self-grant. PF's permission model is flat, with set
semantics (MEM FR-025): a human's held set in E is the union of the permissions of every grant made
to them there. One human can hold `memory:approve:{D}` through more than one grant. They may have
granted it to themselves, and later been granted it by another human holding `grant:human`. Or it may
have been granted twice. soorma-core records each grant as its own row (`grants`: `id`,
`granted_by_principal`, `granted_at`, `self_grant`), so the case is reachable today. When it arises,
no single grant is "the grant acted under". The build needs to know what the record captures.
Without that, U6's approval record (and U8's reference provenance, EVAL FR-003) has no specified
content in that case.

### What the PRD says

MEM FR-021 @ `prd-memory-v1.1`: "Every approval, rejection, curated write and deprecation writes
an **immutable approval record**: the record it concerns, the outcome, D, the approver, **grant
provenance captured at the moment of approval** — a reference to the grant of `memory:approve:{D}`
the approver acted under, who granted it, when, and whether it was a **self-grant** — on an
approval or a rejection only, the seam implementation that settled it (*Decided by*) — a
curated-write or deprecation record, which no seam settles, carries none — the time and the
attribution reference. Grant provenance is read from Identity's grant record internally, with no
principal, and is never resolved later, so a grant revoked afterwards does not change what the
record shows. **OB-17 (Memory's half) is discharged.**"

MEM §7a *Record: Approval Record*, *Grant provenance*: "**Captured at the moment of approval**: a
reference to the grant of the domain permission the approver acted under, who granted it, when,
and whether it was a **self-grant**".

EVAL FR-003 @ `prd-eval-v1.0`: "Each setting writes the item's **reference provenance**, captured
at that moment and never resolved later: the setter, the grant of `eval:reference:{D}` acted under,
who granted it, when, and whether it was a **self-grant** (read from Identity's grant record
internally, FR-018)."

Each text says "the grant", singular. None says which grant when several hold the permission.

### Why this is specification, not technology

Under the Step 1 test, two competent engineers could each choose a different rule here, and the
PRD gives neither of them grounds to say the other is wrong:
- the earliest grant;
- the latest grant;
- a grant by another human in preference to a self-grant;
- every grant.

Yet the record must say one thing. The choice decides what an immutable audit record says about
**who authorized a human to approve**, which is OB-17's content. It can make the same act read as a
self-grant under one rule and not under another. It also gives meaning to a phrase the PRD uses and
does not define ("the grant ... acted under"). Both are named as specification in Step 1.

### Options considered

- **(a) Every grant holding the permission at the act**, as a non-empty list ordered by
  `granted_at`, then `id`, each entry with its reference, grantor, time and self-grant flag. Any
  narrower rule picks from this list, so records written under (a) stay true under every later
  answer. The record says "authorized by these grants", which is exact under set semantics. Cost:
  the wire `grantProvenance` is an array, and narrowing it to one later is a contract change
- **(b) The earliest grant**: the one that first gave the permission. Simple, and stable while it
  stands. It can name a self-grant when another human's grant also stands
- **(c) The latest grant**: the most recent authorization. It can hide an earlier self-grant
- **(d) A grant by another human first, a self-grant only if none**: shows the strongest
  authorization. It can hide that the approver also granted themselves the permission
- **(e) One grant, plus a flag saying others existed**: one reference, and the fact of more

The build's interim choice (below) is (a). It is listed here as an option, not as the answer.

### Interim build (route A with D)

Until this is answered at a new tag, U6 builds option (a):
- The approval record captures **every grant in E holding `memory:approve:{D}` at the act**, as an
  ordered, non-empty list (`granted_at`, then `id`), read in the settling transaction through U3's
  `grantProvenance` (`packages/registry/src/grants.ts`). An empty list refuses the act (O3)
- Each list entry holds the grant's reference, who granted it (a principal, or configuration), when,
  and its self-grant flag
- The wire `ApprovalRecord.grantProvenance` is an **array**. A single grant is a list of one

This interim build is **carried to Build and Test** (the Build and Test summary reports it with this
gap). U8 `eval-control` inherits the same route for EVAL FR-003.

### Blocked

Nothing is blocked while the interim build stands. U6's Functional Design maps L1 row 4b to it
provisionally, cited to this gap. Build and Test reports it among the `Open` gaps
(`prd-gap-classification.md` Step 4), with the interim build above.

**Status**: Open

---

## GAP-MC-002: Is a rejection's optional reason kept and shown, and where?

**Raised**: 2026-12-29T20:48:54Z
**Stage**: CONSTRUCTION, U6 `memory-control`, Functional Design (asked as MC-Q8 and answered C, RV174; reclassified as specification after the rule re-check, RV175-Q2 A; the L1 Domain Coverage Gate, row 4c)
**Raised against**: MEM — soorma-ai/soorma-prd/`aiprd-docs/memory/requirements/prd.md` @ `prd-memory-v1.1` (`1758908ad5b45bd814d01162b8dd85efeea2eb7e`)
**PRD section**: MEM FR-018; MEM FR-022; MEM §7a *Record: Approval Record*; MEM §12 *Seam: Promotion Approval* (its interface). No section says whether the reason is kept or shown
**Owner**: Memory (MEM)
**Unit**: U6 `memory-control`
**Issue**: https://github.com/soorma-ai/soorma-prd/issues/60 (raised 2026-12-29, RV175, one issue for both gaps, linking this file at `9dc350f`)
**Resolved by**: —

### What the build needs

A human holding `memory:approve:{D}` may reject a candidate "with an optional reason", and the
promotion-approval seam receives it. The build needs to know whether core **keeps** the reason
after the act, and whether a reader of the domain's approval history **sees** it. If it is kept,
the build also needs to know **where**: as an attribute of the immutable approval record, or
elsewhere. Without an answer, the reason is either accepted and dropped (the single-actor default
ignores it) or retained and shown on no PRD basis.

### What the PRD says

MEM FR-018 @ `prd-memory-v1.1`: "A human holding `memory:approve:{D}` (human-only, per domain)
**approves** a candidate in D, stating the target tier (*semantic* or *procedural*), or **rejects**
it with an optional reason."

MEM §12 *Seam: Promotion Approval*, *Interface*: "the act — *approve* with its target tier, or
*reject* with its optional reason".

MEM §7a *Record: Approval Record* lists Record, Outcome, Domain, Approver, Grant provenance,
*Decided by*, and Time with the attribution reference. **No reason attribute**.

MEM FR-022: "A domain's whole approval history is read under `memory:approve:{D}`."

MEM §8a *Cross-Agent Reach of Removal*, *Recorded*: "Content removal keeps structure, provenance,
writer and approval records (P3), so history still resolves". That passage does not say whether a
reason is content.

### Why this is specification, not technology

Where to store a kept value is technology. **Whether** a tenant-supplied reason is retained and
shown is not. It decides what the domain's history shows its readers. It also decides whether the
immutable approval record gains an attribute §7a does not list. And it decides whether the reason is
tenant content that a later content removal must clear. The build first called this technology,
with the caveat that it would be specification if storing it were a product decision.
`prd-gap-classification.md` Step 1 names that caveat as the signal to classify as specification,
so it is raised.

### Options considered

- **(a) Keep it on the rejected candidacy, not on the approval record**: a nullable reason stored
  with the rejected candidacy, shown in the domain's approval history beside the rejection's
  record. §7a's approval record keeps its listed attributes only. A later content removal (FR-023)
  clears the reason with the content
- **(b) Keep it as an optional attribute of the rejection's approval record**: immutable with it.
  A new optional attribute is compatible under §17, but the record then holds tenant text that
  content removal may need to reach
- **(c) Pass it to the seam only and keep nothing**: the single-actor default ignores it, so in core
  it is accepted and dropped
- In (a) and (b), the reason is tenant text, never interpreted (FR-032), and bounded on the wire

The build's interim choice (below) is (a). It is listed here as an option, not as the answer.

### Interim build (route A with D)

Until this is answered at a new tag, U6 builds option (a), as MC-Q8 C decided (RV174):
- The reject reason is stored as a **nullable column on the rejected candidacy's row**
  (`memory_candidacies`), and **shown in the domain's approval history**
- The approval record keeps §7a's attributes only
- When content removal (FR-023) is built later, it clears the reason with the content. The column is
  that seam
- The reason is bounded at 1024 characters on the wire, and is never interpreted

This interim build is **carried to Build and Test** (the Build and Test summary reports it with this
gap).

### Blocked

Nothing is blocked while the interim build stands. U6's Functional Design maps L1 row 4c to it
provisionally, cited to this gap.

**Status**: Open
