# Domain Entities: U2 `span-contract`

The entities span contract v1 defines or names. U2 stores nothing; these are contract concepts. The
records that hold them (the trace item, the sampling setting) are U4's and U5's.

| Entity | What it is | Defined in | Identity and constraints | Owner of behaviour |
|---|---|---|---|---|
| **Span contract version** | An integer naming one version of span semantics; the first is `1` | `span-contract.md` §Version | Declared per submission in `Soorma-Span-Contract-Version`; accepted set `{1}`; a window when v2 ships (length at NFR; *(run 2; RV61-Q1 A)* settled at U2's NFR Requirements: NFR-SC-17, SC-NFR-Q5 A, the length published with v2) | U4 refuses outside the window |
| **Span item** | One span, judged with its resource and scope | `span-item.schema.json` `$defs/Span` (in `ResourceSpans`, `ScopeSpans`) | Identity on the record is (environment, trace, span) (OBS §7b *Namespacing*); in a submission, a JSON pointer | U4 judges, stamps, records |
| **Span kind** | OTLP's enum, as an integer 1 to 5 | Schema `Span.kind` | Integer only (OTLP JSON) | — |
| **Recognised kind** | Agent invocation, model call, tool call, publish, delivery processing, platform call (OBS §7b); *(run 2)* continuation (OBS v1.1 936-940) | `span-contract.md` §Kinds; schema `if`/`then` | Recognised by the conventions' operation attribute, or by CLIENT and a listed name (platform call); *(run 2)* a continuation by kind INTERNAL and the name prefix `continue ` (SC-FD-A19 A) | U4 records unrecognised items as asserted |
| **Attribute** | An OTLP `KeyValue` | Schema `$defs/KeyValue`, `AnyValue` | Key bounded and never `soorma.`-prefixed when agent-set (BR-SC-10); an empty key is accepted, and U4 drops that attribute before recording, with a warning (BR-SC-11a, SC-FD-A10 B); a key the contract names appears at most once in a span's attributes (BR-SC-11b, SC-FD-A11 B); value bounded | — |
| **Reserved name** | A `soorma.`-prefixed attribute key or event name | `span-contract.md` §Reserved names | Seven stamped attributes; three event names; *(run 2)* the span-name prefix `continue ` on an INTERNAL span, reserved to continuations (SC-FD-A19 A) | U4 stamps the attributes |
| **Span event** | `soorma.decision`, `soorma.human_override`, `soorma.human_feedback`; any other event allowed if outside the prefix | Schema `$defs/SpanEvent` | Name and time are structure; attributes are content | — |
| **Span link** | A reference to another span | Schema `$defs/SpanLink` | Well-formed non-zero identifiers | — |
| **Class** | `asserted` or `observed`, open | `span-contract.md` §Class | Platform-set (`soorma.class`) | U4 sets it |
| **Structure list** | The members and keys kept under `drop content` and after content removal | `structure.json` | By name and role, never by value (I9); frozen once released | U4 applies it |
| **Sampling threshold** | `th`: 1 to 14 lowercase hex digits, read as a 56-bit `T` | `span-contract.md` §Sampling; `SamplingThreshold` (location confirmed, SC-FD-A3 A; DO-7) | Default `0`; lowest `ffffffffffffff` | U5 holds the setting; U4 enforces; soorma-sdk decides at the root |
| **Sampling rule** | Keep iff `R >= T`, `R` the trace identifier's low 56 bits | `span-contract.md` §Sampling | Changing the mapping is breaking | soorma-sdk and U4 apply it identically |
| **Conventions pin** | One OpenTelemetry semantic conventions version | `span-contract.md` §Conventions pin | Set at U2's NFR Requirements; moving it may be breaking | — |
| **Conformance fixture** | A whole OTLP JSON `ExportTraceServiceRequest`, valid or invalid with one named reason; *(run 2)* or a submission-order fixture with its item pointers in submission order (SC-FD-A17 A) | `fixtures/valid/`, `fixtures/invalid/`; *(run 2)* `fixtures/submission-order/` | File name carries the reason; frozen once released | U2's check; soorma-sdk's conformance; U4's tests |
| **Sampling vector** | (trace identifier, `th`, decision) | `fixtures/sampling/vectors.json` (confirmed, SC-FD-A3 A) | Frozen once released | U2's test; soorma-sdk and U4 test against it |
| **Continuation span** *(run 2)* | An Internal child of the span it continues, carrying in order the contract-named events or links beyond that span's count bound (OBS v1.1 803) | `span-contract.md` §Kinds, §Continuation (BR-SC-33) | Named *continue*, then the continued span's name; the continued span's start, end and status; no member the contract does not require of it; recognised by kind and name, a parent required, no attributes, only the named events (SC-FD-A19 A); its name bound the span name bound plus 9 (SC-FD-A21 A) | soorma-sdk emits; U4 records it as an ordinary child; readers read across it |
| **Submission bounds** *(run 2)* | The item bound, every member bound (each value; each repeated member's count) and the body bound (OBS v1.1 971-973) | `span-contract.md` §Bounds (BR-SC-16 to 18, 32, 35) | Published per span contract version; values set at U2's NFR Requirements; constrained by the floor, one-of-each and grouping (984-1000, 981-983); raising compatible while the floor holds, lowering breaking | U4 enforces; soorma-sdk splits and shortens under them (BR-SC-34) |
| ***Beyond bound*** *(run 2)* | The rejection reason for an item after the item bound, in submission order; distinct from *malformed* (OBS v1.1 2086) | `span-contract.md` §Bounds (BR-SC-18) | Such an item may be well-formed and can be submitted again; wire value `beyond_bound`, named by U2; fixture reason `beyond-bound` (SC-FD-A20 A) | U4 lists it per item |

**Relationships**: a submission holds resource spans (1 to many); each holds scope spans (1 to many);
each holds spans (1 to many). A span holds events and links (0 to many each). The many-sides of the
first three are the submission-level counts held on GAP-SC-001. *(run 2)* Now: the spans across all
groups are counted against the item bound, in submission order; each group array's own bound admits any
submission within it, its `maxItems` at least half the body bound (BR-SC-18; SC-FD-A18 A); a span's events and links are bounded in count, and those
contract-named beyond it go on its continuation spans (0 to many), each a child of it (BR-SC-33). A span's parent is a span identifier
in the same trace or none (a root).
