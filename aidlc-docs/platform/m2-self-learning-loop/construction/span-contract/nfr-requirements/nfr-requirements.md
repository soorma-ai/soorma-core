# NFR Requirements: U2 `span-contract`

**Unit**: U2 (contract shape, no face; for #62). **Answers**: SC-NFR-Q2 and Q4 to Q11 A (RV58, audit
2026-12-21T15:05:06Z); SC-NFR-Q12 A, SC-NFR-Q3 G, SC-NFR-Q1 G (RV60, audit 2026-12-21T21:36:43Z); SC-NFR-Q13 D (RV62, audit
2026-12-22T01:57:48Z); SC-NFR-Q14 B (RV63, audit 2026-12-22T02:07:54Z). The
questions, their options and the floor arithmetic are in the plan (`construction/working/`, git-ignored);
each answer is logged in `audit.md` by question ID.
**Seeded from the shape** (`nfr-requirements.md` Step 1.5): U2 has no performance profile of its own. OBS
@ `prd-observability-v1.1` (commit `f3bc2db`) §7b *Compatibility Policy* and *Submission Bounds* are carried
verbatim; I7 governs. A bare line number below is a line of `aiprd-docs/observability/requirements/prd.md`
at that tag. Every question was classified **technology** under `prd-gap-classification.md`: OBS assigns
every value to technical design (965-967, 1020-1022), the window's length too (1577), and the pin's
consequences (318, 952, 1588-1591, 1606-1609). No specification gap; nothing contract-backed.

---

## 1. Carried Forward

**OBS §7b *Compatibility Policy — the span contract*, verbatim** (943-959):

| Change | Classification | Platform behaviour |
|---|---|---|
| Add an optional attribute, span kind or span event | Compatible | Accepted; older readers ignore it |
| Widen the class's values | Compatible **only because** every reader must tolerate unknown values | As PF §7b |
| Add a required attribute | **Breaking** | New span contract version; ingest accepts both through a transition window |
| Remove or rename an attribute, kind or event | **Breaking** | New version |
| Change what a span, attribute or class value **means** | **Breaking** | New version. Invisible to a syntactic check, so the most dangerous change, as for the envelope |
| Move the pinned conventions version | **Breaking** if it renames or removes a role's attribute; otherwise compatible | New version where breaking |
| Move an attribute across the structure/content line | **Breaking** | It changes what the capture setting and content removal drop |
| Raise a published bound's value — the item bound, a member bound, the body bound (amended after #54) | Compatible, **provided the floor still holds** | Accepted; an SDK splitting under the old value stays within the new |
| Lower a published bound's value (amended after #54) | **Breaking** | New span contract version: an SDK deployed under the old value would have items rejected or bodies refused |

"**The continuation span is part of v1** (amended after #54; GAP-SC-001-Q14 A), not an addition to it: a
v1 reader reads a span's events and links across its continuations. Changing which members a continuation
carries changes what a span means, so it is breaking." (957-959)

**OBS §7b *Submission Bounds*, behaviour** (961-1012), carried as the Functional Design states it
(BR-SC-16 to 18, 32 to 35): the item bound, rejected per item *beyond bound* in submission order; member
bounds, an item beyond one malformed; the body bound, refused whole with nothing recorded; grouping; **the
floor**; one of each; members the contract does not define count against the body bound; per version; no
bound on derived items. "This layer states each bound, its behaviour and the floor; each value is set in
technical design and published with the span contract version" (965-967). This stage sets the values.

**U1's NFRs stand for the span schema**: NFR-WC-07 (every request-side string has `maxLength`, every array
`maxItems`; validators compiled once), NFR-WC-08 (linear-time patterns), NFR-WC-10 (Ajv strict),
NFR-WC2-12 (identifiers 32 and 16; `Soorma-Span-Contract-Version`). Nothing here relaxes them.

**Not applicable to U2**: latency, throughput, scalability, availability, reliability, usability. U2 ships
no request path. Ingest's latency, memory and throughput for a body at the body bound are U4's data-face
NFRs (OBS §9); the memory figures in NFR-SC-21 are inputs to U4's seam, not U2's answer.

---

## 2. New Requirements (NFR-SC-nn)

Counts are in entries; string lengths in code points; byte figures under NFR-SC-01's measure. Figures
marked *(mine)* are the generator's scratch arithmetic (`/tmp/gen-69e9931b/rv59/build/`), built literally,
not a source.

| ID | Requirement | Source | Verification |
|---|---|---|---|
| NFR-SC-01 | **The measure.** A maximum-size item is measured as the bytes of its RFC 8785 (JCS) form with worst-case content: a free string of n code points costs `2 + 6n` bytes; the fixed forms at their longest (trace identifier 32 + 2, span identifier 16 + 2, 64-bit string 20 + 2, 32-bit 10 + 2, `int32` 11 + 2, a double 24 characters, `false` 5). `span-contract.md` §Bounds states it. The **body bound itself is a raw byte count** of what arrives (U4, `payload_too_large`); a client sending whitespace or long number text spends its own headroom | SC-NFR-Q7 A; 984-990 | The floor check (NFR-SC-12) computes under it; review of §Bounds |
| NFR-SC-02 | **Item bound: 512** items per submission, counted in submission order over every item (BR-SC-18). One default OpenTelemetry batch (`maxExportBatchSize` 512) is one submission | SC-NFR-Q9 A; 971, 975-980 | `bounds.json` and §Bounds agree (NFR-SC-11); U4's TC-TD-013 applies it to U2's `fixtures/submission-order/` |
| NFR-SC-03 | **Body bound: 16 MiB = 16,777,216 bytes.** U4 reads it from `bounds.json` into service-kit's `routeBodyLimits` (`packages/service-kit/src/http/http.ts`); no M1 or U1 change | SC-NFR-Q1 G; SC-NFR-Q10 A; 973; BR-SC-32 | `bounds.json` and §Bounds agree; the floor check; U4's TC-TD-014 |
| NFR-SC-04 | **Group arrays** (`resourceSpans`, `scopeSpans`, `spans`): `maxItems` **8,388,608** = body bound ÷ 2 | SC-NFR-Q1 G; SC-FD-A18 A; 981-983 | The floor check asserts each ≥ body ÷ 2 |
| NFR-SC-05 | **General member bounds** (SC-NFR-Q1 G takes option A's column): top-level string value S (`stringValue`, `bytesValue`) **1024**; a string inside an array or key-value list **64**; `arrayValue.values` **16**; `kvlistValue.values` **8**; attribute key **128**; span name **1088**; a continuation's name **1097**; event name **128**; `traceState` (span, link) **512**; `status.message` **1024**; scope name **256**, version **128**; `schemaUrl` (resource, scope) **256**; span attributes **128**; events **128**; attributes per event **8**; links **32**; attributes per link **4**; resource attributes **128**; scope attributes **32**. Unchanged: identifiers 32 and 16 (U1), 64-bit strings 20, 32-bit 10 and 11 (BR-SC-19) | SC-NFR-Q1 G; 972; BR-SC-16, 17 | Contract check: every `maxLength` and `maxItems` equals its `bounds.json` entry (NFR-SC-11); fixtures at each bound and one over (`member-over-bound--*`, BR-SC-17) |
| NFR-SC-06 | **Span name bound = S + 64**: an operation (at most 64), a space, a value at most S (BR-SC-02). A continuation's is that plus 9 (SC-FD-A21 A) | SC-NFR-Q1 G (derived from one of each, 991-1000); SC-FD-A21 A | The floor check asserts span name ≥ longest recognised operation at the pin + 1 + S, and continuation = span name + 9 |
| NFR-SC-07 | **`AnyValue` outside the content keys is depth 1**: a primitive, or an `arrayValue` or `kvlistValue` of primitives, unrolled in the schema. **An `AnyValue` carries at most one value member**; two or more are malformed (`type`); an empty one stays accepted, *(RV63; SC-NFR-Q14 B)* except at a content key's top level on a span's attributes (NFR-SC-08) | SC-NFR-Q3 G; SC-NFR-Q8 A; SC-NFR-Q14 B; BR-SC-17, 19 | Invalid fixtures `member-over-bound--depth.json`, `type--any-value-two-members.json`; valid empty `AnyValue` |
| NFR-SC-08 | **The content keys and their budget.** The nine content keys at the GenAI pin (NFR-SC-15): `gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`, `gen_ai.tool.definitions`, `gen_ai.retrieval.documents`, `gen_ai.memory.records`, `gen_ai.system_instructions`, `gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.prompt.variables`. On a **span's attributes**, each appears **at most once** (BR-SC-11b's mechanism, reason `attribute-key-repeated`); its `value` is at most **Bc = 98,304 bytes (96 KiB)** under NFR-SC-01's measure, and at most **8 containers deep**. Inside a content value, the schema's own ceilings are every string at most Bc code points and every array and key-value list at most ⌊Bc/3⌋ = **32,768** entries *(mine: an entry costs at least 3 bytes)*; the budget always binds before them. Over the budget or the depth: `member-over-bound`. **On events, links, the resource and the scope**, these keys take the general bounds (NFR-SC-05, 07): GenAI events are log-model events, not span events (semantic-conventions-genai `docs/gen-ai/gen-ai-events.md`:15), and a content attribute MUST NOT go on a signal whose conventions do not reference it (`gen-ai-spans.md`:549-553). *(RV63; SC-NFR-Q13 D, SC-NFR-Q14 B; replaces RV61's note that this was open under SC-NFR-Q13)* **The top-level form.** On a span's attributes, a content key's `value` carries, at its top level, **exactly one value member, and it is the container that key's JSON schema names at the GenAI pin**: `arrayValue` for the six `array` keys (`gen_ai.input.messages`, `gen_ai.output.messages`, `gen_ai.system_instructions`, `gen_ai.tool.definitions`, `gen_ai.retrieval.documents`, `gen_ai.memory.records`) and `kvlistValue` for the three `object` keys (`gen_ai.tool.call.arguments`, `gen_ai.tool.call.result`, `gen_ai.prompt.variables`). **Refused, reason `type` (BR-SC-19), per item (354, 1338)**: a top-level primitive (`stringValue`, `boolValue`, `intValue`, `doubleValue`, `bytesValue` or `stringValueStrindex`; SC-NFR-Q13 D), the other container (SC-NFR-Q13 D), and an empty `AnyValue` (SC-NFR-Q14 B). **The reason**: none of these conforms to the key's schema, and the pin requires each of the nine to be "recorded as an AnyValue conforming to its JSON schema" (`gen-ai-spans.md`:516-518; registry `docs/registry/attributes/gen-ai.md` 145, 179, 206, 232, 315, 352, 384, 398, 409; schema top levels: input.messages 591, output.messages 622, system_instructions 60, tool.definitions 92, retrieval.documents 43, memory.records 64, the three `object` keys 5). Below the top level nothing changes: levels 2 to 8 judge no form, and a nested empty `AnyValue` stays accepted (SC-NFR-Q8 A; the schemas admit `null` on optional nested properties). The form is judged by key and `AnyValue` member, never by what a value says (I9). Refusing now is the compatible direction; admitting a form later would be compatible *(by analogy with 954; my reading, as in SC-NFR-Q13)*; a later pin that changes a key's top-level type is a breaking move under 952. It is narrower than OTLP's `AnyValue`, so `span-contract.md` §Departures states it (§4). `bounds.json`, the floor (NFR-SC-09, 12) and depth 8 are unchanged | SC-NFR-Q3 G; SC-NFR-Q1 G; SC-NFR-Q12 A; SC-NFR-Q13 D; SC-NFR-Q14 B; 972 ("within content, each attribute ... each value bounded on its own"); 318, 354, 1338 | §4 below: U2's budget judge over fixtures; U4 at ingest (DO-9); the top-level form by Ajv, fixtures `type--content-top-level-primitive.json`, `type--content-container-kind.json`, `type--content-empty-value.json` |
| NFR-SC-09 | **The floor holds**: the maximum-size well-formed item alone is **16,273,652 bytes (15.52 MiB)**, nine content keys at Bc, the other 119 span attributes and every other member at their bounds; headroom **503,564 bytes (3.00%)** *(mine; built literally)*. A span carrying no content key is at most 15,483,565 bytes *(mine; built literally)*. *(CG-SC-A15 A, RV78: these replace 16,273,706, 503,510 and 15,483,619, which gave the floor span the continuation name bound 1097 while it carried attributes; under BR-SC-33 its name is at most 1088)* | SC-NFR-Q1 G; 984-990; BR-SC-35 | The floor check (NFR-SC-12), computed from the schema and `bounds.json`, test-first |
| NFR-SC-10 | **Bounds below an OpenTelemetry SDK default are stated.** `span-contract.md` §Bounds lists each: attributes per event 8 (default 128), per link 4 (128), links 32 (128), value length S 1024 at the top level and 64 inside a container (unlimited), depth 1 outside the content keys and 8 inside them (64); and says an item over one is rejected per item. §Obligations states that a conforming SDK's span limits equal the contract's bounds. Nothing is decided for soorma-sdk | SC-NFR-Q2 A; 972 | Review of §Bounds and §Obligations; TC-SC-014 |
| NFR-SC-11 | **Publication: `contract/span-contract/v1/bounds.json` plus the §Bounds table.** `bounds.json` holds every value of v1: the item bound, the body bound, the group values, each member bound by schema pointer, Bc and the content depth; its SPDX header in a `$comment`. A contract check asserts every `maxLength` and `maxItems` in `span-item.schema.json` equals its `bounds.json` entry, and that the table agrees. U4 reads the body bound and Bc from it; soorma-sdk reads the same file | SC-NFR-Q10 A; 1020-1022; BR-SC-35 | The publication check's own tests, red then green: a schema value differing from `bounds.json` fails; a table row differing fails |
| NFR-SC-12 | **The floor check, fail-closed**, in `check:contract` (`contract/scripts/checks/span-contract.ts`, U2's). It computes the maximum-size item from the schema's own `maxLength` and `maxItems` under NFR-SC-01, **counting Bc once per content key in place of the content ceilings**, and asserts: floor ≤ body bound; each group `maxItems` ≥ body ÷ 2; continuation name = span name + 9; span name ≥ longest recognised operation + 1 + S; one of each (span attributes ≥ the most a kind names plus the nine content keys; events ≥ 3; key bound ≥ the longest named key; event name bound ≥ the longest named event); **the content ceilings never bind before the budget** (a string of Bc code points, or a container of ⌊Bc/3⌋ + 1 entries, exceeds Bc bytes). A missing `bounds.json` or an unreadable schema fails | SC-NFR-Q11 A; SC-NFR-Q3 G; SECURITY-15 | The check's own tests, red then green: each assertion broken in turn fails; the shipped values pass; it confirms the conventions' lengths at the pin |
| NFR-SC-13 | **The budget is judged in code after the schema**, never as a schema keyword: JSON Schema cannot state a byte size, and Ajv strict rejects an unknown keyword (NFR-WC-10). U2's fixture judge applies it after Ajv; U4 applies it at ingest (DO-9). Measuring a value's size is not drawing structure by value (I9) | SC-NFR-Q3 G; NFR-WC-10 | §4 below |
| NFR-SC-14 | **What a conforming SDK owes content**: record each content key in the structured form the GenAI pin requires (`gen-ai-spans.md`:516-518) and bring it within Bc and depth 8 before submitting, keeping the item, by truncating individual contents while keeping the JSON structure (526-527), filtering output messages (138-141) or leaving out optional properties (165-167). soorma-sdk's truncation and splitter are its seam. *(RV63; SC-NFR-Q13 D, SC-NFR-Q14 B)* **Content shaping**: it sets a content key only to the container that key's schema names (NFR-SC-08), never to a top-level primitive, the other container or an empty value, since any of them loses the whole item (1338, 2173). For `gen_ai.tool.call.arguments` and `gen_ai.tool.call.result` it deserializes a string to an object (registry 380-382, 394-396); where that fails, it leaves the attribute out or wraps the string in a `kvlistValue` *(my reading: a wrapped string conforms, since those schemas set `additionalProperties` true)*. With nothing to record, it leaves the attribute out: absence is how the conventions record no content (`NO_CONTENT`, the default, `gen-ai-spans.md`:562), and its pipeline passes an empty value on (specification `common/README.md`:61-63 @ `0600e6cfbf0b01174c853d478395bc1a099547fa`). Which of leaving out or wrapping is soorma-sdk's choice: **content shaping is a named seam** beside its splitter and truncation. Nothing is decided for soorma-sdk | SC-NFR-Q3 G; SC-NFR-Q13 D; SC-NFR-Q14 B; 972; FR-004 318; BR-SC-34 | Review of §Obligations; TC-SC-014 |
| NFR-SC-15 | **Two conventions pins, each moved on its own.** GenAI roles: **semantic-conventions-genai `v0.1.0`** (tag commit `d0e74ba6c48bcc4ded473b1828a8212f06b23753`; stability Development; builds on semantic-conventions `v1.45.0`). Messaging and `error.type`: **semantic-conventions `v1.46.0`** (commit `e89c49e8010fc5e370b25dbd0b0e038b0bab21e2`; `error.md` identical at `v1.45.0`). `span-contract.md` §Conventions pin names both and records the GenAI conventions' stability. **Code Generation re-reads both**; a newer release found then is raised as a question, not adopted silently. **Known upcoming move** (§5) | SC-NFR-Q12 A; SC-NFR-Q4 A; 318, 952 | Review at Code Generation's re-read; the fixtures use the pinned keys |
| NFR-SC-16 | **Named breaks, in `span-contract.md` §Changelog**: `messaging.system` → `messaging.system.name` (against M1's shape; 1606-1609); and, at the GenAI pin against v1.41.0: `gen_ai.usage.cache_creation.input_tokens` → `gen_ai.usage.cache_write.input_tokens`; provider value `mistral_ai` → `mistral`; `gen_ai.agent.id`, `gen_ai.provider.name` and the cache token counts removed from the internal agent-invocation span. M1 emitted no GenAI spans (1611-1612), so no shipped emitter breaks | SC-NFR-Q12 A; SC-NFR-Q4 A; BR-SC-27 | Review of §Changelog at Code Generation |
| NFR-SC-17 | **The window**: one policy with the client contract (`contract/conventions/versioning.md`:45-46). `span-contract.md` §Version states it; the length is published with v2; §Version carries the named field "window length: set with v2" | SC-NFR-Q5 A; 1577 | Review of §Version |
| NFR-SC-18 | **OTLP 1.12.0**, named in `span-contract.md`; a later OTLP member is ignored (SC-FD-A2 B) | SC-NFR-Q6 A | Review |
| NFR-SC-19 | **Evolution.** Raising Bc, the depth or any bound is compatible while the floor holds (954); lowering is breaking (955). Within 16 MiB, Bc can rise to **154,255** with nine keys *(mine; CG-SC-A15 A, RV78: was 154,249)*; beyond, the body bound rises with it (BR-SC-35). Content shortened before a raise stays shortened (318). Whether U4 counts content arriving at its bound, the evidence for a raise, is U4's seam | SC-NFR-Q1 G; SC-NFR-Q3 G; 954-955, 1006-1010 | The floor check on every change |
| NFR-SC-20 | **No new dependency**, and no change to U1's contract tooling beyond the foreseen F1 and F3 (§4) | SC-NFR-Q11 A; NFR-WC-13 to 15 | `check:deps` unchanged and green |
| NFR-SC-21 | **Ingest memory is U4's seam.** For U4's sizing *(mine; Node v26.13.0, one run each, heap growth after `JSON.parse` and a forced GC)*: at 16 MiB, the maximum-size item grows the heap 4.44 MiB; the worst shape tried (a body of empty objects) 341.3 MiB per request, 21.33 GiB with M1's 64 permits in flight. U4 sets span ingest's permits or bytes-in-flight budget against its instance's memory (OBS §9) | SC-NFR-Q1 G | U4's NFR Requirements |

---

## 3. Values Table (as `bounds.json` and §Bounds will publish them)

| Bound | Value | Below an OpenTelemetry default? |
|---|---|---|
| Item bound | 512 | Equal to `maxExportBatchSize` |
| Body bound | 16,777,216 bytes | — |
| Group arrays `maxItems` | 8,388,608 | — |
| String value S | 1024 | Yes (unlimited) |
| Inner string | 64 | Yes (unlimited) |
| `arrayValue.values`; `kvlistValue.values` | 16; 8 | — |
| Attribute key; key-value list entry key *(CG-SC-A12 B, RV76)* | 128 | — |
| Span name; continuation name | 1088; 1097 | — |
| Event name; `traceState`; `status.message` | 128; 512; 1024 | — |
| Scope name; scope version; `schemaUrl` | 256; 128; 256 | — |
| Span attributes; events; links | 128; 128; 32 | Links: yes (128) |
| Attributes per event; per link | 8; 4 | Yes (128 each) |
| Resource attributes; scope attributes | 128; 32 | — |
| `AnyValue` depth (general; content keys on a span) | 1; 8 | Yes (64) |
| Content budget Bc (per content key, on a span) | 98,304 bytes | — |
| Content ceilings: string; array or key-value list | 98,304 code points; 32,768 entries | — |
| Identifiers; 64-bit strings; 32-bit strings | 32 and 16; 20; 10 and 11 | — |

---

## 4. How the Content Budget Is Enforced (SC-NFR-Q3 G)

- **What the schema carries.** On `$defs/Span`'s attributes, a key among the nine selects a content
  key-value whose value is the content `AnyValue`, unrolled to eight container levels (`ContentAnyValue1`
  to `ContentAnyValue8`, then `ContentLeafValue`, primitives only; BR-SC-31). *(RV63; SC-NFR-Q13 D,
  SC-NFR-Q14 B)* **The top level is two entries in place of `ContentAnyValue1`, each selected by key**:
  one admitting only `arrayValue` (the six `array` keys) and one only `kvlistValue` (the three `object`
  keys), each **requiring exactly one** value member, its container (SC-NFR-Q8 A's "at most one", plus
  "at least one" at this level only). A top-level primitive, the other container or an empty `AnyValue`
  fails Ajv, reason `type` (NFR-SC-08). Levels 2 to 8 and `ContentLeafValue` are shared by both, and
  judge no form (an empty `AnyValue` stays accepted there). Every level carries the
  ceilings (strings ≤ Bc code points, containers ≤ 32,768 entries), so U1's `checkBounds` holds as written.
  The ninth level of nesting has no schema path, so depth 9 fails Ajv. Each content key is capped at one
  occurrence (`contains`/`maxContains` 1). The budget itself is not in the schema (NFR-SC-13).
- **What U4 checks at ingest** (DO-9): after the schema judges an item, U4 measures each content key's
  `value` on the span's attributes under NFR-SC-01's measure and rejects the item as `member-over-bound`
  when it exceeds Bc, read from `bounds.json`. The measure is JCS bytes (SC-NFR-Q7 A); M1's `packages/jcs`
  computes it and is available to U4. A value with no RFC 8785 form (a lone surrogate, which
  `canonicalize` refuses) is U4's to state with TD-FD-R1 (DO-8).
- **How SC-NFR-Q11's floor check handles it**: for each content key it counts Bc, not the schema's
  ceilings, and it asserts the ceilings never bind before the budget (NFR-SC-12). *(RV63)* The top-level
  form moves nothing here: Bc is counted per key whatever the value's shape.
- *(RV63; SC-NFR-Q13 D, SC-NFR-Q14 B)* **§Departures**: the top-level form is narrower than OTLP's
  `AnyValue` (a `oneof` of eight, and "valid for all values to be unspecified", `common.proto`:29-30 @
  `0373fe874d44dc914aff4d7e9bc1e064d4a10a50`), on the nine keys on a span only. `span-contract.md`
  §Departures states it with its reason, the pin's MUST (NFR-SC-08), as it states the closed `kind` and
  `status.code` ranges (BR-SC-19). It is not a departure from the specification's "Empty Values"
  (`specification/common/README.md`:152-155 @ `0600e6cfbf0b01174c853d478395bc1a099547fa`), which sits
  under "AnyValue representation for non-OTLP protocols" (102) and says how a string encoding writes an
  empty value; OTLP/JSON carries `AnyValue` natively. SC-NFR-Q14 B's own text records that it departs
  from 61-63's "MUST be stored and passed on" for these nine keys only, a line that binds the API and
  SDK pipeline; §Departures names that too.
- **What soorma-sdk owes**: NFR-SC-14. Truncation keeps the JSON structure; the splitter is its seam.
  *(RV63)* Content shaping (deserializing tool strings; leaving the attribute out rather than sending a
  primitive, the other container or an empty value) is its seam too (SC-NFR-Q13 D, SC-NFR-Q14 B).
- **How fixtures are judged**: U2's protection check (`checks/span-contract.ts`, BR-SC-29) judges each
  fixture with Ajv and then with the budget judge. The judge's measure is the UTF-8 length of
  `JSON.stringify` of the parsed value: equal to JCS's byte length wherever JCS has a form, since JCS
  sorts keys (no length change), writes numbers as ECMAScript does and escapes strings as `JSON.stringify`
  does (`packages/jcs/README.md`; RFC 8785 §3.2). It does **not** import `@soorma/jcs`: that package is
  FSL-1.1-ALv2 and not a dependency of the Apache-2.0 `contract/` package, so importing it would change
  U1's manifest and mix licences in what soorma-sdk copies. Fixtures:
  - invalid `member-over-bound--content-budget.json` (Ajv passes; the judge rejects, at Bc + 1 bytes);
  - invalid `member-over-bound--content-depth.json` (depth 9);
  - invalid `attribute-key-repeated--content.json`;
  - *(RV63; SC-NFR-Q13 D)* invalid `type--content-top-level-primitive.json` (a `stringValue` on
    `gen_ai.input.messages`; a second on `gen_ai.tool.call.arguments`) and
    `type--content-container-kind.json` (a `kvlistValue` on `gen_ai.input.messages`);
  - *(RV63; SC-NFR-Q14 B)* invalid `type--content-empty-value.json` (an empty `AnyValue` on
    `gen_ai.input.messages`; a second on `gen_ai.tool.call.result`);
  - valid `{nn}-content-at-budget.json` (exactly Bc bytes; *(RV63; SC-NFR-Q13 D)* its value a container,
    the one its key's schema names) and `{nn}-content-output-messages-reasoning.json`
    (a structured output message with a reasoning part).
- **U1's contract tooling: no change** beyond the foreseen F1 (one `requestSide` entry per new `$defs`
  entry, `sides.ts`; *(RV63; SC-NFR-Q13 D)* the two top-level content entries among them) and F3
  (`validator.ts:106`). `checkBounds` (`rules.ts`:127) walks each `requestSide`
  definition and requires its own bounds, which every level carries; `createValidator` stays
  `new Ajv2020({ strict: true, allErrors: true })` (`validator.ts`:103), since no custom keyword is used;
  `fixtureFindings` (`diff.ts`:604) is the freeze check, unchanged. Whether `checkBounds` accepts
  `minContains`/`maxContains` as written stays BR-SC-11b's test-first proof at Code Generation.

---

## 5. The GenAI Pin's Known Upcoming Move

Recorded from the review's verified state (RV60; not re-read by the generator): semantic-conventions-genai
`main` is 99 commits ahead of `v0.1.0` (last commit 2026-12-19). Its unreleased changelog fragments include
breaking changes, none in `v0.1.0`:
- `gen_ai.tool.call.result` becomes an object with `value` and `parts` (`changelog.d/676.breaking.md`);
- `INTERNAL` no longer allowed on the inference span (776) or the `memory.client` span (783);
- undocumented part types recorded as `_OTHER` with `type_original` (769);
- properties with no value omitted rather than `null` (771);
- finish reason `interrupted` (678).

v1 pins `v0.1.0`. Moving the pin is breaking where it renames or removes a role's attribute (952), and is
then a new span contract version; the two pins move separately. Bc and depth 8 are counted on the value
whatever its shape inside, so a changed content shape does not move the floor. **A newer
semantic-conventions-genai release found at Code Generation's re-read (SC-NFR-Q4 A) is raised as a
question, not adopted silently.**

---

## 6. Security Compliance (per clause; security-baseline, `local-only`)

| Rule | Clause | Outcome | Basis |
|---|---|---|---|
| SECURITY-05 | Type checking | Compliant | Unchanged from Functional Design; one value member per `AnyValue` (NFR-SC-07); *(RV63)* a content key's top level is exactly the container its schema names, anything else `type` (NFR-SC-08; SC-NFR-Q13 D, SC-NFR-Q14 B) |
| SECURITY-05 | String inputs have explicit max-length constraints | **Compliant; values set** | NFR-SC-05, 08: every request-side string, content strings included, at a stated value; published (NFR-SC-11) |
| SECURITY-05 | Maximum sizes on arrays and payloads | **Compliant; values set** | Every array (NFR-SC-04, 05, 08); the item bound 512; the depth (NFR-SC-07, 08); the content budget (NFR-SC-08); the body bound 16,777,216 (NFR-SC-03) |
| SECURITY-05 | Request body size limits configured at the framework level | Compliant (design); U4 configures | U4 reads the body bound from `bounds.json` into service-kit's per-route limit (NFR-SC-03) |
| SECURITY-05 | Format validation | Compliant | Unchanged from Functional Design |
| SECURITY-05 | Sanitization; injection prevention | N/A at U2 | No rendering, no query |
| SECURITY-10 | Dependency pinning; scanning; unused; trusted sources; CI/CD integrity | Compliant | No new dependency (NFR-SC-20); M1's lockfile, scanning and pinned CI unchanged |
| SECURITY-10 | SBOM *(hosted)* | N/A for the milestone, carried | `## Carried Security Obligations` |
| SECURITY-11 | Misuse cases | Compliant | Added: an oversized or deeply nested content value (NFR-SC-08); a content key repeated to multiply the budget (NFR-SC-08); a body built to the floor (NFR-SC-09); memory per request handed to U4 (NFR-SC-21); *(RV63)* a content key sent as a primitive, the other container or an empty value, refused as `type` (NFR-SC-08) |
| SECURITY-11 | Separation of concerns; defense in depth | Compliant | The schema bounds every member; the budget judged after it, by U2's check and by U4; the body bound checked first by U4 |
| SECURITY-11 | Rate limiting | N/A at U2 | U4's operation; quotas at the hosted edge (CF-23) |
| SECURITY-13 | Deserialization safety | Compliant (design) | Untrusted OTLP JSON validated against an allowlist schema, then the budget, before use (U4 applies them) |
| SECURITY-13 | Artifact integrity; CI/CD; CDN; data integrity | N/A at U2 | No dependency, pipeline, CDN or data change; every bound change is a recorded contract change (BR-SC-25, 28) |
| SECURITY-15 | Fail closed | Compliant | The floor and publication checks fail closed (NFR-SC-11, 12); over-budget content rejected (NFR-SC-08) |
| SECURITY-15 | Catch and handle; cleanup; generic errors; global handler | N/A at U2 | No runtime code; the checks' error handling at Code Generation |
| SECURITY-01 to 04, 06, 07, 08, 09, 12, 14 | Every clause | N/A at U2 | No store, log, header, IAM policy, network, endpoint, deployment, credential or alerting in U2; their *(hosted)* clauses N/A for the milestone, carried |

**Security findings**: none.

## 7. Invariant Coverage (what NFR Requirements adds)

| Code | Status | NFR basis |
|---|---|---|
| I2 Perimeter enforcement | Covered, strengthened | Every bound has a value and is enforced at ingest whatever the client does: schema bounds, the budget (DO-9), the body bound (NFR-SC-03 to 09) |
| I4 Attribution recoverable | Covered, unchanged | `invariant-coverage-matrix.md` |
| **I7 Contract compatibility** | Covered, strengthened | Values published per version (NFR-SC-11); the floor check on every change (NFR-SC-12); the two pins with named breaks (NFR-SC-15, 16); the window policy (NFR-SC-17); raising compatible, lowering breaking (NFR-SC-19) |
| I8 Packaging rule | Covered | The bounds are the same in every edition; none is a numeric cap (§12 *Enforcement Position*, 1865-1880): the item and body bounds pass the splitting test, the member bounds and the budget the well-formedness test |
| I9 Mechanism, not instance | Covered | The content keys are named by role at the pin, never by a tenant's value; the budget measures size, and draws no structure by value (NFR-SC-13); *(RV63)* the top-level form is judged by key and `AnyValue` member, never by what a value says (NFR-SC-08) |
| I1, I3, I5, I6, I10 | N/A for this unit | Unchanged (`invariant-coverage-matrix.md`) |
| I11 No technology selection | N/A | Construction selects technology by design |

`invariant-coverage-matrix.md` is not edited at this stage; its verification targets are updated at Code
Generation, where NFR-SC-11 and 12 join I7's targets. **Invariant findings**: none.

## 8. L1 Coverage Re-check

The L1 gate's blocking stages are Functional Design, Code Generation and Build and Test; this stage
re-checks the rows its values touch, without editing `l1-coverage-matrix.md` (run 2: covered 24, N/A 4,
missing 0). Rows 4 (the pin: NFR-SC-15, 16), 7 (version, window, bounds per version: NFR-SC-11, 17),
18 (member bounds: NFR-SC-05, 07, 08), 19 (body bound: NFR-SC-03), 21 (floor: NFR-SC-09, 12), 22 (one of
each: NFR-SC-06, 12), 25 (evolution: NFR-SC-19) and 27 (what the SDK owes: NFR-SC-10, 14) stay
**Covered**, now with values. Rows 17 and 20 gain values (NFR-SC-02, 04). Result: covered 24, N/A 4,
missing 0.

*(RV63; SC-NFR-Q13 D, SC-NFR-Q14 B)* Re-checked: rows 4 (conventions by role at the pin: the nine keys'
top-level form follows the pin's schemas, NFR-SC-08), 5 (FR-008's malformed grounds: the form is `type`,
U2's existing reason, BR-SC-19), 11a (emit the declared shape) and 27 (what the SDK owes: content
shaping, NFR-SC-14) stay **Covered**; row 18 is unchanged (no bound moves). No row is added, none
becomes missing. Result: covered 24, N/A 4, missing 0.
