# Test Specifications (Narrative): trace-control

**Unit**: `trace-control` (U5, `inception/application-design/unit-of-work.md`)  
**Unit abbreviation**: TC = trace-control  
**Scope**: happy-path-negative (happy path; invalid input, missing data, unauthorized access), as recorded in `aidlc-state.md`  
**Derived from**: `aidlc-docs/platform/m2-self-learning-loop/inception/application-design/unit-of-work.md` and `aidlc-docs/platform/m2-self-learning-loop/inception/requirements/requirements.md` only  
**Generated**: inception pass, 2026-12-19. IDs are permanent  
**Enriched**: construction pass, 2026-12-26 (RV142), from `construction/trace-control/functional-design/`, `construction/trace-control/nfr-requirements/` and `construction/trace-control/infrastructure-design/` only (qa-test-cases 2.5; NFR Design skipped, TC-Q8 A). TC-TC-001 to 013 refined in place: each gains a **Construction detail** paragraph with the codes, shapes, wire names and values the business rules (BR-TC-nn), NFR requirements (NFR-TC-nn) and infrastructure decisions (D-ID-TC-nn) fix, and construction references; their inception text, IDs and forward links are unchanged (2.9, 2.11). TC-TC-014 to 030 added, each marked *(construction pass)*, forward-linked to `construction/trace-control/code/` (2.10). Timing, overload, deadline, memory, durability-restart, concurrency and availability-failure checks (NFR-TC-01, 02, 04, 06 to 09, 12; BR-TC-07's concurrent writes; BR-TC-08, 12's attribution failure; D-ID-TC-07) stay in those artifacts' verification columns: they are boundary, load and failure-injection scenarios, outside the happy-path-negative scope, as at U3's and U4's passes. The change log is `enrichment-delta.md` (git-ignored)  
**Cases**: 30 (13 happy path, 17 negative) *(construction pass; inception: 13, 6 happy path, 7 negative)*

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

---

### TC-TC-001 — A human sets sampling and capture, effective from a stated time

**Context**: Only a human holding `trace:configure` sets the environment's settings, effective from a stated time. Covers M2-FR-14.

**Scenario**: H, holding `trace:configure`, sets a sampling rule and capture `drop content`, effective from time T.

**Preconditions**:
- H holds `trace:configure` in E

**Steps**:
1. H sets the sampling rule and capture with effective time T
2. H reads the settings

**Expected outcome**: The settings read back as set, with who set each and when, effective from T.

**Construction detail** *(construction pass, RV142)*: `POST /trace-settings` on E's S2 with H's environment credential, `Soorma-Contract-Version: 0.2.0`, no envelope, body `{"sampling":{"threshold":"8"},"capture":"drop_content"}` and **no `effectiveFrom`**: the platform sets the effective time, S2's clock read under E's write lock, so T is the `effectiveFrom` the response states (BR-TC-03; *Departures* item 7). The answer is **200** with the settings view `{ current: { sampling: { threshold: "8", effectiveFrom, setBy }, capture: { value: "drop_content", effectiveFrom, setBy } } }`: both `effectiveFrom` T; both `setBy` `{ record, principal }`, the `setTraceSettings` attribution record (the human, `environmentCredential`, no target, no envelope) and H's principal. One `trace_settings` row is written: both values, `changed` both, `set_by` that record. Step 2's `GET /trace-settings` returns the same view (read-your-writes) and writes one `readTraceSettings` record. `trace_settings.set` is logged with H's pseudonym only.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-01, 03, 05, 08, 09, 11, 12, 28; `construction/trace-control/nfr-requirements/nfr-requirements.md` NFR-TC-03

---

### TC-TC-002 — Ingest applies the new settings, and the response returns them

**Context**: Sampling and capture are enforced at ingest along the structure/content line, by namespace and role, never by inspecting a value. Covers M2-FR-13.

**Scenario**: After T, A's instance submits a batch with items both inside and outside the sample.

**Preconditions**:
- TC-001 has run, and T has passed

**Steps**:
1. Submit the batch
2. Read the response and the recorded items

**Expected outcome**: Sampled items are recorded with content state `not captured`, keeping their structure. Unsampled roots are counted as dropped. The response carries the new settings.

**Construction detail** *(construction pass, RV142)*: After TC-001's 200, A's instance submits on S5 (`POST /spans`) the items of two traces: one whose trace identifier's last 14 hex digits read at or above `80000000000000` (kept: `R >= T`), one below (dropped). The answer is **200** with `SubmissionResult`: `accepted` the kept trace's items; `droppedBySampling` the other trace's items, **each item counted**, root or not, whatever its sampled flag (BR-TD-14); `settings` exactly `{"sampling":{"threshold":"8"},"capture":"drop_content"}`. The kept items read back with `soorma.content_state` `not_captured`, their content keys removed and their structure kept. Ingest's settings read is unchanged and uncached (BR-TC-02), so the first submission after the change's 200 applies it (NFR-TC-01).

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-13  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-02 (U4's BR-TD-14 to 16, 21, 22, unchanged); `construction/trace-control/nfr-requirements/nfr-requirements.md` NFR-TC-01

---

### TC-TC-003 — A settings change is never retroactive

**Context**: Settings take effect from their stated time and never change what was recorded before. Covers M2-FR-14.

**Scenario**: Items recorded before T are read after T.

**Preconditions**:
- Items were recorded before T with capture `keep content as submitted`

**Steps**:
1. Read the items recorded before T

**Expected outcome**: Their content is still present, and their content state is unchanged.

**Construction detail** *(construction pass, RV142)*: Items recorded before T under the defaults (`soorma.content_state` `captured`), read after TC-001's change through S2's `readTraces` (TC-004's form), keep their content keys and `captured`. The change's row applies only from its own `effectiveFrom`; `trace_settings` is insert-only, no role holding `UPDATE` or `DELETE` on it (TC-TC-028), and no U5 path writes `trace_items`.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-04; `construction/trace-control/infrastructure-design/infrastructure-design.md` §4 (D-ID-TC-02)

---

### TC-TC-004 — A human reads a run under trace:read

**Context**: A human reads items in E under `trace:read`, with an environment credential and no envelope. Covers M2-FR-15.

**Scenario**: Developer H, holding `trace:read`, reads A's run.

**Preconditions**:
- Items are recorded in E
- H holds `trace:read` in E

**Steps**:
1. H reads A's run with an environment credential issued by E

**Expected outcome**: H receives the items, with structure and content.

**Construction detail** *(construction pass, RV142)*: `POST /trace-reads` on E's S2 with H's environment credential, no envelope, the body S5's selection `{ traceId }` naming A's trace, with **no `draft` member**; step 9 checks `trace:read` in E by `evaluateHuman`. The answer is **200** with S5's `TracePage`: `items`, each `{ resource, scope, span }` as recorded, with the seven `soorma.*` stamps and its content as captured, in (recorded at, trace, span) order, from U4's `readItems` with a human reader; each stored item's JSON is passed through as text (D-ID-TC-06). One attribution record: operation `readTraces`, the human, `environmentCredential`, no envelope.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-13 to 15, 17; `construction/trace-control/infrastructure-design/infrastructure-design.md` §4, §7 (D-ID-TC-02, 06)

---

### TC-TC-005 — A pinned span and its ancestors are kept until released

**Context**: A cited span is pinned, with its ancestors to the trace's root, and kept while any pin on it or a descendant holds. Covers M2-FR-16.

**Scenario**: The internal pin is called for a leaf span with a generic citing reference, then released.

**Preconditions**:
- A recorded trace with a root, a child and a leaf

**Steps**:
1. Pin the leaf for citing reference X
2. Read the pin state of the leaf, child and root
3. Release X's pin

**Expected outcome**: While pinned, the leaf, child and root are pinned. After release, X's pin no longer holds. No attribution record is written for either internal call.

**Construction detail** *(construction pass, RV142)*: Runs against `packages/trace` in one transaction as the table owner: no role is granted `trace_pins` at U5 (D-ID-TC-03). `pin(tx, E, [leaf], (memory, X))` answers **`pinned`** and inserts one held row (`released_at` null) whose foreign key names the leaf's `trace_items` row; no ancestor row is stored. `isKept(tx, E, trace, s)` is true for the leaf, the child and the root, and false for a sibling of the leaf. `release(tx, E, (memory, X))` sets `released_at` on X's pin; `isKept` is then false for all four. Neither call writes an `attribution_records` row.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-18 to 21, 23, 24; `construction/trace-control/infrastructure-design/infrastructure-design.md` §3 (D-ID-TC-03)

---

### TC-TC-006 — The reaches answer is yes for a citer whose read reaches the span

**Context**: Memory and Eval accept a citation only under a trace read reaching each cited span. This is the one place that answer is computed. Covers M2-FR-17.

**Scenario**: The reaches answer is asked for a citer holding `trace:read`.

**Preconditions**:
- A recorded span in E
- The citer's effective set includes a trace read reaching it

**Steps**:
1. Ask whether the citer reaches the span

**Expected outcome**: The answer is yes.

**Construction detail** *(construction pass, RV142)*: `reachesSpan(E, span, effectiveSet)`, with an effective set containing `trace:read`, answers yes by P11's containment of `{trace:read}`; it reads nothing in M2 and never widens the set. `spanExists(tx, E, span)` for the recorded span is true. The caller (U6 to U9) combines the two into the one answer.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-25, 26

---

### TC-TC-007 — A human without trace:configure cannot change the settings

**Context**: Configuration is human-only and needs `trace:configure`. Covers M2-FR-14.

**Scenario**: S, holding no `trace:configure`, tries to change capture.

**Preconditions**:
- S is active in E without `trace:configure`

**Steps**:
1. S sets capture to `drop content`

**Expected outcome**: The change is denied, and the settings are unchanged.

**Construction detail** *(construction pass, RV142)*: `POST /trace-settings` with S's environment credential, S lacking `trace:configure`: **403 `forbidden`** at step 9 (`evaluateHuman`), before the write's transaction, so no row and no attribution record. H's `readTraceSettings` shows the history unchanged. `trace_settings.refused` is logged with code `forbidden` and S's pseudonym only, the event the `trace-settings-refused` rule counts.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-06, 28; `construction/trace-control/functional-design/business-logic-model.md` §1; `construction/trace-control/infrastructure-design/infrastructure-design.md` §9 (D-ID-TC-08)

---

### TC-TC-008 — No agent can configure trace settings

**Context**: `trace:configure` is human-only. Covers M2-FR-14; M2-FR-05.

**Scenario**: An agent registration names `trace:configure`; an agent credential calls the settings operation.

**Preconditions**:
- H holds `agent:register`

**Steps**:
1. Register an agent naming `trace:configure`
2. An agent's instance calls the settings operation

**Expected outcome**: The registration is refused as human-only, and the agent's call is refused.

**Construction detail** *(construction pass, RV142)*: Step 1: H's registration on S2 naming `trace:configure` in the standing set is **400 `human_only_permission`** at step 6, nothing registered (U3's rule: `trace:configure` is in the human-only set). Step 2: `POST /trace-settings` with an agent credential (not `soorma_ec_`) is **401 `credential_refused`** at step 2, nothing written and no record.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14; M2-FR-05  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-06, *Misuse Considered*; cross-reference `construction/identity-control/functional-design/business-rules.md` BR-IC-04, 07

---

### TC-TC-009 — Invalid settings are refused

**Context**: Capture has exactly two values, and a sampling rule must be well formed. Covers M2-FR-14.

**Scenario**: H submits an unknown capture value, then a malformed sampling rule.

**Preconditions**:
- H holds `trace:configure`

**Steps**:
1. Set capture to `keep half`
2. Set a malformed sampling rule

**Expected outcome**: Both are refused as invalid, and the settings are unchanged.

**Construction detail** *(construction pass, RV142)*: Step 1, `{"capture":"keep half"}`: **400 `malformed_request`** at pointer `/capture` (a closed enumeration). Step 2, a threshold outside `SamplingThreshold` (`^[0-9a-f]{1,14}$`: for example `"G"`, or 15 digits): **400 `malformed_request`** at `/sampling/threshold`. Both at step 6, before authority: no row, no attribution record.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-05, 06

---

### TC-TC-010 — A human without trace:read cannot read runs

**Context**: Reads require `trace:read`. Covers M2-FR-15.

**Scenario**: S, holding no `trace:read`, reads A's run.

**Preconditions**:
- S lacks `trace:read` in E

**Steps**:
1. S reads A's run

**Expected outcome**: The read is denied, and no item is returned.

**Construction detail** *(construction pass, RV142)*: `POST /trace-reads` on S2 with S's environment credential, S lacking `trace:read`: **403 `forbidden`** at step 9, before the read's transaction: no items and no attribution record. **`traces.human_read_denied`** is logged with S's pseudonym (S2's own event; S5's `traces.read_denied` is not used).

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-14, 28 (its pointer note); `construction/trace-control/infrastructure-design/infrastructure-design.md` §9 (D-ID-TC-08)

---

### TC-TC-011 — The reaches answer is no for a citer without a reaching read

**Context**: A citation must never launder a span the citer cannot read. Covers M2-FR-17.

**Scenario**: The reaches answer is asked for a citer holding no trace read.

**Preconditions**:
- A recorded span in E
- The citer holds no `trace:read`

**Steps**:
1. Ask whether the citer reaches the span

**Expected outcome**: The answer is no.

**Construction detail** *(construction pass, RV142)*: With an effective set lacking `trace:read` (for example `{memory:read}`), `reachesSpan` answers no, whether or not `spanExists` is true, so the caller refuses the citation. Nothing is widened.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-25, 26

---

### TC-TC-012 — A pin in another environment is refused

**Context**: Pins key on environment, and no citation crosses one. Covers M2-FR-16; M2-FR-17.

**Scenario**: A pin in E names a span recorded in E2.

**Preconditions**:
- A span is recorded in E2

**Steps**:
1. Call the internal pin in E naming E2's span

**Expected outcome**: No pin is created in either environment.

**Construction detail** *(construction pass, RV142)*: `pin(tx, E, [E2's span], (memory, X))` answers **`absent`**: the span is not an item in E's store (every query keyed on E, and the foreign key to E's `trace_items`). No row is added to E's `trace_pins`, and E2's store is not touched.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-16; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-19, 22, 27; `construction/trace-control/infrastructure-design/infrastructure-design.md` §3

---

### TC-TC-013 — Another environment's credential reads nothing, and a caller-supplied scope is refused

**Context**: No read crosses an environment, and a caller-supplied scope is refused. Covers M2-FR-17; M2-FR-04.

**Scenario**: A human of E2 reads E's traces; then H adds a scope parameter.

**Preconditions**:
- Items are recorded in E
- A human holds `trace:read` in E2 only

**Steps**:
1. The E2 human reads, naming A's trace identifier
2. H reads with a scope parameter naming E2

**Expected outcome**: The E2 human receives nothing of E's. H's request is refused for the caller-supplied scope.

**Construction detail** *(construction pass, RV142)*: Step 1: the E2 human's environment credential at E's S2 is **401 `credential_refused`** at step 4 (O4), nothing returned; at E2's S2, naming A's trace identifier, the answer is 200 with no item, since E2's store holds nothing of E's. Step 2: H's read body with a `scope` member is **400 `unknown_field`** for that member (the closed body, step 6), no items and no record.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-17; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/`  
**Technical references**: `inception/application-design/unit-of-work.md` (U5); `inception/requirements/requirements.md` §3; construction pass: `construction/trace-control/functional-design/business-rules.md` BR-TC-13, 27

---

### TC-TC-014 — A holder of trace:read or of trace:configure reads the settings, the defaults with no author *(construction pass)*

**Context**: The settings read is open to a human holding either permission, and a setting never changed reads its built-in default with no time and no author. Covers M2-FR-13; M2-FR-14.

**Scenario**: With E's settings history empty, a human holding only `trace:read`, then one holding only `trace:configure`, reads the settings.

**Preconditions**:
- E's `trace_settings` has no row
- One human holds `trace:read` and not `trace:configure` in E; another holds `trace:configure` and not `trace:read`

**Steps**:
1. The `trace:read` holder calls `GET /trace-settings` on E's S2
2. The `trace:configure` holder does the same
3. Read the attribution records written

**Expected outcome**: Both answers are 200 with `{ current: { sampling: { threshold: "0", effectiveFrom: null, setBy: null }, capture: { value: "keep_content", effectiveFrom: null, setBy: null } } }`. Each read writes one attribution record, operation `readTraceSettings`, its human as actor. No settings row is written.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-13; M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-10 to 12

---

### TC-TC-015 — A human holding neither trace:read nor trace:configure cannot read the settings *(construction pass)*

**Context**: The settings read needs `trace:configure` or `trace:read`; anyone else is denied before the read. Covers M2-FR-14.

**Scenario**: L, holding neither permission in E, reads the settings.

**Preconditions**:
- L is active in E with neither `trace:read` nor `trace:configure`

**Steps**:
1. L calls `GET /trace-settings` on E's S2

**Expected outcome**: 403 `forbidden`, no view and no attribution record. `trace_settings.read_denied` is logged with L's pseudonym only.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-10, 28; `construction/trace-control/infrastructure-design/infrastructure-design.md` §9

---

### TC-TC-016 — A change of one setting carries the other, and each setting names the change that set it *(construction pass)*

**Context**: Each change is one row holding both values in effect; a row that changes one setting carries the other from the latest row, and the view attributes each setting to the latest row that changed it. Covers M2-FR-14.

**Scenario**: H changes both settings, then S, also holding `trace:configure`, changes capture only.

**Preconditions**:
- H and S hold `trace:configure` in E

**Steps**:
1. H sets `{"sampling":{"threshold":"8"},"capture":"drop_content"}`
2. S sets `{"capture":"keep_content"}`
3. H reads the settings
4. Read E's `trace_settings` rows as the owner

**Expected outcome**: The view shows sampling `"8"` with step 1's `effectiveFrom` and `setBy` naming H, and capture `keep_content` with step 2's `effectiveFrom` and `setBy` naming S. Step 2's row holds threshold `"8"` (carried) and `keep_content`, with `changed` `{capture}`; step 1's row has `changed` `{sampling, capture}`.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-01, 08, 11; `construction/trace-control/functional-design/domain-entities.md`; `construction/trace-control/infrastructure-design/infrastructure-design.md` §2

---

### TC-TC-017 — Setting the value already in effect is recorded as a change *(construction pass)*

**Context**: A change naming the value already in effect is still a change: it is recorded and attributed. Covers M2-FR-14.

**Scenario**: With the defaults in effect, H sets them explicitly.

**Preconditions**:
- E's settings history is empty; H holds `trace:configure`

**Steps**:
1. H sets `{"sampling":{"threshold":"0"},"capture":"keep_content"}`
2. H reads the settings

**Expected outcome**: 200; one row and one `setTraceSettings` record are written; the view shows the same values as before, now with an `effectiveFrom` and `setBy` naming H instead of nulls. A submission afterwards gets the same settings as before.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-08, 11; `construction/trace-control/infrastructure-design/infrastructure-design.md` §10 (smoke's write-back)

---

### TC-TC-018 — A settings request outside its form is refused, and nothing is written *(construction pass)*

**Context**: The settings body is closed, needs at least one setting and states no time; the settings read takes no body and no parameter. Covers M2-FR-14; M2-FR-04.

**Scenario**: H, holding `trace:configure`, sends settings requests the contract does not define.

**Preconditions**:
- H holds `trace:configure` in E

**Steps**:
1. `POST /trace-settings` with `{}`
2. `POST /trace-settings` with `{"capture":"drop_content","effectiveFrom":"2026-12-27T00:00:00Z"}`
3. `POST /trace-settings` with `{"capture":"drop_content","scope":{"environment":"E2"}}`
4. `GET /trace-settings?environment=E2`

**Expected outcome**: Step 1 is 400 `malformed_request`; steps 2 and 3 are 400 `unknown_field` for the member; step 4 is 400 `malformed_request`. No settings row and no attribution record is written.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-03, 05, 10, 27

---

### TC-TC-019 — A change whose time is not later than the latest change is refused *(construction pass)*

**Context**: Under E's write lock, the platform's time must be later than every recorded effective time; otherwise the change is refused with the condition named. Covers M2-FR-14.

**Scenario**: At the package level, `setSettings` runs with an injected clock at or before E's latest row.

**Preconditions**:
- E's `trace_settings` holds a row effective from time T1
- `packages/trace`'s `setSettings` with a clock fixed at T1 (then at a time before T1)

**Steps**:
1. Set capture with the clock at T1
2. Set capture with the clock before T1

**Expected outcome**: Both are `condition_not_met` (409 at S2), `errors[]` with pointer `""` and reason `settings_not_later`; nothing is written, no attribution record, and the lock is released with the rollback.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-07; `construction/trace-control/functional-design/business-logic-model.md` §1

---

### TC-TC-020 — A human pages through a trace on S2, each item once *(construction pass)*

**Context**: The human's read is U4's read path with a human reader: the same order, page bounds and cursor, the cursor bound to the human. Covers M2-FR-15.

**Scenario**: H reads a trace of seven items with `limit` 3, following each cursor.

**Preconditions**:
- Seven items of one trace are recorded in E; H holds `trace:read`

**Steps**:
1. `POST /trace-reads` on S2 with the trace's selection and `limit` 3
2. Repeat with each answer's `nextCursor` until an answer has none

**Expected outcome**: Three answers of 3, 3 and 1 items, together every item once, in (recorded at, trace, span) order; only the last has no `nextCursor`. Each read writes one `readTraces` attribution record naming H.

**Scope**: happy-path · **Priority**: High

**Source**: trace-control / M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-15, 16

---

### TC-TC-021 — A human read carrying a draft is refused *(construction pass)*

**Context**: A human carries no envelope, so S2's read body has no `draft` member. Covers M2-FR-15; M2-FR-04.

**Scenario**: H sends S2's read with a `draft` member as an agent would on S5.

**Preconditions**:
- H holds `trace:read` in E

**Steps**:
1. `POST /trace-reads` on S2 with a valid selection and a `draft` member

**Expected outcome**: 400 `unknown_field` for `draft`; no items and no attribution record.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-15; M2-FR-04  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-13

---

### TC-TC-022 — A cursor presented by another reader is refused *(construction pass)*

**Context**: A human's cursor is bound to the human, an agent's to its registration; the two never match. Covers M2-FR-15; M2-FR-17.

**Scenario**: Cursors are carried between H, S and agent R.

**Preconditions**:
- H and S hold `trace:read` in E; R reads traces on S5 under `trace:read`
- More items are recorded than one page holds at `limit` 1

**Steps**:
1. H reads on S2 with `limit` 1 and keeps the `nextCursor`; R reads on S5 the same way and keeps its own
2. R presents H's cursor on S5
3. H presents R's cursor on S2
4. S presents H's cursor on S2 with the same selection

**Expected outcome**: Steps 2 to 4 are each 400 `malformed_request` at `/cursor`; no items and no attribution record.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-15; M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-16; *Misuse Considered*

---

### TC-TC-023 — A pin naming an unrecorded span creates nothing *(construction pass)*

**Context**: Every span a pin names must be an item recorded in the environment; otherwise nothing is pinned for any of them. Covers M2-FR-16.

**Scenario**: A pin names three spans, one of them never recorded.

**Preconditions**:
- Two spans are recorded in E; a third (trace, span) is not

**Steps**:
1. `pin(tx, E, [the three], (memory, X))`, as the table owner
2. Read E's `trace_pins`

**Expected outcome**: `absent`; no pin row for any of the three.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-18, 19; `construction/trace-control/infrastructure-design/infrastructure-design.md` §3

---

### TC-TC-024 — A repeated pin is one pin, a release with nothing held succeeds, and a new citation pins anew *(construction pass)*

**Context**: At most one held pin per citing record and span; releasing none is not an error; a released pin is never held again, and a new citation pins anew. Covers M2-FR-16.

**Scenario**: X pins a span twice, releases twice; Y then pins the same span.

**Preconditions**:
- A span is recorded in E

**Steps**:
1. `pin` the span for (memory, X) twice
2. `release` (memory, X) twice
3. `pin` the span for (eval, Y)
4. Read E's `trace_pins` and `isKept` for the span

**Expected outcome**: Step 1 leaves one held row for X; step 2's second release raises no error; after step 3, X's row is still released and Y's row is held, and the span is kept.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-18 to 21; `construction/trace-control/functional-design/domain-entities.md` (*State Transitions*)

---

### TC-TC-025 — An ancestor recorded after the pin is kept *(construction pass)*

**Context**: Ancestors are derived, never stored, so an ancestor recorded after the pin is kept with it. Covers M2-FR-16.

**Scenario**: A leaf is pinned before its parent is recorded.

**Preconditions**:
- A leaf is recorded in E whose parent span is not yet recorded

**Steps**:
1. `pin` the leaf for (memory, X)
2. Record the parent
3. `isKept` for the parent

**Expected outcome**: After step 2, `isKept` is true for the parent, with no change to X's pin.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-18, 21

---

### TC-TC-026 — A cycle in agent-asserted parent links does not hang the kept rule *(construction pass)*

**Context**: Parent links are asserted by agents; the kept rule's walk stops at a span already visited. Covers M2-FR-16.

**Scenario**: Two recorded spans name each other as parent, and one is pinned.

**Preconditions**:
- Spans P and Q are recorded in one trace of E, P's parent Q and Q's parent P

**Steps**:
1. `pin` P for (memory, X)
2. `isKept` for P and for Q

**Expected outcome**: Both answers return, true, in one query each; nothing loops or times out.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-21; *Misuse Considered*

---

### TC-TC-027 — A span not recorded in the environment does not exist for a citation *(construction pass)*

**Context**: `spanExists` keys on the environment; the caller refuses a citation unless the span exists and is reached. Covers M2-FR-17.

**Scenario**: `spanExists` is asked for an unrecorded span and for a span recorded only in E2.

**Preconditions**:
- A span is recorded in E2 only; another (trace, span) is recorded nowhere

**Steps**:
1. `spanExists(tx, E, the unrecorded span)`
2. `spanExists(tx, E, E2's span)`

**Expected outcome**: Both are false.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-17  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/functional-design/business-rules.md` BR-TC-22, 26

---

### TC-TC-028 — S2's database role only reads and appends settings and reads items, and no role touches the pins *(construction pass)*

**Context**: S2's role `soorma_env_app` holds exactly `SELECT, INSERT` on `trace_settings` and `SELECT` on `trace_items`; no role but the owner holds anything on `trace_pins`; no role may update, delete or truncate a trace table. Covers M2-FR-14; M2-FR-16.

**Scenario**: Sessions as S2's and S5's roles try each statement on the trace tables.

**Preconditions**:
- Sessions to E's store as `soorma_env_app` and as `soorma_env_plane`, each with its password, over TLS

**Steps**:
1. As `soorma_env_app`: S2's settings write and read and its items read, with their real statements
2. As `soorma_env_app`: `UPDATE`, `DELETE` and `TRUNCATE` on `trace_settings`; `INSERT`, `UPDATE` and `DELETE` on `trace_items`; any statement on `trace_identities` and on `trace_pins`
3. As `soorma_env_plane`: any statement on `trace_pins`; `INSERT` on `trace_settings`

**Expected outcome**: Step 1 succeeds. Every statement in steps 2 and 3 is refused for lack of privilege (42501), and the tables are unchanged.

**Scope**: negative · **Priority**: High

**Source**: trace-control / M2-FR-14; M2-FR-16  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/infrastructure-design/infrastructure-design.md` §3, §4 (D-ID-TC-02, 03); `construction/trace-control/functional-design/business-rules.md` BR-TC-04, 24, 30

---

### TC-TC-029 — A settings row written before U5 reads as a change of both settings *(construction pass)*

**Context**: `0009` adds `changed` with the default both, the meaning of every row written before U5. Covers M2-FR-14.

**Scenario**: A row inserted without `changed`, as U4's rows were, is read through the settings view.

**Preconditions**:
- As the owner, one `trace_settings` row inserted without naming `changed`, with its `set_by` record

**Steps**:
1. Read the row's `changed`
2. H, holding `trace:read`, reads the settings

**Expected outcome**: `changed` is `{sampling, capture}`; the view attributes both settings to that row, with its `effectiveFrom` and `setBy`.

**Scope**: happy-path · **Priority**: Medium

**Source**: trace-control / M2-FR-14  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/infrastructure-design/infrastructure-design.md` §2 (D-ID-TC-01); `construction/trace-control/functional-design/business-rules.md` BR-TC-01, 11

---

### TC-TC-030 — A body over S2's bound is refused, and the largest valid read body is accepted *(construction pass)*

**Context**: S2's 16 KiB body bound covers the three U5 operations; the largest valid read body fits under it. Covers M2-FR-14; M2-FR-15.

**Scenario**: H sends an over-bound settings body, then the largest valid read body.

**Preconditions**:
- H holds `trace:configure` and `trace:read` in E

**Steps**:
1. `POST /trace-settings` with a body of 16 KiB + 1 byte
2. `POST /trace-reads` with `logicalAgents` at their maximum (64 of 64 characters) and both times, no cursor

**Expected outcome**: Step 1 is 413 `payload_too_large` at check step 1, nothing written and no attribution record. Step 2 is 200: the bound leaves room for the read's largest valid body, a 512-character cursor included, about 6 KiB in all.

**Scope**: negative · **Priority**: Medium

**Source**: trace-control / M2-FR-14; M2-FR-15  
**Construction artifacts**: `aidlc-docs/platform/m2-self-learning-loop/construction/trace-control/code/`  
**Technical references**: `construction/trace-control/nfr-requirements/nfr-requirements.md` NFR-TC-10, 11; `construction/trace-control/functional-design/business-rules.md` BR-TC-06

---
