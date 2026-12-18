# Personas: soorma-core M2 Self-Learning Loop

**Stage**: User Stories (minimal depth, RA-A1 A), Part 2
**Plan**: `inception/working/story-generation-plan.md`, approved as answered (RV10-Q1 A)
**Source**: the PRDs' principals, at their tags: ID §3; OBS §3; MEM §3; EVAL §3. Only principals
whose operations M2 builds are personas (US-Q2 A). No persona is invented.

Grants are per environment (PF FR-018). Humans hold grants under `grant:human` (ID FR-015);
agents hold standing sets within what their sponsor holds (PF FR-016), never a human-only
permission (PF §8b). Roles compose; they do not nest (ID §3): one person may be Admin, SME and
Developer at once, as H is in the traces.

---

## Humans

### Admin
- **Principal**: human (ID §3; OBS, MEM, EVAL §3)
- **In the traces**: H (MEM §1 Trace 1, EVAL §1 Trace 1)
- **Holds in M2**: `grant:human`, `human:manage` (M1's configured first Admin, M1-FR-14); by
  self-grant, `trace:configure`, `memory:domain-manage`, `eval:domain-manage`
- **What M2 lets them do**: register a second human; grant permissions, family members included,
  every self-grant recorded; configure capture and sampling; register knowledge domains; record
  domains for ground truth
- **Wants**: the environment set up so that each knowledge domain has its own approver, and
  every grant is visible for what it is

### SME (subject-matter expert)
- **Principal**: human, scoped per knowledge domain (MEM §3; EVAL §3)
- **In the traces**: H for *Tax*; S, the second human, for *Legal* (MEM §1 Trace 1)
- **Holds in M2**: `memory:approve:{D}` for their domain; `eval:reference:{D}`; `trace:read` to
  see cited spans
- **What M2 lets them do**: list and review the candidates in their domain, approve or reject
  each; read the domain's approval history; build and freeze ground truth for their domain
- **Wants**: to approve only what they have seen, within their own domain, with the approval
  recorded as theirs

### Developer
- **Principal**: human (OBS, MEM, EVAL §3)
- **In the traces**: H, as sponsor and evaluator of results (MEM §1 Trace 1 step 3; EVAL §1
  Trace 1 steps 4, 5, 10)
- **Holds in M2**: `agent:register` and what they sponsor (M1); `trace:read`; `eval:define`,
  `eval:compare`, `eval:read`, `eval:reference-read`
- **What M2 lets them do**: register and sponsor the tenant's agents; read runs; define
  evaluations; request comparisons; reach every M2 operation with raw calls, without the SDK
  (PF FR-023)
- **Wants**: to see that their agents improve, measured, and to build against a stable contract

---

## Tenant agents

Every agent below is **tenant code**: in M2 it lives in this repository's tests and never ships
with the platform or the SDK (brief, *Rules for this slice*; M2-FR-39). The platform enforces
what each may do at the Gateway, whatever its code (US-Q5 A). Each that acts with no inbound
context, or forwards an autonomous envelope, is registered as autonomous (C-4; pre-release
statement 9).

### Working agent
- **Principal**: agent instance, span emitter (OBS §3)
- **In the traces**: Agent A (OBS §1 Trace 1)
- **Holds in M2**: a valid agent credential; span submission needs nothing else (PF §25)
- **What M2 lets it do**: submit its run's spans (reasoning, tool calls, a decision, a human's
  feedback) to the Gateway's ingest, and learn the environment's sampling and capture settings
- **Wants**: its spans recorded without ever blocking its work (OBS FR-024)

### Reflecting agent
- **Principal**: agent, reflecting (MEM §3; OBS §3 reader)
- **In the traces**: R, sponsored by H with `trace:read`, `memory:write`, `memory:propose`,
  declared autonomous (MEM §1 Trace 1)
- **What M2 lets it do**: read a run's traces out of the request path; write an episodic record
  citing spans; propose it into a knowledge domain
- **Wants**: what it learned from a run to reach a human who can approve it, with the evidence
  attached

### Memory-using agent
- **Principal**: agent using memory (MEM §3); the evaluated agent (EVAL §3)
- **In the traces**: Agent B, with `memory:read` and `trace:read` (MEM §1 Trace 1)
- **What M2 lets it do**: recall records it reaches, ranked by relevance, with their provenance,
  approval state and approval records; see the source spans under its own trace read
- **Wants**: knowledge it can trust, knowing where it came from and who approved it

### Runner
- **Principal**: agent (EVAL §3)
- **In the traces**: R in EVAL §1 Trace 1 (`eval:run`, `eval:read`), not the reflecting agent
- **What M2 lets it do**: start an offline run of an evaluation against an evaluated agent,
  present each task with a trace context, bind each trial, close the run
- **Wants**: every trial bound to the trace that actually performed it

### Evaluator
- **Principal**: agent, or a human (EVAL §3)
- **In the traces**: V (`eval:score`, `eval:read`, `eval:reference-read`, `trace:read`)
- **What M2 lets it do**: read each trial's input, reference and trace; score each trial once
- **Wants**: its scores to count only where the evaluation names it

---

## Not personas in M2

The PRDs name these principals too; their operations are *Out* in M2, so they get no persona
(US-Q2 A): the **Operator** (credential health, OBS FR-021), the **data-governance human** and
the **retention agent** (removal, OBS FR-015, MEM FR-023, EVAL FR-015). The **automating agent**
(EVAL §3) is covered as an alternative caller of a comparison (EVAL FR-009, `eval:compare`) in
US-23, not as a persona. A **configured identity source** and **a tenant's end user** are not
principals (ID §3).
