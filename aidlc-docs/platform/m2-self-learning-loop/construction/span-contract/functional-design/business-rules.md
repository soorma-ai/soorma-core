# Business Rules: U2 `span-contract`

**Unit**: U2 `span-contract` (shape contract, no face; for #62).
**Answers**:
- RV35: SC-Q1 A, SC-Q2 A, SC-Q4 A, SC-Q5 A, SC-Q6 A, SC-Q7 A, SC-Q8 A, SC-Q9 A, SC-Q10 A;
- RV36: SC-Q3 D, SC-Q11 A, SC-Q12 B, SC-Q13 A;
- RV37: SC-FD-A1 A, SC-FD-A2 B, SC-FD-A3 A, SC-FD-A4 A; GAP-SC-001 A with D; RV37-Q1 A;
- RV38: SC-FD-A5 A; RV38-Q1 A (U2 waits for soorma-ai/soorma-prd#54);
- RV39: SC-FD-A6 held, then re-presented after a verified read; SC-FD-A7 added;
- RV40: SC-FD-A6 C, SC-FD-A7 A; SC-FD-A8 added (32-bit members);
- RV41: SC-FD-A8 A; SC-FD-A9 added (the Profiling-only `int32` members);
- RV42: SC-FD-A9 A; added: SC-FD-A10 (an empty attribute key), SC-FD-A11 (a repeated attribute key), SC-FD-A12 (`type` in the judging order), SC-FD-A13 (`status.code`'s range), SC-FD-A14 (an event's and a link's required members);
- RV43: SC-FD-A10 B, SC-FD-A11 B, SC-FD-A12 A, SC-FD-A13 A, SC-FD-A14 A; added: SC-FD-A15 (a required name sent as `""`, or a required time sent as `0`);
- RV44: SC-FD-A15 B; added: SC-FD-A16 (whether SC-FD-A15 B reaches `kind` and the identifiers);
- RV45: SC-FD-A16 A;
- RV54 *(run 2)*: revised for OBS `prd-observability-v1.1` (GAP-SC-001 answered by the PRD amendment); added, Awaiting Answer: SC-FD-A17 (where the item count is made), SC-FD-A18 (group bounds), SC-FD-A19 (recognising a continuation), SC-FD-A20 (the reasons' fixture names), SC-FD-A21 (a continuation's name against the name bound);
- RV55 *(run 2)*: SC-FD-A17 A, SC-FD-A18 A, SC-FD-A19 A, SC-FD-A20 A, SC-FD-A21 A (audit 2026-12-21T07:21:41Z). **SC-FD-A20 A makes SC-FD-A3 A item 6 yield for one reason only**, by the human's decision: "U4 names its wire reasons" stands for every reason except *beyond bound*, whose wire value U2 names (BR-SC-18).

**Governs**: span contract v1 in `contract/span-contract/v1/`, under the contract tag `contract-v0.2.0`
(M2-TECH-03; WP-Q1 A). Each rule names its implementation target (a `contract/` file and section) and
its verification target (a fixture or a contract test). Every target is built at Code Generation,
test-first. Nothing is built at this stage.

**Confirmed** marks a public-interface detail the SC-Q answers did not name, proposed in Part 2 and
confirmed by SC-FD-A3 A (RV37; `span-contract-functional-design-approval-questions.md`).
**Held** marks a rule waiting on an open point or a specification gap. ***(run 2)*** marks a change made in
RV54 for OBS v1.1; no bound value is stated anywhere in this file (values: U2's NFR Requirements).

**Sources**: OBS @ `prd-observability-v1.0` (`3bba87f`): FR-004 to FR-010, FR-026, §7a and §7b. U1 as
merged at `259593b`. OTLP Specification 1.12.0, <https://opentelemetry.io/docs/specs/otlp/>,
§ *JSON Protobuf Encoding* (read 2026-12-20; Status: Stable for traces). The OpenTelemetry
Specification @ `0600e6cfbf0b01174c853d478395bc1a099547fa` (S1 to S4 of SC-Q3).
*(run 2)* OBS @ `prd-observability-v1.1` (commit `f3bc2db`) supersedes v1.0 where it amends FR-004 to
FR-008, FR-024, §7a §1, §3, §5, §7b *Obligations*, *Recognised Kinds*, *Compatibility Policy*,
*Submission Bounds*, *Versioning* and §12 *Enforcement Position*. A bare line number in a *(run 2)*
passage is a line of `aiprd-docs/observability/requirements/prd.md` at that tag.

---

## Files of span contract v1 (SC-Q2 A)

| File | Holds | Checked by |
|---|---|---|
| `contract/span-contract/v1/span-contract.md` | The normative text: kinds, names, attributes by role, events, reserved names, the structure/content line, parenting, the sampling rule, the version and window, the conventions pin, the departures, and the span changelog | Review; the meaning-change obligation (BR-SC-30) |
| `contract/span-contract/v1/span-item.schema.json` | JSON Schema 2020-12 of an OTLP JSON `ExportTraceServiceRequest`, judging each item in context | U1's rules as written (SC-Q11 A); the fixture test |
| `contract/span-contract/v1/structure.json` | The structure list (SC-Q7 A) | U2's protection check (BR-SC-29) |
| `contract/span-contract/v1/fixtures/valid/`, `fixtures/invalid/` | Whole OTLP JSON requests, one reason per invalid fixture, named in the file name (SC-Q6 A) | The fixture test; the protection check |
| `contract/span-contract/v1/fixtures/sampling/vectors.json` (**Confirmed**, SC-FD-A3 A) | The sampling rule's test vectors (BR-SC-21) | The vectors test; the protection check |
| `contract/span-contract/v1/fixtures/submission-order/` *(run 2; SC-FD-A17 A)* | Whole OTLP JSON requests of awkward shapes, each with the list of its item pointers in submission order; no bound value, no expected outcome | U2's check, by a depth-first walk (BR-SC-29); outside the per-item fixture test |
| `contract/span-contract/v1/bounds.json` *(run 2; SC-NFR-Q10 A)* | Every bound value of v1: the item bound, the body bound, the group values, each member bound by schema pointer, the content budget and depth; its SPDX header in a `$comment` | U2's publication check: every `maxLength` and `maxItems` in `span-item.schema.json` equals its entry, and `span-contract.md` §Bounds agrees (BR-SC-35) |

---

## Kinds, names and required attributes (OBS §7a §1, §2, FR-004; SC-Q5 A, SC-Q8 A)

**BR-SC-01: Every item's base shape.** An item is one span, judged in its resource and scope
(BR-SC-11). It is well-formed only if it has:
- a trace identifier and a span identifier that are well-formed and non-zero (BR-SC-03);
- a `name`, a `kind` (an OTLP integer enum, 1 to 5), a `startTimeUnixNano` and an `endTimeUnixNano`.

**An event and a link carry their own required members** (SC-FD-A14 A, RV43): an event's `name` and
`timeUnixNano`; a link's `traceId` and `spanId`. Missing one rejects the item (`missing-member`). An
event's name and time are structure (BR-SC-14) and the `soorma.` events are judged by name (BR-SC-08);
a link is only its identifiers (BR-SC-03). ProtoJSON serializers omit a field at its default value
(<https://protobuf.dev/programming-guides/json/>, § *JSON Options*: "Fields that don't support presence
and that have their default value are omitted by default in JSON output", read 2026-12-20), so an event
named `""` or at time 0 arrives without that member and is rejected.

**A present default counts as absent** (SC-FD-A15 B, RV44) for five members: a span's `name`, an event's
`name`, a span's `startTimeUnixNano` and `endTimeUnixNano`, and an event's `timeUnixNano`. A name sent as
`""`, or a time sent as `0` or `"0"`, rejects the item with `missing-member`, exactly as if the member
were absent, so the outcome no longer depends on whether the sender's serializer emits default values.
The proto agrees: both names are "semantically required to be set to non-empty string", and a span's
times "semantically required" (opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`,
`opentelemetry/proto/trace/v1/trace.proto:147`, `229`, `193`, `201`). These five are judged at the base
shape (`business-logic-model.md` §1, step 1), before `type`. The `fixed64` encoding keeps its range, 0
to the limits of BR-SC-19: the only `fixed64` members are these three times (`trace.proto:194`, `202`,
`226`), so a time's accepted range starts at 1, and a value below 0 is still `type`. The other required
members keep their rules and reasons: the identifiers (BR-SC-03; `identifier-malformed`,
`identifier-zero`) and `kind` (1 to 5, BR-SC-19). **SC-FD-A15 B covers the five members only**
(SC-FD-A16 A, RV45). A `kind` of `0` and an identifier of `""` are each their member's proto3 default,
and each is rejected whether absent or present, so the outcome does not depend on the serializer; only
the reason differs. Absent, they are `missing-member`. Present, an identifier of `""` is
`identifier-malformed` (U1's `minLength` 32 and 16, `contract/conventions/components.openapi.yaml:241`,
`249`; BR-SC-03), and a `kind` outside 1 to 5, `0` (`SPAN_KIND_UNSPECIFIED`, `trace.proto:158`)
included, is `type` (BR-SC-19).

Implementation: `span-item.schema.json` `$defs/Span`, `$defs/SpanEvent` and `$defs/SpanLink`
`required`; on the two names, `minLength` 1; on the three times, `not: { enum: [0, "0"] }` beside the
`fixed64` reference. Verification: invalid fixtures, one per missing member, including
`missing-member--event-name.json`, `missing-member--event-time.json`,
`missing-member--link-trace-id.json` and `missing-member--link-span-id.json`; one per member present
at its default (SC-FD-A15 B), each time in both forms: `missing-member--span-name-empty.json`,
`missing-member--event-name-empty.json`, `missing-member--span-start-time-zero-number.json`,
`missing-member--span-start-time-zero-string.json`, `missing-member--span-end-time-zero-number.json`,
`missing-member--span-end-time-zero-string.json`, `missing-member--event-time-zero-number.json` and
`missing-member--event-time-zero-string.json`; the valid fixtures.

**BR-SC-02: The recognised kinds.** Recognition is by the conventions' operation attribute, by role,
at the pinned version (SC-Q8 A):

| Recognised kind (OBS §7b) | Span kind | Name, by role | Recognised by | Required beyond BR-SC-01 |
|---|---|---|---|---|
| Agent invocation | INTERNAL | the GenAI *invoke agent* operation, then the agent's name | GenAI operation attribute = *invoke agent* | the agent's name |
| Model call | CLIENT | the GenAI operation, then the model | GenAI operation attribute = an inference operation | the model requested |
| Tool call | INTERNAL | the GenAI *execute tool* operation, then the tool's name | GenAI operation attribute = *execute tool* | the tool's name |
| Publish | PRODUCER | the messaging *send* operation, then the destination name | messaging operation type = *send* | the destination name |
| Delivery processing | CONSUMER | the messaging *receive* operation, then the destination name | messaging operation type = *receive* | the destination name |
| Platform call | CLIENT | *subscribe* then the destination name; *acquire credential*; *renew credential*; the operation | kind CLIENT and a name from v1's list (BR-SC-04) | none |
| Continuation *(run 2)* | INTERNAL | `continue {name}`: the word, one space, the continued span's name (803; SC-FD-A19 A) | kind INTERNAL and a name beginning `continue ` followed by at least one character (SC-FD-A19 A) | a parent, `parentSpanId` non-empty (803); no attributes; events only the three contract-named ones (BR-SC-33, SC-FD-A19 A) |

The attribute keys and enumerated values are written by role here, and as keys at the pin. Any other
well-formed item is unrecognised and recorded as asserted (OBS §7b *Recognised Kinds*). *(run 2)* OBS
v1.1 adds the continuation to the recognised kinds (936-940).

Implementation: `span-item.schema.json` `$defs/Span` `allOf` of `if`/`then` per kind, with `contains`
over `attributes` on the operation key and value; `span-contract.md` §Kinds. Verification: one valid
fixture per recognised kind; one invalid fixture per required attribute; one valid fixture of an
unrecognised kind.

**Correction to the record (SC-FD-A1)**: SC-Q5's recommendation said M1's send and receive spans
already carry the destination name. They do not: soorma-sdk @ `226a037` emits `send` and `receive`
with only `messaging.operation.type`, `messaging.operation.name` and `messaging.system`
(`typescript/src/tracing.ts:54` to `58`, `91` to `93`, `137` to `139`; `python/src/soorma/_tracing.py:177`
to `178`, `206` to `211`). The rule above follows OBS §7a §1 ("then the event's destination name"),
not M1. **SC-Q5 A stands** (SC-FD-A1 A, RV37); this correction stays on the record.

**BR-SC-03: Identifiers.** A trace identifier is U1's `TraceIdentifier` and a span identifier U1's
`SpanIdentifier`, by `$ref` (SC-Q12 B):
`../../conventions/components.openapi.yaml#/components/schemas/TraceIdentifier` and `…/SpanIdentifier`.
- All zeros is malformed. The schema states it as `not: { const: "000…0" }` beside the reference.
- `parentSpanId`, when present and non-empty, is a non-zero `SpanIdentifier`. Absent or `""` marks a
  root (**Confirmed**, SC-FD-A3 A).
- A link's `traceId` and `spanId` follow the same rules.
- **Hex is lowercase only** (SC-FD-A4 A, RV37), as U1's pattern states. **Departure from OTLP**, stated
  in `span-contract.md` §Departures: OTLP 1.12.0 § *JSON Protobuf Encoding*
  (<https://opentelemetry.io/docs/specs/otlp/>) makes `traceId` and `spanId` "case-insensitive
  hex-encoded strings". v1 rejects an uppercase identifier per item. **Reason**: OBS FR-008 judges an
  identifier "well-formed under the trace-context standard (PF §7b)", and W3C Trace Context writes
  identifiers as lowercase hex (U1 BR-WC2-29 records `TraceIdentifier` and `SpanIdentifier` as "the W3C
  and OTLP JSON forms"; the W3C section was not re-read this round, because w3.org is outside RV37's
  network list: unverified here). One identifier definition stays (SC-Q12 B).

- An identifier sent as `""` is `identifier-malformed`, not `missing-member` (SC-FD-A16 A, RV45): it
  fails U1's `minLength` (`contract/conventions/components.openapi.yaml:241`, `249`), and U1's definition
  stays the one judge of an identifier (SC-Q12 B). This does not touch `parentSpanId`, where `""` marks a
  root (above).

Implementation: `span-item.schema.json` `$defs/Span`, `$defs/SpanLink`; `validator.ts:106` applying
`toDefsRefs` (foreseen change F3). Verification: invalid fixtures `identifier-zero`,
`identifier-malformed` (trace, span, parent, link), and `identifier-malformed--trace-empty.json` (a
span's `traceId` sent as `""`, SC-FD-A16 A); the F3 red test.

**BR-SC-04: Platform-call names (Confirmed, SC-FD-A3 A).** v1's list: `subscribe` or `subscribe {destination}`;
`acquire credential`; `renew credential`; and, for any other platform call, the client contract
operation's `operationId`. Span submission's own operation is never on the list (BR-SC-06). An
operation added in a later client contract version is recognised from the span contract version that
lists it; until then its span is recorded as asserted. Implementation: `span-contract.md` §Platform
calls; `span-item.schema.json` `$defs/Span` platform-call `if`. Verification: one valid fixture per
name; an unrecognised CLIENT name recorded as asserted (valid fixture).

**BR-SC-05: Attributes by role, at the pin.** The conventions' attributes for each role (operation,
provider, model, agent name and identifier, tool name, type and call identifier, token usage, finish
reasons, conversation identifier, error type; for messaging, destination name, operation and message
identifier) are agent-asserted and interpreted at the pinned conventions version (SC-Q8 A). The
version is pinned at U2's NFR Requirements (carried question SC-NFR-Q4). Implementation:
`span-contract.md` §Attributes and §Conventions pin. Verification: review at NFR Requirements (*(run 2; RV62)* the pins set there: NFR-SC-15, 16, SC-NFR-Q4 A and SC-NFR-Q12 A); the
fixtures use the pinned keys.
*(run 2; SC-NFR-Q12 A, which sets the pins with SC-NFR-Q4 A)* **Two pins, each moved on its own**: the
GenAI roles at **semantic-conventions-genai `v0.1.0`** (tag commit `d0e74ba6c48bcc4ded473b1828a8212f06b23753`;
Development; builds on semantic-conventions `v1.45.0`); messaging and `error.type` at **semantic-conventions
`v1.46.0`**. The role attributes above keep their names at v0.1.0, except the token-usage cache write count,
`gen_ai.usage.cache_write.input_tokens` (BR-SC-27). *(run 2; SC-NFR-Q12 A, SC-NFR-Q3 G)* **The content keys**
at the GenAI pin are nine: `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`, `gen_ai.tool.definitions`,
`gen_ai.retrieval.documents`, `gen_ai.memory.records`, `gen_ai.system_instructions`, `gen_ai.input.messages`,
`gen_ai.output.messages`, `gen_ai.prompt.variables`. Each is content (BR-SC-13), which the pin requires as
structured `AnyValue` (semantic-conventions-genai `docs/gen-ai/gen-ai-spans.md`:516-518), and is bounded by
the content budget on a span's attributes (BR-SC-17). *(run 2; SC-NFR-Q13 D, SC-NFR-Q14 B)* On a span's
attributes its value is, at the top level, the container its schema names, anything else `type` (BR-SC-19). Code Generation re-reads both pins; a newer release
found then is raised as a question, not adopted silently (SC-NFR-Q4 A). The GenAI pin's unreleased breaking
changes are recorded as a known upcoming move (`nfr-requirements.md` §5). Verification adds: the fixtures
use the nine keys at the pin; review at Code Generation's re-read.

**BR-SC-06: No span for span submission** (OBS §7a §1, CF-16). The contract states it as an emitter
obligation. Ingest cannot tell such a span apart, so it is advisory. Implementation: `span-contract.md`
§Kinds. Verification: review.

---

## Span events (OBS §7a §1; SC-Q4 A)

**BR-SC-07: The three events.** `soorma.decision`, `soorma.human_override`, `soorma.human_feedback`,
recorded on the agent-invocation span, all asserted. Name and time are structure; their attributes are
content. Implementation: `span-contract.md` §Events; `span-item.schema.json` `$defs/SpanEvent`.
Verification: a valid fixture with each event. *(run 2)* Beyond the span's events bound, the
contract-named events are carried on its continuation spans (BR-SC-33). Contract-named events take the
span's places first; unnamed events fill what is left, and those beyond are left out (806-810; FR-006
336; BR-SC-34). Verification adds TC-SC-011.

**BR-SC-08: Event names in the reserved prefix.** An event name starting `soorma.` is allowed only as
one of the three. Any other is malformed and rejects its item. Implementation: `$defs/SpanEvent.name`
`anyOf: [{ not: { pattern: "^soorma\\." } }, { enum: [the three] }]`. Verification: invalid fixture
`reserved-event-name`.

---

## Continuation spans *(run 2)* (OBS v1.1 §7a §1, §7b *Recognised Kinds*, *Compatibility Policy*)

**BR-SC-33: Continuation spans** *(run 2)*. A recognised kind, part of v1 (936-940, 957-959). Where a
span's contract-named events (the agent-invocation span's decision, override and feedback events) or its
links (on any span; a batch's link per received context, 845) are more than its count bound allows,
those beyond are carried, in order, on continuation spans, as many as needed (803; 991-1000). A
continuation:
- is kind INTERNAL, named `continue {name}`: the word, one space, then the continued span's name (803;
  SC-FD-A19 A, BR-SC-04's form). Its name bound is the span name bound plus the length of `continue `
  (9 code points), so every continuation is well-formed whatever the name it continues (SC-FD-A21 A;
  991-1000);
- is a child of the span it continues: its `parentSpanId` is that span's identifier, in the same trace
  (803);
- is within its own bounds; its start, end and status are the continued span's (803);
- carries no member the contract does not require of it (803);
- is otherwise an ordinary item: sampled, retained, removed, pinned and read as any child is. A v1
  reader reads a span's events and links across its continuations (803, 957-958).

Changing which members a continuation carries is breaking (959; BR-SC-28).

**Recognised and judged (SC-FD-A19 A, RV55)** *(run 2)*. An item is a continuation when its kind is
INTERNAL and its name begins `continue ` followed by at least one character. The prefix `continue ` on
an INTERNAL span is **reserved to continuations**, stated in `span-contract.md` §Reserved names beside
the `soorma.` prefix. Judged per item, on what one item shows:
- a parent: `parentSpanId` present and non-empty, else `missing-member`;
- no attributes, and events only the three contract-named ones (BR-SC-07), else malformed with the
  fixture reason `continuation-member` (803: no member the contract does not require of it).

Every continuation's parent is the continued span itself, never another continuation (803), so names
never grow. The cross-item points (the parent exists and bears the continued name; the same start, end
and status; the order of what it carries) need the continued span, which may sit in another
submission. They are **advisory** emitter obligations, stated as parenting is (BR-SC-15). The cost,
recorded: a tenant's own INTERNAL span named `continue …` that has a parent and attributes is rejected
with its reason.

**Its name bound (SC-FD-A21 A, RV55)** *(run 2)*. In `$defs/Span`, `name` carries `maxLength` at the
span name bound plus 9, so U1's `checkBounds` sees a bound on the string (it requires a `maxLength` on
every request-side `type: string` node, `contract/scripts/checks/rules.ts:127`). The continuation
`if`/`then` keeps that bound for continuations, and its `else` tightens every other span's `name` to the
span name bound. A JSON Schema `then` can only add constraints, so the larger bound sits on the base. The
floor is computed with the continuation's bound (BR-SC-35). Values: U2's NFR Requirements.

Implementation: `span-contract.md` §Kinds, §Continuation and §Reserved names; `span-item.schema.json`
`$defs/Span`, the continuation `if`/`then`/`else`. Verification: TC-SC-011 (a valid pair for events and
one for links, the continued name at the span name bound); invalid `missing-member--continuation-parent.json`
and `continuation-member--attribute.json`, `continuation-member--unnamed-event.json`; a valid
continuation whose name is at its own bound; an invalid non-continuation span whose name is one past the
span name bound (`member-over-bound`); U4's TC-TD-016.

---

## The reserved namespace (OBS §7a §2, §7b; FR-008; U1 BR-WC2-23; SC-Q4 A)

**BR-SC-09: Stamped attributes.** `soorma.environment`, `soorma.logical_agent`, `soorma.instance`,
`soorma.class`, `soorma.content_state`, `soorma.recorded_at`, `soorma.span_contract_version`. Set only
by the platform at ingest (U4). Implementation: `span-contract.md` §Reserved names. Verification: the
list is in `structure.json` (BR-SC-14); U4 stamps them.

**BR-SC-10: A reserved key is rejected.** An attribute key starting `soorma.` on a span, an event, or a
link rejects its item. Implementation: `$defs/KeyValue` in the item's attribute arrays,
`key: { not: { pattern: "^soorma\\." } }`. Verification: invalid fixtures `reserved-attribute` (span,
event, link).

**BR-SC-11: On a resource or scope.** A reserved key on a resource or scope rejects every item under
it. An item is judged as (resource, scope, span), so the item is well-formed only if all three are.
Implementation: `span-contract.md` §Item judgement; `$defs/Resource` and `$defs/InstrumentationScope`
apply BR-SC-10. Verification: invalid fixtures `reserved-attribute--resource` and `--scope`, each with
two spans under it, both listed as rejected.

Sources for BR-SC-11a and 11b: the OpenTelemetry Specification @
`0600e6cfbf0b01174c853d478395bc1a099547fa`, `specification/common/README.md` § *Attribute* (line 196):
"The attribute key MUST be a non-`null` and non-empty string"; § *Attribute Collections* (lines 253 to
260): "Implementation MUST by default enforce that the exported attribute collections contain only
unique keys", and "Setting an attribute with the same key as an existing attribute SHOULD overwrite the
existing attribute's value". OTLP 1.12.0 (opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`,
`docs/specification.md`) sets no rule on either.

**BR-SC-11a: An empty attribute key is dropped, not judged** (SC-FD-A10 B, RV43). The schema accepts an
attribute whose `key` is `""`, on a span, an event, a link, the scope or the resource; the item is
accepted. U4 drops that attribute before recording and logs a warning, as for unknown members and the
Profiling-only members (SC-FD-A9 A), so nothing the platform records has an empty key. An attribute sent
with `keyStrindex` has an empty `key` ("key MUST be empty if key_strindex is non-zero",
`common.proto:88`), so it is dropped whole: `keyStrindex` (SC-FD-A9 A) and the attribute with it. No
departure. An empty key cannot be a reserved, recognising or required key, so no judgement the schema
makes depends on it. The attribute still counts toward the item's bounds as sent (BR-SC-17).
Implementation: `span-contract.md` §Attributes; `$defs/KeyValue` (no `minLength` on `key`).
Verification: valid fixtures `{nn}-attribute-key-empty.json` (an empty key on a span, an event and a
link) and `{nn}-key-strindex.json` (an attribute sent with `keyStrindex` and an empty `key`); U4's tests
prove the drop and the warning.

**BR-SC-11b: A key the contract names appears at most once in a span's attributes** (SC-FD-A11 B, RV43).
The capped keys are the recognising operation attributes (the GenAI operation attribute and the
messaging operation type, BR-SC-02) and the required attributes by kind (the agent's name, the model
requested, the tool's name, the destination name, BR-SC-02), as keys at the pin (SC-NFR-Q4). Reserved
keys are already rejected (BR-SC-10). On every span, each capped key is bounded by `contains` (the key)
with `minContains` 0 and `maxContains` 1, so the cap never makes a key required; whether a key is
required stays BR-SC-02's. A second occurrence of a capped key rejects the item, with the new fixture
reason `attribute-key-repeated` (joining SC-FD-A3 A's list). Recognition and the required checks then
see one value. Any other repeat is accepted and recorded as sent: a key the contract does not name, in
any attribute collection, or a capped key repeated on an event, a link, the scope or the resource, where
no judgement reads it. No departure: the specification's uniqueness rule binds exporters, and OTLP sets no receiver rule.
Implementation: `span-item.schema.json` `$defs/Span` (`allOf` of one `contains`/`minContains`/`maxContains`
per capped key); `span-contract.md` §Attributes. Verification:
- invalid: `attribute-key-repeated--operation.json` (the GenAI operation attribute twice, with two
  values) and `attribute-key-repeated--required.json` (an agent-invocation span with the agent's name
  twice);
- valid: `{nn}-capped-key-absent.json` (an unrecognised span carrying none of the capped keys, proving
  the cap requires nothing) and `{nn}-attribute-key-repeated-uncapped.json` (a key the contract does not
  name, repeated on a span, accepted).

*(run 2; SC-NFR-Q3 G)* **The nine content keys (BR-SC-05) join the capped keys** on a span's attributes, by
the same `contains`/`minContains` 0/`maxContains` 1 mechanism and the same reason `attribute-key-repeated`,
so the content budget (BR-SC-17) applies once per key. Verification adds the invalid
`attribute-key-repeated--content.json` (`gen_ai.output.messages` twice on one span).

**Proved at Code Generation, test-first**: U1's validator is Ajv2020 (`contract/scripts/validator.ts:16`,
`103`), which has `minContains` and `maxContains`; whether U1's checks (`contract/scripts/checks/rules.ts`)
accept them as written is unproven. A red test shows it first. If U1's checks reject them, that is a
stop at Code Generation (a change to U1's checks is not a foreseen change, F1 to F3).

**BR-SC-12: The class.** `soorma.class`, platform-set, values `asserted` and `observed`, open: readers
tolerate unknown values (OBS §7b; I7). Implementation: `span-contract.md` §Class. Verification: review.

**Departure from `contract-design.md` §6** (approved at Application Design, not edited here):
§6 named the three events without a prefix. SC-Q4 A prefixes them with `soorma.`, following OBS §7a §1
("in the platform's reserved namespace"). Listed at the gate.

---

## The structure/content line (OBS §7a; SC-Q7 A)

**BR-SC-13: Structure is listed; everything else is content.** Drawn by name and role, never by a
value (I9). Implementation: `span-contract.md` §Structure and content. Verification: review.

**BR-SC-14: The list, as data.** `structure.json` lists, by OTLP member and by attribute key at the
pin: the identifiers, parent and links; name, kind, start, end and status; every reserved name; the
GenAI and messaging roles OBS §7a lists; an event's name and time. Its shape is **Confirmed**
(SC-FD-A3 A). U4 applies it under the capture setting and content removal. Implementation:
`structure.json`. Verification: the protection check (BR-SC-29): moving a key across the line fails it.

---

## Parenting and links (OBS §7a §3; FR-005)

**BR-SC-15: Child of the received context.** The rules of OBS §7a §3's table, stated in
`span-contract.md` §Parenting with the departure from OpenTelemetry's ambient parenting and its reason.
Ingest cannot verify parenting, so it is an emitter obligation, advisory. Implementation:
`span-contract.md` §Parenting. Verification: valid fixtures showing a forwarded hop (receive and send
children of the received context, a link to the active span) and a batch (links only).

---

## Bounds (SC-Q11 A, SC-Q13 A)

**BR-SC-16: Every request-side string and array is bounded**, under U1's `checkBounds` as written. The
bounded members are listed in SC-Q11. The values are set at U2's NFR Requirements (SC-NFR-Q1).
Implementation: `span-item.schema.json`. Verification: `checks.test.ts` ("the unchanged contract passes
every check"), unedited. *(run 2)* OBS v1.1 makes this the PRD's rule: every member the contract defines
carries a member bound, each value on its own and each repeated member's count, wherever it sits: the
item's attributes, each event's and each link's attributes, the resource's and the scope's attributes,
and the item's events and links (972; glossary 2081, 2082). The set is the one U1's `checkBounds`
already requires. The group arrays are BR-SC-18 and SC-FD-A18. Verification adds TC-SC-008.

**BR-SC-17: A bound inside an item is part of well-formedness** (SC-Q13 A). An item over a bound
inside it is rejected per item with its reason. Implementation: the schema's `maxLength` and `maxItems`
inside `Span`, `SpanEvent`, `SpanLink`, `Resource`, `InstrumentationScope`. Verification: invalid
fixtures `over-bound` (name, attribute count, string value). *(run 2)* OBS v1.1 confirms it: an item with
a member beyond its bound is **malformed**, rejected per item with its reason (972; FR-008 354). **The
fixture reason is renamed `member-over-bound`** (SC-FD-A20 A, RV55; no fixture is released yet), so it is
not misread as *beyond bound*. U4 names its wire value (SC-FD-A3 A item 6 stands for it). **`AnyValue` nesting depth is now bounded in v1**, no longer a choice:
the floor rests on every defined member being bounded, in size and, for a repeated member, in how many it
holds, and an unbounded depth leaves no maximum-size well-formed item (984-990). How the depth is
expressed and its value stay at NFR Requirements (SC-NFR-Q3; *(run 2; RV62)* set there: NFR-SC-07, 08 and §4, SC-NFR-Q3 G). Verification adds TC-SC-012.
*(run 2; SC-NFR-Q3 G, SC-NFR-Q1 G)* **Depth and the content budget.** An attribute value is depth 1 (a
primitive, or an `arrayValue` or `kvlistValue` of primitives), unrolled in the schema, except a content key's
value on a span's attributes (BR-SC-05): that value is at most **8 containers deep**, unrolled to eight
levels, and within a **content budget Bc = 98,304 bytes** under SC-NFR-Q7 A's measure. On events, links, the
resource and the scope, the content keys take the general bounds. Inside a content value, every string is at
most Bc code points and every array and key-value list at most ⌊Bc/3⌋ = 32,768 entries: ceilings for U1's
`checkBounds`, which the budget always binds before. An item whose content value is deeper or over Bc is
`member-over-bound`. **The budget is the one bound not expressed as `maxLength` or `maxItems`**: JSON Schema
cannot state a byte size, and Ajv strict admits no custom keyword (NFR-WC-10). It is published in
`bounds.json` and judged in code after the schema: by U2's protection check over the fixtures
(`checks/span-contract.ts`, BR-SC-29), and by U4 at ingest (DO-9). Implementation adds the content `$defs`
(BR-SC-31). Verification adds the invalid `member-over-bound--depth.json` (a general value at depth 2),
`member-over-bound--content-depth.json` (depth 9) and `member-over-bound--content-budget.json` (Bc + 1 bytes;
Ajv passes, the budget judge rejects); the valid `{nn}-content-at-budget.json` (exactly Bc bytes; *(run 2;
SC-NFR-Q13 D)* its value the container its key's schema names) and
`{nn}-content-output-messages-reasoning.json` (a structured output message with a reasoning part).

**BR-SC-18: The item bound** *(run 2; rewritten. Run 1's text: "Submission-level counts. Unbuilt under
GAP-SC-001, option D (RV37)", with the three `maxItems`, the invalid fixture
`over-bound--submission-count`, and the L1 row 10 and SECURITY-05 clause held. GAP-SC-001 is answered by
OBS v1.1, so option D comes out)*. Span contract v1 states an **item bound**: the number of items (spans)
one submission carries (971; glossary 2080). The count runs over **every** item, whatever its validity, in
**submission order**: document order, depth first, each resource group in turn, within it each scope
group, within that each span (975-980; glossary 2085). The items from the one after the bound onward are
rejected per item with the reason ***beyond bound***, distinct from *malformed*: such an item may be
well-formed, and can be submitted again (971; glossary 2086). Items within the bound are judged as
`business-logic-model.md` §1 states; items beyond it are not judged for their form. The rest of the
submission is judged as before (971).

**Group bounds** (981-983): `resourceSpans`, `scopeSpans` and `spans` are request-side arrays, so U1's
`checkBounds` requires each to carry a bound (BR-SC-16). Each must admit any submission within the item
bound, so that no group bound rejects an item the item bound admits. **How (SC-FD-A18 A, RV55)** *(run 2)*:
each group array's `maxItems` is **at least the body bound divided by 2**, because every array entry takes
at least two bytes with its separator. No body within the body bound can reach a group bound, and the
body bound, checked first (M2-TECH-10), always binds before one does. `span-contract.md` §Bounds states
it as a relation; the values are set at NFR with the body bound (*(run 2; RV62)* set there: NFR-SC-04 and NFR-SC-03, SC-NFR-Q1 G), and the relation is kept on every
change (BR-SC-28, 35).

**Where the count is made (SC-FD-A17 A, RV55)** *(run 2)*. `span-contract.md` §Bounds states the count
and submission order as a walk over JSON pointers: the entries of each `spans` array, in document order,
depth first through `resourceSpans` and `scopeSpans`. **U4 counts at ingest, before items are judged**
(its order among the whole-submission checks is U4's). U2 ships `fixtures/submission-order/`: whole
requests of awkward shapes (several resource groups, an empty scope group, malformed and non-object
entries among the spans), each with the list of its item pointers in submission order. U2's check
verifies each list by a depth-first walk (BR-SC-29). The fixtures state no bound value and no expected
outcome, so raising the value (compatible, 954) changes none. Consumers (U4's TC-TD-013, soorma-sdk's
splitter) apply the published value to the list. These fixtures sit outside the per-item valid/invalid
fixture test. Option D's `over-bound--submission-count` fixture is not built.

**The reason (SC-FD-A20 A, RV55)** *(run 2)*. `span-contract.md` §Bounds states the **wire value
`beyond_bound`** (snake case, as U1's codes are in `contract/conventions/errors.md`), which U4's response
schema must carry for an item beyond the item bound, distinct from every malformed reason (971). The
fixture reason name is `beyond-bound`; no v1 fixture carries it, since the order fixtures state no
outcome (SC-FD-A17 A). **SC-FD-A3 A item 6 yields for this one reason**, by the human's decision (RV55,
audit 2026-12-21T07:21:41Z): U4 still names every other wire reason. The value of the item bound is U2's
NFR Requirements (SC-NFR-Q1).

Implementation: `span-contract.md` §Bounds; `fixtures/submission-order/`. Verification: TC-SC-008; U2's
check over the order fixtures (BR-SC-29); U4's TC-TD-013.

**BR-SC-32: The body bound** *(run 2)*. Span contract v1 states a **body bound**: the size of one
submission's body (973; glossary 2083). Beyond it the submission is refused whole, and nothing is
recorded (973; FR-008 354). The contract states it and publishes its value with the version
(BR-SC-35); U4 enforces it, checking the size first (M2-TECH-10; `contract/conventions/errors.md`
*Check order* step 1, `payload_too_large`). Members the contract does not define carry no bound of their
own; their bytes count against the body bound (1001-1003). It passes OBS §12's splitting test, so it is
not a numeric cap (1865-1880). Value: U2's NFR Requirements (SC-NFR-Q1). Implementation:
`span-contract.md` §Bounds. Verification: TC-SC-008; U4's TC-TD-014.

**BR-SC-34: What the SDK owes the bounds** *(run 2)*, stated in `span-contract.md` §Obligations as a
conforming SDK's obligations. soorma-sdk builds them; U2 decides nothing for soorma-sdk:
- emit every member within its bound (906); bring a content value within its bound before submitting,
  keeping the item (972; FR-004 318);
- where a repeated member holds more than its bound allows, keep the item and leave out tenant-defined
  attributes and events the contract does not name (an event left out goes whole), never a structure
  member or a contract-named event; count what it leaves out and expose the count locally, with no record
  change (972; 806-810);
- carry contract-named events and links beyond a count on continuation spans (972; BR-SC-33);
- send no member the contract does not define (1001-1003);
- submit within the item bound and the body bound, splitting each export under them, and never retry an
  over-size body as it was (908; FR-024 498).
- *(run 2; SC-NFR-Q3 G)* record each content key (BR-SC-05) in the structured form the GenAI pin requires
  and bring it within the content budget and depth (BR-SC-17) before submitting, keeping the item: truncate
  individual contents while keeping the JSON structure (semantic-conventions-genai `gen-ai-spans.md`:526-527),
  filter output messages (138-141) or leave out optional properties (165-167). soorma-sdk's truncation is its
  seam.
- *(run 2; SC-NFR-Q13 D, SC-NFR-Q14 B)* **content shaping**: set a content key only to the container its
  schema names (BR-SC-19), never a top-level primitive, the other container or an empty value, since
  each loses the whole item (OBS 1338, 2173). Deserialize a string for `gen_ai.tool.call.arguments` and
  `gen_ai.tool.call.result` (registry 380-382, 394-396); where that fails, leave the attribute out or
  wrap the string in a `kvlistValue` (*mine*: a wrapped string conforms, those schemas setting
  `additionalProperties` true). With nothing to record, leave the attribute out (`NO_CONTENT`, the default,
  `gen-ai-spans.md`:562); the SDK pipeline passes an empty value on (`specification/common/README.md`:61-63).
  Which of leaving out or wrapping is soorma-sdk's choice: **content shaping is soorma-sdk's seam**, beside
  its splitter and truncation (`nfr-requirements.md` NFR-SC-14).

The server enforces every bound whatever the client does (M2-FR-17). Implementation: `span-contract.md`
§Obligations. Verification: TC-SC-014.

**BR-SC-35: Bounds published per version, under three constraints** *(run 2)*. Each span contract version
publishes its bounds: the item bound, every member bound and the body bound (1020-1022). A submission is
judged under the bounds of the version it declares (1011; BR-SC-23). The values are set at U2's NFR
Requirements (SC-NFR-Q1), and must keep:
- **the floor**: the body bound admits any single maximum-size well-formed item, counting only the
  members the contract defines, submitted alone with its groups (984-990);
- **one of each** (Q13 A): each value's bound admits its well-formed size, and each repeated member's
  bound admits one of each member the contract requires or names there (991-1000), a continuation's name
  included: its bound is the span name bound plus 9 (SC-FD-A21 A; BR-SC-33);
- **grouping**: group bounds admit any submission within the item bound (981-983), held by each group
  array's `maxItems` being at least the body bound divided by 2 (SC-FD-A18 A; BR-SC-18).

A member a later version defines carries a bound from that version on (1010). Implementation:
`span-contract.md` §Bounds, the values in a table per version (its form at NFR; *(run 2; RV62)* set there: NFR-SC-11, SC-NFR-Q10 A). Verification: TC-SC-008,
TC-SC-009, TC-SC-010; U4's TC-TD-017.
*(run 2; SC-NFR-Q10 A)* **The form**: `bounds.json` holds every value of v1 and `span-contract.md` §Bounds
the table and the measure; a contract check asserts every `maxLength` and `maxItems` in the schema equals its
`bounds.json` entry and that the table agrees. U4 reads the body bound and Bc from it; soorma-sdk reads the
same file. *(run 2; SC-NFR-Q1 G)* The values are `nfr-requirements.md` §3. *(run 2; SC-NFR-Q11 A, with
SC-NFR-Q3 G)* **Verification adds a fail-closed floor check** in `check:contract`: it computes the
maximum-size item from the schema's own `maxLength` and `maxItems`, counting Bc once per content key in place
of the content ceilings, and asserts the floor ≤ the body bound; each group `maxItems` ≥ the body bound ÷ 2;
the continuation name bound = the span name bound + 9; the span name bound ≥ the longest recognised
operation + 1 + the string bound; one of each; and that the content ceilings never bind before the budget.

BR-SC-32 to 35 are numbered after BR-SC-31 so that no existing ID changes.

**BR-SC-19: Encodings** (OTLP 1.12.0 § *JSON Protobuf Encoding*, derived):
- *(run 2; SC-NFR-Q8 A)* **An `AnyValue` carries at most one value member** (OTLP's `oneof` of eight; a
  conforming ProtoJSON serializer "MUST NOT emit ... multiple fields within the same `oneof`",
  <https://protobuf.dev/programming-guides/json/>, read 2026-12-20). Two or more make the item malformed,
  reason `type`; an empty `AnyValue` stays accepted. It holds at every level, the content levels included.
  Implementation: `$defs/AnyValue` and each content level, the form built test-first at Code Generation.
  Verification adds the invalid `type--any-value-two-members.json`. *(run 2; SC-NFR-Q14 B)* **One place
  an empty `AnyValue` is malformed: a content key's top level** (next bullet); SC-NFR-Q8 A stands
  everywhere else, nested content levels included;
- *(run 2; SC-NFR-Q13 D, SC-NFR-Q14 B)* **A content key's top-level form.** On a span's attributes, the
  value of each of the nine content keys (BR-SC-05) carries exactly one value member at its top level,
  and it is the container that key's JSON schema names at the GenAI pin: `arrayValue` for
  `gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.system_instructions`, `gen_ai.tool.definitions`,
  `gen_ai.retrieval.documents` and `gen_ai.memory.records`; `kvlistValue` for `gen_ai.tool.call.arguments`,
  `gen_ai.tool.call.result` and `gen_ai.prompt.variables`. A top-level primitive (`stringValue`,
  `boolValue`, `intValue`, `doubleValue`, `bytesValue`, `stringValueStrindex`; SC-NFR-Q13 D), the other
  container (SC-NFR-Q13 D) or an empty `AnyValue` (SC-NFR-Q14 B) makes the item malformed, reason
  `type`, per item (OBS 354, 1338). The reason: none conforms to the key's schema, and the pin requires
  each key "recorded as an AnyValue conforming to its JSON schema" (`gen-ai-spans.md`:516-518; the
  registry lines in `nfr-requirements.md` NFR-SC-08). Levels 2 to 8 judge no form; a nested empty
  `AnyValue` stays accepted. The check is by key and member, never by value (I9). It is narrower than
  OTLP's `AnyValue` ("valid for all values to be unspecified", `common.proto`:29-30 @
  `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`, and a `oneof` of eight), on these nine keys on a span
  only, so it is stated in `span-contract.md` §Departures beside the closed `kind` and `status.code`
  ranges, with that reason. §Departures also records SC-NFR-Q14 B's own note: it departs from the
  specification's "AnyValues expressing an empty value ... MUST be stored and passed on"
  (`specification/common/README.md`:61-63 @ `0600e6cfbf0b01174c853d478395bc1a099547fa`) for these nine
  keys only, a line that binds the API and SDK pipeline. It is **not** a departure from that page's
  "Empty Values" (152-155), which sits under "AnyValue representation for non-OTLP protocols" (102)
  and governs a string encoding; OTLP/JSON carries `AnyValue` natively. Implementation: the two
  top-level content entries (BR-SC-31), each requiring exactly one value member, its container;
  `span-contract.md` §Attributes (the form per key) and §Departures. Verification adds the invalid
  `type--content-top-level-primitive.json` (a `stringValue` on `gen_ai.input.messages`; a second on
  `gen_ai.tool.call.arguments`), `type--content-container-kind.json` (a `kvlistValue` on
  `gen_ai.input.messages`) and `type--content-empty-value.json` (an empty `AnyValue` on
  `gen_ai.input.messages`; a second on `gen_ai.tool.call.result`). U4 needs no step of its own: the schema
  it applies carries the form (DO-9);
- `kind` and `status.code` are integers; enum name strings are malformed. `kind` is 1 to 5 (BR-SC-01);
  **a `kind` outside 1 to 5 is malformed (`type`)** (SC-FD-A16 A, RV45), `0` (`SPAN_KIND_UNSPECIFIED`,
  `opentelemetry/proto/trace/v1/trace.proto:158` @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`)
  included, as for `status.code`; an absent `kind` is `missing-member` (BR-SC-01).
  **`status.code` is 0 to 2, closed** (SC-FD-A13 A, RV43): `STATUS_CODE_UNSET` 0, `STATUS_CODE_OK` 1,
  `STATUS_CODE_ERROR` 2 (opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`,
  `opentelemetry/proto/trace/v1/trace.proto:333` to `340`); a value outside is malformed (`type`); an
  absent `code`, or an absent `status`, means 0. A code OTLP adds later is accepted from the span
  contract version that lists it. The proto is `proto3` (`trace.proto:15`), whose enums are open: "Open
  enums will parse the value 2 and store it directly in the field" (<https://protobuf.dev/programming-guides/enum/>,
  § *Definitions*), and "Proto3 and editions use open enums" (§ *History*), read 2026-12-20. Both closed
  ranges, `kind`'s and `status.code`'s, are therefore narrower than a protobuf parser, stated in
  `span-contract.md` §Departures beside the plain-digits rule (SC-FD-A7 A), with the reason: a value the
  platform's readers cannot interpret is a fault the sender can fix;
- `startTimeUnixNano`, `endTimeUnixNano`, an event's `timeUnixNano` and `intValue` are 64-bit
  integers, sent as decimal strings; OTLP also accepts numbers on decoding, so the schema accepts both
  forms:
  - **the timestamps are unsigned** (`fixed64`: `start_time_unix_nano`, `end_time_unix_nano`, the
    event's `time_unix_nano`; opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`, `opentelemetry/proto/trace/v1/trace.proto:194`, `202`, `226`):
    a decimal string or a non-negative integer (**Confirmed**, SC-FD-A3 A). A time of `0` or `"0"` is
    the proto3 default and counts as absent (`missing-member`, BR-SC-01, SC-FD-A15 B), so an accepted
    time is 1 or more;
  - **`intValue` is signed** (`int64 int_value = 3`; opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`,
    `opentelemetry/proto/common/v1/common.proto:34`): a decimal string or an integer of either sign
    (**Confirmed**, SC-FD-A5 A, RV38). This corrects SC-FD-A3 item 4, which gave `intValue` the
    timestamps' non-negative form;
  - **the string form is the exact range, in the schema** (SC-FD-A6 C, RV40): an exact-range pattern
    that matches the canonical decimal digits of every value in the type's range and nothing else, with
    `maxLength` 20 for both (`-9223372036854775808` and `18446744073709551615` are 20 characters; this
    replaces SC-FD-A5's `maxLength` 21 and the digit-count patterns `^[0-9]{1,20}$` and
    `^-?[0-9]{1,20}$`):
    - `fixed64`: 0 to 18446744073709551615;
    - `int64`: -9223372036854775808 to 9223372036854775807.

    Each pattern is a union of digit-range alternatives generated from the range, and must pass U1's
    pattern checker as written (`contract/scripts/checks/regex.ts`, `patternProblems`). The RV39 probe
    did both: `patternProblems` returned `[]` for each pattern, and each matched exactly its range over
    the boundary values and 200000 random values. The probe is scratch, not a contract file; Code
    Generation builds the patterns test-first.

    ProtoJSON's quoted limits are these ranges: protocolbuffers/protobuf @ `20dfe2534ce6e21747915d293b49d606d0dac741`,
    `conformance/binary_json_conformance_suite.cc:3266` to `3274` (quoted `int64` maximum and minimum,
    quoted `uint64` maximum: valid) and `3311` to `3318` (a quoted value one past each limit: a parse
    failure);
  - **the number form is read as ProtoJSON reads it, up to the conformance suite's limits** (SC-FD-A6 C,
    RV40). ProtoJSON: "When parsing a bare number when expecting an int64, the implementation should
    coerce that value to double-precision" (<https://protobuf.dev/programming-guides/json/>, § *Strings
    for int64*). The schema's `minimum` and `maximum` are the limits the conformance suite holds every
    parser to for unquoted values (protocolbuffers/protobuf @ `20dfe2534ce6e21747915d293b49d606d0dac741`,
    `conformance/binary_json_conformance_suite.cc:3275` to `3291`):
    - `int64` (`intValue`): -9223372036854775808 to 9223372036854774784;
    - `fixed64` (the timestamps): 0 to 18446744073709549568; 0 is absent (SC-FD-A15 B), so a
      timestamp is accepted from 1.

    The suite calls 9223372036854774784 "the largest Int64 which can be exactly represented within an
    IEEE-754 64-bit float, which is the expected level of interoperability guarantee. Larger values may
    work in some implementations, but should not be relied upon". No departure from ProtoJSON;
  - **known effect: a number above 2^53 is recorded at double precision** (SC-FD-A6 C). U4 records the
    value as read, so a current timestamp sent as a number is kept to the nearest 256 ns. The string
    form is exact, which is why OTLP sends strings. The one exporter read that sends timestamps as
    numbers, opentelemetry-js on a runtime without `BigInt`, has already rounded them to a double
    (opentelemetry-js @ `a87d84147cf5f66c6a9155ff73f0aa594f73388f`,
    `experimental/packages/otlp-transformer/src/common/utils.ts:30` to `36`). A second known effect: a
    validator that reads numbers exactly (Python's `json`) and one that reads doubles (JavaScript)
    disagree on numbers up to 1,024 beyond each limit. Only a timestamp after the year 2554 or an
    integer attribute near ±9.2 × 10^18 reaches that band. Ingest's validator is the judge (SC-FD-A6);
  - **the string form is plain canonical digits only** (SC-FD-A7 A, RV40). The patterns reject `1e2`,
    `100.0`, `01`, `+1`, `-0` and the empty string. **This departs from ProtoJSON's parser rule**, which
    accepts "Exponent notation (such as `1e2`) ... in both quoted and unquoted forms"
    (§ *Representation of each type*) and "Zero fractional portions" (§ *Out of range numeric values*),
    <https://protobuf.dev/programming-guides/json/>. Stated in `span-contract.md` §Departures with its
    reason: ProtoJSON serializers emit plain decimal strings (§ *Strings for int64*), as both exporters
    read do (opentelemetry-js `BigInt.toString()`, `utils.ts:32`; opentelemetry-python `str(value)`,
    opentelemetry-python @ `10d88a1ef309ae7abc117b1af4d8e1dd0b6042e9`,
    `opentelemetry-proto-json/src/opentelemetry/proto_json/_json_codec.py:88`). The judgement stays in
    the schema. The number form is not narrowed: an unquoted `1e2` or `100.0` is a JSON number with a
    zero fractional part, an `integer` under JSON Schema 2020-12, judged by `minimum` and `maximum`;
  - **the 32-bit members take a number or a plain-digit string, within the exact range** (SC-FD-A8 A,
    RV41). The members, at opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`:
    - `fixed32` `flags`: a span's and a link's (`opentelemetry/proto/trace/v1/trace.proto:138`, `294`),
      0 to 4294967295;
    - `uint32` `droppedAttributesCount` (a span's, an event's, a link's, the scope's and the resource's:
      `trace.proto:220`, `240`, `273`; `opentelemetry/proto/common/v1/common.proto:123`;
      `opentelemetry/proto/resource/v1/resource.proto:37`), `droppedEventsCount` (`trace.proto:248`) and
      `droppedLinksCount` (`trace.proto:303`), 0 to 4294967295;
    - `int32` `stringValueStrindex` and `keyStrindex` (`common.proto:51`, `100`), -2147483648 to
      2147483647. **Accepted, then treated as absent** (SC-FD-A9 A, RV42): the schema judges their form
      (this rule) and nothing else; U4 drops them before recording, as for unknown members, and logs
      their presence as a warning. No departure: the proto marks them Profiling-only, Status Alpha,
      "[Since v1.10.0]", and says "Implementers of OTLP receivers for signals other than Profiling
      should treat the presence of this value as a non-fatal issue. Log an error or warning ... and
      process the data as if this value were absent or empty" (`common.proto:39` to `51`, `88` to
      `100`). The proto's versions are OTLP's: the repository's `README.md:17` (same commit) names
      `docs/specification.md`, in that repository, as the OTLP specification, so v1.10.0 precedes the
      OTLP 1.12.0 this contract names. An attribute sent with `keyStrindex` has an empty `key` ("key
      MUST be empty if key_strindex is non-zero", `common.proto:88`), so U4 drops that attribute whole
      (BR-SC-11a, SC-FD-A10 B).

    ProtoJSON, <https://protobuf.dev/programming-guides/json/>, § *Format Description* ›
    *Representation of each type*, row `int32, fixed32, uint32`: "JSON value will be a number. Either
    numbers or strings are accepted. Empty strings are invalid. Exponent notation (such as `1e2`) is
    accepted in both quoted and unquoted forms" (read 2026-12-20). The number form is judged by
    `minimum` and `maximum`; every 32-bit value is exact in a double, so neither of SC-FD-A6 C's known
    effects applies. The string form is an exact-range pattern in plain canonical digits, `maxLength` 10
    (`fixed32`, `uint32`: `4294967295`) and 11 (`int32`: `-2147483648`), built and checked as the
    64-bit patterns are (U1's `patternProblems`). The plain-digits departure from ProtoJSON's parser
    rule (SC-FD-A7 A) covers these strings too, stated once in `span-contract.md` §Departures;
- *(CG-SC-A11 B, RV76)* **`boolValue` is a JSON boolean, and `doubleValue` is a JSON number or one of
  the strings `"NaN"`, `"Infinity"` and `"-Infinity"`, at every `AnyValue` level; any other form, a
  quoted number included, is malformed (`type`), a departure from ProtoJSON's parser rule ("Either numbers
  or strings are accepted", `protocolbuffers/protocolbuffers.github.io` @
  `d75b49a09168103d132dcccf7dc9d6e126ba1f98`, `content/programming-guides/json.md`:143 to 150) stated in
  `span-contract.md` §Departures beside SC-FD-A7 A's;**
- keys are lowerCamelCase.

**Unknown members are ignored, never judged and never recorded** (SC-FD-A2 B, RV37). The schema allows
members it does not define; the known members are OTLP's at the version `span-contract.md` names
(SC-NFR-Q6), *(CG-SC-A13 A, A14 A; RV76)* except `Resource.entityRefs` and `Span.type` (OTLP 1.12.0,
Status Development; opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`,
`opentelemetry/proto/resource/v1/resource.proto`:46, `opentelemetry/proto/trace/v1/trace.proto`:320),
which v1 does not define and ignores as it ignores unknown members. **U1's closed-body rule does not apply to the OTLP body**: `contract/conventions/README.md:59`
("Request bodies are closed: a member a request schema does not define is `unknown_field`") yields to
OTLP 1.12.0 § *JSON Protobuf Encoding* (<https://opentelemetry.io/docs/specs/otlp/>): "OTLP/JSON
receivers MUST ignore message fields with unknown names and MUST unmarshal the message as if the unknown
field was not present in the payload", which "ensures that adding new fields to OTLP messages does not
break existing receivers". U1 chose OTLP as the body (BR-WC2-24), so its receiver rule governs. A
stamped name smuggled in still fails, because stamped names are attribute keys (BR-SC-10). U4 drops
unknown members before recording. Stated in `span-contract.md` §Departures. U4 also drops the
Profiling-only members `stringValueStrindex` and `keyStrindex` before recording, and logs their presence
as a warning (SC-FD-A9 A; their form is judged, BR-SC-19), and drops an attribute with an empty key, with
a warning (BR-SC-11a, SC-FD-A10 B).

Implementation: `span-item.schema.json` (`$defs` for the `int64`, `fixed64`, `int32`, `uint32` and
`fixed32` forms, each a `oneOf` of the exact-range string and the bounded integer); `span-contract.md` §Encodings and §Departures (the
plain-digits rule). Verification, under the SC-FD-A3 A naming, the `nn` numbers assigned at Code Generation:
- valid: both timestamp forms, and a negative `intValue` in both forms (SC-FD-A5 A);
- valid, the string limits: `{nn}-fixed64-string-limits.json` (timestamps `"1"`, the lowest accepted
  under SC-FD-A15 B, RV44, and
  `"18446744073709551615"`) and `{nn}-int64-string-limits.json` (`intValue` `"9223372036854775807"`
  and `"-9223372036854775808"`);
- valid, the number limits: `{nn}-fixed64-number-limits.json` (timestamps `1`, as above, and
  `18446744073709549568`) and `{nn}-int64-number-limits.json` (`intValue` `9223372036854774784` and
  `-9223372036854775808`);
- valid, a number above 2^53: `{nn}-timestamp-number-above-2-53.json`, a `startTimeUnixNano` of
  `1798000000000000001`. A double reader reads it as 1798000000000000000, the known effect;
- invalid, one past each string limit: `type--fixed64-string-over-max.json` (`"18446744073709551616"`),
  `type--fixed64-string-under-min.json` (`"-1"`, below `fixed64`'s range; `"0"` is
  `missing-member`, BR-SC-01), `type--int64-string-over-max.json`
  (`"9223372036854775808"`) and `type--int64-string-under-min.json` (`"-9223372036854775809"`);
- invalid, one past each number limit, as the next value a double can hold, so that the exact and
  double readers agree: `type--fixed64-number-over-max.json` (`18446744073709551616`, 2^64),
  `type--fixed64-number-under-min.json` (`-1`, as above), `type--int64-number-over-max.json`
  (`9223372036854775808`, 2^63) and `type--int64-number-under-min.json` (`-9223372036854777856`);
- valid, the 32-bit limits in both forms (SC-FD-A8 A): `{nn}-fixed32-limits.json` (span `flags` `0`,
  `"0"`, `4294967295` and `"4294967295"`, across spans and links), `{nn}-uint32-limits.json`
  (`droppedAttributesCount` the same four values, across a span, an event, a link, the scope and the
  resource) and `{nn}-int32-limits.json` (`stringValueStrindex` `-2147483648`, `"-2147483648"`, `2147483647`
  and `"2147483647"`, SC-FD-A9 A);
- invalid, one past each 32-bit limit in both forms: `type--fixed32-number-over-max.json`
  (`4294967296`), `type--fixed32-string-over-max.json` (`"4294967296"`),
  `type--fixed32-number-under-min.json` (`-1`), `type--fixed32-string-under-min.json` (`"-1"`); the
  same four for `uint32` on `droppedAttributesCount` (`type--uint32-...`); and for `int32` on
  `stringValueStrindex`, `type--int32-number-over-max.json` (`2147483648`), `type--int32-string-over-max.json`
  (`"2147483648"`), `type--int32-number-under-min.json` (`-2147483649`) and
  `type--int32-string-under-min.json` (`"-2147483649"`) (SC-FD-A9 A);
- invalid, a non-plain-digit 32-bit string: `type--uint32-exponent-string.json`
  (`droppedAttributesCount` `"1e2"`) and `type--fixed32-leading-zero-string.json` (`flags` `"01"`);
- invalid, the plain-digits departure: `type--exponent-string.json` (a timestamp `"1e2"`), with
  `type--fractional-string.json` (`"100.0"`), `type--leading-zero-string.json` (`"01"`),
  `type--plus-sign-string.json` (`"+1"`) and `type--negative-zero-string.json` (an `intValue` of `"-0"`);
- invalid: `type` (a string `kind`).

- `kind` (SC-FD-A16 A): invalid `type--kind-unspecified.json` (`kind` `0`) and
  `type--kind-out-of-range.json` (`kind` `6`).

- `status.code` (SC-FD-A13 A): valid `{nn}-status-code-error.json` (`code` 2); invalid
  `type--status-code-out-of-range.json` (`code` 3).

A value out of its range or not in plain digits is not of its declared type (`int64` or `fixed64`),
so these fixtures carry the confirmed reason `type`; `over-bound` is BR-SC-17's length and count bounds
(*(run 2)* renamed `member-over-bound`, SC-FD-A20 A).

---

## The sampling rule (OBS FR-009, §7a §4; SC-Q3 D)

**BR-SC-20: The rule.**
- `R` is the unsigned integer of the trace identifier's last 14 hex characters (its 56 least
  significant bits).
- The setting is an OpenTelemetry `th` value: 1 to 14 lowercase hex digits, right-padded with `0` to
  14, read as a 56-bit unsigned integer `T`. Its syntax is named `SamplingThreshold`,
  `^[0-9a-f]{1,14}$` (**Confirmed**, SC-FD-A3 A).
- **Keep iff `R >= T`.** Default `th = 0` keeps every trace.
- `p = (2^56 − T) / 2^56` is derived for display only.
- An `rv` in the trace state is ignored.
- "Keep none" is not representable. The lowest setting is `th = ffffffffffffff`, keeping `2^-56`.

The SDK at the root and ingest apply the same rule; derived items are recorded whatever it says.
Implementation: `span-contract.md` §Sampling. Verification: BR-SC-21's vectors.

**BR-SC-21: The test vectors** are (trace identifier, `th`, decision), computed by a reference
implementation of BR-SC-20 (`/tmp/rv36/vectors.py`, a scratch file; the vectors are re-derived
test-first at Code Generation). The prefix `4bf92f3577b34da6a3` is 18 hex characters of W3C's example
trace identifier.

| # | Trace identifier | `th` | `T` (14 digits) | `R` | Decision | Case |
|---|---|---|---|---|---|---|
| V1 | `4bf92f3577b34da6a300000000000000` | `0` | `00000000000000` | `00000000000000` | keep | `th = 0` keeps every trace, even `R = 0` |
| V2 | `4bf92f3577b34da6a3ffffffffffffff` | `0` | `00000000000000` | `ffffffffffffff` | keep | `th = 0`, largest `R` |
| V3 | `4bf92f3577b34da6a3ffffffffffffff` | `ffffffffffffff` | `ffffffffffffff` | `ffffffffffffff` | keep | lowest setting, `R = T` |
| V4 | `4bf92f3577b34da6a3fffffffffffffe` | `ffffffffffffff` | `ffffffffffffff` | `fffffffffffffe` | drop | lowest setting, `R = T − 1` |
| V5 | `4bf92f3577b34da6a380000000000000` | `8` | `80000000000000` | `80000000000000` | keep | short `th` padded; `R = T` |
| V6 | `4bf92f3577b34da6a37fffffffffffff` | `8` | `80000000000000` | `7fffffffffffff` | drop | short `th` padded; `R = T − 1` |
| V7 | `4bf92f3577b34da6a380000000000000` | `80` | `80000000000000` | `80000000000000` | keep | trailing zeros: `80` equals `8` |
| V8 | `4bf92f3577b34da6a3fd70a400000000` | `fd70a4` | `fd70a400000000` | `fd70a400000000` | keep | a 1% threshold, `R = T` |
| V9 | `4bf92f3577b34da6a3fd70a3ffffffff` | `fd70a4` | `fd70a400000000` | `fd70a3ffffffff` | drop | a 1% threshold, `R = T − 1` |
| V10 | `ffffffffffffffffff7fffffffffffff` | `8` | `80000000000000` | `7fffffffffffff` | drop | the high 72 bits are ignored |
| V11 | `00000000000000000080000000000000` | `8` | `80000000000000` | `80000000000000` | keep | high bits zero, identifier non-zero |

Display values: `th = 8` is `p = 0.5`; `fd70a4` is about `0.01` (`0.009999990…`).

Implementation: `fixtures/sampling/vectors.json` (**Confirmed** location, SC-FD-A3 A). Verification: a
contract test runs the reference rule over every vector; the protection check freezes the file, so a
changed decision fails (a mapping change is breaking, OBS §11).

**BR-SC-22: Seams.**
- Converting a human's `p` into `T` is U5's input form, never part of the agreement: the SDK and ingest
  both receive `T`.
- The setting's record is U5's; the settings carried on the submission response are U4's. Each carries
  `SamplingThreshold` by reference to `span-contract.md` §Sampling. Where its wire schema is defined is
  **Confirmed** (SC-FD-A3 A): the first of U4 and U5 to add it adds `SamplingThreshold` to
  `components.openapi.yaml`, as DO-7 (accepted as proposed, RV37).

---

## Version, window and change record (OBS §7b *Versioning*; FR-007; SC-Q9 A)

**BR-SC-23: Span contract versions are integers; the first is 1.** Declared on every submission in
`Soorma-Span-Contract-Version` (U1 BR-WC2-25; `contract/conventions/spans.md`). Distinct from the
envelope version and the client contract version. Implementation: `span-contract.md` §Version.
Verification: review; U4's tests refuse a missing or unaccepted header.

**BR-SC-24: The accepted set is `{1}`.** A version outside the published window refuses the whole
submission (FR-008's declared-version ground; U1's `unsupported_contract_version` with
`supportedSpanContractVersions`). The window's length is set at NFR Requirements (SC-NFR-Q5; *(run 2; RV62)* settled there: NFR-SC-17, SC-NFR-Q5 A, the length published with v2).
Implementation: `span-contract.md` §Version and window. Verification: U4's tests.

**BR-SC-25: The span changelog** is in `span-contract.md` §Changelog, starting with v1.

**BR-SC-26: `contract/CHANGELOG.md`** gets the heading `### Added by M2 U2 \`span-contract\` (for #62)`
under `0.2.0`, with one row adding span contract v1. **`contract/conventions/README.md`**'s index gets one
row. Verification: review; no `- diff` or `- fixture` line is expected, because no `*.openapi.yaml` and
no file under `contract/fixtures/` changes.

**BR-SC-27: The M1 shape is pre-contract** (FR-026). It declares no span contract version and is
owed no compatibility. Where v1 and M1 overlap, v1 keeps M1's names unless the pinned conventions
name them otherwise, and each such rename is listed as breaking in `span-contract.md` §Changelog. The
pin's renames are checked at NFR Requirements (SC-NFR-Q4; *(run 2; RV62)* NFR-SC-15, 16, SC-NFR-Q4 A and SC-NFR-Q12 A).
*(run 2; SC-NFR-Q12 A, SC-NFR-Q4 A)* Checked. At semantic-conventions `v1.46.0`, `messaging.system` is
replaced by `messaging.system.name`; v1 follows it, and §Changelog lists it as breaking against M1's shape
(1606-1609). M1 emitted no GenAI spans (1611-1612), so no GenAI difference breaks a shipped emitter;
§Changelog names v0.1.0's differences from v1.41.0 for BR-SC-05's roles: `gen_ai.usage.cache_creation.input_tokens`
becomes `gen_ai.usage.cache_write.input_tokens`; the provider value `mistral_ai` becomes `mistral`;
`gen_ai.agent.id`, `gen_ai.provider.name` and the cache token counts are removed from the internal
agent-invocation span.

---

## Compatibility and its protection (OBS §7b *Compatibility Policy*; I7; SC-Q1 A)

**BR-SC-28: The seven change rows** of OBS §7b, stated in `span-contract.md` §Compatibility. *(run 2)*
**Nine rows** at v1.1: the seven, plus raising a published bound's value (the item bound, a member bound,
the body bound), compatible provided the floor still holds, and lowering one, breaking (954-955). With
them, the statement that the continuation span is part of v1, and that changing which members a
continuation carries is breaking (957-959). Raising a member bound therefore comes with a body bound
that still admits the maximum-size well-formed item (1006-1010; BR-SC-35), and raising the body bound
comes with group bounds still at least half of it (SC-FD-A18 A). Verification adds TC-SC-013.

**BR-SC-29: The protection check.** A new check, `contract/scripts/checks/span-contract.ts`, run by
`check:contract`, reusing U1's exported `resolveBaseline`, `fixtureFindings` and
`createValidator().ajv`, unedited:
- span fixtures and `structure.json` released at a baseline tag are frozen: an edit, addition or
  removal fails;
- every valid fixture validates and every invalid fixture fails, for the reason its file name states;
- *(run 2; SC-FD-A17 A)* each `fixtures/submission-order/` list equals the depth-first walk of its
  request's `spans` entries, and the order fixtures are frozen once released, as the others are;
- no baseline found fails closed (SECURITY-15).

At `contract-v0.2.0` there is no released span baseline, so v1's files are new. Verification: the
check's own tests, red then green (`span-contract.test.ts`).

**BR-SC-30: Meaning changes are a review obligation**, as for the envelope: invisible to a syntactic
check (OBS §7b). Stated in `span-contract.md` §Compatibility.

---

## U1 conventions applied (SC-Q11 A, SC-Q12 B)

**BR-SC-31: Request side under U1's rules.** Every `$defs` entry of `span-item.schema.json` is listed in
`sides.ts` `requestSide`. The schema carries `$id`
`https://soorma.ai/contract/span-contract/v1/span-item.schema.json` and
`"$comment": "SPDX-License-Identifier: Apache-2.0"`. The `.md` carries
`<!-- SPDX-License-Identifier: Apache-2.0 -->`; `structure.json` carries a `$comment` header. No U1 rule
is edited. The `$defs` names are **Confirmed** (SC-FD-A3 A): `ExportTraceServiceRequest`, `ResourceSpans`,
`Resource`, `ScopeSpans`, `InstrumentationScope`, `Span`, `SpanEvent`, `SpanLink`, `SpanStatus`,
`KeyValue`, `AnyValue`, `ArrayValue`, `KeyValueList`, `SamplingThreshold` if kept here.
*(run 2; SC-NFR-Q3 G)* Added for the content keys' unrolled values: one entry per level,
`ContentAnyValue1` to `ContentAnyValue8` and `ContentLeafValue` (primitives only), with the content key-value
that selects them; the exact names are fixed at Code Generation under this pattern. Each is listed in
`requestSide` (F1, as written); no U1 rule is edited. *(run 2; SC-NFR-Q13 D, SC-NFR-Q14 B)* The top level
is **two entries in place of `ContentAnyValue1`**, one admitting only `arrayValue` and one only
`kvlistValue`, each selected by key (BR-SC-19) and each requiring exactly one value member; levels 2 to 8
and `ContentLeafValue` are shared. Both are listed in `requestSide` (F1, as written).

---

## Foreseen changes to U1 and M1 files (made test-first at Code Generation, not now)

| # | File (owner) | Change | Named by | Test first |
|---|---|---|---|---|
| F1 | `contract/scripts/checks/sides.ts` (U1) | One `requestSide` entry per `$defs` entry of `span-item.schema.json` | SC-Q11 A; RV36 step 3 | Red: `checks.test.ts` "the unchanged contract passes every check" fails with the schema added and no entries |
| F2 | `REUSE.toml` (repository root, M1) | One annotation: `path = "contract/span-contract/v1/fixtures/**"`, `SPDX-License-Identifier = "Apache-2.0"`, copyright `soorma.ai` | SC-Q11 A; RV36 step 3 | Red: `spdxFindingsOnDisk` reports the first fixture |
| F3 | `contract/scripts/validator.ts:106` (U1) | Apply the existing `toDefsRefs` to each `*.schema.json` before `addSchema` | SC-Q12 B; RV36 step 3 | Red: a schema file referring to a component fails to compile; green after the one-line change |
| F4 | `contract/test/checks.test.ts` `compileEveryDefinition` (U1); `contract/scripts/validator.ts` `toDefsRefs` (U1) | `compileEveryDefinition` adds the shared components document and applies `toDefsRefs` to each `*.schema.json`, as `validator.ts:104` to `110` does, with no assertion changed; `validator.ts` exports `toDefsRefs` (the `export` keyword only) | CG-SC-A10 A; RV74 step 3 | Red: `checks.test.ts` TC-WC-037 fails to resolve the span schema's `$ref` to the components; green after the change |

No other U1 or M1 file's code or tests change. `contract/CHANGELOG.md` and `contract/conventions/README.md`
are text edits U1's `0.2.0` text and SC-Q9 A provide for (BR-SC-26).

---

## Carried to U2's NFR Requirements (questions, not decided here)

Each becomes a question at U2's NFR Requirements, with these as the generator's recommendations.

*(run 2; RV61-Q1 A)* **Settled at U2's NFR Requirements.** Each question below was answered there, and the row named
holds its value (`../nfr-requirements/nfr-requirements.md`): SC-NFR-Q1 G (NFR-SC-03 to 06 and 09; §3 Values
Table), Q2 A (NFR-SC-10), Q3 G (NFR-SC-07, 08; §4), Q4 A with SC-NFR-Q12 A (NFR-SC-15, 16), Q5 A (NFR-SC-17),
Q6 A (NFR-SC-18); audit 2026-12-21T15:05:06Z and 2026-12-21T21:36:43Z. *(run 2; RV63)* SC-NFR-Q13 D and
SC-NFR-Q14 B (NFR-SC-07, 08, 14; §4), audit 2026-12-22T01:57:48Z and 2026-12-22T02:07:54Z; BR-SC-05, 17, 19,
31 and 34 amended. The recommendations below are kept as carried.

**SC-NFR-Q1: The bound values (SC-Q11 A).** Recommendation (mine):
- No bound below an OpenTelemetry SDK default where the default is finite: span attributes 128,
  events 128, links 128, attributes per event 128, attributes per link 128 (S1 *Span Limits*;
  `specification/common/README.md` *Attribute Limits*: `AttributeCountLimit` 128).
- Resource attributes: larger than 128, because the specification says resource attributes "SHOULD
  be exempt from the limits" (*Exempt Entities*).
- String values: the SDK default is unlimited (`AttributeValueLengthLimit` Infinity), so no string
  bound below U4's body cap (DO-6); then the string bound never binds before the body cap does.
- Keys, names, `traceState`, scope name and version, `schemaUrl`: values proposed at NFR, each with its
  source or labelled unverified.
- Submission-level counts: on GAP-SC-001's answer; if permitted, at least 512, the batch span
  processor's default `maxExportBatchSize` (S1 *Batching processor*).
- *(run 2)* OBS v1.1 changes what this question sets. It now sets the item bound (BR-SC-18), every
  member bound (BR-SC-16, 17), the `AnyValue` depth, the group bounds (SC-FD-A18) and the body bound
  (BR-SC-32), each published with v1 (BR-SC-35). Two points of the recommendation above no longer
  stand as written: "no string bound below U4's body cap" conflicts with the floor, under which the
  body bound admits a whole maximum-size well-formed item, so each member bound sits well below the body
  bound (984-990); and the 512 for submission-level counts becomes a candidate for the item bound,
  re-checked against the body bound. Both are re-proposed at NFR, with their sources. *(RV55)* The
  NFR stage also sets the span name bound knowing a continuation's is 9 more (SC-FD-A21 A), and the group
  bounds at least half the body bound (SC-FD-A18 A).

**SC-NFR-Q2: OpenTelemetry's SDK defaults, and soorma-sdk's span limits.** A bound below a default
rejects spans a default SDK emits, per item (SC-Q13 A). Recommendation (mine): match the finite
defaults; recommend that soorma-sdk set its `SpanLimits` to the contract's bounds (OpenTelemetry SDKs
MUST truncate values over a configured length limit, *Attribute Limits*), raised as an obligation on
soorma-sdk in `span-contract.md`, not decided for soorma-sdk here. *(run 2)* Partly superseded: OBS v1.1
states the SDK's duty itself (972; FR-004 318; FR-024 498), stated as BR-SC-34. What remains for NFR is
whether a bound below an OpenTelemetry SDK default is acceptable, now that a conforming SDK leaves out
or shortens rather than having the item rejected.

**SC-NFR-Q3: `AnyValue` nesting depth.** `maxItems` bounds width, not depth; the SDK default is 64
(`AttributeValueDepthLimit`). Recommendation (mine): state a depth in v1, enforced by an unrolled
schema to that depth or by U4's code, chosen at NFR. *(run 2)* Stating a depth is now required, not
optional: the floor rests on every defined member being bounded (984-990; BR-SC-17). Only how it is
expressed and its value remain at NFR.

**SC-NFR-Q4: The conventions version (SC-Q8 A).** Recommendation (mine): the latest semantic
conventions release after a verified read. `gh api repos/open-telemetry/semantic-conventions/releases/latest`
returned `v1.46.0`, published `2026-12-14T17:01:54Z`. Facts found for that read:
- M1 states semantic conventions `1.45.0` (`soorma-sdk` @ `226a037`, `typescript/src/tracing.ts:5`, `23`; `python/src/soorma/_tracing.py:5`, `40`).
- At `v1.45.0`, `messaging.system` is **deprecated, "Replaced by `messaging.system.name`"**
  (`docs/registry/attributes/messaging.md` @ `v1.45.0`, line 130), and the messaging span tables list
  `messaging.system.name` as Required (`docs/messaging/messaging-spans.md` @ `v1.45.0`, line 406).
  M1 emits `messaging.system = soorma`, and OBS (§ *From M1 to v1*, @ `prd-observability-v1.0`)
  says "`messaging.system` = `soorma`: **Kept**" and "Renames the pinned conventions require: **none
  found**". Under FR-026, a rename the pin requires is listed as breaking. Whether this is a rename the
  pin requires, and whether OBS's "none found" then needs the PRD's answer, is classified at NFR
  Requirements.
- The GenAI conventions' stability at the pin is recorded.

**SC-NFR-Q5: The window's length (SC-Q9 A).** Recommendation (mine): tie it to the client contract's
deprecation window (`contract/conventions/versioning.md` § *Accepted versions*: "stays accepted until a
published deprecation window, longer than zero, elapses"), so one policy governs both, or propose a
duration with its reason.

**SC-NFR-Q6: The OTLP version.** The schema's members are OTLP's at a version. Recommendation (mine):
name OTLP 1.12.0, the version read, in `span-contract.md`; a later OTLP field is ignored (SC-FD-A2 B).

---

## Security compliance, per clause (security-baseline, `local-only`)

U2 builds a contract: a schema, a document, fixtures and a check. It runs no service, so most rules apply
to the units that do (U4). Each rule below was checked clause by clause.

| Rule | Clause | Outcome | Rationale |
|---|---|---|---|
| SECURITY-05 | Type checking | Compliant (design) | The schema types every member; OTLP enums as integers in closed ranges (`kind` 1 to 5, `status.code` 0 to 2, SC-FD-A13 A); the required members of a span, an event and a link (BR-SC-01, SC-FD-A14 A); a name sent as `""` or a time sent as `0` counts as absent (SC-FD-A15 B); a `kind` outside 1 to 5, `0` included, is `type`, and an identifier sent as `""` is `identifier-malformed` (SC-FD-A16 A); 64-bit integers by exact range in both forms (BR-SC-19, SC-FD-A6 C); 32-bit integers by exact range in both forms (BR-SC-19, SC-FD-A8 A). The Profiling-only `int32` members are judged by form, then dropped before recording (SC-FD-A9 A). *(run 2; SC-NFR-Q13 D, SC-NFR-Q14 B)* A content key's top level is the container its schema names; a primitive, the other container or an empty `AnyValue` is `type` (BR-SC-19) |
| SECURITY-05 | Length/size bounds: strings | Compliant (design); values at NFR; *(run 2; RV61-Q1 A)* set there: NFR-SC-05, 06, 08 and §6; *(run 2)* re-confirmed RV55: a continuation's `name` bounded at the span name bound plus 9 on the base schema, other spans tightened (SC-FD-A21 A) | Every request-side string carries `maxLength` under `checkBounds` (BR-SC-16, 17); values SC-NFR-Q1 |
| SECURITY-05 | Length/size bounds: arrays inside an item | Compliant (design); values at NFR; *(run 2; RV61-Q1 A)* set there: NFR-SC-05, 07, 08 and §6 | `maxItems` on attributes, events, links, `AnyValue` arrays (BR-SC-17) |
| SECURITY-05 | Length/size bounds: submission-level arrays | *(run 2)* Compliant (design); values at NFR; *(run 2; RV61-Q1 A)* set there: NFR-SC-02, 04 and §6; re-confirmed RV55: group arrays carry `maxItems` at least half the body bound (SC-FD-A18 A), and U4 counts the item bound (SC-FD-A17 A) | *(run 2)* GAP-SC-001 answered by OBS v1.1: the item bound counts every item in submission order (BR-SC-18; 971, 975-980); the group arrays carry bounds that admit any submission within it (981-983). Run 1: "Unresolved: GAP-SC-001" |
| SECURITY-05 | Length/size bounds: payloads; "Request body size limits are configured" | *(run 2)* Compliant (design); value at NFR; *(run 2; RV61-Q1 A)* set there: NFR-SC-03 and §6; U4 enforces | *(run 2)* The contract states and publishes the body bound (BR-SC-32; 973), under the floor (BR-SC-35; 984-990); U4 checks it first (M2-TECH-10; `errors.md` *Check order* step 1). Run 1: "N/A at U2: the operation and its body cap are U4's (DO-6)" |
| SECURITY-05 | Format validation | Compliant | Identifier patterns by reference (BR-SC-03); `th` syntax (BR-SC-20); 64-bit and 32-bit integer strings in plain digits by exact-range pattern (BR-SC-19, SC-FD-A6 C, SC-FD-A7 A, SC-FD-A8 A) |
| SECURITY-05 | Sanitization; injection prevention | N/A at U2 | No rendering and no query in U2; content is recorded as given by U4, read by U4's readers |
| SECURITY-08 | Every clause | N/A at U2 | No endpoint. Platform-only stamping is enforced by rejecting reserved keys (BR-SC-10, 11), applied by U4 |
| SECURITY-11 | Separation of concerns; defense in depth | Compliant | The contract states the rules once; U4 enforces them at ingest, beside U1's perimeter checks |
| SECURITY-11 | Rate limiting | N/A at U2 | U4's operation; OBS places quotas at the hosted edge (CF-23) |
| SECURITY-11 | Misuse cases | Compliant | Addressed: an agent choosing trace identifiers the rule keeps (costs only volume, BR-SC-20); an agent setting a stamped name (BR-SC-10, 11); oversized items (BR-SC-17); *(run 2)* an oversized submission, by item count or by body size (BR-SC-18, 32); a deeply nested value (BR-SC-17, the depth bound); a span posing as a continuation to carry attributes or unnamed events (rejected `continuation-member`, SC-FD-A19 A); a span spoofing a reserved event (BR-SC-08); unknown members (SC-FD-A2); a span repeating a recognising or required key to be judged as two kinds (BR-SC-11b, SC-FD-A11 B); an empty attribute key, never recorded (BR-SC-11a, SC-FD-A10 B) |
| SECURITY-13 | Deserialization safety | Compliant (design) | Untrusted OTLP JSON is validated against an allowlist schema before use (U4 applies it) |
| SECURITY-13 | Artifact integrity; CI/CD; CDN; data integrity | N/A at U2 | No dependency, pipeline, CDN or data change in U2's design |
| SECURITY-15 | Fail closed | Compliant | The protection check fails closed without a baseline (BR-SC-29); a missing or unaccepted version refuses the submission (BR-SC-24) |
| SECURITY-15 | Catch and handle; cleanup; generic errors; global handler | N/A at U2 | No runtime code; the check's error handling is verified at Code Generation |
| SECURITY-01 to 04, 06, 07, 09, 10, 12, 14 | Every clause | N/A at U2 | No store, log, header, IAM policy, network, deployment, dependency, credential or alerting in U2. Their *(hosted)* clauses are N/A for the milestone, carried (`aidlc-state.md`, *Carried Security Obligations*) |

**Result** *(run 2)*: every SECURITY-05 clause is Compliant (design) or N/A as above; re-confirmed RV55
with SC-FD-A17 to A21 answered, none open. Run 1's result,
"SECURITY-05 is **not Compliant** while GAP-SC-001 is unresolved (one clause)", no longer holds:
GAP-SC-001 is answered by OBS v1.1. The rest are Compliant or N/A as above.
