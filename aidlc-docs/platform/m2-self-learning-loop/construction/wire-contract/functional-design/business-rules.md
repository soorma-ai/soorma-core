# Business Rules: U1 `wire-contract`

**Unit**: U1 `wire-contract` (contract shape, no face). **Answers**: WC-Q1 A, WC-Q2 A, WC-Q3 B,
WC-Q4 A, WC-Q5 A, WC-Q6 A, WC-Q7 A, WC-Q8 A, WC-Q9 A, WC-Q10 A, WC-Q11 A (audit, RV18).
**Governs**: `contract/` at `0.2.0`. Each rule names its implementation target (`contract/` file)
and its verification target. **Final (FD-WC-A1 A)** marks the six details the answers did not
name, confirmed at this stage's gate (audit, RV19).

---

## Final Names (DO-2) — read by every later unit

| Working name (`contract-design.md`) | Final | Answer |
|---|---|---|
| Surface `plane-gateway` | **`plane-gateway.openapi.yaml`**, service S5 `plane-gateway` | WC-Q1 A |
| Path shapes, indicative | **Final as rules** BR-WC2-12 to 15; each face unit fixes its paths within them | WC-Q2 A |
| `citation_refused` 400 | **`citation_refused`** 400 | WC-Q3 B |
| `invalid_request` 400 | **`record_rule_violated`** 400 (renamed) | WC-Q3 B |
| `condition_not_met` 409 | **`condition_not_met`** 409 | WC-Q3 B |
| `name_taken` 409 | **`name_taken`** 409 | WC-Q3 B |
| `not_settled` 409 | **`not_settled`** 409 | WC-Q3 B |
| Reserved span namespace `soorma.` | **`soorma.`**, the whole prefix | WC-Q4 A |
| `0.2.0` required for M2's operations | **Per-operation minimum version**: an operation added at `0.2.0` refuses a `0.1.0` client | WC-Q5 A |
| Span submission's wire format (open) | **OTLP/HTTP JSON** body; header **`Soorma-Span-Contract-Version`**; soorma-defined response | WC-Q6 A |
| Domain name syntax (not designed) | **`DomainName`**: `^[a-z][a-z0-9._-]*$`, 1 to 64 | WC-Q8 A |

**Departures from `contract-design.md`** (approved at Application Design; that file is not edited in
this stage, so these are recorded here and listed at the gate):
1. `invalid_request` is **`record_rule_violated`** (WC-Q3 B): a name substitution
2. S2's human Eval read is **`POST /eval/reads`** (WC-Q2 A), where §3 showed an indicative
   `GET /eval/…`: a method and path change, not a name substitution
3. Span submission's format, left open in §6, is decided (WC-Q6 A), adding the header
   `Soorma-Span-Contract-Version`: the open cell filled, not a name substitution
4. The qualifiers *(final in the unit)*, *proposed* and *indicative* on the names above no longer
   apply: wording only

---

## Versions (M2-FR-01; WC-Q5 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-01 | The contract version is **`0.2.0`**. The accepted set is **`{0.1.0, 0.2.0}`**, matched exactly. `0.1.0` stays accepted until a published deprecation window, longer than zero, elapses; the window is not exercised in `0.2.0` | `conventions/versioning.md` *Accepted versions* | Contract test: both versions accepted on an M1 operation; `0.3.0` refused |
| BR-WC2-02 | **Every operation states the version it was added in.** M1's operations: `0.1.0`. M2's: `0.2.0`. **Final (FD-WC-A1 A)**: the marker is the OpenAPI operation extension `x-soorma-since: "0.2.0"`, and `versioning.md` lists the rule | Every surface document; `versioning.md` | Contract lint: every operation carries `x-soorma-since`, an accepted version |
| BR-WC2-03 | An operation refuses a declared version earlier than its `x-soorma-since` with **`unsupported_contract_version`**, at check-order step 5, `supportedVersions` listing the accepted versions **for that operation** (`["0.2.0"]` for an M2 operation) | `versioning.md`; `errors.md` step 5 | QA TC-WC-007 (refined in QA enrichment) |
| BR-WC2-04 | M1's operations accept both versions. **The widened accepted identifiers apply whichever version is declared** (pre-release statement 4; a widened value set) | `versioning.md`; `pre-release.md` statement 4 | Contract test: a `0.1.0` grant of an M2 identifier is judged by the widened set (with U3) |
| BR-WC2-05 | Every response carries `Soorma-Contract-Version: 0.2.0`, the server's version, whatever version the client declared | `errors.md` *Response headers* (unchanged text) | Contract test on both versions |
| BR-WC2-06 | Declaration is unchanged from `0.1.0`: a call with a draft declares `clientContractVersion`; a call without one sends `Soorma-Contract-Version`. Span submission has no draft, so it sends the header | `versioning.md` *The client contract version* | M1's tests, extended to S5 |

## Classification and the compatibility test (I7; M2-NFR-09)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-07 | `CHANGELOG.md` gains **`## 0.2.0`**, with every change classified. Every M2 change is **compatible**: new operations, new error codes, a new surface document, new shared definitions, widened value sets. **No breaking change to envelope v1** | `CHANGELOG.md` | Review; the OpenAPI diff (BR-WC2-09) |
| BR-WC2-08 | `fixtures/0.1.0/` stays and is validated against the `0.2.0` schemas. Any changed outcome fails unless `CHANGELOG.md` classifies it, and the class matches. New fixtures go under `fixtures/0.2.0/` | `fixtures/`; the existing compatibility test | The compatibility test, in CI |
| BR-WC2-09 | **The automated OpenAPI diff** (`CHANGELOG.md` *Obligations carried forward*, NFR-WC-03) is **a U1 deliverable**. On every contract change, CI compares each surface document with the last tagged contract. A change the diff reports as breaking fails the build unless `CHANGELOG.md` records it as breaking under a new `0.y` version. A new document (`plane-gateway`) is reported as an addition. **The tool is chosen at NFR Requirements** (FD-WC-A3 A; WC-Q11 A) | `tools/` and `ci.yml` (Code Generation) | CI: the diff runs on U1's own change and reports additions only |

## Surfaces and paths (WC-Q1 A; WC-Q2 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-10 | **`plane-gateway.openapi.yaml`** is the surface document of S5 `plane-gateway`. U1 creates it with **no operation** (`paths: {}`) and the security scheme **`agentCredential`** (already defined in `components.openapi.yaml`, its description widened to name S5). U4, U7 and U9 add its operations | `plane-gateway.openapi.yaml`; `components.openapi.yaml` | Contract lint: the document parses; it references the shared components |
| BR-WC2-11 | Each surface keeps M1's conventions: the check order, Problem responses, the `Soorma-*` headers, per-operation body size bounds (each set by the face unit that adds the operation) | `conventions/README.md` | Per face unit |
| BR-WC2-12 | Every S5 envelope-bearing operation is **`POST`**, its body **`{ draft, …request }`**: the draft is the body's `draft` member, as on S4. Check-order step 5's S4 rules apply, with pointers from the body's root | `envelope.md` *Envelope-bearing operations*; `errors.md` step 5 | Per face unit; U1's convention text |
| BR-WC2-13 | S5's reads with a selection are `POST` bodies: **`/trace-reads`**, **`/eval/reads`** | `conventions/README.md` (path rules) | Per face unit |
| BR-WC2-14 | On S2, a human read with a simple selection is **`GET`** with query parameters (domains, candidates, approval history, trace settings). S2's **trace and Eval reads** use the same **`POST`** shape as S5's (`/trace-reads`, `/eval/reads`), **without a draft** | Same | Per face unit |
| BR-WC2-15 | Paths are resource nouns. An act is `POST`; a state transition is a sub-resource (`…/close`, `…/freeze`, `…/approval`, `…/rejection`). A face unit may refine a path within these rules, and records the refinement in its own Functional Design | Same | Per face unit |

## Errors (WC-Q3 B; M2-NFR-12)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-16 | Five codes join the open code set: **`citation_refused`** (400) a cited span is absent **or** unreadable, one answer for both; **`record_rule_violated`** (400) a record rule applied after authorization (Rule 1; a platform-set attribute supplied; a score from a principal the evaluation does not name; an offline trial not rooted in the binder's span); **`condition_not_met`** (409) a named precondition fails; **`name_taken`** (409) a domain name registered or recorded before in E; **`not_settled`** (409) the promotion-approval seam answered *not settled* | `errors.md` *Error codes*; `components.openapi.yaml` (code descriptions) | Problem fixtures, one per code, under `fixtures/0.2.0/problem/` |
| BR-WC2-17 | **All five sit after authorization.** The check order gains **step 11, operation rules**, after step 10 (the envelope size). Step 10's "last" becomes "after authority". **Final (FD-WC-A1 A)** order within step 11: `record_rule_violated`; then `citation_refused`; then `condition_not_met`; then `name_taken`; then the act itself (`not_settled`, or `unavailable`) | `errors.md` *Check order* | Per face unit: a caller without the operation's permission gets `forbidden`, never one of the five |
| BR-WC2-18 | **`condition_not_met` names its condition** in one `errors[]` entry's `reason`, as `secret_rejected` names its reason. **Final (FD-WC-A1 A)**: the values form a new open enumeration `UnmetCondition`, defined empty by U1. Each face unit adds its conditions with its operations | `components.openapi.yaml` (`ProblemFieldError.reason`; `UnmetCondition`) | Per face unit |
| BR-WC2-19 | `citation_refused` carries a pointer to the refused citation, and **no reason that distinguishes absent from unreadable** | `errors.md` *Disclosure* | Per face unit (U7, U8, U9) |
| BR-WC2-20 | A seam that gives **no answer**, an internal query with no answer, a failed pin, or an attribution-store outage is **`unavailable`** (503, `Retry-After`), never a pass | `errors.md` (`unavailable`'s *When*) | Per face unit |
| BR-WC2-21 | A grant naming a family member: the plane answers *no*, so **`unknown_permission`**; no answer, so **`unavailable`**. EVAL FR-019 is followed literally (AD-A3 A) | `errors.md` (`unknown_permission`'s *When*) | U3, U6, U8 |
| BR-WC2-22 | Error bodies stay generic: no stack trace, internal path, framework, version or datastore detail. The new codes follow M1's *Disclosure* rules | `errors.md` *Disclosure* (unchanged) | M1's tests, extended per face unit |

## The span namespace (WC-Q4 A; OBS FR-003)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-23 | **`soorma.`** is reserved: every attribute ingest stamps is `soorma.{name}` (the names are U2's), and an item setting **any** attribute starting `soorma.` is rejected, per item | `conventions/` (a span convention, U2's span contract cites it) | U2's conformance fixtures; U4's ingest tests |

## Span submission's wire format (WC-Q6 A; M2-TECH-06)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-24 | The request body is **OTLP/HTTP JSON**: the JSON mapping of `ExportTraceServiceRequest`, `Content-Type: application/json`. It is validated against span contract v1 (U2). Protobuf is not accepted in `0.2.0` | `conventions/` (span submission); U4's operation | U4 |
| BR-WC2-25 | The span contract version is declared in the new required request header **`Soorma-Span-Contract-Version`** (an integer, `1`). Missing, or not accepted within the transition window: the whole submission is refused. **Final (FD-WC-A1 A)**: refused with `unsupported_contract_version`, naming the header, with `supportedSpanContractVersions` listing the accepted versions | `versioning.md`; `components.openapi.yaml` (the header parameter) | U4 |
| BR-WC2-26 | The response is **soorma-defined**: the accepted count, the rejected items each with a pointer into the request and a reason, the count dropped by sampling, and the current settings (OBS FR-011). Its schema is U4's (WC-Q9 A) | U4 | U4 |

## Identifiers (WC-Q8 A; WC-Q9 A; PF §6)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-27 | **`DomainName`**: `^[a-z][a-z0-9._-]*$`, 1 to 64 characters, case-sensitive, compared exactly. One definition for Memory's and Eval's domains and both families. A family member is `memory:approve:{DomainName}` or `eval:reference:{DomainName}`, always a valid `PermissionIdentifier` (at most 79 characters of 128). The PRDs' `Tax` and `Legal` are written `tax` and `legal` on the wire | `identifiers.md`; `components.openapi.yaml` | Fixtures: `tax` valid; `Tax`, `1tax`, a 65-character name invalid; the longest member a valid permission |
| BR-WC2-28 | Platform-allocated M2 record identifiers reuse **`PlatformReference`** (strict, 1 to 64) | `identifiers.md` | Per face unit |
| BR-WC2-29 | **Final (FD-WC-A1 A)**: **`TraceIdentifier`** `^[0-9a-f]{32}$` and **`SpanIdentifier`** `^[0-9a-f]{16}$`, the W3C Trace Context and OTLP JSON forms. An all-zero value is invalid, checked in code, since the portable pattern subset has no lookaround. Received, they stay opaque | `identifiers.md`; `components.openapi.yaml` | Fixtures |
| BR-WC2-30 | **Final (FD-WC-A1 A)**: a request names a span as **`SpanReferenceInput` `{ trace, span }`**, with no environment: the environment is always the presenting credential's (O4). The body is closed, so a citation carrying an `environment` member is `unknown_field`, which is how "a citation naming another environment is refused" (M2-FR-29). A response's **`SpanReference`** is `{ environment, trace, span }`, the environment stamped | `components.openapi.yaml` | Fixtures; U7, U8, U9 |

## Lists (WC-Q10 A)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-31 | A list request takes an optional **`limit`** (each list sets its maximum and default) and an optional opaque **`cursor`**. A response carries **`items`** and, when more remain, **`nextCursor`** | `conventions/` (lists); `components.openapi.yaml` (`Page`) | Per face unit |
| BR-WC2-32 | A cursor is valid only for the same caller, environment and selection. Any other cursor is **`malformed_request`**, naming the parameter, and reveals nothing about the records | Same | Per face unit |
| BR-WC2-33 | **Recall** keeps its own result bound with **no cursor**: its ranking order is outside the compatibility guarantee (MEM FR-008) | Same | U7 |

## Memory write and sessions (WC-Q7 A; M2-TECH-08)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-34 | Request bodies stay **closed**. The write's schema defines no session member, so naming one is **`unknown_field`** (400). Session scope is added later as an optional member, which is compatible | `conventions/` (closed requests); U7's schema | U7; QA TC-MD-008 |

## Pre-release statements (`pre-release.md`)

| ID | Rule | Implementation | Verification |
|---|---|---|---|
| BR-WC2-35 | The statements hold for **`0.2.0`**. **Statement 3 extended**: span submission, like bootstrap and renewal, carries no envelope (PF §25, v1.4). **Statement 4 exercised**: `0.2.0` widens the accepted identifiers to the plane-declared ones of M2 (M2-FR-05); tenant-defined identifiers are still refused. **Statement 9** applies to every M2 envelope-bearing operation | `pre-release.md` | Review; QA TC-WC-005 |
| BR-WC2-36 | **New statements**: (a) memory recall's ranking order is outside the compatibility guarantee (MEM FR-008); (b) core expires no memory unless a tenant sets an expiry, in every contract version (MEM FR-024); (c) span contract versions are accepted through a published transition window (OBS §14); (d) session scope for memory writes will be added without a breaking change (WC-Q7 A) | `pre-release.md` | Review |

## Schema ownership (WC-Q9 A)

| ID | Rule |
|---|---|
| BR-WC2-37 | **U1 defines only the cross-surface primitives**: the version machinery and `x-soorma-since`, the five codes and `UnmetCondition`, `DomainName`, `TraceIdentifier` and `SpanIdentifier`, `SpanReferenceInput` and `SpanReference`, `Page`, the `Soorma-Span-Contract-Version` header, and the empty `plane-gateway.openapi.yaml`. **Each record schema is added by the unit that owns the record**, into `components.openapi.yaml` when both surfaces use it (U6 the memory record and candidate; U8 the run, trial and score; U4 and U5 the trace item, settings and submission result) |
