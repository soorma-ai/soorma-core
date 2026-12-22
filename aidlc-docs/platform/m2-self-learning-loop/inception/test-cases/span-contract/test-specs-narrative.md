# Test Specifications (Narrative): span-contract

**Unit**: `span-contract` (U2, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: SC = span-contract  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Revised**: 2026-12-21, run 2 (re-opened by PRD re-intake run 2 at OBS @ `prd-observability-v1.1`; RV48, RV52), scoped to what the re-run `requirements.md` (M2-FR-02) changes (prd-intake.md Step 9.6). TC-SC-001 to 007 re-checked and unchanged; TC-SC-008 to 014 added, each marked *(run 2)*. Cases are still derived from the two artifacts above only (qa-test-cases 1.4); each run-2 case's technical references also point at the OBS v1.1 lines requirements.md cites and at the stories that state the same behaviour, as cross-references, not sources. No bound value is stated: each case reads the values span contract v1 publishes  
**Enriched**: construction pass, 2026-12-22 (RV64), from `construction/span-contract/functional-design/` and `construction/span-contract/nfr-requirements/` only (NFR Design and Infrastructure Design skipped, SC-Q10 A). TC-SC-001 to 014 refined in place; TC-SC-015 to 030 added. Values now come from `nfr-requirements.md` §3, as `bounds.json` will publish them. Test cases owed by U4 (`trace-data`) or by soorma-sdk are named as theirs, not written here. The change log is a session artifact (git-ignored); its outcome is recorded in `audit.md`  
**Cases**: 30 (17 happy path, 13 negative) *(construction pass; run 2 had 14: 10 happy path, 4 negative)*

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
| **Tax**, **Legal** | Knowledge domains |
| **raw call** | A request made without the SDK, conforming to the wire contract (M2-FR-39) |

Values not fixed at Inception (bounds, windows, error codes) are named, not numbered. Each
unit's construction pass fixes them.

**Construction pass (U2)**. U2 has no deployable: its cases run against the `contract/` package in
the working tree, not the local stack.

| Name | Meaning |
|---|---|
| **v1** | `contract/span-contract/v1/`: `span-contract.md`, `span-item.schema.json`, `structure.json`, `bounds.json`, `fixtures/valid/`, `fixtures/invalid/`, `fixtures/sampling/vectors.json`, `fixtures/submission-order/` |
| **the fixture test** | Every file in `fixtures/valid/` validates against `span-item.schema.json` and then passes the budget judge; every file in `fixtures/invalid/{reason}--{what}.json` fails, for the reason its file name states (BR-SC-29) |
| **the budget judge** | U2's check (`contract/scripts/checks/span-contract.ts`): after Ajv, the UTF-8 length of `JSON.stringify` of each content key's value on a span's attributes, against Bc (NFR-SC-13; `nfr-requirements.md` §4) |
| **`check:contract`** | `pnpm run check:contract` in `contract/`: U1's checks, the fixture test, U2's protection, publication and floor checks |
| **the nine content keys** | `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`, `gen_ai.tool.definitions`, `gen_ai.retrieval.documents`, `gen_ai.memory.records`, `gen_ai.system_instructions`, `gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.prompt.variables` (NFR-SC-08) |
| **S**, **Bc** | The top-level string bound (1024) and the content budget (98,304 bytes), `nfr-requirements.md` §3 |

`{nn}` in a valid fixture's name is assigned at Code Generation (SC-FD-A3 A).

---

### TC-SC-001 — Span contract v1 declares its version and validates a well-formed item

**Context**: Ingest validates every item against span contract v1, so the contract must accept a well-formed item. Covers M2-FR-02. *(construction pass)* The version is an integer, declared per submission in `Soorma-Span-Contract-Version`, distinct from the envelope and client contract versions (BR-SC-23). The contract names OTLP 1.12.0; members it does not define are ignored, never judged (SC-FD-A2 B; NFR-SC-18), stated in §Departures.

**Scenario**: A reviewer validates a conformance fixture against span contract v1.

**Preconditions**:
- U2's `contract/` changes are merged

**Steps**:
1. Open span contract v1 and read its declared version
2. Validate the well-formed conformance fixture
3. *(construction pass)* Read `span-contract.md` §Version: the header that declares the version, and that the version is distinct from the envelope and client contract versions
4. *(construction pass)* Read the OTLP version `span-contract.md` names, and §Departures' statement that unknown members are ignored

**Expected outcome**: The contract declares `spanContractVersion: 1`, and the well-formed fixture validates. *(construction pass)* §Version names `Soorma-Span-Contract-Version` and states 1 as the first version; the contract names OTLP 1.12.0 and states that a member it does not define is ignored (U4 drops it before recording).

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-01, 23; NFR-SC-18)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-01, 19 *Unknown members*, 23); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-18)

---

### TC-SC-002 — Span contract v1 defines the decision, human override and human feedback span events

**Context**: The loop starts from a captured run that can record a human override or feedback, so these events must be defined. Covers M2-FR-02. *(construction pass)* The events are `soorma.decision`, `soorma.human_override` and `soorma.human_feedback`, on the agent-invocation span; their name and time are structure, their attributes content (BR-SC-07). Parenting on the received context is an emitter obligation ingest cannot verify, shown by valid fixtures (BR-SC-15).

**Scenario**: A reviewer reads the span events the contract defines.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1
2. Find the span event definitions
3. *(construction pass)* Validate the valid fixture carrying each of the three events on an agent-invocation span
4. *(construction pass)* Validate the parenting fixtures: a forwarded hop (receive and send spans children of the received context, with a link to the active span) and a batch (links only)

**Expected outcome**: The decision, human override and human feedback span events are defined, with which operations produce a span and how a span parents on the received context. *(construction pass)* §Events names the three events with the `soorma.` prefix and states that contract-named events take a span's places first, those beyond its events bound going on continuation spans (TC-SC-011); §Parenting states the departure from ambient parenting and its reason. Each fixture in steps 3 and 4 validates.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-07, 15)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-07, 15); `construction/span-contract/functional-design/business-logic-model.md` §4

---

### TC-SC-003 — Span contract v1 names the OpenTelemetry conventions version it pins

**Context**: A pinned conventions version keeps M1's names stable unless a rename is listed as breaking. Covers M2-FR-02. *(construction pass)* Two pins, each moved on its own: GenAI roles at semantic-conventions-genai `v0.1.0` (Development stability), messaging and `error.type` at semantic-conventions `v1.46.0` (NFR-SC-15). Code Generation re-reads both; a newer release is raised as a question.

**Scenario**: A reviewer reads the conventions version.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1
2. Read the pinned OpenTelemetry GenAI and messaging conventions version
3. *(construction pass)* Read `span-contract.md` §Conventions pin and §Changelog
4. *(construction pass)* Check that the fixtures use the attribute keys at the pins, the nine content keys among them

**Expected outcome**: A specific conventions version is named, and any rename from M1's names is listed as breaking. *(construction pass)* §Conventions pin names semantic-conventions-genai `v0.1.0` (tag commit `d0e74ba6c48bcc4ded473b1828a8212f06b23753`) and semantic-conventions `v1.46.0` (commit `e89c49e8010fc5e370b25dbd0b0e038b0bab21e2`), and records the GenAI conventions' stability. §Changelog lists as breaking `messaging.system` → `messaging.system.name` against M1's shape, and names v0.1.0's differences from v1.41.0: `gen_ai.usage.cache_creation.input_tokens` → `gen_ai.usage.cache_write.input_tokens`; provider value `mistral_ai` → `mistral`; `gen_ai.agent.id`, `gen_ai.provider.name` and the cache token counts removed from the internal agent-invocation span (NFR-SC-16). Every fixture key is the key at its pin.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-05, 27; NFR-SC-15, 16)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-05, 27); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-15, 16; §5, the GenAI pin's known upcoming move)

---

### TC-SC-004 — Span contract v1 states its transition window

**Context**: Ingest accepts the current and the previous span contract version through a published transition window. Covers M2-FR-02. *(construction pass)* The window is one policy with the client contract's (`contract/conventions/versioning.md`); its length is published with v2 (NFR-SC-17).

**Scenario**: A reviewer reads the compatibility statement.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Open span contract v1's compatibility section
2. *(construction pass)* Read `span-contract.md` §Version and window

**Expected outcome**: The contract states that the current and the previous version are accepted through a published transition window, whose length is named by reference to NFR Requirements. *(construction pass)* §Version states the window as the client contract's policy, the accepted set at v1 as `{1}`, and carries the named field "window length: set with v2".

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-24; NFR-SC-17)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-24); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-17)

---

### TC-SC-005 — An item setting a reserved-namespace attribute is invalid

**Context**: Platform-stamped identifiers live in a reserved namespace. An item that sets one would forge them. Covers M2-FR-02. *(construction pass)* An attribute key starting `soorma.` on a span, an event or a link rejects its item; on a resource or scope it rejects every item under it (BR-SC-10, 11). An event name starting `soorma.` other than the three contract-named events is malformed (BR-SC-08).

**Scenario**: A reviewer validates a conformance fixture that sets an attribute in the reserved namespace.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate the fixture that sets a reserved-namespace attribute
2. *(construction pass)* Validate the invalid fixtures `reserved-attribute` on a span, an event and a link
3. *(construction pass)* Validate `reserved-attribute--resource` and `reserved-attribute--scope`, each with two spans under the resource or scope
4. *(construction pass)* Validate the invalid fixture `reserved-event-name` (a `soorma.` event name not among the three)

**Expected outcome**: Validation fails, and the reason names the reserved attribute. *(construction pass)* Each fixture fails for the reason its file name states. In step 3, both spans under the resource or scope are rejected, each with its own pointer.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-08, 10, 11)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-08, 10, 11); `construction/span-contract/functional-design/business-logic-model.md` §1, steps 5 and 7

---

### TC-SC-006 — An item missing a required field is invalid

**Context**: Missing required data must fail validation with a reason, so ingest can reject that item alone. Covers M2-FR-02. *(construction pass)* A span requires its identifiers, `name`, `kind`, `startTimeUnixNano` and `endTimeUnixNano`; an event its `name` and `timeUnixNano`; a link its `traceId` and `spanId` (BR-SC-01; SC-FD-A14 A). A name sent as `""`, or a time sent as `0` or `"0"`, counts as absent (SC-FD-A15 B), so the outcome does not depend on the sender's serializer.

**Scenario**: A reviewer validates a conformance fixture with a required field removed.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate the fixture with its span identifier removed
2. *(construction pass)* Validate the invalid `missing-member` fixtures, one per required member absent, including `missing-member--event-name.json`, `missing-member--event-time.json`, `missing-member--link-trace-id.json` and `missing-member--link-span-id.json`, and `missing-member--kind-unspecified.json` (an absent `kind`)
3. *(construction pass)* Validate the fixtures with a member present at its default, each time in both forms: `missing-member--span-name-empty.json`, `missing-member--event-name-empty.json`, `missing-member--span-start-time-zero-number.json`, `missing-member--span-start-time-zero-string.json`, `missing-member--span-end-time-zero-number.json`, `missing-member--span-end-time-zero-string.json`, `missing-member--event-time-zero-number.json`, `missing-member--event-time-zero-string.json`
4. *(construction pass)* Validate the present-default identifier fixtures `missing-member--span-id-empty.json`, `missing-member--trace-id-empty.json`, `missing-member--link-span-id-empty.json` and `missing-member--link-trace-id-empty.json`, if Code Generation builds them under these names; otherwise see TC-SC-023 (an identifier sent as `""` is `identifier-malformed`, SC-FD-A16 A)

**Expected outcome**: Validation fails, and the reason names the missing field. *(construction pass)* Each fixture in steps 1 to 3 fails with `missing-member`. An identifier sent as `""` fails as `identifier-malformed`, never `missing-member` (TC-SC-023).

**Scope**: negative · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-01; SC-FD-A14 A, A15 B, A16 A)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-01, 03); `construction/span-contract/functional-design/business-logic-model.md` §1, step 1

---

### TC-SC-007 — A fixture declaring an unknown span contract version is outside the contract

**Context**: Only the current and previous versions are accepted. An unknown version is outside the contract. Covers M2-FR-02. *(construction pass)* The version is declared per submission in the `Soorma-Span-Contract-Version` header, not inside the OTLP body, so no body fixture declares it (BR-SC-23). A version outside the window refuses the whole submission with U1's `unsupported_contract_version` and `supportedSpanContractVersions` (BR-SC-24). U2 states the rule; the refusal is U4's (TC-TD-008).

**Scenario**: A reviewer validates a fixture declaring a span contract version the contract does not define.

**Preconditions**:
- U2's changes are merged

**Steps**:
1. Validate a fixture declaring `spanContractVersion: 9`
2. *(construction pass, replacing step 1's method)* Read `span-contract.md` §Version and window for what happens to a submission declaring version `9`
3. *(construction pass)* Confirm that U4's TC-TD-008 makes the runtime refusal

**Expected outcome**: Validation fails for the declared version. *(construction pass)* §Version states that a declared version outside `{1}` refuses the whole submission with `unsupported_contract_version`, `supportedSpanContractVersions` listing `1`, and that nothing in it is judged per item. U4's TC-TD-008 proves the refusal at ingest.

**Scope**: negative · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-23, 24)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-23, 24); `construction/span-contract/functional-design/business-logic-model.md` §2; `inception/test-cases/trace-data/` (TC-TD-008, U4's)

---

### TC-SC-008 — Span contract v1 states and publishes its item, member and body bounds *(run 2)*

**Context**: Ingest enforces bounds that a client, with or without the SDK, can read before it submits. The contract states an item bound (items per submission, counted in submission order), a member bound on every member it defines (each value on its own, and each repeated member's count) and a body bound, and publishes their values with the span contract version; a submission is judged under the bounds of the version it declares. Covers M2-FR-02 (publishing the bounds is the server's part of OBS FR-024, M2-FR-17). *(construction pass)* The values are published in `bounds.json` and the §Bounds table, and a publication check holds them equal to the schema (NFR-SC-11). An item beyond the item bound carries the wire value `beyond_bound` (SC-FD-A20 A).

**Scenario**: A reviewer reads span contract v1's bounds as published under the contract tag.

**Preconditions**:
- U2's `contract/` changes are merged and published under the contract tag

**Steps**:
1. Open span contract v1 as published and find its bounds
2. Read the item bound and the body bound, each with its behaviour
3. For every member the contract defines for an item, find its member bound: each value's size bound, and each repeated member's count bound (every attribute collection the contract defines, on the item, on each of its events and links, and on the groups it is submitted in; the item's events; the item's links)
4. Where the encoding bounds its resource or scope groups, read those bounds
5. Read which span contract version the bounds belong to
6. *(construction pass)* Compare `bounds.json` with the §Bounds table and with `nfr-requirements.md` §3, row by row
7. *(construction pass)* Read §Bounds' measure (RFC 8785 bytes with worst-case content; the body bound a raw byte count) and its list of bounds below an OpenTelemetry SDK default
8. *(construction pass)* Read §Bounds' statement of submission order and run `check:contract`, which verifies each `fixtures/submission-order/` list by a depth-first walk

**Expected outcome**: The item bound, the body bound and a member bound on every defined member are each stated with their behaviour and a value, published with span contract version 1. No defined member lacks a bound. Any group bound admits any submission within the item bound. This spec states no value: the values checked are the ones published. *(construction pass)* The published values are `nfr-requirements.md` §3's: item bound 512, body bound 16,777,216 bytes, group arrays 8,388,608 (the body bound ÷ 2), and each member bound there. `bounds.json`, the table and every schema `maxLength` and `maxItems` agree (the publication check passes). §Bounds states the measure (NFR-SC-01), lists each bound below an SDK default with its default (NFR-SC-10), states the wire value `beyond_bound`, and states that an item over a member bound is rejected per item. The order check passes. U4 applies the item bound to the order fixtures (TC-TD-013) and the body bound at ingest (TC-TD-014).

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-16, 18, 32, 35; NFR-SC-01 to 05, 10, 11)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:961-973, 981 (§7b *Submission Bounds*); story cross-reference US-28 (not a source); the values are set at U2's NFR Requirements; *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-16, 18, 32, 35); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-01 to 05, 10, 11; §3); `inception/test-cases/trace-data/` (TC-TD-013, 014, U4's)

---

### TC-SC-009 — The floor: a maximum-size well-formed item fits within the body bound *(run 2)*

**Context**: Every well-formed item must be submittable alone, so no split loses one. The body bound admits any single maximum-size well-formed item: an item at every member bound, counting only the members the contract defines. Covers M2-FR-02; M2-NFR-09 (the floor). *(construction pass)* A fail-closed floor check in `check:contract` computes the maximum-size item from the schema's own `maxLength` and `maxItems`, counting Bc once per content key in place of the content ceilings (NFR-SC-12).

**Scenario**: A reviewer builds, from the published bounds, a maximum-size well-formed item of each kind the contract defines, and checks each against the body bound.

**Preconditions**:
- As TC-SC-008, with the published values read there

**Steps**:
1. For each kind the contract defines, build a fixture item at every member bound: every defined value at its size bound, and every repeated member holding as many as its count bound allows. Include no member the contract does not define
2. Wrap each fixture alone in its resource and scope groups, their defined members also at their bounds
3. Validate each fixture against span contract v1
4. Measure each fixture's body size against the published body bound
5. *(construction pass)* Run `check:contract` and read the floor check's result: the computed maximum-size item and the assertions it makes

**Expected outcome**: Each fixture validates as well-formed, and each body is within the body bound. *(construction pass)* The floor check passes on the shipped values: the maximum-size item (nine content keys at Bc, the other span attributes and every other member at their bounds) is 16,273,706 bytes, within 16,777,216, headroom 503,510 bytes; each group `maxItems` is at least the body bound ÷ 2; the content ceilings never bind before the budget (NFR-SC-09, 12). U4 proves the floor at ingest (TC-TD-017).

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-35; NFR-SC-04, 09, 12)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:984-990 (*the floor*), 2083 (glossary, *Body bound*); story cross-reference US-28 (not a source); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-35); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-09, 12; the figures are the generator's, built literally); `inception/test-cases/trace-data/` (TC-TD-017, U4's)

---

### TC-SC-010 — Each bound admits one of each member a kind requires or names *(run 2)*

**Context**: Without this, a kind could have no well-formed item at all, and the floor would hold for it only vacuously. Each bound admits one of each member a kind requires or names. Covers M2-FR-02. *(construction pass)* The span name bound is S + 64 (1088): an operation, a space and a value; a continuation's is that plus 9 (1097) (NFR-SC-06; SC-FD-A21 A).

**Scenario**: A reviewer validates, for each kind, a fixture carrying one of each member the contract requires or names for it.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. For each kind the contract defines, build a fixture carrying one of each member the contract requires or names for that kind, each at its well-formed size
2. Validate each fixture against span contract v1
3. *(construction pass)* Read the floor check's one-of-each assertions in `check:contract`

**Expected outcome**: Each fixture validates: no required or named member is beyond its bound, and each repeated member's count bound admits one of each member the contract requires or names there. *(construction pass)* The floor check passes its one-of-each assertions: the span name bound is at least the longest recognised operation at the pin + 1 + S; the continuation name bound equals the span name bound + 9; span attributes admit the most a kind names plus the nine content keys; events admit at least 3; the key bound admits the longest named key; the event name bound admits the longest named event.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-35; NFR-SC-06, 12)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:991-1000 (Q13 A); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-33, 35); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-06, 12)

---

### TC-SC-011 — A continuation span is a well-formed v1 item *(run 2)*

**Context**: Contract-named events and links beyond a span's count bound are carried on continuation spans, so no decision, override, feedback or link is lost at a bound. A continuation is an Internal child of the span it continues, named *continue* then that span's name, carrying in order the contract-named events or links beyond its bound, with the continued span's start, end and status and no member the contract does not require of it; it is part of v1. Covers M2-FR-02. *(construction pass)* An item is a continuation when its kind is INTERNAL and its name begins `continue ` followed by at least one character; that prefix on an INTERNAL span is reserved to continuations (SC-FD-A19 A). Its name bound is the span name bound + 9 (SC-FD-A21 A). The cross-item points (the parent exists, the same start, end and status, the order) are advisory.

**Scenario**: A reviewer validates two pairs of fixtures: an agent-invocation span with its contract-named events beyond its events count bound carried on a continuation, and a span with its links beyond its links count bound carried on a continuation.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Build an agent-invocation span holding decision and human-feedback events up to its events count bound
2. Build its continuation: an Internal child of that span, named *continue* then the span's name, carrying in order the contract-named events beyond the bound, with the continued span's start, end and status, and no member the contract does not require of it
3. Validate both against span contract v1
4. Repeat steps 1 to 3 for a span whose links exceed its links count bound
5. *(construction pass)* In each pair, give the continued span a name at the span name bound (1088), so the continuation's name is at its own bound (1097)
6. *(construction pass)* Read `span-contract.md` §Continuation and §Reserved names

**Expected outcome**: In each pair, the continued span and its continuation validate as v1 items. *(construction pass)* Both continuations validate with their names at 1097 code points. §Continuation states the recognition rule, the per-item judgements and the advisory cross-item points; §Reserved names reserves `continue ` on an INTERNAL span. U4 records continuations as ordinary child items (TC-TD-016). The invalid cases are TC-SC-026.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-02, 33; SC-FD-A19 A, A21 A)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:803 (§7a §1), 957-959 (part of v1); how a continuation is recognised is U2's Functional Design (SC-FD-A19); story cross-reference US-06 (not a source); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-33); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-06); `inception/test-cases/trace-data/` (TC-TD-016, U4's)

---

### TC-SC-012 — An item with a member beyond its bound is invalid *(run 2)*

**Context**: A member beyond its bound makes the item malformed, so ingest rejects that item alone. Every defined member carries a bound: each value on its own, and each repeated member's count. Covers M2-FR-02. *(construction pass)* The fixture reason is `member-over-bound` (renamed from `over-bound`, SC-FD-A20 A), so it is not misread as *beyond bound*. The content budget and depth are TC-SC-028.

**Scenario**: A reviewer validates fixtures with one value, or one repeated member's count, just beyond its bound.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Take TC-SC-001's well-formed fixture; set one defined value just beyond its size bound; validate
2. Take it again; make one repeated member hold one more than its count bound; validate
3. Take TC-SC-009's maximum-size fixture; set one value just beyond its bound; validate
4. *(construction pass)* Validate the invalid `member-over-bound--*` fixtures: a span name at 1089 code points on a span that is not a continuation; a span with 129 attributes; a top-level string value of S + 1 (1025) characters; and, for the inner string bound, a string of 65 characters inside an `arrayValue`

**Expected outcome**: Each validation fails as malformed, and the reason names the member beyond its bound. *(construction pass)* Each fails with `member-over-bound`, while the same item at the bound validates (TC-SC-009). U4 rejects such an item alone at ingest (TC-TD-005).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-17, 33; NFR-SC-05)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:972 (*Member bounds*); story cross-reference US-06 (not a source); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-17, 33); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-05; §3); `inception/test-cases/trace-data/` (TC-TD-005, U4's)

---

### TC-SC-013 — Span contract v1 states how its bounds may change *(run 2)*

**Context**: An SDK splitting under an old value must stay within a new one. Raising a published bound's value is compatible while the floor holds; lowering one is breaking, a new span contract version; changing what a continuation carries is breaking. Covers M2-FR-02; M2-NFR-09. *(construction pass)* §Compatibility carries nine rows (OBS §7b's seven plus raising and lowering a bound). Within 16 MiB, Bc can rise to 154,249 with nine keys; beyond, the body bound rises with it (NFR-SC-19). The floor check runs on every change.

**Scenario**: A reviewer reads the span contract's compatibility statement for its bounds and continuation spans.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Open span contract v1's compatibility section
2. Read what it says of raising and of lowering a published bound's value
3. Read what it says of changing what a continuation span carries
4. *(construction pass)* Count §Compatibility's change rows and read §Bounds' evolution statement for Bc and the depth

**Expected outcome**: Raising a bound's value is stated compatible only while the floor holds; lowering one is stated breaking, a new span contract version; changing what a continuation span carries is stated breaking. *(construction pass)* §Compatibility has nine rows. Raising Bc, the depth or any bound is stated compatible while the floor holds, and raising the body bound comes with group bounds still at least half of it; content shortened before a raise stays shortened. Whether U4 counts content arriving at its bound is named as U4's seam.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-28, 30; NFR-SC-19)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:954-955, 957-959 (*Compatibility Policy*); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-28, 30); `construction/span-contract/functional-design/business-logic-model.md` §5; `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-19)

---

### TC-SC-014 — Span contract v1 states what the SDK owes the bounds *(run 2)*

**Context**: `soorma-sdk` builds its export under the bounds; the contract states its duty, so a conforming SDK never meets enforcement. Covers M2-FR-02 (the SDK's part of OBS FR-024, M2-FR-17). *(construction pass)* §Obligations states a conforming SDK's duties; U2 decides nothing for soorma-sdk. Its splitter, truncation and content shaping are soorma-sdk's seams, and their tests are soorma-sdk's (NFR-SC-10, 14).

**Scenario**: A reviewer reads the contract's statement for `soorma-sdk` on the bounds.

**Preconditions**:
- As TC-SC-008

**Steps**:
1. Open span contract v1's statement of what the SDK owes the bounds
2. *(construction pass)* Read §Obligations on span limits and on content
3. *(construction pass)* Read §Obligations on content shaping

**Expected outcome**: It states that the SDK brings a content value within its bound before submitting; leaves out tenant attributes and unnamed events beyond a count, never a structure member or a contract-named event; puts contract-named events and links beyond a bound on continuation spans; and splits each export under the item and body bounds. *(construction pass)* It also states that:
- a conforming SDK's span limits equal the contract's bounds (NFR-SC-10);
- the SDK sends no member the contract does not define, and never retries an over-size body as it was;
- each content key is recorded in the structured form the GenAI pin requires and brought within Bc and depth 8, keeping the item, by truncating contents while keeping the JSON structure, filtering output messages or leaving out optional properties (NFR-SC-14);
- content shaping: a content key is set only to the container its schema names, never to a top-level primitive, the other container or an empty value; tool strings are deserialized, and where that fails the attribute is left out or the string wrapped in a `kvlistValue`; with nothing to record the attribute is left out (SC-NFR-Q13 D, SC-NFR-Q14 B);
- the splitter, truncation and content shaping are soorma-sdk's seams.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 *(construction pass: BR-SC-34; NFR-SC-10, 14)*  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U2); `inception/requirements/requirements.md` §3, M2-FR-02 *(run 2)*; OBS @ `prd-observability-v1.1`, `aiprd-docs/observability/requirements/prd.md`:972, 498 (FR-024); *(construction pass)* `construction/span-contract/functional-design/business-rules.md` (BR-SC-34); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-10, 14)

---

### TC-SC-015 — Each recognised kind, each platform-call name and an unrecognised span are well-formed v1 items *(construction pass)*

**Context**: Ingest recognises a kind by the conventions' operation attribute, by role, at the pin; any other well-formed item is unrecognised and recorded as asserted. A recognised kind's required attributes must be present. Covers M2-FR-02 (BR-SC-02, 04).

**Scenario**: A reviewer validates one valid fixture per recognised kind, per platform-call name, and for an unrecognised span.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Validate one valid fixture per recognised kind: agent invocation, model call, tool call, publish, delivery processing, platform call and continuation, each with the attributes its kind requires
2. Validate one valid fixture per platform-call name on v1's list: `subscribe`, `subscribe {destination}`, `acquire credential`, `renew credential`, and an operation's `operationId`
3. Validate a valid fixture of an unrecognised kind, and one of a CLIENT span whose name is not on v1's list
4. Read `span-contract.md` §Kinds and §Platform calls

**Expected outcome**: Every fixture validates. §Kinds states each kind's span kind, name by role, how it is recognised and what it requires; §Platform calls states v1's list and that a CLIENT name not on it is recorded as asserted. The missing-attribute cases are TC-SC-022.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-02, 04)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-02, 04, 05); `construction/span-contract/functional-design/business-logic-model.md` §1, step 8

---

### TC-SC-016 — The OTLP encodings are accepted in both forms, up to their limits *(construction pass)*

**Context**: OTLP JSON sends 64-bit integers as decimal strings and also accepts numbers; v1 accepts both forms within each type's exact range, so a conforming exporter's output always validates. An `AnyValue` outside the content keys is depth 1, and an empty one stays accepted. Covers M2-FR-02 (BR-SC-19; NFR-SC-07). These fixtures are the Functional Design's named verification targets for the encodings.

**Scenario**: A reviewer validates the valid encoding fixtures.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Validate fixtures with both timestamp forms, and a negative `intValue` in both forms
2. Validate the string limits: `{nn}-fixed64-string-limits.json` (timestamps `"1"` and `"18446744073709551615"`) and `{nn}-int64-string-limits.json` (`intValue` `"9223372036854775807"` and `"-9223372036854775808"`)
3. Validate the number limits: `{nn}-fixed64-number-limits.json` (timestamps `1` and `18446744073709549568`) and `{nn}-int64-number-limits.json` (`intValue` `9223372036854774784` and `-9223372036854775808`)
4. Validate `{nn}-timestamp-number-above-2-53.json` (a `startTimeUnixNano` of `1798000000000000001`)
5. Validate the 32-bit limits in both forms: `{nn}-fixed32-limits.json` (`flags`), `{nn}-uint32-limits.json` (`droppedAttributesCount` across a span, an event, a link, the scope and the resource) and `{nn}-int32-limits.json` (`stringValueStrindex`)
6. Validate `{nn}-status-code-error.json` (`status.code` 2)
7. Validate a fixture whose span attribute (outside the content keys) is an empty `AnyValue`, and one whose attribute is an `arrayValue` of primitives
8. Read `span-contract.md` §Encodings and §Departures

**Expected outcome**: Every fixture validates. §Encodings states each form and range; §Departures states the plain-digits rule and the closed `kind` and `status.code` ranges with their reasons, and the known effect that a number above 2^53 is recorded at double precision. `stringValueStrindex` is accepted and dropped by U4 with a warning (SC-FD-A9 A; U4's tests). The out-of-range cases are TC-SC-024.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 (BR-SC-19; NFR-SC-07)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-19; SC-FD-A5 A, A6 C, A7 A, A8 A, A9 A, A13 A); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-07)

---

### TC-SC-017 — Attribute keys the contract does not judge are accepted *(construction pass)*

**Context**: An empty attribute key is dropped by U4, not judged; a key the contract does not name may repeat; a capped key may be absent. None of these rejects an item. Covers M2-FR-02 (BR-SC-11a, 11b).

**Scenario**: A reviewer validates the valid attribute-key fixtures.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Validate `{nn}-attribute-key-empty.json` (an empty key on a span, an event and a link)
2. Validate `{nn}-key-strindex.json` (an attribute sent with `keyStrindex` and an empty `key`)
3. Validate `{nn}-capped-key-absent.json` (an unrecognised span carrying none of the capped keys)
4. Validate `{nn}-attribute-key-repeated-uncapped.json` (a key the contract does not name, repeated on a span)

**Expected outcome**: Each fixture validates. The cap requires nothing. U4 drops an empty-key attribute and `keyStrindex` before recording, with a warning (U4's tests). The repeated capped-key cases are TC-SC-025.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 (BR-SC-11a, 11b)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-11a, 11b; SC-FD-A10 B, A11 B)

---

### TC-SC-018 — Structured content on a span is accepted within its budget and depth *(construction pass)*

**Context**: The nine content keys carry GenAI content, which the pin requires as structured `AnyValue` conforming to each key's JSON schema. On a span's attributes, a content key's value is at its top level the container its schema names (`arrayValue` for input.messages, output.messages, system_instructions, tool.definitions, retrieval.documents and memory.records; `kvlistValue` for tool.call.arguments, tool.call.result and prompt.variables), at most 8 containers deep and within Bc. Below the top level no form is judged, and a nested empty `AnyValue` stays accepted. Covers M2-FR-02 (BR-SC-05, 17, 19; NFR-SC-08, 13; SC-NFR-Q13 D, SC-NFR-Q14 B).

**Scenario**: A reviewer runs the fixture test over the valid content fixtures.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Run the fixture test on `{nn}-content-at-budget.json`: a content value of exactly Bc bytes, its top level the container its key's schema names
2. Run it on `{nn}-content-output-messages-reasoning.json`: a structured output message with a reasoning part, in an `arrayValue`
3. Run it on a content value whose top-level container holds an empty `AnyValue` at level 2
4. Read `span-contract.md` §Attributes: the nine keys, the form per key, Bc and the depth

**Expected outcome**: Each fixture passes Ajv and then the budget judge. §Attributes names the nine keys at the pin, each key's top-level container, Bc and depth 8, and states that on events, links, the resource and the scope the content keys take the general bounds. U4 applies the schema and then the budget at ingest (DO-9; U4's test cases).

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-05, 17, 19; NFR-SC-08, 13)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-05, 17, 19, 31); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-08, 13; §4)

---

### TC-SC-019 — The sampling rule's test vectors give the published decisions *(construction pass)*

**Context**: The SDK at the root and ingest apply one deterministic rule over the trace identifier: keep iff `R >= T`, `R` the identifier's 56 least significant bits, `T` the `th` setting padded to 14 hex digits; default `th = 0` keeps every trace. A changed decision is a breaking mapping change. Covers M2-FR-02 (BR-SC-20, 21).

**Scenario**: A contract test runs the reference rule over every vector in `fixtures/sampling/vectors.json`.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Run the vectors test over V1 to V11
2. Read `span-contract.md` §Sampling and `SamplingThreshold` (`^[0-9a-f]{1,14}$`)

**Expected outcome**: Every vector's computed decision equals its stated one: V1, V2, V3, V5, V7, V8 and V11 keep; V4, V6, V9 and V10 drop. §Sampling states the rule, that an `rv` is ignored, that "keep none" is not representable, and that `p` is derived for display only. The protection check freezes the file once released (TC-SC-029).

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-20, 21)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-20, 21, 22); `construction/span-contract/functional-design/business-logic-model.md` §3

---

### TC-SC-020 — Span contract v1 lists its structure as data and states its reserved names and class *(construction pass)*

**Context**: Structure is drawn by name and role, never by a value (I9); everything not listed is content, which U4 handles under the capture setting. The seven stamped names are set only by the platform. Covers M2-FR-02 (BR-SC-09, 12, 13, 14).

**Scenario**: A reviewer reads `structure.json` and `span-contract.md`.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Open `structure.json` and list its entries
2. Read `span-contract.md` §Structure and content, §Reserved names and §Class

**Expected outcome**: `structure.json` lists, by OTLP member and by attribute key at the pin, the identifiers, parent and links; name, kind, start, end and status; every reserved name, the seven stamped names among them; the GenAI and messaging roles OBS §7a lists; and an event's name and time. It lists keys only, never a value. §Reserved names lists the seven stamped names, the `soorma.` prefix and the `continue ` prefix on an INTERNAL span. §Class states `asserted` and `observed`, open, with readers tolerating unknown values. U4 stamps and records the names.

**Scope**: happy-path · **Priority**: Medium

**Source**: span-contract / M2-FR-02 (BR-SC-09, 12, 13, 14)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-09, 12, 13, 14, 33); `construction/span-contract/functional-design/invariant-coverage-matrix.md` (I4, I9)

---

### TC-SC-021 — U2's contract passes U1's checks and its own, with no new dependency *(construction pass)*

**Context**: U2 adds span contract v1 to `contract/` under U1's rules as written, with only the foreseen changes F1 to F3. Covers M2-FR-02 (BR-SC-16, 26, 29, 31; NFR-SC-11, 12, 20).

**Scenario**: A reviewer runs the contract's checks on the working tree.

**Preconditions**:
- U2's `contract/` changes, F1 to F3 and the `REUSE.toml` annotation are in the working tree

**Steps**:
1. Run `check:contract`
2. Run U1's `checks.test.ts` ("the unchanged contract passes every check")
3. Run `check:deps`
4. Read `sides.ts` `requestSide` against the `$defs` of `span-item.schema.json`, among them the content entries: the two top-level entries (one `arrayValue`, one `kvlistValue`), the shared levels 2 to 8 and `ContentLeafValue` (exact names fixed at Code Generation)
5. Read `contract/CHANGELOG.md` and `contract/conventions/README.md`

**Expected outcome**: `check:contract` passes: U1's `checkBounds` finds a bound on every request-side string and array; the fixture test passes every valid and invalid fixture for its stated reason; the order, publication and floor checks pass. `checks.test.ts` passes, unedited. `check:deps` is unchanged and green. Every `$defs` entry is in `requestSide`. `contract/CHANGELOG.md` has the heading `### Added by M2 U2 \`span-contract\` (for #62)` under `0.2.0` with one row adding span contract v1, and no `- diff` or `- fixture` line; `contract/conventions/README.md`'s index has one row for it. The SPDX check passes on the fixtures.

**Scope**: happy-path · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-16, 26, 29, 31; NFR-SC-11, 12, 20)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-16, 26, 29, 31; *Foreseen changes* F1 to F3); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-11, 12, 20; §4); `construction/span-contract/nfr-requirements/tech-stack-decisions.md`

---

### TC-SC-022 — An item of a recognised kind missing a required attribute is invalid *(construction pass)*

**Context**: A recognised kind requires attributes beyond the base shape (the agent's name, the model requested, the tool's name, the destination name); missing one is malformed. Covers M2-FR-02 (BR-SC-02).

**Scenario**: A reviewer validates one invalid fixture per required attribute.

**Preconditions**:
- As TC-SC-015

**Steps**:
1. Validate an agent-invocation span without the agent's name
2. Validate a model-call span without the model requested
3. Validate a tool-call span without the tool's name
4. Validate a publish span and a delivery-processing span, each without the destination name

**Expected outcome**: Each fails as malformed, with the reason that a required attribute is missing, naming it.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-02)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-02); `construction/span-contract/functional-design/business-logic-model.md` §1, step 8

---

### TC-SC-023 — An item with a malformed or zero identifier is invalid *(construction pass)*

**Context**: Identifiers are U1's `TraceIdentifier` and `SpanIdentifier`, lowercase hex only, non-zero (a departure from OTLP's case-insensitive hex, stated with its reason). An identifier sent as `""` fails U1's `minLength` and is `identifier-malformed`; `""` as `parentSpanId` marks a root. Covers M2-FR-02 (BR-SC-03; SC-FD-A4 A, A16 A).

**Scenario**: A reviewer validates the invalid identifier fixtures.

**Preconditions**:
- As TC-SC-015, with F3 (`validator.ts` applying `toDefsRefs`) in place

**Steps**:
1. Validate the `identifier-zero` fixtures (an all-zero trace identifier, span identifier, parent and link identifiers)
2. Validate the `identifier-malformed` fixtures on a trace identifier, a span identifier, a parent and a link, one of them in uppercase hex
3. Validate `identifier-malformed--trace-empty.json` (a span's `traceId` sent as `""`)
4. Validate a valid root span whose `parentSpanId` is `""`

**Expected outcome**: Steps 1 to 3 each fail for the reason the file name states; `identifier-malformed--trace-empty.json` is `identifier-malformed`, not `missing-member`. Step 4 validates. §Departures states the lowercase-hex departure and its reason. The F3 change has its own red test at Code Generation.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-03)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-03; *Foreseen changes* F3)

---

### TC-SC-024 — A value outside its type's range or form is invalid *(construction pass)*

**Context**: A value out of its range, not in plain canonical digits, or an `AnyValue` with two value members is not of its declared type, so the item is malformed with reason `type`. Covers M2-FR-02 (BR-SC-19; NFR-SC-07; SC-FD-A6 C, A7 A, A8 A, A13 A, A16 A; SC-NFR-Q8 A).

**Scenario**: A reviewer validates the invalid `type--*` encoding fixtures.

**Preconditions**:
- As TC-SC-016

**Steps**:
1. Validate one past each 64-bit string limit: `type--fixed64-string-over-max.json`, `type--fixed64-string-under-min.json`, `type--int64-string-over-max.json`, `type--int64-string-under-min.json`
2. Validate one past each 64-bit number limit: `type--fixed64-number-over-max.json`, `type--fixed64-number-under-min.json`, `type--int64-number-over-max.json`, `type--int64-number-under-min.json`
3. Validate one past each 32-bit limit in both forms: `type--fixed32-number-over-max.json`, `type--fixed32-string-over-max.json`, `type--fixed32-number-under-min.json`, `type--fixed32-string-under-min.json`; the same four `type--uint32-*` on `droppedAttributesCount`; and `type--int32-number-over-max.json`, `type--int32-string-over-max.json`, `type--int32-number-under-min.json`, `type--int32-string-under-min.json` on `stringValueStrindex`
4. Validate the non-plain-digit strings: `type--uint32-exponent-string.json`, `type--fixed32-leading-zero-string.json`, `type--exponent-string.json`, `type--fractional-string.json`, `type--leading-zero-string.json`, `type--plus-sign-string.json`, `type--negative-zero-string.json`
5. Validate `type--kind-unspecified.json` (`kind` 0), `type--kind-out-of-range.json` (`kind` 6), a fixture with `kind` as a string, and `type--status-code-out-of-range.json` (`code` 3)
6. Validate `type--any-value-two-members.json`

**Expected outcome**: Each fixture fails with reason `type`. A timestamp of `"0"` is not here: it is `missing-member` (TC-SC-006).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-19; NFR-SC-07)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-01, 19); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-07)

---

### TC-SC-025 — A key the contract caps, repeated on a span, is invalid *(construction pass)*

**Context**: A recognising operation attribute, a kind's required attribute or a content key appears at most once on a span's attributes, so recognition and the required checks see one value and the content budget applies once per key. Covers M2-FR-02 (BR-SC-11b; NFR-SC-08).

**Scenario**: A reviewer validates the invalid `attribute-key-repeated--*` fixtures.

**Preconditions**:
- As TC-SC-015

**Steps**:
1. Validate `attribute-key-repeated--operation.json` (the GenAI operation attribute twice, with two values)
2. Validate `attribute-key-repeated--required.json` (an agent-invocation span with the agent's name twice)
3. Validate `attribute-key-repeated--content.json` (`gen_ai.output.messages` twice on one span)

**Expected outcome**: Each fails with reason `attribute-key-repeated`. Whether U1's checks accept `minContains`/`maxContains` as written is proved first by a red test at Code Generation; a rejection there is a stop.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-11b; NFR-SC-08)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-11b); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-08; §4)

---

### TC-SC-026 — A continuation without its parent, or carrying a member it may not, is invalid *(construction pass)*

**Context**: A continuation is judged per item on what one item shows: a parent, no attributes, and events only the three contract-named ones. Only a continuation's name may exceed the span name bound. Covers M2-FR-02 (BR-SC-33; SC-FD-A19 A, A21 A).

**Scenario**: A reviewer validates the invalid continuation fixtures.

**Preconditions**:
- As TC-SC-011

**Steps**:
1. Validate `missing-member--continuation-parent.json` (a continuation with no `parentSpanId`)
2. Validate `continuation-member--attribute.json` (a continuation carrying an attribute)
3. Validate `continuation-member--unnamed-event.json` (a continuation carrying an event the contract does not name)
4. Validate a span that is not a continuation whose name is one past the span name bound (1089)

**Expected outcome**: Step 1 fails with `missing-member`; steps 2 and 3 with `continuation-member`; step 4 with `member-over-bound`. A tenant's own INTERNAL span named `continue …` with a parent and attributes is rejected the same way, the cost the Functional Design records.

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-33)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-33); `construction/span-contract/functional-design/business-logic-model.md` §1, step 8

---

### TC-SC-027 — A content key whose top level is not the container its schema names is invalid *(construction pass)*

**Context**: The GenAI pin requires each content key to be recorded as an `AnyValue` conforming to its JSON schema, and no schema admits a primitive, the other container or an empty value at the top level. v1 refuses each, per item, reason `type`; this is narrower than OTLP's `AnyValue` and stated in §Departures. Covers M2-FR-02 (BR-SC-19; NFR-SC-08; SC-NFR-Q13 D, SC-NFR-Q14 B).

**Scenario**: A reviewer validates the invalid content-form fixtures.

**Preconditions**:
- As TC-SC-018

**Steps**:
1. Validate `type--content-top-level-primitive.json` (a `stringValue` on `gen_ai.input.messages`; a second on `gen_ai.tool.call.arguments`)
2. Validate `type--content-container-kind.json` (a `kvlistValue` on `gen_ai.input.messages`)
3. Validate `type--content-empty-value.json` (an empty `AnyValue` on `gen_ai.input.messages`; a second on `gen_ai.tool.call.result`)
4. Read `span-contract.md` §Departures

**Expected outcome**: Each fixture fails Ajv with reason `type`, every item carrying a wrong top level rejected. §Departures states the top-level form as narrower than OTLP's `AnyValue` on the nine keys on a span only, with the pin's requirement as its reason, and records that it departs from the specification's "MUST be stored and passed on" for these keys only. The form is judged by key and `AnyValue` member, never by value (I9). An SDK avoids these through content shaping, soorma-sdk's seam (TC-SC-014).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-19; NFR-SC-08)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-05, 19, 31); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-07, 08; §4)

---

### TC-SC-028 — A content value over its budget or depth, or a general value deeper than one container, is invalid *(construction pass)*

**Context**: Outside the content keys an `AnyValue` is depth 1; a content key's value on a span is at most 8 containers deep and within Bc. Depth fails Ajv, since the ninth level has no schema path. The budget is judged in code after the schema, since JSON Schema cannot state a byte size. Covers M2-FR-02 (BR-SC-17; NFR-SC-07, 08, 13).

**Scenario**: A reviewer runs the fixture test over the invalid depth and budget fixtures.

**Preconditions**:
- As TC-SC-018

**Steps**:
1. Run the fixture test on `member-over-bound--depth.json` (a general value at depth 2)
2. Run it on `member-over-bound--content-depth.json` (a content value at depth 9)
3. Run it on `member-over-bound--content-budget.json` (a content value of Bc + 1 bytes, within the schema's ceilings)

**Expected outcome**: Each fails with `member-over-bound`. Steps 1 and 2 fail at Ajv. Step 3 passes Ajv and fails at the budget judge. U4 applies the budget at ingest after the schema (DO-9; U4's test cases).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-17; NFR-SC-07, 08, 13)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-17); `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-07, 08, 13; §4)

---

### TC-SC-029 — The protection check fails a change to a released file, and fails closed without a baseline *(construction pass)*

**Context**: A span change needs a version: a released fixture, the structure list, the sampling vectors and the order fixtures are frozen, and moving a key across the structure/content line is caught. Covers M2-FR-02 (BR-SC-14, 21, 29; I7; SECURITY-15).

**Scenario**: The protection check's own tests, red then green, in `span-contract.test.ts`.

**Preconditions**:
- U2's `contract/` changes are in the working tree; the tests set up their own baseline

**Steps**:
1. Against a baseline holding v1's files, edit one released fixture; add one; remove one; run the check
2. Move one key from `structure.json`'s list; run the check
3. Change one decision in `fixtures/sampling/vectors.json`; run the check
4. Change one pointer in a `fixtures/submission-order/` list so it no longer equals the depth-first walk; run the check
5. Make an invalid fixture fail for a reason other than the one its file name states; run the check
6. Run the check with no baseline resolvable

**Expected outcome**: Each run fails, naming the file and what changed. Step 6 fails closed, never skips. With nothing changed, the check passes (TC-SC-021).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (BR-SC-14, 21, 29)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/functional-design/business-rules.md` (BR-SC-14, 21, 29); `construction/span-contract/functional-design/invariant-coverage-matrix.md` (I7)

---

### TC-SC-030 — The publication and floor checks fail closed *(construction pass)*

**Context**: A bound value that differs between the schema, `bounds.json` and the §Bounds table, or a change that breaks the floor, must not pass unnoticed. Covers M2-FR-02 (NFR-SC-11, 12; SECURITY-15).

**Scenario**: The checks' own tests, red then green.

**Preconditions**:
- U2's `contract/` changes are in the working tree

**Steps**:
1. Change one `maxLength` in `span-item.schema.json` so it differs from its `bounds.json` entry; run the publication check
2. Change one row of the §Bounds table so it differs from `bounds.json`; run it
3. Break each floor-check assertion in turn: the floor above the body bound; a group `maxItems` below the body bound ÷ 2; the continuation name bound not the span name bound + 9; the span name bound below the longest recognised operation + 1 + S; a one-of-each bound too small; a content ceiling binding before the budget. Run the floor check each time
4. Remove `bounds.json`, then make the schema unreadable; run each check

**Expected outcome**: Every run fails, naming what differs or which assertion broke; step 4 fails closed. With the shipped values, both checks pass (TC-SC-008, 009, 021).

**Scope**: negative · **Priority**: High

**Source**: span-contract / M2-FR-02 (NFR-SC-11, 12)  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/span-contract/code/`  
**Technical references**: `construction/span-contract/nfr-requirements/nfr-requirements.md` (NFR-SC-11, 12); `construction/span-contract/functional-design/business-rules.md` (BR-SC-35)

---
