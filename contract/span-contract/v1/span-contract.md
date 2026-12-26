<!-- SPDX-License-Identifier: Apache-2.0 -->

# Span Contract v1

**Span contract version**: `1` · **OTLP**: OTLP 1.12.0 · **Published with**: the wire contract `0.2.0`

This document is span contract v1: which spans an agent emits, what each name, kind, attribute and
event means, how one item is judged at ingest, and the bounds a submission is judged under. The body
it judges is OTLP/HTTP JSON: the JSON mapping of an OpenTelemetry `ExportTraceServiceRequest`, at
OTLP 1.12.0 (<https://opentelemetry.io/docs/specs/otlp/>, § _JSON Protobuf Encoding_;
opentelemetry-proto @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`). What the wire contract fixes for
span submission (the operation, its header, its response, the reserved namespace) is in
[spans.md](../../conventions/spans.md). Every rule here is enforced by the platform at ingest, except
those marked **advisory**, which ingest cannot see in one item and which a conforming emitter keeps.

## Files

| File                                   | Holds                                                                                                             |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `span-contract.md`                     | This text                                                                                                         |
| `span-item.schema.json`                | JSON Schema 2020-12 of an OTLP JSON `ExportTraceServiceRequest`, judging each item in its resource and scope      |
| `bounds.json`                          | Every bound value of v1 (§Bounds)                                                                                 |
| `structure.json`                       | The structure list (§Structure and content)                                                                       |
| `fixtures/valid/`, `fixtures/invalid/` | Whole requests; an invalid fixture's file name states its one reason, `invalid/{reason}--{what}.json`             |
| `fixtures/sampling/vectors.json`       | The sampling rule's test vectors (§Sampling)                                                                      |
| `fixtures/submission-order/`           | Whole requests of awkward shapes, each with its item pointers in submission order (§Bounds); no bound, no outcome |

## Version and window

- **The span contract version is an integer**, declared on every submission in the required request
  header `Soorma-Span-Contract-Version` ([spans.md](../../conventions/spans.md)).
  **The first version is `1`.** It is distinct from the envelope version and from the client contract version
  (`Soorma-Contract-Version`).
- **The accepted set is `{1}`.**
- **The window**: when a later version ships, ingest accepts the current version and the previous one
  through a published transition window ([pre-release.md](../../conventions/pre-release.md), statement
  12), then the current one alone. The window is one policy with the client contract's: a version once
  accepted stays accepted until a published deprecation window, longer than zero, elapses
  ([versioning.md](../../conventions/versioning.md), _Accepted versions_).
  The field it carries: window length: set with v2.
- **A submission that declares no version, or a version outside the accepted set, is refused whole**
  with `unsupported_contract_version`, naming the header, and `supportedSpanContractVersions` listing
  `1`; nothing in it is judged per item.
- Each item of an accepted submission is judged under the version the submission declares, and under
  that version's bounds (§Bounds).

## Kinds

Recognition is by the conventions' operation attribute, by role, at the pinned version (§Conventions
pin). The span kinds are OTLP's integers: `1` INTERNAL, `2` SERVER, `3` CLIENT, `4` PRODUCER, `5`
CONSUMER.

| Recognised kind     | Span kind, as the emitter sets it | Name                                    | Recognised by                                                                                   | Required beyond the base shape                                     |
| ------------------- | --------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Agent invocation    | INTERNAL                          | `invoke_agent`, then the agent's name   | `gen_ai.operation.name` = `invoke_agent`                                                        | `gen_ai.agent.name`                                                |
| Model call          | CLIENT                            | the operation, then the model           | `gen_ai.operation.name` = `chat`, `generate_content`, `text_completion` or `realtime_inference` | `gen_ai.request.model`                                             |
| Tool call           | INTERNAL                          | `execute_tool`, then the tool's name    | `gen_ai.operation.name` = `execute_tool`                                                        | `gen_ai.tool.name`                                                 |
| Publish             | PRODUCER                          | `send`, then the destination name       | `messaging.operation.type` = `send`                                                             | `messaging.destination.name`                                       |
| Delivery processing | CONSUMER                          | `receive`, then the destination name    | `messaging.operation.type` = `receive`                                                          | `messaging.destination.name`                                       |
| Platform call       | CLIENT                            | a name from v1's list (§Platform calls) | kind CLIENT and a name from v1's list                                                           | none                                                               |
| Continuation        | INTERNAL                          | `continue {name}` (§Continuation)       | kind INTERNAL and a name beginning `continue ` followed by at least one character               | a parent; no attributes; events only the three contract-named ones |

- **For the five kinds recognised by attribute** (agent invocation, model call, tool call, publish,
  delivery processing), span kind is not judged: the span-kind column states the kind the emitter
  sets. Span kind is part of recognition only for a platform call (CLIENT) and a continuation
  (INTERNAL).
- **A model call is recognised by the inference operations only**. `embeddings` and every other
  value of `gen_ai.operation.name` are not recognised: such a span is recorded as asserted.
- **An item of a recognised kind without the attribute its kind requires is malformed**
  (`required-attribute-missing`).
- **Any other well-formed item is of no recognised kind**: it is recorded as asserted, and is
  interpretable only by what its emitter declared.
- **No span for span submission.** The SDK never emits a span for submitting spans; ingest is never
  traced. Ingest cannot tell such a span apart, so this is an emitter obligation, **advisory**.
- In `span-item.schema.json`, each attribute-recognised kind is one `if`/`then` in the `allOf` on
  `$defs/Span/properties/attributes` (the `if` a `contains` on the operation key and value, the `then`
  a `contains` on the required key); the continuation is the one `if`/`then`/`else` on `$defs/Span`
  itself.

## Platform calls

A platform-call span is kind CLIENT and named from v1's list:

- `subscribe` or `subscribe {destination}`: one per subscribe call, not per delivery;
- `acquire credential` and `renew credential`: each the root of its own trace;
- for any other call the SDK makes to the platform, the client contract operation's `operationId`.

Span submission's own operation is never on the list. An operation added in a later client contract
version is recognised from the span contract version that lists it; until then its span is recorded as
asserted. A platform call requires no attribute.

## Continuation

Where a span's contract-named events (the agent-invocation span's decision, override and feedback
events) or its links (on any span) are more than its count bound allows, those beyond are carried, in
order, on **continuation spans**, as many as needed. A continuation:

- is kind INTERNAL, named `continue {name}`: the word, one space, then the continued span's name. Its
  name bound is the span name bound plus 9 (the length of `continue `), so every continuation is
  well-formed whatever the name it continues;
- is a child of the span it continues: its `parentSpanId` is that span's identifier, in the same trace.
  Its parent is always the continued span itself, never another continuation, so names never grow;
- is within its own bounds; its start, end and status are the continued span's;
- carries no member the contract does not require of it;
- is otherwise an ordinary item: sampled, retained, removed, pinned and read as any child is. A v1
  reader reads a span's events and links across its continuations.

**Judged per item**, on what one item shows. An item is a continuation when its kind is INTERNAL and its
name begins `continue ` followed by at least one character. Then:

- it must have a parent, `parentSpanId` present and non-empty, else `missing-member`;
- it must carry no attributes, and no event but the three contract-named ones, else it is malformed
  with the reason `continuation-member`.

**The cross-item points are advisory**: that the parent exists and bears the continued name; the same
start, end and status; the order of what it carries. They need the continued span, which may sit in
another submission. The cost, recorded: a tenant's own INTERNAL span named `continue …` that has a
parent and attributes is rejected with its reason (§Reserved names).

## Events

Three span events, recorded on the agent-invocation span, all **asserted**:

| Event          | Name                    | Records                                   |
| -------------- | ----------------------- | ----------------------------------------- |
| Decision       | `soorma.decision`       | That the agent decided, and what it chose |
| Human override | `soorma.human_override` | That a human overrode the run             |
| Human feedback | `soorma.human_feedback` | That a human gave feedback during the run |

- An event's `name` and `timeUnixNano` are required, and are structure; its attributes are content.
  A name sent as `""` or a time sent as `0` or `"0"` counts as absent (`missing-member`).
- **An event name starting `soorma.` is allowed only as one of the three**; any other is malformed
  (`reserved-event-name`). Any event outside the prefix is allowed.
- **Contract-named events take the span's places first**; unnamed events fill what is left, and those
  beyond it are left out. Beyond the span's events bound, the contract-named events are carried on its
  continuation spans (§Continuation).

## Attributes

The conventions' attributes for each role are agent-asserted and interpreted at the pinned version
(§Conventions pin). The keys, at the pins:

| Role                               | Keys                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Operation                          | `gen_ai.operation.name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Provider                           | `gen_ai.provider.name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Model requested; model used        | `gen_ai.request.model`; `gen_ai.response.model`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Agent's name; identifier           | `gen_ai.agent.name`; `gen_ai.agent.id`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Tool's name; type; call identifier | `gen_ai.tool.name`; `gen_ai.tool.type`; `gen_ai.tool.call.id`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Token usage                        | `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, `gen_ai.usage.cache_read.input_tokens`, `gen_ai.usage.cache_write.input_tokens`, `gen_ai.usage.reasoning.output_tokens`, `gen_ai.usage.audio.input_tokens`, `gen_ai.usage.audio.output_tokens`, `gen_ai.usage.audio.cache_read.input_tokens`, `gen_ai.usage.image.input_tokens`, `gen_ai.usage.image.output_tokens`, `gen_ai.usage.image.cache_read.input_tokens`, `gen_ai.usage.text.input_tokens`, `gen_ai.usage.text.output_tokens`, `gen_ai.usage.text.cache_read.input_tokens` |
| Finish reasons                     | `gen_ai.response.finish_reasons`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Conversation identifier            | `gen_ai.conversation.id`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Error type                         | `error.type`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Messaging operation                | `messaging.operation.type`, `messaging.operation.name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Destination name                   | `messaging.destination.name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Message identifier                 | `messaging.message.id`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

These are the role keys `structure.json` lists (§Structure and content). A kind's required attribute is
§Kinds'.

**The content keys.** Nine keys at the GenAI pin are content: `gen_ai.tool.call.arguments`,
`gen_ai.tool.call.result`, `gen_ai.tool.definitions`, `gen_ai.retrieval.documents`,
`gen_ai.memory.records`, `gen_ai.system_instructions`, `gen_ai.input.messages`,
`gen_ai.output.messages`, `gen_ai.prompt.variables`. The pin requires each "recorded as an AnyValue
conforming to its JSON schema" (semantic-conventions-genai `docs/gen-ai/gen-ai-spans.md`:516-518). On a
span's attributes:

- its value carries, at its top level, exactly one value member, and it is the container its key's
  schema names: `arrayValue` for `gen_ai.input.messages`, `gen_ai.output.messages`,
  `gen_ai.system_instructions`, `gen_ai.tool.definitions`, `gen_ai.retrieval.documents` and
  `gen_ai.memory.records`; `kvlistValue` for `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`
  and `gen_ai.prompt.variables`. A top-level primitive, the other container or an empty `AnyValue` is
  malformed (`type`); a content attribute with no `value` is `missing-member`. Below the top level no
  form is judged, and a nested empty `AnyValue` is accepted;
- it is at most 8 containers deep and within the content budget Bc (§Bounds); deeper, or over Bc, is
  `member-over-bound`.

On events, links, the resource and the scope, these keys take the general bounds.

**Every other attribute value** is depth 1: a primitive, or an `arrayValue` or `kvlistValue` of
primitives. **An `AnyValue` carries at most one value member**; two or more are malformed (`type`). An
empty `AnyValue` is accepted, except at a content key's top level.

**A key the contract names appears at most once in a span's attributes**: the recognising keys
(`gen_ai.operation.name`, `messaging.operation.type`), the required keys (`gen_ai.agent.name`,
`gen_ai.request.model`, `gen_ai.tool.name`, `messaging.destination.name`) and the nine content keys. A
second occurrence rejects the item (`attribute-key-repeated`); the cap never makes a key required. Any
other repeat is accepted and recorded as sent: a key the contract does not name, in any attribute
collection, or a capped key repeated on an event, a link, the scope or the resource.

**An empty attribute key is accepted, not judged**, on a span, an event, a link, the scope or the
resource. Ingest drops that attribute before recording and logs a warning, so nothing recorded has an
empty key. An attribute sent with `keyStrindex` has an empty `key`, so it is dropped whole. The
attribute still counts toward the item's bounds as sent.

A reserved key is §Reserved names'. In `span-item.schema.json`, the recognition branches and the caps sit
in one `allOf` on `$defs/Span/properties/attributes`, and a key among the nine selects a content
key-value (`ContentKeyValueArray` or `ContentKeyValueKvlist`) whose value is unrolled to eight levels.

## Conventions pin

Two pins, each moved on its own:

- **GenAI roles**: semantic-conventions-genai `v0.1.0` (tag commit
  `d0e74ba6c48bcc4ded473b1828a8212f06b23753`). Its stability is **Development**. It builds on
  semantic-conventions `v1.45.0`.
- **Messaging, and `error.type`**: semantic-conventions `v1.46.0` (commit
  `e89c49e8010fc5e370b25dbd0b0e038b0bab21e2`).

Both were re-read when v1 was built; neither had a newer release. A newer release is adopted only by a
new span contract version where it renames or removes a role's attribute (§Compatibility). **A known
upcoming move**: semantic-conventions-genai's unreleased changes include breaking ones, among them
`gen_ai.tool.call.result` becoming an object with `value` and `parts`, and `INTERNAL` no longer allowed
on the inference span. v1 pins `v0.1.0`; Bc and the depth are counted on a value whatever its shape
inside, so a changed content shape does not move the floor.

## Reserved names

- **The prefix `soorma.` is reserved to the platform** ([spans.md](../../conventions/spans.md)). The
  platform stamps seven attributes at ingest, and only the platform sets them: `soorma.environment`,
  `soorma.logical_agent`, `soorma.instance`, `soorma.class`, `soorma.content_state`,
  `soorma.recorded_at`, `soorma.span_contract_version`.
- **An attribute key starting `soorma.` on a span, an event or a link rejects its item**
  (`reserved-attribute`). On a resource or a scope it rejects every item under it.
- **An event name starting `soorma.`** is allowed only as one of the three events (§Events).
- **The span-name prefix `continue ` on an INTERNAL span is reserved to continuations**
  (§Continuation).

## Class

`soorma.class`, set by the platform, with the values `asserted` and `observed`. The set is open:
readers tolerate unknown values. An agent never sets it (§Reserved names).

## Structure and content

**Structure is listed; everything else is content.** The line is drawn by name and role, never by a
value. `structure.json` lists it as data, and the platform applies it under the capture setting and
content removal:

- the span's members `traceId`, `spanId`, `parentSpanId`, `name`, `kind`, `startTimeUnixNano`,
  `endTimeUnixNano`, `status`, `events` and `links`; of each event, its `name` and `timeUnixNano`; of each
  link, its `traceId` and `spanId`;
- the reserved prefix `soorma.`, and the attribute keys `soorma.environment`, `soorma.logical_agent`,
  `soorma.instance`, `soorma.class`, `soorma.content_state`, `soorma.recorded_at`,
  `soorma.span_contract_version`;
- the GenAI role keys `gen_ai.operation.name`, `gen_ai.provider.name`, `gen_ai.request.model`,
  `gen_ai.response.model`, `gen_ai.agent.name`, `gen_ai.agent.id`, `gen_ai.tool.name`,
  `gen_ai.tool.type`, `gen_ai.tool.call.id`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`,
  `gen_ai.usage.cache_read.input_tokens`, `gen_ai.usage.cache_write.input_tokens`,
  `gen_ai.usage.reasoning.output_tokens`, `gen_ai.usage.audio.input_tokens`,
  `gen_ai.usage.audio.output_tokens`, `gen_ai.usage.audio.cache_read.input_tokens`,
  `gen_ai.usage.image.input_tokens`, `gen_ai.usage.image.output_tokens`,
  `gen_ai.usage.image.cache_read.input_tokens`, `gen_ai.usage.text.input_tokens`,
  `gen_ai.usage.text.output_tokens`, `gen_ai.usage.text.cache_read.input_tokens`,
  `gen_ai.response.finish_reasons`, `gen_ai.conversation.id`, and `error.type`;
- the messaging role keys `messaging.operation.type`, `messaging.operation.name`,
  `messaging.destination.name` and `messaging.message.id`.

**Content** is every other attribute and event payload: every message, system instruction, tool
argument and tool result the GenAI conventions carry (the nine content keys, §Attributes), every span
event's attributes, and every attribute outside the list, tenant-defined attributes included. Moving a
key across the line is breaking (§Compatibility); `structure.json` is frozen once released.

## Parenting

| Span                                                      | Parent                                                  | Links                                                         |
| --------------------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| Delivery processing                                       | the received context                                    | the tenant's active span, if any and not the received context |
| Forwarding publish                                        | the received context                                    | as above                                                      |
| Agent invocation, model call, tool call within a delivery | the delivery-processing span, or the span it runs under | none                                                          |
| Publish not acting on a delivery                          | the tenant's active span, if any; else a root           | none                                                          |
| Unparseable received context                              | none: a root                                            | the active span, if any                                       |
| A batch of deliveries                                     | none                                                    | one per received context                                      |

The received context wins over an ambient span, and the ambient span becomes a link. This departs from
OpenTelemetry's usual ambient parenting so that one trace follows the event across hops. Ingest cannot
check parenting, so it is an emitter obligation, **advisory**. A `parentSpanId` absent or `""` marks a
root.

## Sampling

- `R` is the unsigned integer of the trace identifier's last 14 hex characters (its 56 least
  significant bits).
- The setting is an OpenTelemetry `th` value, `SamplingThreshold`: `^[0-9a-f]{1,14}$`, 1 to 14 lowercase
  hex digits, right-padded with `0` to 14 and read as a 56-bit unsigned integer `T`.
- **Keep the trace iff `R >= T`.** The default `th = 0` keeps every trace. Both sides compare two
  56-bit integers, with no floating point.
- `p = (2^56 − T) / 2^56` is derived for display only. An `rv` in the trace state is ignored.
- "Keep none" is not representable: the lowest setting is `th = ffffffffffffff`, keeping `2^-56`.
- The SDK at the run's root decides with this rule, and children follow it. Ingest applies the same rule
  to each item's trace identifier and drops the items of traces it does not keep, whatever their
  sampled flag, so a run is kept or dropped whole. Derived items are recorded whatever the rule says.
- `fixtures/sampling/vectors.json` holds the rule's test vectors; a changed decision is a mapping
  change, which is breaking.
- Converting a human's `p` into `T` is the setting's input form, never part of this agreement: the SDK
  and ingest both receive `T`. The setting's record and the settings carried on the submission response
  each carry `SamplingThreshold` by reference to this section; its wire schema is added to
  `components.openapi.yaml` by the first unit to carry the setting.

## Encodings

OTLP 1.12.0's JSON Protobuf Encoding, with the departures of §Departures:

- **Identifiers** are U1's `TraceIdentifier` and `SpanIdentifier` (`components.openapi.yaml`), lowercase
  hex; all zeros is malformed (`identifier-zero`), any other form `identifier-malformed`, `""` included.
  A link's identifiers follow the same rules. `parentSpanId`, when present and non-empty, is a non-zero
  span identifier.
- **`kind` and `status.code` are integers**; an enum name string is malformed (`type`). `kind` is 1 to 5;
  `status.code` is 0 to 2 (`STATUS_CODE_UNSET`, `STATUS_CODE_OK`, `STATUS_CODE_ERROR`), and an absent
  `code`, or an absent `status`, means 0. A value outside either range is `type`.
- **64-bit integers** are sent as a decimal string or a JSON number. The timestamps
  (`startTimeUnixNano`, `endTimeUnixNano`, an event's `timeUnixNano`) are unsigned (`fixed64`): a string
  of 0 to 18446744073709551615, or a number of 0 to 18446744073709549568. `intValue` is signed (`int64`):
  a string of -9223372036854775808 to 9223372036854775807, or a number of -9223372036854775808 to 9223372036854774784. The number limits are the ones the ProtoJSON conformance suite holds every parser
  to. A number above 2^53 is read at double precision, so a timestamp sent as a number is kept to the
  nearest 256 ns; the string form is exact.
- **32-bit integers** (`flags`; `droppedAttributesCount`, `droppedEventsCount`, `droppedLinksCount`;
  `stringValueStrindex` and `keyStrindex`) are a number or a plain-digit string within the exact range:
  0 to 4294967295 for `fixed32` and `uint32`, -2147483648 to 2147483647 for `int32`.
- **`stringValueStrindex` and `keyStrindex`** (Profiling-only in OTLP) are judged by form, then dropped
  before recording, with a warning.
- **`boolValue` is a JSON boolean; `doubleValue` is a JSON number or one of the strings `"NaN"`,
  `"Infinity"` and `"-Infinity"`**, at every `AnyValue` level.
- **A present default counts as absent** for a span's `name`, an event's `name`, a span's
  `startTimeUnixNano` and `endTimeUnixNano`, and an event's `timeUnixNano`: `""`, `0` or `"0"` is
  `missing-member`.
- Keys are lowerCamelCase.

## Item judgement

An item is one span in its context: (resource, scope, span), at the pointer
`/resourceSpans/{r}/scopeSpans/{s}/spans/{i}`. A submission is judged item by item. Before any item is
judged, the item bound is counted (§Bounds); items beyond it are rejected as beyond bound and not judged
for their form. Each item within it is judged, in this order, and the fixtures name reasons in this
order:

1. Base shape: a well-formed `traceId` and `spanId`, a `name`, a `kind`, a `startTimeUnixNano` and an
   `endTimeUnixNano`; an event's `name` and `timeUnixNano`; a link's `traceId` and `spanId`
   (`missing-member`).
2. Type (§Encodings): `type`.
3. Identifiers: `identifier-malformed`, `identifier-zero`.
4. Bounds inside the item (§Bounds): `member-over-bound`.
5. Reserved keys on the span, its events and links, and its resource and scope: `reserved-attribute`.
6. A capped key repeated (§Attributes): `attribute-key-repeated`.
7. Reserved event names (§Events): `reserved-event-name`.
8. Recognition (§Kinds): a continuation without a parent is `missing-member`, one carrying a member it
   may not is `continuation-member`; a recognised kind without its required attribute is
   `required-attribute-missing`; an item of no recognised kind is recorded as asserted.
9. Otherwise the item is well-formed, and is accepted.

**A reserved key on a resource or a scope rejects every item under it**, each listed with its own
pointer: an item is well-formed only if its resource, its scope and its span all are.

These are the fixture reasons. The platform names each wire reason, except one this contract names:
`beyond_bound` (§Bounds). **Not judged per item**: the declared version (§Version and window), the body's
size and its parse, and the item count, each a whole-submission check. A member this contract does not
define is ignored (§Departures).

## Bounds

Span contract v1 publishes its bounds in `bounds.json` and in the table below, which a contract check
holds equal to each other and to every `maxLength` and `maxItems` in the schema. A submission is judged
under the bounds of the version it declares. A member a later version defines carries a bound from that
version on.

**The item bound** is the number of items (spans) one submission carries: **512**. It is counted over
every item, whatever its validity, in **submission order**: document order, depth first, each resource
group in turn, within it each scope group, within that each span. As a walk over JSON pointers: the
entries of each `spans` array, in document order, depth first through `resourceSpans` and `scopeSpans`;
every entry of a `spans` array is an item, whatever its form. The items from the one after the bound
onward are rejected per item with the reason _beyond bound_, wire value **`beyond_bound`**, distinct
from every malformed reason: such an item may be well-formed, and can be submitted again. They are not
judged for their form; the rest of the submission is judged as before. The fixture reason name is
`beyond-bound`, which no v1 fixture carries. `fixtures/submission-order/` lists the item pointers of
awkward shapes in submission order, with no bound value and no outcome; a consumer applies the published
value to the list.

**Member bounds**: every member the contract defines carries one, each value on its own and each
repeated member in how many it holds: the item's attributes, each event's and each link's attributes,
the resource's and the scope's attributes, and the item's events and links. An item with a member
beyond its bound is malformed, `member-over-bound`, rejected per item with its reason. Members the
contract does not define carry no bound of their own; their bytes count against the body bound.

**The body bound** is the size of one submission's body: **16,777,216 bytes**. Beyond it the submission
is refused whole with `payload_too_large`, and nothing is recorded; it is checked first
([errors.md](../../conventions/errors.md), _Check order_, step 1). An unparseable body is refused whole
too.

**Group bounds**: `resourceSpans`, `scopeSpans` and `spans` each carry a `maxItems` of at least the body
bound divided by 2 (8,388,608), because every array entry takes at least two bytes with its separator.
No body within the body bound reaches a group bound, so no group bound rejects an item the item bound
admits.

**Content**: a content key's value on a span is within **Bc = 98,304 bytes** and **8 containers deep**.
Inside it, every string is at most Bc code points and every array and key-value list at most 32,768
entries: ceilings the budget always binds before. **The budget is the one bound not expressed as
`maxLength` or `maxItems`**: JSON Schema cannot state a byte size, so it is judged in code after the
schema, over the UTF-8 length of the value's JSON.

**The measure.** A maximum-size item is measured as the bytes of its RFC 8785 (JCS) form with worst-case
content: a free string of n code points costs `2 + 6n` bytes; a fixed form costs its longest (a trace
identifier 32 + 2, a span identifier 16 + 2, a 64-bit string 20 + 2, a 32-bit string 10 + 2, an `int32`
string 11 + 2, a double 24 characters, `false` 5). **The body bound itself is a raw byte count** of what
arrives: a client sending whitespace or long number text spends its own headroom.

**Three constraints** every value keeps:

- **the floor**: the body bound admits any single maximum-size well-formed item, counting only the
  members the contract defines, submitted alone with its groups. That item is **16,273,652 bytes**, with
  the nine content keys at Bc and every other member at its bound, leaving a headroom of **503,564
  bytes** (3.00%). A span carrying no content key is at most 15,483,565 bytes;
- **one of each**: each value's bound admits its well-formed size, and each repeated member's bound
  admits one of each member the contract requires or names there. The span name bound is the longest
  recognised operation, a space and S; a continuation's name bound is the span name bound plus 9;
- **grouping**: each group bound is at least the body bound divided by 2.

A contract check computes the floor from the schema's own bounds and asserts each constraint.

**Bounds below an OpenTelemetry SDK default**: attributes per event 8 (default 128); attributes per link
4 (default 128); links 32 (default 128); a string value 1024 at the top level and 64 inside a container
(default unlimited); `AnyValue` depth 1 outside the content keys and 8 inside them (default 64). An item
over one is rejected per item. A conforming SDK's span limits equal the contract's bounds
(§Obligations).

**The values**, one row per `bounds.json` value:

| Bound                                                         | Where                                                                                                   | Value    |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------- |
| The span contract version these bounds belong to              | `spanContractVersion`                                                                                   | 1        |
| Item bound: items (spans) per submission, in submission order | `itemBound`                                                                                             | 512      |
| Body bound: bytes in one submission's body                    | `bodyBound`                                                                                             | 16777216 |
| Content budget Bc: bytes of one content key's value on a span | `contentBudget`                                                                                         | 98304    |
| `AnyValue` depth outside the content keys                     | `anyValueDepth`                                                                                         | 1        |
| `AnyValue` depth of a content key's value on a span           | `contentDepth`                                                                                          | 8        |
| Resource groups per submission                                | `/$defs/ExportTraceServiceRequest/properties/resourceSpans/maxItems`                                    | 8388608  |
| Scope groups per resource group                               | `/$defs/ResourceSpans/properties/scopeSpans/maxItems`                                                   | 8388608  |
| A resource group's `schemaUrl`                                | `/$defs/ResourceSpans/properties/schemaUrl/maxLength`                                                   | 256      |
| Resource attributes                                           | `/$defs/Resource/properties/attributes/maxItems`                                                        | 128      |
| Spans per scope group                                         | `/$defs/ScopeSpans/properties/spans/maxItems`                                                           | 8388608  |
| A scope group's `schemaUrl`                                   | `/$defs/ScopeSpans/properties/schemaUrl/maxLength`                                                      | 256      |
| Scope name                                                    | `/$defs/InstrumentationScope/properties/name/maxLength`                                                 | 256      |
| Scope version                                                 | `/$defs/InstrumentationScope/properties/version/maxLength`                                              | 128      |
| Scope attributes                                              | `/$defs/InstrumentationScope/properties/attributes/maxItems`                                            | 32       |
| `parentSpanId` (a span identifier)                            | `/$defs/Span/properties/parentSpanId/maxLength`                                                         | 16       |
| Span name, on the base: the continuation name bound           | `/$defs/Span/properties/name/maxLength`                                                                 | 1097     |
| Span events                                                   | `/$defs/Span/properties/events/maxItems`                                                                | 128      |
| Span links                                                    | `/$defs/Span/properties/links/maxItems`                                                                 | 32       |
| Span attributes                                               | `/$defs/Span/properties/attributes/maxItems`                                                            | 128      |
| A span's `traceState`                                         | `/$defs/Span/properties/traceState/maxLength`                                                           | 512      |
| A continuation's name, in its recognition                     | `/$defs/Span/if/properties/name/maxLength`                                                              | 1097     |
| A continuation's `parentSpanId`                               | `/$defs/Span/then/properties/parentSpanId/maxLength`                                                    | 16       |
| A continuation's events                                       | `/$defs/Span/then/properties/events/maxItems`                                                           | 128      |
| Span name, every span but a continuation                      | `/$defs/Span/else/properties/name/maxLength`                                                            | 1088     |
| Event name                                                    | `/$defs/SpanEvent/properties/name/maxLength`                                                            | 128      |
| Attributes per event                                          | `/$defs/SpanEvent/properties/attributes/maxItems`                                                       | 8        |
| Attributes per link                                           | `/$defs/SpanLink/properties/attributes/maxItems`                                                        | 4        |
| A link's `traceState`                                         | `/$defs/SpanLink/properties/traceState/maxLength`                                                       | 512      |
| `status.message`                                              | `/$defs/SpanStatus/properties/message/maxLength`                                                        | 1024     |
| Attribute key                                                 | `/$defs/KeyValue/properties/key/maxLength`                                                              | 128      |
| Top-level string value S                                      | `/$defs/AnyValue/properties/stringValue/maxLength`                                                      | 1024     |
| Top-level bytes value                                         | `/$defs/AnyValue/properties/bytesValue/maxLength`                                                       | 1024     |
| Inner string, in an array                                     | `/$defs/ArrayValue/properties/values/items/properties/stringValue/maxLength`                            | 64       |
| Inner bytes, in an array                                      | `/$defs/ArrayValue/properties/values/items/properties/bytesValue/maxLength`                             | 64       |
| `arrayValue` entries                                          | `/$defs/ArrayValue/properties/values/maxItems`                                                          | 16       |
| Key-value list entry key                                      | `/$defs/KeyValueList/properties/values/items/properties/key/maxLength`                                  | 128      |
| Inner string, in a key-value list                             | `/$defs/KeyValueList/properties/values/items/properties/value/properties/stringValue/maxLength`         | 64       |
| Inner bytes, in a key-value list                              | `/$defs/KeyValueList/properties/values/items/properties/value/properties/bytesValue/maxLength`          | 64       |
| `kvlistValue` entries                                         | `/$defs/KeyValueList/properties/values/maxItems`                                                        | 8        |
| Content, level 1: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue1Array/properties/arrayValue/properties/values/maxItems`                         | 32768    |
| Content, level 1: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue1Kvlist/properties/kvlistValue/properties/values/items/properties/key/maxLength` | 98304    |
| Content, level 1: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue1Kvlist/properties/kvlistValue/properties/values/maxItems`                       | 32768    |
| Content, level 2: string ceiling                              | `/$defs/ContentAnyValue2/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 2: bytes ceiling                               | `/$defs/ContentAnyValue2/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 2: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue2/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 2: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue2/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 2: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue2/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 3: string ceiling                              | `/$defs/ContentAnyValue3/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 3: bytes ceiling                               | `/$defs/ContentAnyValue3/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 3: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue3/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 3: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue3/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 3: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue3/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 4: string ceiling                              | `/$defs/ContentAnyValue4/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 4: bytes ceiling                               | `/$defs/ContentAnyValue4/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 4: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue4/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 4: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue4/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 4: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue4/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 5: string ceiling                              | `/$defs/ContentAnyValue5/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 5: bytes ceiling                               | `/$defs/ContentAnyValue5/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 5: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue5/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 5: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue5/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 5: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue5/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 6: string ceiling                              | `/$defs/ContentAnyValue6/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 6: bytes ceiling                               | `/$defs/ContentAnyValue6/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 6: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue6/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 6: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue6/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 6: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue6/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 7: string ceiling                              | `/$defs/ContentAnyValue7/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 7: bytes ceiling                               | `/$defs/ContentAnyValue7/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 7: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue7/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 7: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue7/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 7: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue7/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, level 8: string ceiling                              | `/$defs/ContentAnyValue8/properties/stringValue/maxLength`                                              | 98304    |
| Content, level 8: bytes ceiling                               | `/$defs/ContentAnyValue8/properties/bytesValue/maxLength`                                               | 98304    |
| Content, level 8: `arrayValue` entries ceiling                | `/$defs/ContentAnyValue8/properties/arrayValue/properties/values/maxItems`                              | 32768    |
| Content, level 8: `kvlistValue` key ceiling                   | `/$defs/ContentAnyValue8/properties/kvlistValue/properties/values/items/properties/key/maxLength`       | 98304    |
| Content, level 8: `kvlistValue` entries ceiling               | `/$defs/ContentAnyValue8/properties/kvlistValue/properties/values/maxItems`                             | 32768    |
| Content, leaf: string ceiling                                 | `/$defs/ContentLeafValue/properties/stringValue/maxLength`                                              | 98304    |
| Content, leaf: bytes ceiling                                  | `/$defs/ContentLeafValue/properties/bytesValue/maxLength`                                               | 98304    |
| A 64-bit unsigned integer string                              | `/$defs/Fixed64/oneOf/0/maxLength`                                                                      | 20       |
| A 64-bit signed integer string                                | `/$defs/Int64/oneOf/0/maxLength`                                                                        | 20       |
| A `fixed32` string                                            | `/$defs/Fixed32/oneOf/0/maxLength`                                                                      | 10       |
| A `uint32` string                                             | `/$defs/Uint32/oneOf/0/maxLength`                                                                       | 10       |
| An `int32` string                                             | `/$defs/Int32/oneOf/0/maxLength`                                                                        | 11       |

## Submission

One submission carries the spans of one instance in one environment, under that instance's own
credential, with no envelope ([spans.md](../../conventions/spans.md)). An instance sends any number of
spans across submissions, each submission within the item bound and the body bound (§Bounds). Derived
items are not submitted, so no submission bound applies to them.

## Obligations

What a conforming emitter owes, and what a conforming SDK does under the bounds. `soorma-sdk` builds
them; this contract decides nothing else for it. The platform enforces every bound whatever the client
does.

- **Emit the declared shape**: spans in the shape of the span contract version declared, which it
  declares on every submission; never set an attribute in the reserved namespace (§Reserved names).
- **One span per identifier**: each span identifier an emitter emits
  names one span, never reused within its trace. Ingest records the first item under an identity and
  answers a later one already recorded or `duplicate` ([spans.md](../../conventions/spans.md)).
- **Readers tolerate** unknown values of the class, and unknown attributes and span kinds.
- **Every member within its bound.** A content value beyond its bound is brought within it before
  submitting, keeping the item.
- **Counts beyond a bound**: where a repeated member holds more than its bound allows, keep the item and
  leave out tenant-defined attributes and events the contract does not name (an event left out goes
  whole), never a structure member or a contract-named event; count what is left out and expose the
  count locally, with no record change.
- **Contract-named events and links beyond a count** go on continuation spans (§Continuation).
- **A conforming SDK sends no member the contract does not define.**
- **Submit within the item bound and the body bound**, splitting each export under them. A conforming
  SDK never retries an over-size body as it was.
- **Span limits**: a conforming SDK's span limits equal the contract's bounds, including those below an
  OpenTelemetry default (§Bounds).
- **Content**: record each content key in the structured form the GenAI pin requires, and bring it
  within Bc and depth 8 before submitting, keeping the item: truncate individual contents while keeping
  the JSON structure, filter output messages, or leave out optional properties.
- **Content shaping**: set a content key only to the container its schema names (§Attributes), never a
  top-level primitive, the other container or an empty value, since each loses the whole item.
  Deserialize a string for `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result`; where that fails,
  leave the attribute out or wrap the string in a `kvlistValue`. With nothing to record, a conforming SDK
  leaves the attribute out.
- **The SDK's seams**: its splitter, its truncation and its content shaping are soorma-sdk's seams;
  which of leaving out or wrapping it uses is its choice.

## Compatibility

| Change                                                                          | Classification                                                             | Platform behaviour                                                                                           |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Add an optional attribute, span kind or span event                              | Compatible                                                                 | Accepted; older readers ignore it                                                                            |
| Widen the class's values                                                        | Compatible, only because every reader must tolerate unknown values         | As for the envelope                                                                                          |
| Add a required attribute                                                        | Breaking                                                                   | A new span contract version; ingest accepts both through the transition window                               |
| Remove or rename an attribute, kind or event                                    | Breaking                                                                   | A new version                                                                                                |
| Change what a span, attribute or class value means                              | Breaking                                                                   | A new version. Invisible to a syntactic check, so the most dangerous change                                  |
| Move the pinned conventions version                                             | Breaking if it renames or removes a role's attribute; otherwise compatible | A new version where breaking                                                                                 |
| Move an attribute across the structure/content line                             | Breaking                                                                   | It changes what the capture setting and content removal drop                                                 |
| Raise a published bound's value: the item bound, a member bound, the body bound | Compatible, provided the floor still holds                                 | Accepted; an SDK splitting under the old value stays within the new                                          |
| Lower a published bound's value                                                 | Breaking                                                                   | A new span contract version: an SDK deployed under the old value would have items rejected or bodies refused |

- **The continuation span is part of v1**, not an addition to it: a v1 reader reads a span's events and
  links across its continuations. Changing what a continuation carries changes what a span means, so
  changing which members a continuation carries is breaking.
- **Adding an operation to a recognised kind is breaking.** A span that v1 records as asserted and
  unrecognised, `embeddings` say, would become a recognised kind: that changes what the span means, and
  it brings the kind's required attribute, so a span valid under v1 without it would turn invalid.
- **Meaning changes are a review obligation**: they are invisible to a syntactic check.
- **Raising a member bound** comes with a body bound that still admits the maximum-size well-formed
  item, and with each bound still admitting what the contract requires. **Raising the body bound** comes
  with group bounds still at least half of it.
- **Bc and the depth**: raising either is compatible while the floor holds, and lowering either is
  breaking. Within the 16,777,216-byte body bound, Bc can rise to 154,255 bytes with nine content keys;
  beyond that, the body bound rises with it. Content shortened before a raise stays shortened. Whether
  ingest counts content arriving at its bound, the evidence for a raise, is ingest's seam.
- **What the check enforces**: the syntactic half. Released fixtures, `structure.json`, the sampling
  vectors and the submission-order fixtures cannot change once released, and a valid fixture must stay
  valid. A breaking change is a new span contract version, the window, and a §Changelog entry.

## Departures

Where v1 departs from OTLP 1.12.0, ProtoJSON, the OpenTelemetry Specification or the wire contract's
own conventions, and why:

- **Unknown members are ignored, never judged and never recorded.** This departs from the wire
  contract's closed request bodies ([README.md](../../conventions/README.md), _Request bodies_):
  OTLP 1.12.0 says "OTLP/JSON receivers MUST ignore message fields with unknown names and MUST unmarshal
  the message as if the unknown field was not present in the payload", and OTLP is the body. Ingest
  drops an unknown member before recording. A stamped name smuggled in still fails, because stamped
  names are attribute keys.
- **`Resource.entityRefs` and `Span.type`** (OTLP 1.12.0, Status Development;
  `opentelemetry/proto/resource/v1/resource.proto`:46 and `opentelemetry/proto/trace/v1/trace.proto`:320
  @ `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`) are members v1 does not define: they are ignored as
  unknown members are. Defining either is a later span contract version's:
  the contract version is the seam.
- **Identifiers are lowercase hex only.** OTLP 1.12.0 makes `traceId` and `spanId` case-insensitive.
  v1 rejects an uppercase identifier per item, because an identifier is judged well-formed under the
  trace-context standard, which writes it as lowercase hex, and one identifier definition serves the
  whole contract.
- **Integer strings are plain canonical digits.** ProtoJSON's parser accepts exponent notation (`1e2`)
  and zero fractional parts in quoted and unquoted forms; v1's 64-bit and 32-bit strings reject `1e2`,
  `100.0`, `01`, `+1`, `-0` and `""`. ProtoJSON serializers emit plain decimal strings, as the exporters
  read do. The number form is not narrowed.
- **`boolValue` is a JSON boolean and `doubleValue` a JSON number or one of
  `"NaN"`, `"Infinity"` and `"-Infinity"`**, beside the plain-digits rule. ProtoJSON's parser rule, "Either numbers or strings are
  accepted" (protocolbuffers/protocolbuffers.github.io @ `d75b49a09168103d132dcccf7dc9d6e126ba1f98`,
  `content/programming-guides/json.md`:143 to 150), would admit a quoted number; v1 refuses it as
  `type`, for the same reason as the plain-digits rule.
- **`kind` is closed at 1 to 5 and `status.code` at 0 to 2.** The proto is `proto3`, whose enums are
  open, so a protobuf parser accepts other values. A value the platform's readers cannot interpret is a
  fault the sender can fix, so v1 rejects it (`type`). A value OTLP adds later is accepted from the span
  contract version that lists it.
- **A content key's top level on a span is the container its schema names**, never a primitive, the
  other container or an empty `AnyValue`. OTLP's `AnyValue` is a `oneof` of eight, and "valid for all
  values to be unspecified" (`opentelemetry/proto/common/v1/common.proto`:29-30). The reason: none of
  those conforms to the key's schema, and the GenAI pin requires each key "recorded as an AnyValue
  conforming to its JSON schema". For these nine keys only, it also departs from the Specification's
  "AnyValues expressing an empty value ... MUST be stored and passed on"
  (`specification/common/README.md`:61-63 @ `0600e6cfbf0b01174c853d478395bc1a099547fa`), a line that
  binds the API and SDK pipeline. It is not a departure from that page's "Empty Values" (152-155), which
  governs a string encoding for non-OTLP protocols.
- **Parenting on the received context** departs from OpenTelemetry's ambient parenting (§Parenting).

## Changelog

### Version 1

The first span contract version, published with the wire contract `0.2.0`. It defines the recognised
kinds, the three `soorma.` events, the continuation span, the attributes by role at the pins, the
reserved names, the structure list, the sampling rule, the encodings, the item judgement, and the item,
member and body bounds.

**Added before release** (M2 U4 `trace-data`, DO-11): the emitter's obligation that each span
identifier names one span, never reused within its trace (§Obligations). Version 1 is unreleased, so
this changes no released text.

**Against M1's span shape**, which is pre-contract: it declares no span contract version and is owed no
compatibility. v1 keeps M1's names unless the pinned conventions name them otherwise, and each such
rename is breaking against M1's shape:

- `messaging.system` becomes `messaging.system.name` (semantic-conventions `v1.46.0`).

**The GenAI pin's differences from semantic-conventions `v1.41.0`** for the roles:
`gen_ai.usage.cache_creation.input_tokens` becomes `gen_ai.usage.cache_write.input_tokens`; the provider value `mistral_ai` becomes `mistral`;
`gen_ai.agent.id`, `gen_ai.provider.name` and the cache token counts are removed from the internal
agent-invocation span. M1 emitted no GenAI spans, so no shipped emitter breaks.
