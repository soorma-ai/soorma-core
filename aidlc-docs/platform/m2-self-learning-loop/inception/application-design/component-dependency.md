# Component Dependencies: soorma-core M2

**Stage**: Application Design (comprehensive). M1's dependencies stand (m1-walking-skeleton
`inception/application-design/component-dependency.md` and the unit artifacts); this document adds
M2's and states every service's production closure.

---

## 1. Package Dependencies (M2's additions)

| Package | Depends on (production) | Never depends on | Why |
|---|---|---|---|
| `packages/trace` | `env-store`, `policy-decision` (for `reachesSpan`'s containment), `service-kit` | `memory`, `eval` | Observability is upstream of Memory and Eval (OBS FR-022, FR-025) |
| `packages/memory` | `trace` (citations, pins), `registry` (grant provenance), `env-store`, `seams/promotion-approval` (type-only) | `eval` | Memory answers Eval's queries; it never calls Eval (MEM FR-028) |
| `packages/eval` | `trace` (binding facts, citations, pins), `memory` (domain query, promoted and approval records), `registry` (grant provenance), `env-store` | — | Eval is downstream of both (EVAL FR-018) |
| `packages/registry` *(M1, changed)* | `env-store` (M1) | `memory`, `eval`, `trace` | `FamilyValidity` is an **interface P4 defines**; the declaring planes implement it and the service wires them in, so P4 never links a plane |
| `packages/authority` *(M1, changed)* | as M1 | any plane package | `isHumanOnly` reads nothing |
| `packages/org-identity` *(M1, changed)* | as M1 | any environment package | The organization level reads no environment store (AD-Q2 A) |
| `seams/promotion-approval` (new) | nothing | everything | Type-only, as `seams/policy-decision` |

No cycle: `trace` ← `memory` ← `eval`, and `registry` reaches the planes only through an interface.

---

## 2. Service Closures, With Their CI Image Checks

Each deployable's production closure is checked in CI's image job (`ci.yml`, *Images, image secret
scans …*), with `tools/checks/run.ts secrets image-packages --image … --forbid …`, as M1 does.

| Service | Links (M2 additions in **bold**) | Must never link | CI image check |
|---|---|---|---|
| S1 `org-gateway` | as M1 (`org-identity` for **`registerHuman`**) | — | as M1: `--expect @soorma/org-identity` |
| S2 `control-gateway` | as M1, plus **`trace`, `memory`, `eval`, `seams/promotion-approval`** | `@soorma/org-identity` | as M1: `--forbid @soorma/org-identity` |
| S3 `data-gateway` | as M1 (unchanged) | `@soorma/org-identity`, `@soorma/identity-resolution`, `@soorma/authority` (NP-AC-10), and **`trace`, `memory`, `eval`** | as M1, its `--forbid` list **plus `@soorma/trace,@soorma/memory,@soorma/eval`** (AD-A4 A); ships no migrations |
| S4 `event-ingest` | as M1 (unchanged) | `@soorma/org-identity`, `@soorma/identity-resolution`, `@soorma/agent-identity`, `@soorma/abuse-bound` | as M1; ships no migrations |
| **S5 `plane-gateway`** (new) | `contract`, `service-kit`, `config`, `perimeter`, `envelope` (through `authority`), `authority`, `policy-decision`, `policy-decision-seam`, `registry`, `credentials`, `attribution`, `env-store`, `jcs`, **`trace`, `memory`, `eval`**, and `seams/promotion-approval` through `memory` (type-only) | **`@soorma/org-identity`**, **`@soorma/identity-resolution`**, **`@soorma/agent-identity`**, **`@soorma/abuse-bound`** | **New, in the same form**: build `soorma/plane-gateway:local`, then `secrets image-packages --image soorma/plane-gateway:local --forbid @soorma/org-identity,@soorma/identity-resolution,@soorma/agent-identity,@soorma/abuse-bound`, and a check that it ships no migrations, as S3 and S4 have |

S5's forbids follow S4's, for the same reasons: an environment data-face service serves agents,
never resolves human identity or bootstrap material (the bootstrap exchange stays on S3, behind
NP-AC-10), and never touches the organization level.

**S3's forbid list gains `@soorma/trace`, `@soorma/memory` and `@soorma/eval`** (AD-A4 A): S3
serves no M2 operation, so its closure stays at what M1 proved. The change is one argument in S3's
existing `secrets image-packages … --forbid` check, made in the Code Generation of the first unit
that adds a plane package.

**ci-image-job's follow-up applies**: S5 is the fifth image, so the image job gains parallel image
legs (its recorded condition). That change is the Infrastructure Design and Code Generation of the
unit that adds S5.

---

## 3. Communication Patterns

| Pattern | Where | Notes |
|---|---|---|
| Synchronous HTTPS at the edge | Agents → S5; humans → S2, S1 | Per M1's perimeter: TLS, the contract's check order, Problem responses |
| Signed internal HTTPS | S2 → S1 | M1's internal listener (BR-OL-01); `registerHuman` added (AD-Q2 A) |
| In-process package calls on E's store | Internal paths (`services.md`, §2) | AD-Q3 A: no network hop; a database role per access; a failure is *no answer* |
| Shared store, no service-to-service call | S2 and S5 | Both read and write E's store; neither calls the other |
| None to S3, S4 | — | M2 adds nothing to either |

---

## 4. Data Flow: the Loop in One Environment

```mermaid
flowchart LR
    WA["Working agent"]
    RA["Reflecting agent"]
    MA["Memory-using agent"]
    RU["Runner and evaluator"]
    HU["Admin, SME, Developer"]

    subgraph E["Environment E"]
        S5["S5 plane-gateway<br/>data face"]
        S2["S2 control-gateway<br/>control face"]
        TR["packages/trace"]
        ME["packages/memory"]
        EV["packages/eval"]
        SE["seams/promotion-approval<br/>single-actor default"]
        ST[("Environment store")]
    end

    subgraph ORG["Organization level"]
        S1["S1 org-gateway<br/>internal listener"]
        OS[("Organization store")]
    end

    WA -->|"spans, credential only"| S5
    RA -->|"read traces, write, propose"| S5
    MA -->|"recall"| S5
    RU -->|"runs, trials, scores"| S5
    HU -->|"configure, review, approve, ground truth, compare"| S2
    HU -->|"register a human"| S2
    S2 -->|"registerHuman, signed"| S1
    S1 --> OS
    S5 --> TR
    S5 --> ME
    S5 --> EV
    S2 --> TR
    S2 --> ME
    S2 --> EV
    ME -->|"pins, reach"| TR
    EV -->|"binding facts, pins"| TR
    EV -->|"domain query, promotions"| ME
    ME -->|"settle"| SE
    TR --> ST
    ME --> ST
    EV --> ST
```

**Validation** (`common/content-validation.md`): node IDs are alphanumeric (`WA`, `RA`, `MA`,
`RU`, `HU`, `S5`, `S2`, `TR`, `ME`, `EV`, `SE`, `ST`, `S1`, `OS`); every label is double-quoted
with no quote or apostrophe inside it; line breaks use `<br/>`; the two cylinder nodes use
`[("…")]`; every edge label is quoted; no reserved word is a node ID.

### Text Alternative

- **Agents → S5** (environment data face): the working agent submits spans on its credential
  alone; the reflecting agent reads traces, writes episodic records and proposes them; the
  memory-using agent recalls; the runner and evaluator run, bind, score and compare
- **Humans → S2** (environment control face): configure capture and sampling, read traces,
  register domains, review, approve and reject, set ground truth, define evaluations, compare;
  register a human, which S2 passes to **S1's internal listener**, which writes the organization
  store
- **S5 and S2 → the plane packages**: `packages/trace`, `packages/memory`, `packages/eval`, all on
  the environment store
- **Between packages, in-process**: Memory asks Observability for pins and reach; Eval asks
  Observability for binding facts and pins, and Memory for its domain query and promotions; Memory
  settles approvals through the promotion-approval seam's single-actor default
