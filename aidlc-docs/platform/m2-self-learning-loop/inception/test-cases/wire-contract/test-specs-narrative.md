# Test Specifications (Narrative): wire-contract

**Unit**: `wire-contract` (U1, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: WC = wire-contract  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Enriched**: construction pass, 2026-12-19, from `construction/wire-contract/functional-design/` and `construction/wire-contract/nfr-requirements/` (NFR Design and Infrastructure Design skipped, WC-Q11 A). TC-WC-001 to 007 refined in place; TC-WC-008 to 023 added. The change log is a session artifact (git-ignored); its outcome is recorded in `audit.md`  
**Cases**: 23 (10 happy path, 13 negative)

## Common Fixtures

Every case runs against the **local stack** (M2-NFR-11) unless it says otherwise. Names used
throughout:

| Name | Meaning |
|---|---|
| **E**, **E2** | Two environments of the organization, each with its own store |
| **H** | E's Admin and developer, a human |
| **S** | The second human (the domain expert), registered by U3 |
| **L** | A human holding only another domain's authority (`Legal`) |
| **A**, **R**, **B** | The working agent, the reflecting agent and the memory-using agent, each registered autonomous |
| **N**, **V** | The runner agent and a named evaluator |
| **Tax**, **Legal** | Knowledge domains, written `tax` and `legal` on the wire (`DomainName`, BR-WC2-27) |
| **raw call** | A request made without the SDK, conforming to the wire contract (M2-FR-39) |

Values not fixed at Inception (bounds, windows, error codes) are named, not numbered. Each
unit's construction pass fixes them.

### Construction pass: U1's fixtures and fixed values

**U1 has no deployable.** Its cases run in the repository's test suite and in CI (`check:contract`,
`contract/test/`), unless a case names a later unit. Fixed values:

| Value | Fixed at | Source |
|---|---|---|
| Contract version | `0.2.0`; accepted set `{0.1.0, 0.2.0}`, exact | BR-WC2-01 |
| Minimum version per operation | `x-soorma-since`: `0.1.0` on M1's, `0.2.0` on M2's | BR-WC2-02; NFR-WC2-07 |
| New error codes | `citation_refused` 400, `record_rule_violated` 400, `condition_not_met` 409, `name_taken` 409, `not_settled` 409; check-order step 11 | BR-WC2-16, 17 |
| `DomainName` | `^[a-z][a-z0-9._-]*$`, 1 to 64 | BR-WC2-27; NFR-WC2-12 |
| `cursor` | `^[A-Za-z0-9_-]+$`, 1 to 512 | NFR-WC2-12 |
| `TraceIdentifier`, `SpanIdentifier` | 32 and 16 lowercase hex | BR-WC2-29 |
| `Soorma-Span-Contract-Version` | `^[1-9][0-9]{0,2}$` | BR-WC2-25; NFR-WC2-12 |
| Diff baseline | the highest `contract-v*` tag reachable from `HEAD` (today `contract-v0.1.0+core.2`) | NFR-WC2-01 |

---

### TC-WC-001 — The contract declares 0.2.0 and accepts 0.1.0 and 0.2.0

**Context**: M2's operations are added at contract version 0.2.0, and a version once accepted stays accepted. This case confirms the accepted set. Covers M2-FR-01.

**Scenario**: A reviewer reads the contract's versioning statement after U1 is built.

**Preconditions**:
- U1's `contract/` changes are merged

**Steps**:
1. Open the contract's versioning convention and the contract version it declares
2. Read the accepted set of client contract versions
3. Read the response-header rule in `errors.md`

**Expected outcome**: The contract declares version `0.2.0`; the accepted set is exactly `{0.1.0, 0.2.0}`, matched exactly; `0.1.0` stays accepted until a published deprecation window elapses; every response carries `Soorma-Contract-Version: 0.2.0`, whatever version the client declared (BR-WC2-01, 05).

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-002 — A 0.1.0 client reaches M1's operations unchanged

**Context**: Adding 0.2.0 must not change what a 0.1.0 client sees. This is the compatibility guarantee soorma-sdk relies on. Covers M2-FR-01.

**Scenario**: U1 proves the schemas: every `0.1.0` fixture still validates as it did, and M1's operations still admit a `0.1.0` client. The runtime half is each face unit's (raw calls), and the end-to-end half is U9's and Build and Test's (NFR-WC2-06).

**Preconditions**:
- U1's `contract/` changes are in the working tree
- `fixtures/0.1.0/` unchanged since `contract-v0.1.0+core.2`

**Steps**:
1. Run `pnpm run check:contract`: the fixture compatibility check validates every `fixtures/0.1.0/` sample against the `0.2.0` schemas
2. Read `x-soorma-since` on every M1 operation in the five surface documents
3. From U3 on: make raw calls to M1's operations declaring `0.1.0`, and compare each response with M1's recorded expectations

**Expected outcome**: Every `0.1.0` valid fixture still passes and every invalid one still fails, with no changelog classification needed; every M1 operation's `x-soorma-since` is `0.1.0`; from U3 on, every M1 operation behaves exactly as at `0.1.0`.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-003 — The changelog records 0.2.0 with every change classified

**Context**: Each change is classified under the contract's change classification so consumers can judge its effect. Covers M2-FR-01.

**Scenario**: A reviewer reads `contract/CHANGELOG.md`.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. Open `contract/CHANGELOG.md`
2. Find the `0.2.0` entry
3. Check each listed change for a classification

**Expected outcome**: A `## 0.2.0` entry exists; every change in it carries a classification under the contract's scheme, all compatible, with no change to envelope v1; and every difference the OpenAPI diff reports has its own line, ``- diff `{document}` `{pointer}`: compatible``, matching the diff's class (BR-WC2-07; NFR-WC2-03).

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-004 — The new plane-gateway surface document exists with the agent credential scheme

**Context**: U1 creates the surface document that the data-face units add their operations to. Covers M2-FR-01.

**Scenario**: A reviewer opens the contract's surface documents.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. List the surface documents under `contract/`
2. Open `plane-gateway.openapi.yaml`
3. Read its security schemes

**Expected outcome**: `plane-gateway.openapi.yaml` exists with `paths: {}` and names only the `agentCredential` scheme, whose description names S5; it references the shared components. Its operations are added by U4, U7 and U9 (BR-WC2-10; NFR-WC2-09).

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-005 — The pre-release statements are extended for span submission and the widened permissions

**Context**: Pre-release statements are extended, never contradicted: statement 3 reaches span submission, and statement 4 reaches the widened permission identifiers. Covers M2-FR-01.

**Scenario**: A reviewer reads the contract's pre-release statements.

**Preconditions**:
- U1's changes are merged

**Steps**:
1. Open the pre-release statements
2. Read statement 3
3. Read statement 4
4. Read the statements added at `0.2.0`

**Expected outcome**: The statements hold for `0.2.0`. Statement 3 states that span submission carries no envelope. Statement 4 states the widened accepted permission identifiers, tenant-defined ones still refused. New statements say that recall's ranking order is outside the compatibility guarantee, that core expires no memory unless a tenant sets an expiry, that span contract versions are accepted through a published transition window, and that session scope for memory writes will be added without a breaking change. No earlier statement is contradicted (BR-WC2-35, 36).

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-006 — A client declaring an unaccepted contract version is refused

**Context**: Only accepted versions are served. An unknown version must be refused, never served as the nearest one. Covers M2-FR-01.

**Scenario**: A raw call declares a client contract version outside the accepted set.

**Preconditions**:
- The local stack runs with the `0.2.0` version check deployed (from U3 on, DO-4)

**Steps**:
1. Make a raw call to an M1 operation declaring client contract version `0.3.0`

**Expected outcome**: The call is refused with `unsupported_contract_version` (400) at check-order step 5, `supportedVersions` listing `0.1.0` and `0.2.0`, with `Soorma-Contract-Version: 0.2.0`; nothing is performed or recorded beyond the refusal (BR-WC2-01, 03).

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-007 — A 0.1.0 client cannot reach an M2 operation

**Context**: Every operation states the version it was added in, and an operation added at `0.2.0` refuses a client declaring `0.1.0` (BR-WC2-02, 03; WC-Q5 A). Covers M2-FR-01.

**Scenario**: A raw call to an M2 operation declares `0.1.0`.

**Preconditions**:
- The local stack runs with an M2 operation built and the per-operation version gate deployed (from U3 on, DO-4)

**Steps**:
1. Make a raw call to an M2 operation declaring client contract version `0.1.0`

**Expected outcome**: The call is refused with `unsupported_contract_version` (400) at check-order step 5, with `supportedVersions: ["0.2.0"]` for that operation; the same call declaring `0.2.0` passes step 5.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`; `inception/application-design/unit-of-work.md` (U1); `inception/requirements/requirements.md` §3

---

### TC-WC-008 — Every operation carries `x-soorma-since` naming an accepted version

**Context**: The per-operation minimum version is what lets the server refuse a client older than the operation. It must be on every operation. Covers M2-FR-01 (NFR-WC2-07; BR-WC2-02).

**Scenario**: A contract rule reads every operation in every surface document.

**Preconditions**:
- U1's `contract/` changes are in the working tree

**Steps**:
1. Run `pnpm run check:contract`
2. Read `x-soorma-since` on each operation

**Expected outcome**: Every operation carries `x-soorma-since`; each value is in the accepted set; M1's operations say `0.1.0`.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-07; BR-WC2-02)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-009 — The OpenAPI diff reports U1's change as additions, and passes when the changelog records them

**Context**: The automated diff owed since `contract-v0.1.0` guards every later contract change. U1's own change is all additions. Covers M2-FR-01 (NFR-WC2-01 to 03).

**Scenario**: The diff compares the working tree's documents with the baseline tag.

**Preconditions**:
- The tag `contract-v0.1.0+core.2` is reachable
- `CHANGELOG.md` has a `- diff` line for each difference

**Steps**:
1. Run `pnpm run check:contract`
2. Read the diff's report

**Expected outcome**: The new `plane-gateway.openapi.yaml`, the new components and codes are reported as compatible additions; each matches its changelog line; the check passes.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-01 to 03)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-010 — An unrecorded or misclassified difference fails the diff

**Context**: A contract change that the changelog does not record, or records under the wrong class, must never pass silently. Covers M2-FR-01 (NFR-WC2-03).

**Scenario**: A test removes one `- diff` line, then changes another's class to `breaking`.

**Preconditions**:
- As TC-WC-009

**Steps**:
1. Run the diff with one difference's line removed
2. Run it with a compatible difference recorded as breaking

**Expected outcome**: Both runs fail, each naming the document and pointer.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-03)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-011 — An unclassified difference fails until the changelog classifies it

**Context**: The diff's rule set is minimal and fails closed: a difference it cannot classify must stop the build. Covers M2-FR-01 (NFR-WC2-02).

**Scenario**: A test pair of documents differs in a way outside the diff's rules (for example a `$ref` target rewritten).

**Preconditions**:
- A fixture document pair in `contract/test/`

**Steps**:
1. Run the diff over the pair with no changelog line
2. Add a line classifying it and run again

**Expected outcome**: The first run fails with the difference reported as unclassified; the second passes.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-02)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-012 — A missing baseline tag fails the diff, never skips it

**Context**: A shallow clone without tags must not turn the compatibility guard off. Covers M2-FR-01 (NFR-WC2-04).

**Scenario**: The diff runs where no `contract-v*` tag is reachable.

**Preconditions**:
- A clone or test setup with no reachable `contract-v*` tag

**Steps**:
1. Run the diff

**Expected outcome**: The check fails, stating that no baseline was found.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-04)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-013 — An edit to a released version's fixture fails

**Context**: Released fixtures are the evidence that earlier clients still work; they are frozen. Covers M2-FR-01 (NFR-WC2-05).

**Scenario**: A test edits a file under `fixtures/0.1.0/`.

**Preconditions**:
- `fixtures/0.1.0/` as at the baseline

**Steps**:
1. Change one byte in a `fixtures/0.1.0/` sample
2. Run `pnpm run check:contract`

**Expected outcome**: The check fails, naming the edited fixture.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-05)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-014 — A surface document naming both credential schemes fails

**Context**: One face per document: S5's document names only the agent credential, S2's only the environment credential. Covers M2-FR-01 (NFR-WC2-09; I6).

**Scenario**: A test document names both `agentCredential` and `environmentCredential`.

**Preconditions**:
- A fixture document in `contract/test/`

**Steps**:
1. Run the contract rule over it

**Expected outcome**: The rule fails, naming the document.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01 (NFR-WC2-09; I6)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-015 — A well-formed domain name is accepted, and its longest family member is a valid permission

**Context**: A domain name forms the permission `memory:approve:{name}` and `eval:reference:{name}`; both must always be valid. Covers M2-FR-01 (BR-WC2-27; NFR-WC2-11).

**Scenario**: Fixtures are validated against `DomainName` and `PermissionIdentifier`.

**Preconditions**:
- U1's definitions in `components.openapi.yaml`

**Steps**:
1. Validate `tax`, `legal` and a 64-character name against `DomainName`
2. Validate `eval:reference:` followed by the 64-character name against `PermissionIdentifier`

**Expected outcome**: All are valid.

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01 (BR-WC2-27; NFR-WC2-11)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-016 — A malformed domain name is rejected

**Context**: Mixed case, a leading digit or an over-long name would make an invalid or confusable permission. Covers M2-FR-01 (BR-WC2-27; NFR-WC2-12).

**Scenario**: Fixtures are validated against `DomainName`.

**Preconditions**:
- As TC-WC-015

**Steps**:
1. Validate `Tax`, `1tax`, the empty string and a 65-character name

**Expected outcome**: Each is invalid.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (BR-WC2-27; NFR-WC2-12)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-017 — Each new error code has a Problem fixture, and an unknown code is still accepted

**Context**: The code set is open; consumers must tolerate codes they do not know. Covers M2-FR-01 (NFR-WC2-14; BR-WC2-16).

**Scenario**: The fixture check validates `fixtures/0.2.0/problem/`.

**Preconditions**:
- U1's fixtures

**Steps**:
1. Run `pnpm run check:contract`

**Expected outcome**: Problem fixtures for `citation_refused`, `record_rule_violated`, `condition_not_met`, `name_taken` and `not_settled`, and one with an unknown code, are all accepted by the `Problem` schema.

**Scope**: happy-path · **Priority**: Medium

**Source**: wire-contract / M2-FR-01 (NFR-WC2-14; BR-WC2-16)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-018 — The conventions place the five codes in check-order step 11, after authority

**Context**: No new code may tell an unauthorized caller whether a span, domain or record exists. Face units prove it at runtime. Covers M2-FR-01 (BR-WC2-17).

**Scenario**: A reviewer reads `errors.md`'s check order.

**Preconditions**:
- U1's changes merged

**Steps**:
1. Open `conventions/errors.md`, *Check order*
2. Read steps 9, 10 and 11

**Expected outcome**: Step 10 is the envelope size, after authority; step 11 lists, in order, `record_rule_violated`, `citation_refused`, `condition_not_met`, `name_taken`, then the act (`not_settled`, `unavailable`).

**Scope**: happy-path · **Priority**: High

**Source**: wire-contract / M2-FR-01 (BR-WC2-17)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-019 — A cursor outside its bound or alphabet is rejected

**Context**: Every request string is bounded; a cursor is base64url of at most 512 characters. Covers M2-FR-01 (NFR-WC2-12).

**Scenario**: Fixtures are validated against the `cursor` parameter.

**Preconditions**:
- U1's `Page` definitions

**Steps**:
1. Validate a 512-character base64url cursor
2. Validate a 513-character one, one with `+`, and one with `=` padding

**Expected outcome**: The first is valid; the others are invalid.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01 (NFR-WC2-12)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-020 — A malformed trace or span identifier is rejected

**Context**: Trace and span identifiers follow the W3C and OTLP JSON forms. The all-zero rule is checked in code by the face units. Covers M2-FR-01 (BR-WC2-29; NFR-WC2-12).

**Scenario**: Fixtures are validated against `TraceIdentifier` and `SpanIdentifier`.

**Preconditions**:
- U1's definitions

**Steps**:
1. Validate a 32-character lowercase hex trace identifier and a 16-character span identifier
2. Validate uppercase hex, a 31-character trace identifier and a 17-character span identifier

**Expected outcome**: The first two are valid; the others are invalid.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01 (BR-WC2-29; NFR-WC2-12)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-021 — A span reference carrying an environment is rejected

**Context**: A caller can never name another environment in a citation: the request form has no environment member. Covers M2-FR-01 (BR-WC2-30).

**Scenario**: Fixtures are validated against `SpanReferenceInput`.

**Preconditions**:
- U1's definitions

**Steps**:
1. Validate `{ trace, span }`
2. Validate `{ environment, trace, span }`

**Expected outcome**: The first is valid; the second is invalid for its unknown member, so a request carrying it is refused as `unknown_field`.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (BR-WC2-30)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-022 — An S5 envelope-bearing body without a draft, or a span submission without its version header, fails the contract rule

**Context**: Every S5 envelope-bearing request carries its draft as the body's `draft` member; span submission instead declares its span contract version in a header. Covers M2-FR-01 (NFR-WC2-10).

**Scenario**: The contract rule reads S5's operations as each data-face unit adds them.

**Preconditions**:
- From U4 on: S5 operations in `plane-gateway.openapi.yaml`

**Steps**:
1. Run the rule over an S5 operation whose request body does not require `draft`
2. Run it over a span submission operation without the required `Soorma-Span-Contract-Version` header

**Expected outcome**: Both fail, naming the operation.

**Scope**: negative · **Priority**: Medium

**Source**: wire-contract / M2-FR-01 (NFR-WC2-10)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---

### TC-WC-023 — An operation without `x-soorma-since` fails the contract rule

**Context**: Without the marker, the version gate could not refuse an older client. Covers M2-FR-01 (NFR-WC2-07).

**Scenario**: A test document has an operation with no `x-soorma-since`, and another with `0.3.0`.

**Preconditions**:
- A fixture document in `contract/test/`

**Steps**:
1. Run the contract rule over it

**Expected outcome**: The rule fails for both operations: one missing, one not an accepted version.

**Scope**: negative · **Priority**: High

**Source**: wire-contract / M2-FR-01 (NFR-WC2-07)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`  
**Technical references**: `construction/wire-contract/functional-design/business-rules.md`; `construction/wire-contract/nfr-requirements/nfr-requirements.md`

---
