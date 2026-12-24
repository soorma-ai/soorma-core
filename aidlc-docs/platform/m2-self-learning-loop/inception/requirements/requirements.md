# Requirements: soorma-core M2 Self-Learning Loop

**Initiative**: `aidlc-docs/platform/m2-self-learning-loop/`
**Depth**: Comprehensive
**Written**: 2026-12-18T07:55:56Z (Requirements Analysis, run 1). **Revised**: 2026-12-21 (run 2, re-opened by PRD re-intake run 2, RV49): scoped to what OBS @ `prd-observability-v1.1` changes (prd-intake.md Step 9.6); every revised line is marked *(run 2)*. **Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3, RV100): scoped to what OBS @ `prd-observability-v1.2` changes (the nine FR blocks it changes, FR-001, 004, 008, 011, 012, 014, 015, 023, 024, and §7a *Item Identity*, §7b, §9); every revised line is marked *(run 3)*, citing `prd.md` lines at the tag
**Entry point**: slice brief `soorma-prd/backlog/m2-self-learning-loop.md` @ `64b1065` (run 2; run 1 @ `57b1cf6`), `soorma-core`'s column; run 3 @ `34fbc16`
**Built against**: PF @ `prd-platform-foundations-v1.4`, ID @ `prd-identity-v1.1`, OBS @ `prd-observability-v1.2` (run 3; run 2 @ `prd-observability-v1.1`; run 1 @ `prd-observability-v1.0`), MEM @ `prd-memory-v1.1`, EVAL @ `prd-eval-v1.0`
**As-built context**: `inception/reverse-engineering/baseline.md` @ `f6a433d` (Baseline and delta, RE-Q1 A); `inception/prd-intake/divergence-assessment.md`

> These requirements state **delivery**: what this repository builds of the PRDs, and how. The
> PRDs state the behaviour, at their tags, and are not re-derived here: a requirement below
> builds the cited PRD requirements **as stated**. Every PRD ID is qualified by its key
> (`MEM FR-018`). Where a requirement adds a decision, it names who made it (a question ID
> answered by the human, or a technology decision recorded in Section 5).

---

## 1. Intent Analysis

| | |
|---|---|
| **User request** | Build `soorma-core`'s part of M2 from the slice brief (audit.md, *Workspace Detection: Initial User Request*, 2026-12-18T04:54:22Z) |
| **Request type** | New feature on a brownfield platform: three new planes (Observability, Memory, Eval), extensions to Identity and Platform Foundations, and two contracts |
| **Scope** | System-wide: new operations on the platform's faces, new records in every environment's store, the wire contract's next version, span contract v1 |
| **Complexity** | Complex: irreversible core assignments (each PRD's §12), the security perimeter at every new entry point, and contracts `soorma-sdk` consumes |
| **Outcome** | The self-learning loop end to end in one environment: an agent's run captured as traces, a candidate proposed citing its spans, a domain-scoped human approving it into curated memory, another agent recalling it with provenance, and the improvement measured; *done when* 1 to 9 (brief) |

**Decisions this stage carries in** (each logged in `audit.md` by ID):
- PRD Intake: PI-Q1 B (MEM FR-030, the seam), PI-Q2 A (classifications), PI-Q3 B (unit shapes), PI-Q4 A and PI-Q5 A (upstream tags)
- Reverse Engineering: RE-Q1 A (Baseline and delta), RE-Q2 A (two planned replacements), RE-Q3 A (placement deferred)
- Requirements Analysis: RA-Q1 to RA-Q13 (Sections 3 to 5, 9); RV8-Q1 A (who opens the gate PRs)
- PRD re-intake run 2 *(run 2)*: GAP-SC-001 (raised at U2's Functional Design; routed RV37-Q1 A, RV38-Q1 A; soorma-prd #54) answered by OBS @ `prd-observability-v1.1` §22; RV49-Q1 B (the re-intake approval), RI2-Q1 A (MEM and EVAL declaring OBS v1.0 accepted)

---

## 2. The Outcome and Its Proof

Each *done when* item is traced in the PRD that owns it (brief, *Done when, traced*). This table
maps each to the requirements below.

| *Done when* | Traced in | Requirements here |
|---|---|---|
| 1. Agent A's run captured as traces, with a human override or feedback | OBS §1 Trace 1, steps 1–7 | M2-FR-02, 03, 11 to 14 |
| 2. A candidate proposed from the traces, citing its spans | OBS §1 Trace 1, steps 8–11; MEM §1 Trace 1, steps 4–6 | M2-FR-15, 16, 19, 20, 23 |
| 3. A domain-scoped human approves it into curated memory | MEM §1 Trace 1, steps 1–3, 7, 10 | M2-FR-05, 06 to 09, 22, 25 to 28 |
| 4. Agent B retrieves it, with provenance, approval state, the approver's grant provenance | MEM §1 Trace 1, steps 11–12 | M2-FR-15, 21, 27 |
| 5. The same evaluation scores Agent B before and after; the score improves | EVAL §1 Trace 1 | M2-FR-30 to M2-FR-38 |
| 6. An agent cannot approve | MEM §1 Trace 1, step 8 | M2-FR-05, 26 |
| 7. A human with another domain cannot approve | MEM §1 Trace 1, steps 2 and 9 | M2-FR-05, 06, 26 |
| 8. A credential from another environment retrieves nothing | MEM §1 Trace 1, step 13; EVAL §1 Trace 1, step 11 | M2-FR-04, 17, 29, 38 |
| 9. A caller-supplied scope beside the envelope is refused | MEM §1 Trace 1, step 14; EVAL §1 Trace 1, step 11 | M2-FR-04, 17, 29, 38 |

**How they are proved** (RA-Q7 A): M2-FR-39.

---

## 3. Functional Requirements

### Contracts

**M2-FR-01: The wire contract, version `0.2.0`** (brief, *Owns*; RA-Q1 A; `contract/conventions/versioning.md`)
- M2's operations are added to the wire contract at contract version **`0.2.0`**; the accepted
  set becomes `{0.1.0, 0.2.0}`. `0.1.0` stays accepted ("a version once accepted stays accepted
  until a published deprecation window … elapses", `versioning.md`)
- Each change is classified and recorded in `contract/CHANGELOG.md` under the contract's change
  classification. Pre-release statements are extended, never contradicted: statement 3 (no
  envelope on bootstrap and renewal) to span submission (PF §25); statement 4's widening of the
  accepted permission identifiers (M2-FR-05)
- **Published in M1's two steps**: the contracts' **design** reaches `main` with the Inception
  PR, so `soorma-sdk`'s Inception can run; the **schemas** are tagged `contract-v0.2.0` once Code
  Generation produces them, and `soorma-sdk`'s Construction pins that tag (brief, *Order and the
  shared contract*)
- A `soorma-sdk` finding that a contract is insufficient is raised against this initiative, never
  adapted locally (brief; precedent soorma-core #34)

**M2-FR-02: Span contract v1** (OBS FR-004, FR-005, FR-006, FR-026, §7a *Span Semantics*, §7b with *Submission Bounds*, §14; brief, *Owns*; RA-Q2 A)
- Defined by this repository in `contract/`, beside the wire contract, with its **own version**
  (`spanContractVersion: 1`), declared on every submission, and published under the same
  `contract-v{version}` tag
- It carries what OBS §7a *Span Semantics* §1 to §5 settle: which operations produce a span (OBS
  FR-004), parenting on the received context (OBS FR-005), the decision, human override and human
  feedback span events (OBS FR-006), and the sampled flag's rule (OBS FR-009)
- **Its bounds** *(run 2; OBS @ v1.1 §7b *Submission Bounds*, *Versioning*; FR-004, FR-007)*: it
  states and publishes, with each span contract version, an **item bound** (items per
  submission, counted in submission order), a **member bound** on every member it defines
  (each value on its own, and each repeated member's count: every attribute collection, the
  item's events and links) and a **body bound** (one submission's body size). Their **values**
  are set at the span contract's unit, NFR Requirements (coverage map, *Handed to AI-DLC*),
  under OBS's constraints: **the floor** (the body bound admits any single maximum-size
  well-formed item), each bound admits one of each member a kind requires or names (OBS §7b,
  Q13 A), and group bounds admit any submission within the item bound. A submission is judged
  under the bounds of the version it declares
- **Continuation spans** *(run 2; OBS @ v1.1 §7a §1, FR-004 to FR-006)*: a recognised kind,
  *continuation*: an Internal child of the span it continues, named *continue* then the
  continued span's name, carrying in order the contract-named events or links beyond that
  span's bound, with the continued span's start, end and status and no member the contract
  does not require of it; otherwise an ordinary item. Part of v1; changing what it carries is
  breaking (OBS §7b *Compatibility Policy*)
- **What the SDK owes the bounds** is stated in the contract for `soorma-sdk` (OBS FR-004,
  FR-024): it brings a content value within its bound, leaves out tenant attributes and
  unnamed events beyond a count (never a structure member or a contract-named event), puts
  contract-named events and links beyond a bound on continuation spans, and splits each
  export under the item and body bounds *(run 2)*
- **One span per identifier** *(run 3; OBS @ v1.2 FR-004, `prd.md`:341; §7b obligation row, :986)*: the
  contract states the emitter's obligation that each span identifier it emits names one span,
  never reused within its trace. Ingest enforces the identity rule whatever the emitter does
  (M2-FR-11). The text lands in span contract v1 §Obligations, added by U4 (DO-11, RI3-Q2 A)
- **What the SDK does with each per-item outcome** is stated for `soorma-sdk` *(run 3; OBS @ v1.2
  FR-024, :521; §17 *Item Identity (v1.2)*, :2139 to :2161)*: *already recorded* is done;
  *duplicate*, a reason it does not recognise, malformed and a reserved attribute are final, never
  retried as sent; *beyond bound* may be submitted again. The text lands in the wire contract's
  span submission convention, `contract/conventions/spans.md`, added by U4 (DO-11)
- It **pins a version** of the OpenTelemetry GenAI and messaging conventions, chosen at the span
  contract's unit (intake N-2, RA-Q8 A), under OBS FR-026 (M1's names kept unless the pinned
  conventions rename them; each rename listed as breaking) and OBS §7b's compatibility policy
- Ingest accepts the current and the previous span contract version through a **published
  transition window** (OBS §14), its length set at NFR Requirements
- Raising a published bound's value is compatible while the floor holds; lowering one is
  breaking, a new span contract version (OBS @ v1.1 §7b *Compatibility Policy*) *(run 2)*

### Platform Foundations at every new operation

**M2-FR-03: The credential-only class, with span submission in it** (PF FR-001, §7b, §8b O9 and O12, as amended at v1.4, PF §25; OBS FR-007)
- Span submission carries no envelope, is authorized by a valid, unrevoked credential alone
  (O1 to O4), is evaluated under no origin, and, **when accepted**, is attributed with the
  instance as actor and no origin (PF §25; OBS @ v1.1 FR-008: a refused submission produces no
  attribution record) *(run 2)*. A submission presenting a delegation credential is refused
  (OBS FR-007)
- O12 does not apply to the credential-only class (PF §25)
- **Planned replacement (RE-Q2 A)**: migration `0005`'s CHECK
  (`attribution_envelope_bearing_operations`) admits a chain-less agent record only for
  `exchangeBootstrap` and `renewAgentCredential`; a **new migration** widens it to span
  submission. `0005` is never edited (divergence assessment, *Contradictory Findings* 2)

**M2-FR-04: O1 to O12 and attribution recording at every operation M2 adds** (PF FR-020, FR-021, FR-025 recording; brief, *In — platform-foundations*)
- Every new operation, at whichever entry point Application Design places it, enforces O1 to O12
  as M1's operations do (M1-FR-09), with no entry point treating another's traffic as
  pre-validated (O10)
- Every new operation is attributed (PF FR-025), with the actor shapes M2 adds (the human; the
  agent with chain and origin; the instance alone for span submission). A refused operation
  writes no record, as M1 built it (`packages/attribution`, BR-AT-09); for span submission OBS
  @ v1.1 FR-008 states it ("a refused submission produces none, on any ground and in any order
  of the checks"; OBS R-10, owed by PF) *(run 2)*
- **#31's work-around extends (C-1)**: attribution is recorded synchronously in E's store and
  the operation fails closed when it cannot be recorded (M1 D-ET-09). Under this reading, an
  attribution-store outage fails span ingest as an **availability failure**, not a refusal
  ground: nothing recorded, no settings returned (OBS @ v1.1 FR-008, §9 *#31, as it reaches
  ingest*) *(run 2)* (the agent is unaffected, OBS FR-024); it refuses recall and
  writes in the agent's request path (MEM §9), and Eval's scoring and binding (EVAL §9). The
  residual is carried to Build and Test
- **#28's work-around extends (C-2)**: no internal path writes an attribution record: pins (OBS
  FR-013, MEM FR-014, EVAL FR-021), grant-provenance reads (MEM FR-021, EVAL FR-003), the
  grant-validity and domain queries (MEM FR-026, FR-028, EVAL FR-019), Eval's reads (OBS FR-025,
  MEM FR-028, EVAL FR-018). The principal operation that triggers each is attributed
- **#25 and #30's work-arounds extend (C-4)**: origin stamped by the perimeter from the
  registration's autonomy declaration; a forwarded autonomous envelope from a presenter that has
  not declared autonomy is refused (pre-release statement 9)
- A caller-supplied scope beside the envelope or credential is refused in every new operation
  (OBS FR-023, MEM FR-027, EVAL FR-022)

**M2-FR-05: The accepted permission set and the human-only class, widened** (PF FR-016, FR-018, §8b; ID FR-015 as amended, ID §22; OBS FR-018, FR-019; MEM FR-025, FR-026; EVAL FR-016, FR-019; brief, *How the cut is drawn*; C-3)
- The accepted set adds the permissions the planes declare **for the operations M2 builds**:
  `trace:read`, `trace:configure`; `memory:write`, `memory:read`, `memory:propose`,
  `memory:domain-manage`, the family `memory:approve:{D}`; `eval:domain-manage`, the family
  `eval:reference:{D}`, `eval:define`, `eval:run`, `eval:score`, `eval:compare`, `eval:read`,
  `eval:reference-read`. Permissions whose operations are *Out* stay absent (Section 3, *Absent
  from M2*)
- The human-only class adds `trace:configure` (OBS FR-018), `memory:domain-manage` and the family
  `memory:approve:{D}` (MEM FR-025), `eval:domain-manage`, `eval:define` and the family
  `eval:reference:{D}` (EVAL FR-016)
- **Planned replacement (RE-Q2 A)**: M1's literal-only matching (`packages/registry/src/accepted.ts`,
  `packages/authority/src/human-only.ts`: "matched literally, never by pattern"; BR-ACC-01 to 03;
  U3 D-AE-03) is replaced for **plane-declared parameterised families**: a member is valid in E
  exactly while the declaring plane answers *yes* (ID FR-015 v1.1). The grant's ceiling check asks
  Memory for `memory:approve:{D}` (MEM FR-026) and Eval for `eval:reference:{D}` (EVAL FR-019),
  internally with no principal, and **refuses on *no* or no answer**. The registration check and
  P3's human-only refusal apply the same family match. **Tenant-defined permissions stay refused**
  (#24 open)
- Standing sets hold the new planes' agent-holdable permissions under sponsorship (PF FR-016);
  grants hold them per environment (PF FR-018)

### Identity

**M2-FR-06: Register a second human** (ID FR-002; ID §8a *Register a human*)
- A human holding `human:manage` in some environment of the organization registers a human: a
  `pending` principal holding nothing, with enrollment material (M2-FR-07). Never an agent; at
  the Gateway, control face
- Today no operation creates a principal (divergence assessment); where the operation lives is
  Application Design's (RE-Q3 A; S1 holds the organization's records)

**M2-FR-07: Enrollment material at registration** (ID FR-007; ID FR-014 and FR-018 as they reach registration)
- Registration sets single-use enrollment material, replaced by the human on first
  authentication; the registrar never holds a working credential (ID FR-007)
- The second human enrolls and signs in through M1's path (M1-FR-17 to M1-FR-20), and obtains an
  environment credential once granted in E (ID FR-010, as M1 built it). M2 adds no self-service
  operation (coverage map, PI-Q4 note)
- **Delivery limit carried from M1**: reset (ID FR-012) stays *Out*, so a human who loses K or P
  cannot recover (M1 requirements, *Absent from M1*)

**M2-FR-08: Coverage, as it reaches registration** (ID FR-014)
- Registration's authority is evaluated where its effect reaches: `human:manage` in **some**
  environment, since the target holds no grant anywhere yet. Coverage that cannot be established
  is insufficient; a denial names no environment

**M2-FR-09: Organization-level attribution, as it reaches registration** (ID FR-018)
- Registering a human writes an organization-scoped record naming actor, target, operation and
  the environments whose coverage was checked, and the per-environment effect is recorded in that
  environment (PF FR-025). Readable only under `attribution:read`, whose read surface stays *Out*
  in M2 (the record is written; its reading is additive)

**M2-FR-10: Grants of the families, through the amended ceiling** (ID FR-015 v1.1; MEM FR-026; EVAL FR-019)
- A holder of `grant:human` in E grants `memory:approve:{D}` or `eval:reference:{D}` to any human,
  themselves included, every self-grant recorded (ID FR-015), when the ceiling check of M2-FR-05
  answers *yes*

### Observability

**M2-FR-11: The trace record, its class and stamped identifiers** (OBS FR-001, FR-002, FR-003; OBS §7a *Trace Item*)
- As stated: items identified by (environment, trace, span); the platform allocates no trace
  identifier; class `asserted` or `observed`, set only by the platform, read with unknown values
  tolerated; environment, logical agent, instance, class, content state, recorded-at time and
  contract version stamped at ingest in a reserved namespace; an item setting a reserved
  attribute is rejected
- **One item per identity, and the first recorded wins** *(run 3; OBS @ v1.2 FR-001, `prd.md`:314; §7a
  *Item Identity*, :661 to :704; GAP-TD-001)*: a later item under an identity recorded in its
  environment is never written, and no recorded item is rewritten. It is a **repeat** when the
  recorded item is asserted and the logical agent stamped on it submits the later item, from any
  of its instances, with agent-asserted structure that matches (the structure set less the
  reserved namespace; stamps and content never compared; :667 to :674); a repeat keeps the first
  submitter's instance stamp (:702). Any other later item is *duplicate* (M2-FR-12)
- **Spent identities** *(run 3; FR-001, :314; FR-014, :431; FR-015, :440; §7a, :688 to :693)*: an
  identity stays spent after its item is removed whole or expires. Both are *Out* in M2 (Section
  3, *Absent from M2*), so in M2 every recorded identity stays recorded; the store keeps the
  identity apart from the item's other content, so expiry and removal can be added without freeing
  one (a seam, decided at U4). A derived item's span identifier is platform-assigned (FR-012,
  :413): derivation is *Out* in M2

**M2-FR-12: Span submission and validation at ingest** (OBS FR-007, FR-008; OBS @ v1.1 §7b *Submission Bounds*, §9 *Failure Modes*)
- As stated: one submission carries one instance's items in one environment, within the span
  contract's item and body bounds, and declares the span contract version; validated **per
  item**; a **malformed** item (a required attribute of its kind missing, an identifier not
  well-formed, or a member beyond its bound) or one setting a reserved attribute is rejected and
  listed with its reason; **items beyond the item bound**, in submission order, are rejected and
  listed with the reason ***beyond bound***, whatever their form; the rest are recorded
  *(run 2)*
- **The identity rule, per item** *(run 3; OBS @ v1.2 FR-008, `prd.md`:377; §9 *Failure Modes*, :1424,
  :1425; §7a *Item Identity*, :675 to :685)*: of the items the sampling rule keeps, one whose
  identity is already recorded or spent in E is a **repeat**, counted ***already recorded***,
  nothing written and never rejected, or else is rejected and listed with the reason
  ***duplicate***, which discloses only that the identity is recorded or spent in E. Within one
  submission the rule applies in submission order; a malformed, reserved-attribute, beyond-bound
  or sampled-out item is treated as before and spends no identity. A submission whose items are
  all repeats is accepted, and produces its one attribution record (FR-008)
- **Rejection reasons are an open set** that every reader of the response tolerates *(run 3;
  OBS @ v1.2 §7b *Compatibility Policy*, :1041)*: *duplicate* joins them as *beyond bound* did at
  v1.1
- A submission is refused only for its credential, declared version, environment, a delegation
  credential, **a body over the body bound, or a body that cannot be parsed**; a refused
  submission records nothing, the attribution record included *(run 2)*
- An unavailable ingest, or the attribution store under PF's reading 1 of #31 (M2-FR-04, C-1),
  is an **availability failure**, not a refusal ground: nothing recorded, no settings returned
  *(run 2)*
- Each **accepted** submission produces one attribution record (PF FR-025); a refused or failed
  one produces none (OBS @ v1.1 FR-008) *(run 2)*
- Whether the body is checked before or after the credential is technical design (OBS @ v1.1
  §9: either order records nothing): M2-TECH-10 *(run 2)*
- **Wire format** (RA-Q6 A): decided in the wire contract's unit, at Functional Design, under
  these constraints. The generator's lean, recorded for `soorma-sdk`'s Inception: an OTLP/HTTP
  JSON body, with soorma's per-item results and settings in a soorma-defined response

**M2-FR-13: Sampling and capture, enforced at ingest, and returned** (OBS FR-009, FR-010, FR-011; OBS §7a *Sampling Setting*, *Capture Setting*, *The Structure/Content Line*)
- As stated: per environment, a deterministic sampling rule over the trace identifier, default
  every trace, which ingest applies whatever the flag; a capture setting, `keep content as
  submitted` (default) or `drop content`, enforced at ingest along the structure/content line by
  namespace and role, never by inspecting a value; content state `captured` or `not captured`
  (`removed` is FR-015's, *Out*). Every **accepted** submission's response carries the current
  settings, the rejected items and the count dropped; a refused one, on any ground M2-FR-12
  lists, carries none, and neither does an availability failure (OBS @ v1.1 FR-011) *(run 2)*
- The accepted response also carries the count **already recorded** (M2-FR-12) *(run 3; OBS @ v1.2
  FR-011, `prd.md`:404; §9 *Operations*, *Submit spans*)*

**M2-FR-14: Configuring sampling and capture, human-only** (OBS FR-018, for capture and sampling)
- Only a human holding `trace:configure` sets them, per environment, effective from a stated time,
  never retroactive. The retention window's configuration is *Out*

**M2-FR-15: Reading traces: the human's and the agent's** (OBS FR-016, FR-017, under `trace:read`)
- A human reads items in E under `trace:read`, with an environment credential issued by E,
  carrying no envelope; an agent reads under `trace:read` in its effective authority, **out of
  the request path**, with no per-request availability floor; reads return structure and content
  (OBS FR-016, FR-017). `trace:read-sponsored` is *Out*

**M2-FR-16: Citation pins** (OBS FR-013; OBS §7a *Citation Pin*)
- As stated: Memory or Eval pins a cited span, internally with no principal, in the same
  environment, with its ancestors to the trace's root; a span is kept while any pin on it or a
  descendant holds; release ends the pin. With expiry *Out*, nothing expires in M2; the pin is
  stored so that expiry, when added, cannot remove a pinned span (Section 3, *Absent from M2*)

**M2-FR-17: No laundering; isolation; Eval's internal read; ingest off the agent's path** (OBS FR-022, FR-023, FR-025, FR-024)
- Memory and Eval accept a citation only under a trace read reaching each cited span, and show a
  span only to a reader whose effective authority includes such a read (OBS FR-022)
- Every item, pin, setting, reference and internal path keys on environment; no read, index or
  citation crosses an environment; another environment's credential is refused (OBS FR-023).
  The identity rule and spent identities are checked within one environment, never across: the
  same identifiers in another environment are another identity *(run 3; OBS @ v1.2 FR-023,
  `prd.md`:512; §7a *Item Identity*, :703)*
- Eval reads the trace record internally, with no principal, per environment (OBS FR-025)
- The server never puts ingest in an agent's request path: acknowledgement within the SDK's export
  cycle (OBS §9; OBS FR-024 is the SDK's). OBS @ v1.1 FR-024 adds that the SDK splits each
  export under the item and body bounds and never retries an over-size body as it was; the
  server's part is publishing the bounds (M2-FR-02) and enforcing them (M2-FR-12) *(run 2)*.
  OBS @ v1.2 FR-024 adds that a retry within the SDK's bound is safe, by each per-item outcome; the
  server's part is reporting each outcome (M2-FR-12, 13) *(run 3; `prd.md`:521)*

### Memory

**M2-FR-18: The memory record, provenance, scope and platform-set attributes** (MEM FR-001, FR-002, FR-003 agent and environment scope, FR-005, FR-024, FR-032; MEM §7a *Memory Record*)
- As stated: the four tiers; approval state; provenance from the credential's principal type
  (**Rule 1**, applied after O8 as a record rule); scope *agent* or *environment* (*session* is
  *Out*), a visibility bound inside E; platform-set attributes rejected if supplied; core expires
  nothing (MEM FR-024); content opaque to governance, processed only to rank for a presenter who
  may read every record ranked (MEM FR-032)

**M2-FR-19: An agent's write, with citations** (MEM FR-006, FR-010, FR-011; MEM §7a *Citation*)
- As stated: under `memory:write`, a *working* or *episodic* record at *agent* scope, citations
  optional on an episodic record; acknowledged only once durable; read-your-writes for the writing
  instance. A citation is accepted only if the span exists in E and a trace read reaching it is
  contained in the citer's effective set, decided through PF's policy-decision seam; one answer
  for absent and unreadable; *accepted under* recorded. A reader sees a citation as a reference;
  the span's structure, content and class only under a reaching trace read (MEM FR-011)

**M2-FR-20: Recall** (MEM FR-008; RA-Q4 A)
- As stated: under `memory:read`, the records the agent reaches, an optional query ranked by
  relevance, filters, a result bound; **governance filters precede ranking**; each record carries
  tier, scope, provenance, approval state, writer, domain and citations as references, and its
  approval records with captured grant provenance; deprecated and content-removed records only
  when asked; an empty result the same whether nothing exists or nothing is reachable; ranking
  order outside the compatibility guarantee
- **Ranking technique** (RA-Q4 A): PostgreSQL full-text ranking in the environment's store, behind
  a ranking interface inside the Memory data face, so an embedding ranker can replace it without a
  contract change. No tenant content leaves the platform

**M2-FR-21: Knowledge domains: register and read** (MEM FR-015, register and read; MEM §7a *Knowledge Domain*)
- As stated: a human holding `memory:domain-manage` registers a domain under a well-formed name
  never registered before in E; reads: `memory:domain-manage` lists every domain, `memory:approve:{D}`
  reads D's record, neither is denied whether or not D exists; no agent reads or registers a
  domain. Whether D is registered and active is answered *yes* or *no* to the two internal queries
  (M2-FR-28). Retirement is *Out*

**M2-FR-22: Propose, with pins held atomically** (MEM FR-012, FR-014; MEM §7a *Pin*)
- As stated: under `memory:propose`, the writing logical agent proposes an episodic record of
  approval state *none* into an active D, accepted only if it cites at least one span, every cited
  span exists in E and is reached by the proposer's effective trace read; on acceptance the record
  is a frozen candidate in D with its pins held atomically (no candidate without its pins); a
  failed pin refuses the proposal (retryable); a refusal names the unmet condition, with one answer
  for an unavailable span. Pins are kept while candidate or approved, released on rejection; a
  failed release is retried until done and never blocks the transition

**M2-FR-23: The approval-state machine, for propose, approve and reject** (MEM FR-016; MEM §7a *State transitions*)
- *none* → *candidate* (propose); *candidate* → *approved* (approve); *candidate* → *none*
  (reject, recorded). Transitions on one record serialised; approval atomic across approval state,
  tier, scope, approval record and kept pins; approval and rejection reach agents' recall within a
  bounded interval (NFR Requirements). Withdraw, curated write and deprecation are *Out*

**M2-FR-24: List and review candidates in a domain** (MEM FR-017; MEM §8a *List and review*; intake N-1)
- As stated: under `memory:approve:{D}`, list the candidates in D whatever their scope, and review
  one: content, tier, writer, **the proposer's attribution (origin and chain)**, D, citations as
  references with each span's structure, content and class under a reaching trace read, and the
  statement that approval makes the record environment-scoped. No redaction or second review step
  (NT-2). No expiry for a candidate
- The proposer's origin and chain are shown to the reviewer under `memory:approve:{D}` (MEM §8a
  names no other authority; intake N-1, PI-Q2 A). How Memory obtains them, captured at proposal or
  read internally, is decided at Functional Design

**M2-FR-25: Approve and reject, through the promotion-approval seam** (MEM FR-018, FR-030; MEM §12 *Seam: Promotion Approval* and *Seam containment*; PI-Q1 B)
- As stated: under `memory:approve:{D}` (human-only, per domain), approve stating the target tier,
  or reject with an optional reason; authority evaluated at the act (O3); an agent's or another
  domain's holder's attempt is denied (O8). After the Gateway and Memory authorize the act, core
  calls the seam with references and platform facts, never content; *settled — approved* makes the
  record the stated tier and environment-scoped, writes its approval record, keeps its pins;
  *settled — rejected* returns it to *none*, writes an approval record, releases its pins; *not
  settled* or no answer makes no transition, and the actor sees the failure
- **The seam (PI-Q1 B)**: the interface is defined in this repository as a **type-only package
  beside `seams/policy-decision` and `seams/identity-resolution`, marked not published**; every
  approve and reject act goes through it; only the **built-in single-actor default** ships (every
  authorized act settles in its own direction); no configuration selection; *Decided by* names the
  default with a stable identifier
- Everything in MEM §12's containment table stays in core, behind no seam: who holds
  `memory:approve:{D}` and that no agent approves; the direction of settlement; the tier, scope
  and content; the approval record and its grant provenance; the state machine, serialisation,
  atomicity and pins; the environment; fail closed; references only, never content

**M2-FR-26: Domain-scoped approval, refused to an agent and to another domain** (MEM FR-018, FR-025; PF §8b human-only class, O8)
- An agent's attempt to approve is denied (*done when* 6); a human holding only another domain's
  member is denied (*done when* 7). Both decided before the seam is called

**M2-FR-27: Approval records, with grant provenance captured at the act, and reading them** (MEM FR-021, FR-022; MEM §7a *Approval Record*)
- As stated: every approval and rejection writes an immutable approval record: the record, the
  outcome, D, the approver, **grant provenance captured at the act** (a reference to the grant of
  `memory:approve:{D}` acted under, who granted it, when, whether a self-grant), *Decided by*, the
  time and the attribution reference. Grant provenance is read from Identity's grant record
  internally (M1's `grants`: `id`, `granted_by_principal`, `granted_at`, `self_grant`), never
  resolved later
- Whoever recalls a record sees its approval records with it; a domain's whole approval history is
  read under `memory:approve:{D}` (MEM FR-022). Reading under `memory:inspect` is *Out*

**M2-FR-28: Memory's permissions, its two internal queries, isolation, and Eval's internal read** (MEM FR-025, FR-026, FR-027, FR-028)
- The permissions of the In operations (M2-FR-05); the grant-validity query answering ID's ceiling
  check (*yes* exactly when D is registered and active in E; no answer refuses the grant, MEM
  FR-026); environment isolation for every record, citation, domain, grant, approval record and
  index (MEM FR-027); Eval's internal read of promoted and approval records, and Eval's domain
  query, internally with no principal (MEM FR-028 v1.1)

**M2-FR-29: Memory's isolation boundary** (MEM FR-027)
- A credential issued in another environment retrieves nothing (*done when* 8); a caller-supplied
  scope parameter beside the envelope is refused in every operation (*done when* 9); a citation
  naming another environment is refused; promotion widens scope only within E

### Eval

**M2-FR-30: Eval's domain record** (EVAL FR-001, record; EVAL §7a *Domain Record*)
- As stated: a human holding `eval:domain-manage` records D for ground truth in E, under Memory's
  name, only while D is registered and active in Memory (Eval asks, M2-FR-28) and the name was
  never recorded in Eval before. Read under `eval:read`. Retirement is *Out*

**M2-FR-31: Datasets, items and references, set by humans; items drawn from a run** (EVAL FR-002, FR-003, FR-004; EVAL §7a *Dataset*, *Item*)
- As stated: a dataset belongs to exactly one domain record; open until frozen (terminal); items
  and references only by a human holding `eval:reference:{D}`, only while open, each setting
  writing reference provenance captured at the moment from Identity's grant record; an item drawn
  from a run cites its spans, accepted under a reaching trace read and pinned while the item's
  content stands

**M2-FR-32: Evaluations, immutable** (EVAL FR-005; EVAL §7a *Evaluation*)
- As stated: only a human holding `eval:define`; frozen, not inert datasets; criteria with range
  and direction; named evaluators; trials per task, at least one; a comparison method by name and
  version; immutable

**M2-FR-33: Offline runs and trials** (EVAL FR-006, FR-007 offline; EVAL §7a *Run*, *Trial*)
- As stated: under `eval:run`, a run of one evaluation against one evaluated logical agent in E,
  offline, its declared agent version marked asserted; open until closed, every *pending* trial
  then *missing*. A trial binds to a trace **rooted in a span the binding instance submitted**,
  checked against Observability's platform-stamped identifiers, never the binder's claim; *pending*
  until checked, *present* when checked, *missing* at close or when another acting agent shows.
  Online runs are *Out*

**M2-FR-34: Scores, from named evaluators** (EVAL FR-008; EVAL §7a *Score*)
- As stated: one evaluator's judgement of one trial, a number per criterion in range, an optional
  rationale and citations; accepted only from a named evaluator of the evaluation, at most once per
  evaluator per trial; immutable

**M2-FR-35: Comparisons, under method v1** (EVAL FR-009, FR-010; EVAL §7a *Comparison*; EVAL §9 *The Comparison's Method*)
- As stated: a baseline and a candidate run, both closed, offline, of the same evaluation, and a
  tenant-set confidence; computed **server-side** by default v1 (the paired t-interval of EVAL
  FR-010, steps 1 to 7), deterministic; recording per criterion the difference, spread, interval
  and outcome, coverage, what was held fixed, what differed (agents and declared versions, and the
  promotions whose approval records fall between the runs' windows, read internally, M2-FR-28),
  whether each run was discarded, and the run tally; immutable; fewer than two paired tasks, or an
  online run, refused. Nothing in core acts on its outcome; it claims no recall

**M2-FR-36: Reads, and no laundering through results** (EVAL FR-013, FR-014)
- As stated: `eval:read` and `eval:reference-read`, neither domain-scoped; a cited span shown only
  under a reaching trace read; a memory record's name only if retrievable under `memory:read`; a
  reference only under `eval:reference-read`; a rationale only under both

**M2-FR-37: Eval's permissions, record rules, internal reads, the ceiling answer, citations and pins** (EVAL FR-016 to FR-021)
- The permissions of the In operations (M2-FR-05); the record rules after O8 (EVAL FR-017); the
  internal reads (EVAL FR-018); the answer to ID's ceiling check for `eval:reference:{D}`, *yes*
  only if Eval's record of D and Memory's D are both active, *no* otherwise or on no answer from
  Memory (EVAL FR-019); citations under a reaching trace read (EVAL FR-020); pins requested when the
  citing record is written, none without its pin (EVAL FR-021)

**M2-FR-38: Eval's isolation, span content never reaching an item, the human surface, and judging nothing** (EVAL FR-022, FR-023, FR-025, FR-027)
- As stated: every record keys on the presenting credential's environment; a caller-supplied scope
  refused (*done when* 8, 9); removing a cited span's content never reaches an item's input or
  reference; humans reach Eval's control face through the Gateway's API with an environment
  credential, no human-side client library; the platform computes no score and interprets no
  content

### The proof

**M2-FR-39: *Done when* 1 to 9, with raw calls and no SDK** (brief, *Proves*; PF FR-023; RA-Q7 A; brief, *Rules for this slice*)
- End-to-end tests in `e2e/` against the running local stack, in CI's image job, make every call
  raw (no SDK), for *done when* 1 to 9
- The demonstration's agents (Agent A, the reflecting agent R, Agent B, the runner and the
  evaluator) are tenant code living in those tests, never shipped. Each that acts with no inbound
  context, or forwards an autonomous envelope, is registered as autonomous (C-4)
- Agent B's test code recalls and applies the promoted record (EVAL §1 Trace 1, step 9; tenant
  code, EVAL R-8)

### Absent from M2, each with its additive path (RA-Q3 A)

Absent, not simplified: nothing of these is built or stubbed on the wire. Each path is additive
under `contract/conventions/versioning.md` (a new operation, an optional field, a widened value
set are "Compatible"), and the design keeps it open.

| *Out* item | Additive path | Kept open by |
|---|---|---|
| PF FR-004 transition machinery | A second envelope version supported beside v1 through a published window (PF FR-004) | Envelope v1 unchanged (M1) |
| PF FR-008 rotation and retirement | Secret lifecycle operations on the existing registration-secret record | M1's record, untouched |
| PF FR-011; ID FR-016 revoking a grant | Revocation operations; O3 already denies a revoked grant at the act (MEM FR-018) | Authority evaluated at the act (M2-FR-25) |
| PF FR-013 retention | Pruning of dependents; resolution targets never pruned | Records keep their attribution references |
| PF FR-019 | Access Policy's model, satisfying L1 to L5 | Flat, opaque permissions (M2-FR-05) |
| PF FR-024 Portal | A surface over core's APIs, by held grant | Every operation is an API |
| PF FR-025 read surface | `attribution:read` over records M2 already writes, including the organization-scoped one (M2-FR-09) | Attribution references stored on records |
| ID FR-003, FR-005, FR-012, FR-017 | Lifecycle, settings, acting on others' credentials (incl. reset), the directory: new control operations | M1's principal and material records |
| ID FR-019 to FR-021, FR-028 (delegation) | Delegation credentials beside the agent credential (pre-release statement 6); delegated origin in M2's operations | O12 and origin evaluated as in M1 (M2-FR-04); MEM FR-012 and OBS FR-017 state the delegated case, to be built then |
| ID FR-024 to FR-027 (external types), FR-029 | The identity-resolution seam's other material types | `seams/identity-resolution` |
| OBS FR-012 derived traces | Derived items with class `observed`, from Event's exposure (OB-21); each derived item's span identifier platform-assigned, never one recorded or spent, its parent the observed span *(run 3; OBS @ v1.2 FR-012, `prd.md`:413)* | Class `observed` defined; readers tolerate unknown values (M2-FR-11) |
| OBS FR-014, FR-018 for the window | A per-environment window and expiry of unpinned items; an expired item's identity stays spent *(run 3; OBS @ v1.2 FR-014, `prd.md`:431)* | Pins stored before any expiry exists (M2-FR-16); `recorded at` stamped; the identity kept apart from the item's content (M2-FR-11) *(run 3)* |
| OBS FR-015 removal | Removal of asserted items, a removal record, content state `removed`; a whole-removed identity stays spent, bound to its removal record *(run 3; OBS @ v1.2 FR-015, `prd.md`:440)* | Content state field present (M2-FR-13); the identity kept apart from the item's content (M2-FR-11) *(run 3)* |
| `trace:read-sponsored` | Declared and accepted later, widening the accepted set (pre-release statement 4) | The citation check is over "a trace read reaching" the span (M2-FR-17) |
| OBS FR-020 actors | Configured-source actors and first-hop delegation shown | Actors shown through attribution references |
| OBS FR-021 derived health; FR-027 commercial | A derived read under `credential-health:read`; commercial surfaces through core's APIs | Attribution records written (M2-FR-04) |
| MEM FR-004 sessions | An optional session identifier on writes and recall; *session* scope | Scope is an enumerated value with key (M2-FR-18); a write naming no session is agent-scoped (MEM FR-003) |
| MEM FR-007, FR-013 | Update, removal and withdraw operations | The state machine's transitions (M2-FR-23) |
| MEM FR-009 | A human's retrieval and inspection; `memory:inspect` | The read paths filter by reach (M2-FR-20) |
| MEM FR-015 retirement | Retirement, refused while D has a candidate or approved record; *retired* terminal | Domain state `active` stored; names never re-registered (MEM M-8) |
| MEM FR-019, FR-020 | Curated write and deprecation; *Decided by* absent on their records | Approval record schema (M2-FR-27) |
| MEM FR-023 | Governed removal by platform-set criteria; `memory:remove` | Platform-set fields stored on every record |
| MEM FR-031 | Commercial attachments through the seam, the edge or core's APIs | The seam's interface (M2-FR-25) |
| EVAL FR-001 retirement | Retirement of Eval's record; datasets become inert | Domain record state stored |
| EVAL FR-012; online halves of FR-006, FR-007 | Online runs and their binding under a reaching read; compared only by a later, unpaired method | Run kind field (offline); method named and versioned (M2-FR-35) |
| EVAL FR-015 | Removal and discard; `eval:remove` | The comparison records each run's discarded flag (false in M2) |
| EVAL FR-026 | Governed ground truth through core's APIs; a seam added in the open later | Freeze is single-actor (M2-FR-31) |

---

## 4. Non-Functional Requirements

| ID | Requirement | Source |
|---|---|---|
| M2-NFR-01 | **Observability data face** (span ingest, the agent's read): not in any request path; acknowledgement within the SDK's export cycle; an item once acknowledged, accepted or *already recorded*, is recorded durably *(run 3)*; the agent's read throughput-shaped, per reflection run | OBS §9 *NFR Profile* (durability: OBS @ v1.2 `prd.md`:1500) |
| M2-NFR-02 | **Observability control face** (settings, the human's read, pins): read-your-writes for the acting human on settings; ingest picks up a settings change within a bounded interval; pins strongly ordered before expiry; the human's read interactive | OBS §10 *NFR Profile* |
| M2-NFR-03 | **Memory data face** (writes, recall, propose): recall in the request path with an interactive budget per call, the platform's share budgeted apart from ranking; the write's budget below recall's; read-your-writes for the writing instance; others see a write within a bounded interval | MEM §9 *NFR Profile* |
| M2-NFR-04 | **Memory control face** (domains, review, approve, reject): approval atomic; proposal atomic with its pins; read-your-writes for the acting human; approval and rejection reach recall within a bounded interval; review interactive; no expiry on a candidate | MEM §10 *NFR Profile* |
| M2-NFR-05 | **Eval data face** (runs, trials, scores, comparisons): not request-path; a budget for the waiting runner and evaluator; a comparison bounded by the runs' size; a trial becomes *present* within a bounded interval of its spans' ingest | EVAL §9 *NFR Profile* |
| M2-NFR-06 | **Eval control face** (domain records, datasets, items, evaluations): read-your-writes for the acting human; human reads interactive; a dataset may stay open indefinitely | EVAL §10 *NFR Profile* |
| M2-NFR-07 | **Identity control face** (registering a human): as M1's organization-level profile: highest durability for the principal record; interactive; read-your-writes for the actor | ID §10; M1-NFR-08 |
| M2-NFR-08 | Data-face and control-face operations are reachable through **separate surfaces**, each with its own NFR configuration | I6; PI-Q3 B |
| M2-NFR-09 | Every published contract versioned, with compatibility tested: the wire contract `0.2.0` against `0.1.0` clients, and span contract v1 with its transition window, its published bounds and the floor *(run 2)* | I7; M2-FR-01, 02; OBS @ v1.1 §7b |
| M2-NFR-10 | Every budget and interval above is a number set at the owning unit's NFR Requirements, **measured and reported on the local stack, not a CI gate** | RA-Q7 A; coverage map, *Handed to AI-DLC* |
| M2-NFR-11 | **The whole stack runs locally**, as M1's: no hosted deployment in M2 | Brief, *Scope*; RA-Q9 A2 |
| M2-NFR-12 | Every M2 operation fails closed: an unanswered internal query refuses (MEM FR-026, EVAL FR-019), no seam answer is *not settled* (MEM FR-030), a failed pin refuses the citing act (MEM FR-014, EVAL FR-021), an attribution-store outage refuses the operation, or at span ingest fails it as an availability failure (M2-FR-04, 12) *(run 2)* | SECURITY-15; I2 |
| M2-NFR-13 | Security baseline SECURITY-01 to 15 are blocking, deployment context local-only: *(hosted)* clauses N/A for the milestone, carried (`aidlc-state.md`, *Carried Security Obligations*) | RA-Q9 A, A2 |
| M2-NFR-14 | Platform invariants I1 to I10 are blocking in Construction; I11 is N/A in Construction by design | RA-Q10 A; PF, ID, OBS, MEM, EVAL §15 |

---

## 5. Technology Decisions

| ID | Decision | Rationale and constraint |
|---|---|---|
| M2-TECH-01 | **M1-TECH-01 to M1-TECH-04 carry over**: TypeScript with NestJS; the wire contract in a language-neutral schema with generated types; stateless, horizontally scalable perimeter and ingest components; dependency discipline (committed lockfile, minimal dependencies, scanning, SBOM, pinned toolchain and images) | M1 requirements, Section 5; the as-built code (baseline.md) |
| M2-TECH-02 | Wire contract version **`0.2.0`**, accepted beside `0.1.0`, published in two steps | RA-Q1 A |
| M2-TECH-03 | Span contract v1 in **`contract/`**, its own version, under the same tag | RA-Q2 A |
| M2-TECH-04 | Recall ranking: **PostgreSQL full-text ranking** behind a ranking interface | RA-Q4 A |
| M2-TECH-05 | Storage: **the same per-environment PostgreSQL store** and `packages/env-store` migration sequence; each plane's tables reachable only by the roles of the services that serve it; each plane's data access through its own package | RA-Q5 A |
| M2-TECH-06 | Span submission's wire format decided at the wire contract's Functional Design (lean: OTLP/HTTP JSON) | RA-Q6 A |
| M2-TECH-07 | The OpenTelemetry conventions version span contract v1 pins: chosen at the span contract's unit | Intake N-2; RA-Q8 A |
| M2-TECH-08 | A memory write naming a session while sessions are *Out*: the contract's conventions decide its treatment | Intake N-7; RA-Q8 A |
| M2-TECH-09 | The promotion-approval seam: a type-only, unpublished package under `seams/`, single-actor default only | PI-Q1 B |
| M2-TECH-10 *(run 2)* | Span submission checks the body's size **first**, before the credential, as the wire contract's check order already states for every operation (`contract/conventions/errors.md`, *Check order*, step 1, built by U1); built at U4 | OBS @ v1.1 §9 *Failure Modes* and FR-008 leave the order to technical design (either order records nothing). Classified technology (prd-gap-classification.md); following U1's contract changes nothing U1 built |

Every other item the PRDs hand to technical design stays with the stage the coverage map's
*Handed to AI-DLC* names (budgets, intervals, paging, the transition window's length, the sampling
rule's mapping, and span contract v1's bound values *(run 2)*).

---

## 6. Placement Constraints, Carried to Application Design (RE-Q3 A)

From `inception/prd-intake/divergence-assessment.md`, *Constraints the As-Built Places on
Placement*:
- **S3 (`data-gateway`) never links `@soorma/authority`** (M1 NP-AC-10; CI's S3 image check).
  Span submission needs only the credential, so it fits S3's profile; M2's envelope-bearing
  agent operations need authority evaluation, which only S4 performs for agents today
- **S1 holds the organization's records**; S2 does not link `@soorma/org-identity` (CI's S2 image
  check). Registering a human is organization-level (M2-FR-06)
- **Frequency classes differ**: span ingest per export; recall per call in the request path; Eval
  in no request path (M2-NFR-01, 03, 05)
- **ci-image-job's follow-up**: parallel image legs when a fifth service is added

---

## 7. Specification Gaps

**Raised by this initiative**: none at intake, Reverse Engineering or this stage's run 1. One in
Construction: **GAP-SC-001** (U2's Functional Design; soorma-prd #54), may span contract v1 bound
a submission. **Resolved — PRD amended** by OBS @ `prd-observability-v1.1` (re-intake run 2);
its work-around came out and M2-FR-02, 03, 04, 12, 13 and 17 now state v1.1 *(run 2)*.
Run 2 of this stage raised none. A second in Construction: **GAP-TD-001** (U4's Functional
Design; soorma-prd #57), what ingest does with an item whose identity is already recorded.
**Resolved — PRD amended** by OBS @ `prd-observability-v1.2` (re-intake run 3); it had no
work-around, and M2-FR-02, 11, 12, 13 and 17 now state v1.2 *(run 3)*. Run 3 of this stage
raised none.

**Carried from M1** (`aidlc-state.md`, *PRD Specification Gaps*), each worked around as M2-FR-04
and M2-FR-05 state: GAP-INT-003 (#13, Awaiting PRD: Event), GAP-INT-006 (#24), GAP-INT-007 (#25),
GAP-INT-009 (#28), GAP-AE-001 (#30), GAP-ET-001 (#31): all soorma-prd issues, open. GAP-INT-008
(#27) is resolved by PF v1.4 §25. Their residuals are reported at Build and Test.

---

## 8. Traceability: the brief's *In* rows

| Brief *In* row | Requirements |
|---|---|
| PF FR-001; §8b O9, O12 | M2-FR-03 |
| PF FR-020, FR-021, FR-025 (recording) | M2-FR-04 |
| PF FR-016, FR-018 | M2-FR-05 |
| ID FR-002; FR-007; FR-014, FR-018 as they reach registration | M2-FR-06 to 09 |
| ID FR-015 as amended | M2-FR-05, 10 |
| OBS FR-001 to FR-003 (with the identity rule, v1.2 *(run 3)*) | M2-FR-11 |
| OBS FR-004 to FR-006, FR-026 (with the bounds and continuation spans, v1.1; one span per identifier, v1.2 *(run 3)*) | M2-FR-02 |
| OBS FR-007, FR-008 (under the item, member and body bounds, v1.1; and the identity rule, v1.2 *(run 3)*) | M2-FR-03, 04, 12 |
| OBS FR-009 to FR-011; FR-018 for capture and sampling | M2-FR-13, 14 |
| OBS FR-013 | M2-FR-16 |
| OBS FR-016, FR-017 under `trace:read` | M2-FR-15 |
| OBS FR-022, FR-023, FR-025; FR-024 (retries by each per-item outcome, v1.2 *(run 3)*) | M2-FR-02, 17 |
| MEM FR-001 to FR-003, FR-005, FR-024, FR-032 | M2-FR-18 |
| MEM FR-006, FR-010, FR-011 | M2-FR-19 |
| MEM FR-008 | M2-FR-20 |
| MEM FR-015 register and read | M2-FR-21 |
| MEM FR-012, FR-014 | M2-FR-22 |
| MEM FR-016 | M2-FR-23 |
| MEM FR-017 | M2-FR-24 |
| MEM FR-018, FR-030 | M2-FR-25, 26 |
| MEM FR-021, FR-022 | M2-FR-27 |
| MEM FR-025 to FR-028 | M2-FR-05, 28, 29 |
| MEM FR-029 | `soorma-sdk`'s (brief); nothing here |
| EVAL FR-001 record | M2-FR-30 |
| EVAL FR-002 to FR-004 | M2-FR-31 |
| EVAL FR-005 | M2-FR-32 |
| EVAL FR-006, FR-007 offline | M2-FR-33 |
| EVAL FR-008 | M2-FR-34 |
| EVAL FR-009, FR-010 | M2-FR-35 |
| EVAL FR-011 | Nothing of its own: a comparison across declared versions is M2-FR-35's |
| EVAL FR-013, FR-014 | M2-FR-36 |
| EVAL FR-016 to FR-021 | M2-FR-05, 37 |
| EVAL FR-022, FR-023, FR-025, FR-027 | M2-FR-38 |
| EVAL FR-024 | `soorma-sdk`'s (brief); nothing here |

---

## 9. Extensions and Compliance at Requirements Analysis

**Enabled** (`aidlc-state.md`, *Extension Configuration*): security baseline (local-only);
platform invariants; PR checkpoint (with RV8-Q1 A's departure from §4.3: the generator opens the
gate PRs, the human approves and merges); QA test cases (happy-path-negative); tickets (GitHub
issues on soorma-ai/soorma-core: a tracking issue with one sub-issue per unit).

**PR checkpoint, QA test cases, tickets**: N/A at Requirements Analysis. Each fires at the end of
Inception (tickets, then QA's inception specs, then the Inception PR gate) and in Construction.

### Security baseline at this stage (per clause)

| Rule | Outcome | Reason |
|---|---|---|
| SECURITY-01 | In transit: Compliant (M1's `hostssl` stores; M2 adds no store outside them, M2-TECH-05). At rest: **N/A for the milestone, carried** | Carried Security Obligations |
| SECURITY-02 | Untagged clauses N/A at this stage: no load balancer, API gateway product or CDN is defined; Infrastructure Design. Persistent store and centralized log service: N/A for the milestone, carried | — |
| SECURITY-03 | Logging framework, required fields, no secrets or PII: Compliant as a requirement of every new component (M1's structured logging carries over, M2-TECH-01); designed at NFR Design. Centralized log service: N/A for the milestone, carried | — |
| SECURITY-04 | N/A | M2 serves no HTML; the Portal is *Out* |
| SECURITY-05 | Compliant | Every new operation validated by the contract's schema and in code: per-item span validation (M2-FR-12), with every member, the items per submission and the body bounded and an over-size or unparseable body refused (M2-FR-02, 12; OBS @ v1.1 §7b *Submission Bounds*) *(run 2)*, the family match (M2-FR-05), platform-set attributes refused (M2-FR-18), well-formed domain names (M2-FR-21) |
| SECURITY-06 | N/A at this stage | No IAM policy is defined yet; per-plane database roles are least-privilege by M2-TECH-05, designed at Infrastructure Design |
| SECURITY-07 | Untagged clauses N/A at this stage (Infrastructure Design; the local stack publishes only the gateways). Private subnets, private endpoints: N/A for the milestone, carried | — |
| SECURITY-08 | Compliant | Deny by default at every new operation (M2-FR-04); object-level checks by reach (M2-FR-15, 20, 24, 36); human-only and per-domain permissions server-side (M2-FR-05, 26) |
| SECURITY-09 | Compliant as a requirement | M1's generic Problem responses and hardening carry over; designed at NFR Design |
| SECURITY-10 | Compliant; SBOM for production deployments N/A for the milestone, carried | M2-TECH-01; the lockfile, audit, pinned images (921feae cleared the audit) |
| SECURITY-11 | Compliant | Security-critical logic in dedicated packages (P1, P3, P7; the seam); rate limiting on new public entry points designed at NFR Design, as M1's `throttle.ts`; misuse cases are *done when* 6 to 9 |
| SECURITY-12 | Compliant | The second human authenticates through M1's ID FR-006 to FR-011 build (K + P, breached list, adaptive hashing, sign-in abuse bounds) (M2-FR-07); no new credential type |
| SECURITY-13 | Compliant | Approval records immutable with captured provenance (M2-FR-27); every operation attributed (M2-FR-04); no recorded trace item rewritten, the first recorded winning (M2-FR-11) *(run 3)*; no deserialization of untrusted input outside schema validation |
| SECURITY-14 | Monitoring dashboards: Compliant as a requirement (M1's monitoring configuration extended to M2's components, NFR Design). Alerting, log integrity, retention: N/A for the milestone, carried | — |
| SECURITY-15 | Compliant | Fail closed at every new path (M2-NFR-12) |

**Security findings**: none blocking.

### Platform invariants at this stage

Scope is inherited from PF, ID, OBS, MEM and EVAL §15 at their tags: I1 to I11 Addressed in
each, none N/A. The invariant text is identical at all five tags, and at `prd-observability-v1.0`
(run 2 read six). OBS @ v1.1 §15 amends I4, I7, I8 and I11's evidence; all stay Addressed *(run 2)*. OBS @ v1.2 §15
(`prd.md`:2042 to :2052) amends I1, I4, I7, I9 and I11's evidence; all stay Addressed, none N/A *(run 3)*.
At Requirements Analysis the obligation is to record scope, which is done.

| Code | Where it lands in these requirements |
|---|---|
| I1 Isolation | M2-FR-04, 17 (the identity rule within one environment *(run 3)*), 29, 38; M2-TECH-05 (environment-keyed tables in each environment's store) |
| I2 Perimeter enforcement | M2-FR-04, 12 (per-item validation at ingest; the bounds enforced at the Gateway, OBS @ v1.1 §13, OB-22 *(run 2)*), 39 (raw calls, no SDK) |
| I3 Portable credential | M2-FR-03 (span submission on the credential alone), 06, 07 |
| I4 Attribution recoverable | M2-FR-04, 09, 11 (the first recorder's stamp kept; no recorded item rewritten *(run 3)*), 12 (one record per accepted submission, none for a refusal *(run 2)*), 27 |
| I5 Monotonic authority | M2-FR-04, 05 (human-only class, families asked of the declaring plane), 26 |
| I6 Two faces | M2-NFR-08; PI-Q3 B |
| I7 Contract compatibility | M2-FR-01, 02 (bounds: raising compatible while the floor holds, lowering breaking *(run 2)*), 12 (rejection reasons an open set *(run 3)*); M2-NFR-09 |
| I8 Packaging rule | Section 3, *Absent from M2*; the bounds are not caps (OBS @ v1.1 §12 *Enforcement Position*) *(run 2)*; M2-FR-25 (the seam's default only; MEM §12's containment in core); no commercial capability built |
| I9 Mechanism, not instance | M2-FR-11 (a repeat compares structure only *(run 3)*), 18 (content opaque; processed only to rank, MEM FR-032), 38 (the platform judges nothing) |
| I10 Runtime-later | M2-FR-33 (trial binding by platform-stamped identifiers, never the binder's claim); nothing depends on a managed runtime |
| I11 No technology selection | N/A in Construction by design. Section 5 is where technology is selected |

**Invariant findings**: none blocking.
