# Business Logic Model: U1 `wire-contract`

**Unit**: U1 (contract shape, no face, no deployable). U1's "logic" is the contract's: how a request's
declared version is judged, where every refusal sits in the check order, and how a contract change
is classified and proved compatible. Rules are in `business-rules.md` (BR-WC2-nn); entities in
`domain-entities.md`.

---

## 1. Version Negotiation (BR-WC2-01 to 06)

At check-order step 5, for every operation on every surface:

1. Read the declaration: the draft's `clientContractVersion` on a call with a draft; otherwise the
   `Soorma-Contract-Version` header. Missing, or not a string: `unsupported_contract_version`
2. Not in the accepted set `{0.1.0, 0.2.0}`: `unsupported_contract_version`, `supportedVersions`
   the operation's accepted versions
3. **Earlier than the operation's `x-soorma-since`**: `unsupported_contract_version`,
   `supportedVersions` the versions from `x-soorma-since` on (an M2 operation: `["0.2.0"]`)
4. Otherwise the call proceeds. The behaviour does not depend on which accepted version was
   declared: M1's operations judge M2's identifiers by the widened accepted set under both
5. Every response, refusals included, carries `Soorma-Contract-Version: 0.2.0`

Span submission additionally reads `Soorma-Span-Contract-Version` at the same step
(BR-WC2-25): missing, or outside the published window, refuses the whole submission.

## 2. The Check Order, Extended (BR-WC2-16 to 22)

M1's steps 1 to 10 are unchanged in content. Step 10 stops being "last"; step 11 is new:

| Step | Check | Codes |
|---|---|---|
| 1 to 4 | Body size; credential presentation, verification, expiry; environment and revocation | M1's |
| 5 | Contract version (and, for span submission, the span contract version) | `unsupported_contract_version` |
| 6 | Body or draft schema; for grants and registrations, the accepted identifiers and the human-only class | M1's |
| 7, 8 | Forwarded context; chain depth | M1's |
| 9 | Origin, then authority (the operation's permission) | `forbidden`, M1's per-operation codes |
| 10 | The size of the envelope to be stamped, **after authority** | `envelope_too_large` |
| **11** | **Operation rules**, in order: record rules; citations; preconditions; name uniqueness; then the act (the seam, a pin, an internal query, the attribution record) | `record_rule_violated`; `citation_refused`; `condition_not_met`; `name_taken`; `not_settled`, `unavailable` |

**Why after authority**: a caller who may not perform the operation learns only `forbidden`. No
new code tells an unauthorized caller whether a span, domain, candidate or dataset exists
(SECURITY-08; MEM FR-010; EVAL FR-020).

**Why the order within step 11** (FD-WC-A1 A): rules on the request's own content and presenter
(Rule 1, platform-set attributes, the named evaluator) need no lookup; citations need the trace
record; preconditions need the target record's state; name uniqueness needs the registry of names;
the act comes last because it writes.

## 3. Classifying a Change (BR-WC2-07 to 09)

For every change under `contract/`:

1. Classify it under `versioning.md`'s table: compatible, or breaking (a new `0.y` version)
2. Record it in `CHANGELOG.md` under the version that makes it (`## 0.2.0`)
3. CI runs the **compatibility test**: every version's fixtures against the current schemas. A
   changed outcome fails unless the changelog classifies that fixture, matching the outcome
4. CI runs the **OpenAPI diff** against the last tagged contract. A breaking change fails unless
   the changelog records it under a new `0.y`. U1's own change reports only additions: a new
   document, new codes, new definitions

## 4. Who Adds What (BR-WC2-37)

```
U1  primitives + conventions + empty plane-gateway.openapi.yaml
 |
 +-- U3  S2 operations (registerHuman; grant and registration widened)
 +-- U4  S5 submitSpans, readTraces; trace item, settings, submission result
 +-- U5  S2 trace settings, readTraces
 +-- U6  S2 memory control operations; memory record and candidate, approval record
 +-- U7  S5 memory operations
 +-- U8  S2 eval control operations; run, trial, score, comparison
 +-- U9  S5 eval operations
 |
 tag contract-v0.2.0 after U9's Code Generation (WP-Q1 A)
```

Text alternative: U1 provides the shared primitives, the conventions and the empty S5 document.
Each face unit, U3 to U9, adds its own operations and the record schemas it owns. The tag
`contract-v0.2.0` is cut after U9's Code Generation.

## 5. Misuse Considered (SECURITY-11)

| Misuse | What the contract does |
|---|---|
| Probing for another tenant's span by citing it | `citation_refused`, the same for absent and unreadable, and only after authority |
| Probing which domains exist by registering names | `name_taken` only after `memory:domain-manage` or `eval:domain-manage` authorizes the caller |
| Naming another environment in a citation | No member can carry it: `unknown_field` (BR-WC2-30) |
| Paging to learn counts | Opaque cursors bound to the caller, environment and selection; no total |
| Forging a platform attribute on a span | The `soorma.` prefix is rejected per item |
| An old client calling a new operation | `unsupported_contract_version` (BR-WC2-03) |

## 6. Security Compliance (per clause, at Functional Design)

| Rule | Outcome | Clauses |
|---|---|---|
| SECURITY-01 | N/A | U1 defines no data store |
| SECURITY-02 | N/A | No network intermediary |
| SECURITY-03 | N/A | No deployed component in U1 |
| SECURITY-04 | N/A | No HTML served |
| SECURITY-05 | **Compliant** | Type checking, length bounds and format allowlists by schema for every primitive U1 adds (`DomainName`, `TraceIdentifier`, `SpanIdentifier`, `limit`); request bodies closed; body size bounds per operation (BR-WC2-11). Sanitization and injection prevention: N/A in U1 (no handler, no query) |
| SECURITY-06 | N/A | No IAM policy |
| SECURITY-07 | N/A | No network configuration |
| SECURITY-08 | **Compliant** | Deny by default and authorization before every operation rule (step 11); object-level: no code reveals an unreachable object; token validation unchanged (steps 2 to 4). CORS: N/A (no browser surface) |
| SECURITY-09 | **Compliant** | Generic error bodies (BR-WC2-22). Default credentials, directory listing, storage, patching: N/A in U1 |
| SECURITY-10 | **Compliant** for U1's design: the OpenAPI diff tool will be a pinned dependency (chosen later); no other dependency designed. SBOM: N/A for the milestone, carried |
| SECURITY-11 | **Compliant** | Misuse cases (§5); security logic stays in the perimeter packages; rate limiting is each operation's surface's (per face unit) |
| SECURITY-12 | N/A | No authentication designed in U1 |
| SECURITY-13 | **Compliant** | No unsafe deserialization: every body schema-validated; contract changes auditable through `CHANGELOG.md` and the diff |
| SECURITY-14 | N/A | Monitoring is per deployed unit; *(hosted)* clauses carried |
| SECURITY-15 | **Compliant** | Fail closed: no answer, a failed pin or an attribution outage is `unavailable`, never a pass (BR-WC2-20); generic user-facing errors |

**Security findings**: none.
