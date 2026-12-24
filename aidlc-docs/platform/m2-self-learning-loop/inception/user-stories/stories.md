# User Stories: soorma-core M2 Self-Learning Loop

**Stage**: User Stories (minimal depth, RA-A1 A), Part 2
**Plan**: `inception/working/story-generation-plan.md`, approved as answered (RV10-Q1 A)
**Personas**: `inception/user-stories/personas.md`
**Sources**: `inception/requirements/requirements.md` (M2-FR-01 to M2-FR-39); the PRDs at their
tags: OBS, MEM and EVAL §1 Trace 1 for the journey
**Revised**: 2026-12-21 (run 2, re-opened by PRD re-intake run 2; OBS @ `prd-observability-v1.1`):
scoped by RV50-Q1 A to the stories tracing a requirement Requirements Analysis run 2 revised
(M2-FR-02, 03, 04, 12, 13, 17; M2-NFR-09, 12), each changed only where a revision reaches it
(prd-intake.md Step 9.6). Every revised criterion is marked *(run 2)*
**Revised**: 2026-12-24 (run 3, re-opened by PRD re-intake run 3; OBS @ `prd-observability-v1.2`):
scoped, as RV50-Q1 A scoped run 2, to the stories tracing a requirement Requirements Analysis run 3
revised (M2-FR-02, 11, 12, 13, 17; M2-NFR-01, which no story traces): US-04, 06, 07, 17, 25 and 28.
US-06, 07, 25 and 28 change where a revision reaches them; US-04 and US-17 are re-checked and
unchanged. Every revised criterion is marked *(run 3)*

**How the stories are shaped** (the human's answers):
- **Organized by user journey along the loop**, groups G1 to G7, each story tagged with its
  persona and plane (US-Q1 A)
- **Refusals are acceptance criteria of the stories they bound**; G7 holds one story per plane
  for *done when* 8 and 9 (US-Q3 A)
- **Acceptance criteria are Given / When / Then**, each citing its M2-FR and the PRD section
  (US-Q4 A)
- **Agent stories read "As a tenant's {role} agent"**: what the platform lets a tenant's agent
  do, enforced at the Gateway whatever its code (US-Q5 A)

A story states **what** a persona can do and what they observe. **How** is the PRDs' (cited)
and the design stages'. Nothing *Out* (`requirements.md`, *Absent from M2*) has a story. Every
acceptance criterion holds when exercised with raw calls, without the SDK (US-28; M2-FR-39).

---

## G1 Set up the environment

### US-01: Register a second human
**Persona**: Admin · **Plane**: Identity · **Done when**: precondition of 7

*As an Admin, I can register a second human in my organization, so that another person can
hold approval authority for a different knowledge domain.*

**Acceptance criteria**
- **Given** the Admin holds `human:manage` in environment E, **when** they register a human,
  **then** a `pending` principal holding nothing exists, with single-use enrollment material,
  and the Admin never holds a working credential for them (M2-FR-06, 07; ID FR-002, FR-007)
- **Given** the new human has their enrollment material, **when** they first authenticate,
  enroll their material and sign in, **then** they hold an organization sign-in through M1's
  path, and once granted in E, an environment credential for E (M2-FR-07; ID FR-007, FR-010)
- **Given** the registration succeeds, **then** an organization-scoped attribution record names
  the actor, the target, the operation and the environments whose coverage was checked, and the
  per-environment effect is recorded in E (M2-FR-09; ID FR-018; PF FR-025)
- **Refused**: **given** a human holding `human:manage` in no environment, **when** they try to
  register a human, **then** it is refused, and the refusal names no environment (M2-FR-08;
  ID FR-014)
- **Refused**: **given** an agent credential, **when** it tries to register a human, **then** it
  is refused: never an agent (M2-FR-06; ID §8a)

### US-02: Register knowledge domains
**Persona**: Admin · **Plane**: Memory · **Done when**: precondition of 3, 5, 7

*As an Admin, I can register the knowledge domains of my environment, so that approval
authority can be granted one domain at a time.*

**Acceptance criteria**
- **Given** the Admin holds `memory:domain-manage` in E, **when** they register *Tax* and
  *Legal*, **then** both are recorded *active*, with who registered them and an attribution
  reference (M2-FR-21; MEM FR-015)
- **Given** *Tax* is already registered in E, **when** anyone registers *Tax* again, **then** it
  is refused: a name is registered only if never registered before in E (M2-FR-21; MEM FR-015)
- **Given** the Admin holds `memory:domain-manage`, **when** they read domains, **then** they see
  every domain in E with its state and registrant; **given** a human holding
  `memory:approve:{Tax}` only, **then** they read *Tax*'s record only (M2-FR-21; MEM FR-015)
- **Refused**: **given** a human holding neither, **when** they read *Legal*, **then** they are
  denied whether or not *Legal* exists; **given** an agent credential, **when** it reads or
  registers a domain, **then** it is refused (M2-FR-21; MEM FR-015; `memory:domain-manage`
  human-only, M2-FR-05)

### US-03: Grant domain approval and ground-truth authority
**Persona**: Admin · **Plane**: Identity, Memory, Eval · **Done when**: precondition of 3, 5, 7

*As an Admin, I can grant approval authority for one knowledge domain, to myself or to another
human, so that each domain has its own approver and every self-grant shows as one.*

**Acceptance criteria**
- **Given** the Admin holds `grant:human` in E and *Tax* is registered and active, **when** they
  grant themselves `memory:approve:{Tax}`, **then** the grant is made and recorded as a
  self-grant (M2-FR-10; ID FR-015; MEM FR-026)
- **Given** *Legal* is registered and active, **when** the Admin grants the second human
  `memory:approve:{Legal}`, **then** the grant is made, recording who granted it and when
  (M2-FR-10; ID FR-015)
- **Given** Eval has recorded *Tax* for ground truth (US-18), **when** the Admin grants
  `eval:reference:{Tax}`, **then** the grant's ceiling check asks Eval, which answers *yes* only
  while its record of *Tax* and Memory's *Tax* are both active (M2-FR-05, 37; EVAL FR-019)
- **Refused**: **given** *Finance* is not registered in E, **when** the Admin grants
  `memory:approve:{Finance}`, **then** it is refused; **given** Memory gives no answer to the
  ceiling check, **then** the grant is refused (M2-FR-05, 28; MEM FR-026; ID FR-015)
- **Refused**: **given** an identifier no plane declares, a tenant-defined permission, **when**
  the Admin grants it, **then** it is refused, naming the identifier (M2-FR-05; C-3, #24 open)

### US-04: Configure capture and sampling
**Persona**: Admin · **Plane**: Observability · **Done when**: precondition of 1

*As an Admin, I can set my environment's capture and sampling settings, so that what the
platform keeps of a run is decided by a human, not by an agent.*

**Acceptance criteria**
- **Given** the Admin holds `trace:configure` in E, **when** they set the capture setting to
  `drop content` from a stated time, **then** ingest drops the content of items submitted after
  that time, and never retroactively (M2-FR-13, 14; OBS FR-010, FR-018)
- **Given** the sampling setting is unset, **then** the default records every trace (M2-FR-13;
  OBS FR-009)
- **Given** the Admin changes a setting, **when** they read it back, **then** they see their
  change (read-your-writes), and ingest applies it within a bounded interval (M2-FR-14; M2-NFR-02; OBS §10)
- **Refused**: **given** an agent credential, even one whose sponsor holds `trace:configure`,
  **when** it tries to configure, **then** it is refused: `trace:configure` is human-only and
  never in a standing set (M2-FR-05, 14; OBS FR-018)

### US-05: Register the tenant's agents with M2's permissions
**Persona**: Developer · **Plane**: Platform Foundations · **Done when**: precondition of 1 to 5

*As a Developer, I can register my tenant's agents with standing sets that hold the new planes'
permissions, so that each can do exactly what its role needs.*

**Acceptance criteria**
- **Given** the Developer holds `agent:register` and `trace:read`, `memory:write` and
  `memory:propose`, **when** they register the reflecting agent with that standing set and
  autonomy declared, **then** the registration is accepted and its ceiling snapshot recorded
  (M2-FR-05; PF FR-007, FR-016)
- **Given** the Developer registers the memory-using agent with `memory:read` and `trace:read`,
  and the runner and evaluator with their Eval permissions, **then** each is accepted within what
  the Developer holds (M2-FR-05; PF FR-016; EVAL FR-016)
- **Refused**: **given** a standing set holding a human-only permission (`memory:approve:{Tax}`,
  `memory:domain-manage`, `trace:configure`, `eval:define`), **when** the Developer registers
  it, **then** it is refused, whatever the Developer holds (M2-FR-05; PF §8b)
- **Refused**: **given** a standing set holding a permission the Developer does not hold,
  **then** it is refused (M2-FR-05; PF FR-016)

---

## G2 Capture a run

### US-06: The working agent's run is recorded
**Persona**: Working agent · **Plane**: Observability · **Done when**: 1

*As a tenant's working agent, I can submit my run's spans to the platform on my credential
alone, so that what I reasoned, called and decided, and the feedback a human gave me, become a
record the platform keeps.*

**Acceptance criteria**
- **Given** the agent holds a valid, unrevoked credential for E, **when** it submits a batch of
  its spans under span contract v1, with no envelope, **then** the submission is accepted under
  no origin, and produces one attribution record, with the instance as actor and no chain
  (M2-FR-03, 12; PF §25; OBS FR-007, FR-008) *(run 2)*
- **Given** the batch holds an agent-invocation span, model-call and tool-call spans, a decision
  event and a human-feedback event, **then** each is recorded with class `asserted` and the
  platform-stamped environment, logical agent, instance, content state, recorded-at time and
  contract version (M2-FR-02, 11; OBS FR-002 to FR-006)
- **Given** the invocation span's decision or feedback events, or a span's links, number more
  than their bound allows, and those beyond it arrive on continuation spans (each an Internal
  child of the span it continues, named *continue* then that span's name), **then** each
  continuation is recorded as any child item is, and no decision or feedback is lost at the
  bound (M2-FR-02; OBS @ v1.1 §7a §1, FR-006) *(run 2)*
- **Given** the submission is accepted, **then** its response carries the environment's current
  sampling and capture settings, the rejected items, the count dropped and the count *already
  recorded* (M2-FR-13; OBS FR-011; OBS @ v1.2 FR-011, `prd.md`:404) *(run 3)*
- **Given** the agent's SDK retries a submission whose earlier attempt was recorded, from the same
  or another of the agent's instances (a renewal included), **then** each item matching the
  recorded one in its agent-asserted structure is counted *already recorded*: nothing is written,
  the recorded item is unchanged, and it is not rejected; the retried submission is accepted and
  attributed once (M2-FR-11, 12; OBS @ v1.2 FR-001, `prd.md`:314; FR-008, :377; §9, :1424) *(run 3)*
- **Given** an item whose identity (E, trace, span) is already recorded and that is not a repeat
  (another logical agent's, or a different item under the same identifier), **then** it is not
  written, and is listed as rejected, *duplicate*, disclosing only that the identity is recorded in
  E; the recorded item keeps its first submitter's stamp (M2-FR-11, 12; OBS @ v1.2 FR-008, :377;
  §7a *Item Identity*, :675 to :678; §9, :1425) *(run 3)*
- **Given** two items sharing one identity in one submission, **then** the first in submission
  order is recorded and the second is *already recorded* if it matches, *duplicate* if it differs;
  a malformed first item is not recorded, so a well-formed second one is (M2-FR-12; OBS @ v1.2 §7a,
  :679 to :682) *(run 3)*
- **Given** one item in the batch is malformed under the declared span contract version (a
  required attribute of its kind missing, an identifier not well-formed, or a member beyond its
  bound), **then** that item is rejected and listed with its reason, and the rest are recorded
  (M2-FR-12; OBS FR-008, §7b *Submission Bounds*) *(run 2)*
- **Given** a submission carrying more items than the item bound, **then** the items after the
  bound, in submission order, are rejected and listed with the reason *beyond bound*, whatever
  their form, and the items within it are judged as any item is (M2-FR-12; OBS @ v1.1 FR-008,
  §7b *Submission Bounds*) *(run 2)*
- **Refused**: **given** an item that sets a reserved attribute itself, **then** that item is
  rejected (M2-FR-11; OBS FR-003)
- **Refused**: **given** a submission presenting a delegation credential, a revoked or expired
  credential, an undeclared or unaccepted span contract version, a body over the body bound, or
  a body that cannot be parsed, **then** the whole submission is refused: nothing is recorded,
  the attribution record included, and its response carries no settings (M2-FR-12, 13;
  OBS FR-007, FR-008, FR-011) *(run 2)*
- **Given** ingest is unavailable, or the attribution store cannot record (C-1), **when** the
  agent submits, **then** it is an availability failure, not a refusal: nothing is recorded, the
  attribution record included, no settings are returned, and the agent is unaffected
  (M2-FR-04, 12, 13; M2-NFR-12; OBS @ v1.1 FR-008, FR-011, §9; OBS FR-024) *(run 2)*

### US-07: Sampling and capture apply at ingest
**Persona**: Working agent · **Plane**: Observability · **Done when**: 1

*As a tenant's working agent, I learn the environment's settings from every accepted submission,
and the platform applies them to what I send whatever my code does, so that a run is kept or
dropped whole and content is kept only as a human decided.*

**Acceptance criteria**
- **Given** the sampling rule keeps every trace (the default), **when** the agent submits a
  run's spans, **then** every item of the run is recorded (M2-FR-13; OBS FR-009)
- **Given** a sampling rule that does not keep a trace, **when** spans of that trace arrive
  within the item bound, whatever their sampled flag, **then** ingest drops them all, and reports
  the count dropped; an item beyond the item bound is rejected as *beyond bound* (US-06), not
  counted dropped (M2-FR-12, 13; OBS FR-009, FR-011; OBS @ v1.1 §7b *Submission Bounds*)
  *(run 2)*; a dropped item meets no identity rule and spends no identity (M2-FR-12; OBS @ v1.2
  FR-008, `prd.md`:377; §7a, :683 to :685) *(run 3)*
- **Given** the capture setting `drop content` (US-04), **when** spans arrive, **then** their
  structure is recorded and their content is not, content state `not captured`, by namespace
  and role, never by inspecting a value (M2-FR-13; OBS FR-010)
- **Given** an item was recorded under `drop content`, **when** a repeat of it arrives carrying
  content, **then** it is *already recorded* and writes nothing: a repeat compares structure only,
  so it never writes content the setting dropped (M2-FR-11, 13; OBS @ v1.2 §7a *Item Identity*,
  `prd.md`:672 to :674) *(run 3)*

### US-08: Read a run
**Persona**: Developer · **Plane**: Observability · **Done when**: 1, 4

*As a Developer, I can read my environment's traces, so that I can see what an agent did in a
run.*

**Acceptance criteria**
- **Given** the Developer holds `trace:read` in E and presents an environment credential issued
  by E, **when** they read a run, **then** they receive its items, structure and content, with
  each item's class and stamped identifiers (M2-FR-15; OBS FR-016)
- **Given** the read, **then** it is attributed, naming the human, and carries no envelope
  (M2-FR-04, 15; OBS FR-016)
- **Refused**: **given** a human not holding `trace:read` in E, **when** they read, **then**
  they are denied (M2-FR-15; OBS FR-016, FR-019)

---

## G3 Reflect and propose

### US-09: Read a run out of the request path
**Persona**: Reflecting agent · **Plane**: Observability · **Done when**: 2

*As a tenant's reflecting agent, I can read the traces of a run, so that I can choose what is
worth learning from it.*

**Acceptance criteria**
- **Given** the agent holds `trace:read` in its effective authority and declares autonomy,
  **when** it reads the working agent's run, **then** it receives the run's items, out of the
  request path, with no per-request availability floor (M2-FR-15; OBS FR-017)
- **Given** the read, **then** it is attributed with the agent as actor, its chain and its
  autonomous origin (M2-FR-04; PF FR-025)
- **Refused**: **given** an agent whose effective authority holds no trace read, **when** it
  reads, **then** it is denied (M2-FR-15; OBS FR-017)
- **Refused**: **given** an agent that has not declared autonomy and acts with no inbound
  context, or forwards an autonomous envelope, **then** it is refused (M2-FR-04; pre-release
  statement 9; C-4)

### US-10: Write an episodic record citing the run's spans
**Persona**: Reflecting agent · **Plane**: Memory · **Done when**: 2

*As a tenant's reflecting agent, I can write what I learned as an episodic record citing the
spans it rests on, so that the evidence travels with it.*

**Acceptance criteria**
- **Given** the agent holds `memory:write`, **when** it writes an episodic record at agent scope
  citing three spans of the run, each in E and reached by its trace read, **then** the record is
  acknowledged once durable, each citation recorded with *accepted under* (M2-FR-18, 19;
  MEM FR-006, FR-010)
- **Given** the write, **then** the record's provenance is *agent-written*, its writer the
  agent's logical agent, its approval state *none*, all set by the platform (M2-FR-18;
  MEM FR-002, FR-005)
- **Given** the agent's next recall, **then** it finds the record it wrote (read-your-writes)
  (M2-FR-19; MEM FR-006)
- **Refused**: **given** a citation naming a span the agent's trace read does not reach, or a
  span that does not exist, **then** the write is refused with the same single answer for both
  (M2-FR-19; MEM FR-010; OBS FR-022)
- **Refused**: **given** a request that supplies provenance, writer, approval state or an
  attribution reference, **then** it is refused as an invalid request (M2-FR-18; MEM FR-005)
- **Refused**: **given** an agent credential, **when** it writes a semantic or procedural record,
  or a record at environment scope, **then** it is refused (Rule 1; M2-FR-18; MEM FR-002,
  FR-003)

### US-11: Propose the record into a domain, its spans pinned
**Persona**: Reflecting agent · **Plane**: Memory, Observability · **Done when**: 2

*As a tenant's reflecting agent, I can propose my episodic record as a candidate in a
knowledge domain, so that a human with authority in that domain can review it, and the spans
it cites cannot disappear while it is considered.*

**Acceptance criteria**
- **Given** the agent holds `memory:propose` and wrote the record, which cites at least one span
  it can still read, **when** it proposes the record into *Tax*, registered and active, **then**
  the record becomes a frozen candidate in *Tax*, and each cited span and its ancestors are
  pinned atomically with the candidacy (M2-FR-22, 16, 23; MEM FR-012, FR-014; OBS FR-013)
- **Given** a pin request fails, **then** the proposal is refused as retryable, and no candidate
  exists without its pins (M2-FR-22; MEM FR-014)
- **Refused**: **given** a record citing no span, **when** proposed, **then** it is refused, naming
  the unmet condition; the record stays valid for recall (M2-FR-22; MEM FR-012)
- **Refused**: **given** a domain not registered or not active in E, **then** the proposal is
  refused, naming the unmet condition (M2-FR-22; MEM FR-012)
- **Refused**: **given** a record another logical agent wrote, **then** the proposal is refused
  (M2-FR-22; MEM FR-012)

---

## G4 Review and approve

### US-12: List and review the candidates in my domain
**Persona**: SME · **Plane**: Memory · **Done when**: 3

*As an SME for a knowledge domain, I can list the candidates proposed into my domain and review
each, with its evidence, so that I approve only what I have seen.*

**Acceptance criteria**
- **Given** the SME holds `memory:approve:{Tax}` in E, **when** they list candidates in *Tax*,
  **then** they see every candidate in *Tax*, whatever its scope (M2-FR-24; MEM FR-017)
- **Given** the SME reviews a candidate, **then** they see its content, tier *episodic*, writer
  (logical agent and instance), the proposer's origin and chain, *Tax*, its citations as
  references, and a statement that approval makes the record environment-scoped, readable by
  every agent in E holding `memory:read` (M2-FR-24; MEM FR-017; MEM §8a *List and review*)
- **Given** the SME also holds `trace:read`, **then** each cited span's structure, content and
  class are shown; **given** they do not, **then** the citations show as references only
  (M2-FR-19, 24; MEM FR-011; OBS FR-022)
- **Given** the review, **then** nothing is redacted or edited, and no second review step exists
  in core (M2-FR-24; MEM FR-017)
- **Refused**: **given** a human holding `memory:approve:{Legal}` only, **when** they list *Tax*'s
  candidates, **then** they are denied (M2-FR-24, 26; MEM FR-017, FR-025)

### US-13: Approve a candidate into curated memory
**Persona**: SME · **Plane**: Memory · **Done when**: 3, 6, 7

*As an SME, I can approve a candidate in my domain into semantic or procedural memory, so that
every agent in my environment can use it, and my approval is recorded as mine.*

**Acceptance criteria**
- **Given** the SME holds `memory:approve:{Tax}` and reviews a candidate in *Tax*, **when** they
  approve it stating the tier *semantic*, **then** the act is authorized, the promotion-approval
  seam's built-in single-actor default settles it *approved*, and the record becomes semantic
  and environment-scoped, its pins kept (M2-FR-25, 23; MEM FR-016, FR-018, FR-030)
- **Given** the approval, **then** an immutable approval record names the record, the outcome,
  *Tax*, the approver, the grant provenance captured at the act (the grant of
  `memory:approve:{Tax}` acted under, who granted it, when, and that it was a self-grant),
  *Decided by* naming the single-actor default, the time and the attribution reference
  (M2-FR-27; MEM FR-021)
- **Given** the approval and the transition, **then** they happen together or not at all
  (M2-FR-23; MEM FR-016)
- **Refused** (*done when* 6): **given** the reflecting agent, or any agent credential, **when**
  it tries to approve, **then** it is denied, before the seam is called (M2-FR-26; MEM FR-018,
  FR-025; PF §8b)
- **Refused** (*done when* 7): **given** the second human holding `memory:approve:{Legal}` only,
  **when** they try to approve a candidate in *Tax*, **then** they are denied (M2-FR-26;
  MEM FR-018; PF §8b O8)
- **Not settled**: **given** the seam gives no answer, **then** no transition happens, the
  candidate stays a candidate, and the SME sees the failure (M2-FR-25; MEM FR-030; M2-NFR-12)

### US-14: Reject a candidate
**Persona**: SME · **Plane**: Memory · **Done when**: 3

*As an SME, I can reject a candidate in my domain, with an optional reason, so that it does not
reach curated memory and its pins are released.*

**Acceptance criteria**
- **Given** the SME holds `memory:approve:{Tax}`, **when** they reject a candidate in *Tax* with
  a reason, **then** the seam's default settles it *rejected*, the record returns to approval
  state *none*, an approval record with outcome *rejected* and the grant provenance is written,
  and its pins are released (M2-FR-25, 23, 27; MEM FR-016, FR-018, FR-021)
- **Given** a pin release fails, **then** the rejection still completes, and the release is
  retried until done (M2-FR-22; MEM FR-014)
- **Refused**: an agent's rejection, or another domain's holder's, is denied as in US-13
  (M2-FR-26)

### US-15: Read my domain's approval history
**Persona**: SME · **Plane**: Memory · **Done when**: 3, 4

*As an SME, I can read every approval decision taken in my domain, so that I can see what was
promoted or rejected, by whom, and under which grant.*

**Acceptance criteria**
- **Given** the SME holds `memory:approve:{Tax}`, **when** they read *Tax*'s approval history,
  **then** they see every approval record in *Tax*, each with its captured grant provenance and
  *Decided by* (M2-FR-27; MEM FR-022)
- **Refused**: **given** a human without `memory:approve:{Tax}`, **then** they cannot read
  *Tax*'s history (M2-FR-27; MEM FR-022)

---

## G5 Recall with provenance

### US-16: Recall promoted knowledge, with its provenance
**Persona**: Memory-using agent · **Plane**: Memory · **Done when**: 4

*As a tenant's memory-using agent, I can recall the knowledge promoted in my environment, with
where it came from and who approved it, so that I can decide how far to trust it.*

**Acceptance criteria**
- **Given** the agent holds `memory:read`, **when** it recalls with a query, **then** it receives
  the records it reaches ranked by relevance, the promoted record among them, each with its tier,
  scope, provenance, approval state *approved*, writer, domain and citations as references
  (M2-FR-20; MEM FR-008)
- **Given** the promoted record, **then** its approval record comes with it, carrying the SME's
  grant provenance with the self-grant shown as such (M2-FR-20, 27; MEM FR-008, FR-021, FR-022)
- **Given** records the agent cannot reach (another agent's agent-scoped record), **then** they
  never enter ranking, change the order or count toward the result bound, and an empty result
  reads the same whether nothing exists or nothing is reachable (M2-FR-20; MEM FR-008)
- **Given** a candidate not yet approved, **then** it is returned only to an agent its scope
  admits, marked *candidate* (M2-FR-20; MEM FR-008)
- **Refused**: **given** an agent without `memory:read`, **then** recall is denied (M2-FR-20)

### US-17: See the source spans under my own read
**Persona**: Memory-using agent · **Plane**: Memory, Observability · **Done when**: 4

*As a tenant's memory-using agent, I can see the spans a promoted record cites, under my own
trace read, so that its provenance reads back to the source traces and then the human's
curation.*

**Acceptance criteria**
- **Given** the agent holds `trace:read`, **when** it resolves the promoted record's citations,
  **then** it sees each cited span's structure, content and class through Observability's read
  (M2-FR-15, 17, 19; MEM FR-011; OBS FR-022)
- **Given** an agent without a trace read reaching the spans, **then** it sees the citations as
  references only; Memory never reads a span on its behalf (M2-FR-19; MEM FR-011)

---

## G6 Measure the improvement

### US-18: Record a knowledge domain for ground truth
**Persona**: Admin · **Plane**: Eval · **Done when**: 5

*As an Admin, I can record a knowledge domain for ground truth in Eval, so that the domain's
SME can be granted authority over its references.*

**Acceptance criteria**
- **Given** the Admin holds `eval:domain-manage` and *Tax* is registered and active in Memory,
  **when** they record *Tax* in Eval, **then** Eval asks Memory, which answers *yes*, and Eval's
  record of *Tax* is created (M2-FR-30, 28; EVAL FR-001; MEM FR-028)
- **Refused**: **given** a name not registered and active in Memory, or one already recorded in
  Eval in E, **then** recording is refused; **given** Memory gives no answer, **then** it is
  refused (M2-FR-30; EVAL FR-001, FR-018)
- **Refused**: **given** an agent credential, **then** it is refused: `eval:domain-manage` is
  human-only (M2-FR-05; EVAL FR-016)

### US-19: Build and freeze ground truth for my domain
**Persona**: SME · **Plane**: Eval, Observability · **Done when**: 5

*As an SME, I can build a dataset of tasks with references for my domain, some drawn from real
runs, and freeze it, so that an evaluation measures against ground truth I set.*

**Acceptance criteria**
- **Given** the SME holds `eval:reference:{Tax}`, **when** they create a dataset in *Tax* and add
  items with references, **then** each setting records its reference provenance, captured at
  that moment: the setter, the grant acted under, who granted it, when, and whether a self-grant
  (M2-FR-31; EVAL FR-002, FR-003)
- **Given** the SME also holds `trace:read`, **when** they add an item drawn from a run, citing
  its spans, **then** the citations are accepted under the reaching read and the spans pinned
  while the item's content stands (M2-FR-31, 16, 37; EVAL FR-004, FR-020, FR-021)
- **Given** the dataset is complete, **when** the SME freezes it, **then** it is frozen, which is
  terminal: no item is added and no reference set afterwards (M2-FR-31; EVAL FR-002)
- **Refused**: **given** an agent credential, **when** it adds an item or sets a reference,
  **then** it is refused: only a human sets ground truth (M2-FR-31; EVAL FR-003, FR-016)

### US-20: Define the evaluation
**Persona**: Developer · **Plane**: Eval · **Done when**: 5

*As a Developer, I can define an evaluation over a frozen dataset, with its criteria, evaluators,
trials per task and comparison method, so that before and after are measured the same way.*

**Acceptance criteria**
- **Given** the Developer holds `eval:define`, **when** they define an evaluation naming the
  frozen *Tax* dataset, a criterion from 0 to 1 with higher better, the evaluator agent, three
  trials per task and method default v1, **then** it is recorded and immutable: any change is a
  new evaluation (M2-FR-32; EVAL FR-005, FR-010)
- **Refused**: **given** a dataset still open, **then** the definition is refused (M2-FR-32;
  EVAL FR-005)
- **Refused**: **given** an agent credential, **then** it is refused: `eval:define` is
  human-only (M2-FR-05; EVAL FR-016)

### US-21: Run the evaluated agent and bind each trial to its trace
**Persona**: Runner · **Plane**: Eval, Observability · **Done when**: 5

*As a tenant's runner agent, I can start an offline run of an evaluation against the evaluated
agent, present each task with a trace context I start, and bind each trial to that trace, so
that every score is tied to the run that produced it.*

**Acceptance criteria**
- **Given** the runner holds `eval:run`, **when** it starts an offline run of the evaluation
  against the memory-using agent, declared version *v1*, **then** the run is open and its
  declared version marked asserted (M2-FR-33; EVAL FR-006)
- **Given** the runner starts a trace, presents a task with that context, and the evaluated
  agent's spans are ingested parented on it, **when** the runner binds the trial, **then** the
  trial is checked against Observability's platform-stamped identifiers and becomes *present*
  once its spans show the evaluated agent acting (M2-FR-33; EVAL FR-007; OBS FR-003, FR-005)
- **Given** a trial whose trace is not yet ingested, **then** it stays *pending*; **when** the
  runner closes the run, **then** every *pending* trial becomes *missing* (M2-FR-33; EVAL FR-006,
  FR-007)
- **Refused**: **given** a trace not rooted in a span the binding instance submitted, **then**
  the binding is refused (M2-FR-33; EVAL FR-007, FR-017)

### US-22: Score each trial
**Persona**: Evaluator · **Plane**: Eval · **Done when**: 5

*As a tenant's evaluator agent, I can read each trial's input, reference and trace, and score
it, so that the comparison has judgements from a named evaluator.*

**Acceptance criteria**
- **Given** the evaluator holds `eval:read`, `eval:reference-read` and `trace:read`, **when** it
  reads a trial, **then** it sees the item's input, its reference and the trial's trace
  (M2-FR-36; EVAL FR-013, FR-014)
- **Given** the evaluator is named by the evaluation and holds `eval:score`, **when** it scores a
  trial with a number in the criterion's range and an optional rationale, **then** the score is
  recorded, immutable (M2-FR-34; EVAL FR-008)
- **Refused**: **given** a second score from the same evaluator on the same trial, **then** it
  is refused (M2-FR-34; EVAL FR-008)
- **Refused**: **given** a principal the evaluation does not name, even one holding `eval:score`,
  the evaluated agent included, **then** its score is refused (M2-FR-34, 37; EVAL FR-008, FR-017)

### US-23: Compare before and after, and see what changed
**Persona**: Developer · **Plane**: Eval, Memory · **Done when**: 5

*As a Developer, I can compare a run before the promotion with a run after it, under the same
evaluation, so that I see whether the agent improved and which promotions lie between the
runs.*

**Acceptance criteria**
- **Given** two closed offline runs of the same evaluation, the baseline before and the candidate
  after the approval in *Tax*, **when** the Developer, holding `eval:compare`, requests a
  comparison at a chosen confidence, **then** the platform computes it server-side by method
  default v1 and records, per criterion, the paired difference, its spread, the interval and the
  outcome *improved*, *worse* or *no detectable change* (M2-FR-35; EVAL FR-009, FR-010)
- **Given** the comparison, **then** it records its coverage, what was held fixed, what differed
  (the agents and declared versions, marked asserted), the promotion in *Tax* whose approval
  record falls between the runs, whether each run was discarded, and the run tally; it is
  immutable and claims no recall (M2-FR-35, 28; EVAL FR-009; MEM FR-028)
- **Given** the demonstration's scores improve, **then** the outcome is *improved*: the interval's
  lower bound is above zero (M2-FR-35; EVAL FR-010)
- **Alternative caller**: **given** an automating agent holding `eval:compare`, **then** it may
  request the same comparison (M2-FR-35; EVAL FR-009; US-Q2 A)
- **Refused**: **given** fewer than two paired tasks, or a run that is not closed, **then** the
  comparison is refused (M2-FR-35; EVAL FR-009)

### US-24: Read results without seeing what I may not
**Persona**: Developer · **Plane**: Eval · **Done when**: 5

*As a Developer, I can read evaluations, runs, scores and comparisons, while references,
rationales, spans and memory records stay behind their own reads, so that results never become
a second way in.*

**Acceptance criteria**
- **Given** the Developer holds `eval:read`, **when** they read a comparison, **then** they see
  it with its run tally; a promotion's memory record is named only if they could retrieve it
  under `memory:read`, otherwise only that a record is named (M2-FR-36; EVAL FR-013, FR-014)
- **Given** they hold `eval:read` without `eval:reference-read`, **when** they read scores,
  **then** they see each score's values and that a rationale exists, not its text, and no
  reference (M2-FR-36; EVAL FR-013)
- **Given** a cited span their trace read does not reach, **then** its structure and content are
  not shown inside any Eval record (M2-FR-36; EVAL FR-014; OBS FR-022)

---

## G7 Hold the boundary

One story per plane for *done when* 8 and 9, since isolation is shown on every access path, not
one representative one (US-Q3 A; platform invariants I1). US-28 holds the other boundary M2
crosses: between the contract versions, and between a tenant with the SDK and one without.

### US-25: Observability holds the environment boundary
**Persona**: Admin · **Plane**: Observability · **Done when**: 8, 9

*As an Admin of environment E, I can rely on nothing of E's traces being reachable from another
environment, so that environments stay hard-isolated.*

**Acceptance criteria**
- **Given** a credential issued in environment F, **when** it reads E's traces, submits spans
  into E, or names E's spans in a citation, **then** each is refused and retrieves nothing of E
  (M2-FR-17; OBS FR-023; PF O4); a refused submission records nothing in E, the attribution
  record included (M2-FR-04, 12; OBS @ v1.1 FR-008) *(run 2)*
- **Given** any Observability operation, **when** a caller supplies a scope beside its credential,
  **then** the request is refused (M2-FR-04, 17; OBS FR-023)
- **Given** settings, pins and every internal path, **then** each keys on its environment, and
  F's sampling or capture setting never applies to E's ingest (M2-FR-17; OBS FR-023)
- **Given** an item recorded in F, **when** an item with the same trace and span identifiers is
  submitted in E, **then** it is judged as a new identity in E, never *already recorded* or
  *duplicate* because of F's (M2-FR-17; OBS @ v1.2 FR-023, `prd.md`:512; §7a *Item Identity*, :703)
  *(run 3)*

### US-26: Memory holds the environment boundary
**Persona**: Admin · **Plane**: Memory · **Done when**: 8, 9

*As an Admin of environment E, I can rely on E's memory, domains and approvals being
unreachable from another environment, so that promoted knowledge stays where it was approved.*

**Acceptance criteria**
- **Given** a credential issued in F, **when** it recalls, writes, proposes, reviews, approves or
  reads a domain in E, **then** each is refused and retrieves nothing (*done when* 8) (M2-FR-29;
  MEM FR-027; PF O4)
- **Given** any Memory operation, **when** a caller supplies a scope parameter beside the
  envelope, **then** it is refused (*done when* 9) (M2-FR-29; MEM FR-027; PF §7b)
- **Given** a citation naming another environment's span, **then** it is refused; **given** an
  approval, **then** it widens scope only within E (M2-FR-29; MEM FR-027)

### US-27: Eval holds the environment boundary
**Persona**: Admin · **Plane**: Eval · **Done when**: 8, 9

*As an Admin of environment E, I can rely on E's ground truth, runs, scores and comparisons
being unreachable from another environment, so that measurement in one environment never
leaks into another.*

**Acceptance criteria**
- **Given** a credential issued in F, **when** it reads or writes any Eval record of E, **then**
  it is refused and retrieves nothing (*done when* 8) (M2-FR-38; EVAL FR-022; PF O4)
- **Given** any Eval operation, **when** a caller supplies a scope beside the envelope, **then**
  it is refused (*done when* 9) (M2-FR-38; EVAL FR-022)
- **Given** a dataset wanted in another environment, **then** no Eval operation moves it: it is
  authored there anew, citing nothing in E (M2-FR-38; EVAL FR-022)

### US-28: Reach the whole loop with raw calls, on a stable contract
**Persona**: Developer · **Plane**: Contracts, Platform Foundations · **Done when**: 1 to 9

*As a Developer whose tenant does not link the SDK, I can drive every M2 operation with raw calls
against the published contract, and my M1 client keeps working, so that the platform's
enforcement and compatibility never depend on the SDK.*

**Acceptance criteria**
- **Given** the wire contract `0.2.0` and span contract v1 as published, its bounds published
  with it, **when** the Developer makes every call of *done when* 1 to 9 raw, without the SDK,
  **then** each succeeds or is refused exactly as US-01 to US-27 state (M2-FR-01, 02, 39;
  PF FR-023) *(run 2)*
- **Given** a raw client that does not split what it submits, **when** it submits more items
  than the item bound, or a body over the body bound, **then** ingest enforces the bounds as
  US-06 states, without the SDK: the items beyond the bound rejected as *beyond bound*, the
  over-size body refused whole and nothing recorded (M2-FR-02, 12; OBS @ v1.1 FR-024, §7b
  *Submission Bounds*) *(run 2)*
- **Given** span contract v1's published bounds, **when** the Developer submits any single
  well-formed item alone, even one at every member bound, **then** its body is within the body
  bound and the item is judged as any item is: the floor (M2-FR-02; M2-NFR-09; OBS @ v1.1 §7b
  *Submission Bounds*) *(run 2)*
- **Given** a raw client reading the span submission response, **when** a rejected item carries a
  reason the client does not know, **then** the response is still well-formed and the client can
  treat the item as finally rejected: the rejection reasons are an open set, and *duplicate*,
  malformed and a reserved attribute are final while *beyond bound* may be submitted again
  (M2-FR-02, 12; OBS @ v1.2 §7b *Compatibility Policy*, `prd.md`:1041; FR-024, :521) *(run 3)*
- **Given** a client declaring contract version `0.1.0`, **when** it calls M1's operations,
  **then** they behave as at `0.1.0`: the accepted set is `{0.1.0, 0.2.0}` (M2-FR-01;
  `contract/conventions/versioning.md`; I7)
- **Given** a submission declaring a span contract version outside those ingest accepts, **then**
  it is refused, naming none of the environment's settings (M2-FR-02, 12; OBS §14, FR-011)
- **Refused**: **given** a draft that sets a platform-stamped field, or a client contract version
  not accepted, **then** it is refused as in M1 (M2-FR-04; PF FR-020; pre-release statements)

---

## Persona to Stories

| Persona | Stories | Count |
|---|---|---|
| Admin | US-01, US-02, US-03, US-04, US-18, US-25, US-26, US-27 | 8 |
| SME | US-12, US-13, US-14, US-15, US-19 | 5 |
| Developer | US-05, US-08, US-20, US-23, US-24, US-28 | 6 |
| Working agent | US-06, US-07 | 2 |
| Reflecting agent | US-09, US-10, US-11 | 3 |
| Memory-using agent | US-16, US-17 | 2 |
| Runner | US-21 | 1 |
| Evaluator | US-22 | 1 |
| **Total** | | **28** |

## Trace: Stories to *Done When* and Requirements

Generated from the stories above: each story's *Done when* line and every M2-FR its acceptance criteria cite. Units Generation reads this for `unit-of-work-story-map.md`.

| Story | Group | Persona | Plane | *Done when* | M2-FRs |
|---|---|---|---|---|---|
| US-01 Register a second human | G1 | Admin | Identity | precondition of 7 | M2-FR-06, M2-FR-07, M2-FR-08, M2-FR-09 |
| US-02 Register knowledge domains | G1 | Admin | Memory | precondition of 3, 5, 7 | M2-FR-05, M2-FR-21 |
| US-03 Grant domain approval and ground-truth authority | G1 | Admin | Identity, Memory, Eval | precondition of 3, 5, 7 | M2-FR-05, M2-FR-10, M2-FR-28, M2-FR-37 |
| US-04 Configure capture and sampling | G1 | Admin | Observability | precondition of 1 | M2-FR-05, M2-FR-13, M2-FR-14 |
| US-05 Register the tenant's agents with M2's permissions | G1 | Developer | Platform Foundations | precondition of 1 to 5 | M2-FR-05 |
| US-06 The working agent's run is recorded | G2 | Working agent | Observability | 1 | M2-FR-02, M2-FR-03, M2-FR-04, M2-FR-11, M2-FR-12, M2-FR-13 |
| US-07 Sampling and capture apply at ingest | G2 | Working agent | Observability | 1 | M2-FR-11 *(run 3)*, M2-FR-12, M2-FR-13 |
| US-08 Read a run | G2 | Developer | Observability | 1, 4 | M2-FR-04, M2-FR-15 |
| US-09 Read a run out of the request path | G3 | Reflecting agent | Observability | 2 | M2-FR-04, M2-FR-15 |
| US-10 Write an episodic record citing the run's spans | G3 | Reflecting agent | Memory | 2 | M2-FR-18, M2-FR-19 |
| US-11 Propose the record into a domain, its spans pinned | G3 | Reflecting agent | Memory, Observability | 2 | M2-FR-16, M2-FR-22, M2-FR-23 |
| US-12 List and review the candidates in my domain | G4 | SME | Memory | 3 | M2-FR-19, M2-FR-24, M2-FR-26 |
| US-13 Approve a candidate into curated memory | G4 | SME | Memory | 3, 6, 7 | M2-FR-23, M2-FR-25, M2-FR-26, M2-FR-27 |
| US-14 Reject a candidate | G4 | SME | Memory | 3 | M2-FR-22, M2-FR-23, M2-FR-25, M2-FR-26, M2-FR-27 |
| US-15 Read my domain's approval history | G4 | SME | Memory | 3, 4 | M2-FR-27 |
| US-16 Recall promoted knowledge, with its provenance | G5 | Memory-using agent | Memory | 4 | M2-FR-20, M2-FR-27 |
| US-17 See the source spans under my own read | G5 | Memory-using agent | Memory, Observability | 4 | M2-FR-15, M2-FR-17, M2-FR-19 |
| US-18 Record a knowledge domain for ground truth | G6 | Admin | Eval | 5 | M2-FR-05, M2-FR-28, M2-FR-30 |
| US-19 Build and freeze ground truth for my domain | G6 | SME | Eval, Observability | 5 | M2-FR-16, M2-FR-31, M2-FR-37 |
| US-20 Define the evaluation | G6 | Developer | Eval | 5 | M2-FR-05, M2-FR-32 |
| US-21 Run the evaluated agent and bind each trial to its trace | G6 | Runner | Eval, Observability | 5 | M2-FR-33 |
| US-22 Score each trial | G6 | Evaluator | Eval | 5 | M2-FR-34, M2-FR-36, M2-FR-37 |
| US-23 Compare before and after, and see what changed | G6 | Developer | Eval, Memory | 5 | M2-FR-28, M2-FR-35 |
| US-24 Read results without seeing what I may not | G6 | Developer | Eval | 5 | M2-FR-36 |
| US-25 Observability holds the environment boundary | G7 | Admin | Observability | 8, 9 | M2-FR-04, M2-FR-12, M2-FR-17 |
| US-26 Memory holds the environment boundary | G7 | Admin | Memory | 8, 9 | M2-FR-29 |
| US-27 Eval holds the environment boundary | G7 | Admin | Eval | 8, 9 | M2-FR-38 |
| US-28 Reach the whole loop with raw calls, on a stable contract | G7 | Developer | Contracts, Platform Foundations | 1 to 9 | M2-FR-01, M2-FR-02, M2-FR-04, M2-FR-12, M2-FR-39 |

### *Done when* to stories

| *Done when* | Stories | How |
|---|---|---|
| 1 | US-06, US-07, US-08, US-28 | Happy path, with refusals as acceptance criteria |
| 2 | US-09, US-10, US-11, US-28 | Happy path, with refusals as acceptance criteria |
| 3 | US-12, US-13, US-14, US-15, US-28 | Happy path, with refusals as acceptance criteria |
| 4 | US-08, US-15, US-16, US-17, US-28 | Happy path, with refusals as acceptance criteria |
| 5 | US-18, US-19, US-20, US-21, US-22, US-23, US-24, US-28 | Happy path, with refusals as acceptance criteria |
| 6 | US-13, US-28 | **Refusal only**: US-13's acceptance criterion (an agent's approval denied); replayed raw by US-28 |
| 7 | US-13, US-28 | **Refusal only**: US-13's acceptance criterion (another domain's SME denied); replayed raw by US-28 |
| 8 | US-25, US-26, US-27, US-28 | Boundary stories, one per plane (US-Q3 A); each is a refusal |
| 9 | US-25, US-26, US-27, US-28 | Boundary stories, one per plane (US-Q3 A); each is a refusal |

### Requirements to stories

| M2-FR | Stories |
|---|---|
| M2-FR-01 | US-28 |
| M2-FR-02 | US-06, US-28 |
| M2-FR-03 | US-06 |
| M2-FR-04 | US-06, US-08, US-09, US-25, US-28 |
| M2-FR-05 | US-02, US-03, US-04, US-05, US-18, US-20 |
| M2-FR-06 | US-01 |
| M2-FR-07 | US-01 |
| M2-FR-08 | US-01 |
| M2-FR-09 | US-01 |
| M2-FR-10 | US-03 |
| M2-FR-11 | US-06, US-07 *(run 3)* |
| M2-FR-12 | US-06, US-07, US-25, US-28 |
| M2-FR-13 | US-04, US-06, US-07 |
| M2-FR-14 | US-04 |
| M2-FR-15 | US-08, US-09, US-17 |
| M2-FR-16 | US-11, US-19 |
| M2-FR-17 | US-17, US-25 |
| M2-FR-18 | US-10 |
| M2-FR-19 | US-10, US-12, US-17 |
| M2-FR-20 | US-16 |
| M2-FR-21 | US-02 |
| M2-FR-22 | US-11, US-14 |
| M2-FR-23 | US-11, US-13, US-14 |
| M2-FR-24 | US-12 |
| M2-FR-25 | US-13, US-14 |
| M2-FR-26 | US-12, US-13, US-14 |
| M2-FR-27 | US-13, US-14, US-15, US-16 |
| M2-FR-28 | US-03, US-18, US-23 |
| M2-FR-29 | US-26 |
| M2-FR-30 | US-18 |
| M2-FR-31 | US-19 |
| M2-FR-32 | US-20 |
| M2-FR-33 | US-21 |
| M2-FR-34 | US-22 |
| M2-FR-35 | US-23 |
| M2-FR-36 | US-22, US-24 |
| M2-FR-37 | US-03, US-19, US-22 |
| M2-FR-38 | US-27 |
| M2-FR-39 | US-28 |

Every M2-FR-01 to M2-FR-39 and every *done when* item 1 to 9 has at least one story.

## What Has No Story

Nothing *Out* has a story (`requirements.md`, *Absent from M2*): no session scope, expiry, removal, withdrawal, curated write, deprecation, domain retirement, `trace:read-sponsored`, derived traces, online evaluation, delegation, reset, or commercial surface appears in any story or criterion. Principals whose operations are *Out* have no persona (`personas.md`, *Not personas in M2*).

## INVEST

- **Independent**: each story states its preconditions as *Given*s (a registered domain, a
  granted member, an ingested run), which a test sets up as fixtures; no story needs another
  story's code path to be built first in order to be checked. The journey order G1 to G7 is
  reading order, not a build dependency; unit order is Units Generation's
- **Negotiable**: each states what a persona can do and observe; how is the PRDs' and the
  design stages'
- **Valuable**: each gives a persona an outcome of the loop, or proves a boundary (G7)
- **Estimable and Small**: each covers one act, or one plane's boundary; the largest (US-06,
  US-23) cover one operation with its validation
- **Testable**: every criterion is Given / When / Then, observable with raw calls (US-28), and
  cites the M2-FR and the PRD section it rests on
