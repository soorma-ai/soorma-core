# NFR Requirements: U1 `wire-contract`

**Unit**: U1 (contract shape, no face). **Answers**: WC-NFR-Q1 A to WC-NFR-Q5 A (audit, RV20).
**Amended 2026-12-19** (CG-WC-A5 A, at Code Generation): NFR-WC2-09 states the one-face rule by face; see the row.
**Seeded from the shape** (nfr-requirements.md Step 1.5): no performance profile of its own. PF §7
*Compatibility Policy* @ `prd-platform-foundations-v1.4` and I7 are carried verbatim.

---

## 1. Carried Forward

**PF §7 *Compatibility Policy*, verbatim**:

| Change | Classification | Platform behaviour |
|---|---|---|
| Add an optional field | Compatible | Accept; older consumers ignore it |
| Add a required field | **Breaking** | New envelope version; both supported through the transition window |
| Remove or rename a field | **Breaking** | New envelope version |
| Change a field's meaning | **Breaking** | New envelope version. The most dangerous change, because it is invisible to a syntactic check |
| Widen a value set | Compatible **only because** consumers are obliged to tolerate unknown values | See 7b |

And PF §17: "The platform accepts every client contract version it has ever accepted until a
published deprecation window elapses."

**M1's NFR-WC-01 to NFR-WC-23 stand** (m1-walking-skeleton
`construction/wire-contract/nfr-requirements/nfr-requirements.md`): the versioned fixture corpus,
change classification, deterministic generation, open enumerations in one shape, bounded
validation cost, linear-time patterns, no `format`, Ajv strict, local references, the lockfile, the
dependency register, the licence allowlist, the cooldown, blocked lifecycle scripts, scanning,
the SBOM, the pinned toolchain, CI integrity, the Apache-2.0 contract, readable conventions, and
code quality. M2 adds nothing that relaxes any of them.

**Not applicable to U1**: runtime latency, throughput, scalability, availability, usability. U1
ships no request path. The per-request cost of what it defines stays bounded (NFR-WC-07,
NFR-WC2-12).

---

## 2. New Requirements (NFR-WC2-nn)

| ID | Requirement | Source | Verification |
|---|---|---|---|
| NFR-WC2-01 | **The automated OpenAPI diff is an in-repo check**, `contract/scripts/checks/diff.ts`, run by `check:contract` (so in CI's build job). It compares each surface document and `conventions/components.openapi.yaml` with its copy at the **baseline**: the highest `contract-v*` tag reachable from `HEAD`, ordered by version and then `+core.N`. Today that is `contract-v0.1.0+core.2`. A document new since the baseline (`plane-gateway.openapi.yaml`) is reported as an addition. **No new package**: it uses `yaml` and git, which the repository already has | WC-NFR-Q1 A; NFR-WC-03; BR-WC2-09 | The check's own tests in `contract/test/`, over fixture document pairs; the check run on U1's change |
| NFR-WC2-02 | **What it detects** (minimal, fail-closed). **Breaking**: an operation, path or method removed; a response status removed; a response member removed; a request member added as required or made required; a required parameter added; a closed enumeration narrowed; a security requirement changed; a request `pattern` or `maxLength` tightened. **Compatible**: an operation or document added; an optional member added; an open enumeration widened; a request `pattern` or length widened. **Anything else is unclassified** | WC-NFR-Q2 A; `versioning.md` *Change classification* | One test per class |
| NFR-WC2-03 | **Every reported difference must be recorded in `CHANGELOG.md`**, under the version that makes it, one line per difference in the fixture-classification form: ``- diff `{document}` `{pointer}`: {compatible \| breaking}``. A difference with no line, or a line whose class disagrees with the diff's, fails. **An unclassified difference fails until a line classifies it**. A breaking difference is accepted only under a new `0.y` version | WC-NFR-Q2 A; `CHANGELOG.md` *Fixture classifications* (the form's precedent) | Tests: an unrecorded addition fails; a recorded one passes; a mismatched class fails |
| NFR-WC2-04 | **The baseline must be present.** If no `contract-v*` tag is reachable (a shallow clone, missing tags), the check **fails**; it never skips. CI's checkout fetches the tags it needs | Prove value first, failing closed (2026-11-29); SECURITY-15 | Test: no baseline fails; CI's checkout configuration (Code Generation) |
| NFR-WC2-05 | **Released fixtures are frozen**: no file under `fixtures/{version}/` for a version already tagged changes after its tag. The diff check compares them with the baseline and fails on any edit | WC-NFR-Q3 A; NFR-WC-01 | Test: an edited `fixtures/0.1.0/` file fails |
| NFR-WC2-06 | **`0.2.0` proved compatible with `0.1.0` clients, in three places**. **U1** (schemas): the fixture check over `fixtures/0.1.0/` against `0.2.0`; the diff reporting only additions; a contract test that every M1 operation's `x-soorma-since` is `0.1.0`. **Each face unit** (behaviour): raw-call tests that M1's operations still behave for a `0.1.0` client, and that its M2 operations refuse one. **U9 and Build and Test**: a `0.1.0` client against the `0.2.0` stack end to end (US-28; M2-FR-39) | WC-NFR-Q3 A; PF §7, §17; I7 | The fixture check, the diff, the contract test (U1); per face unit; e2e at Build and Test |
| NFR-WC2-07 | **`x-soorma-since` on every operation**, naming an accepted version: `0.1.0` on each M1 operation, `0.2.0` on each M2 operation | BR-WC2-02 | Contract rule in `rules.ts` |
| NFR-WC2-08 | **The per-operation version gate is built by U3**, generic, reading `x-soorma-since`, in M1's version check (`packages/envelope/src/version.ts` and the services' edge handlers). U1 builds the contract text and NFR-WC2-07's rule only. Carried to U3 as **DO-4** | WC-NFR-Q4 A; BR-WC2-03 | U3's tests; QA TC-WC-007's runtime half with U3 |
| NFR-WC2-09 | **One face per document** (I6). **Amended 2026-12-19, CG-WC-A5 A**: a **data-face** document (`data-gateway`, `event-ingest`, `plane-gateway`) names no human credential scheme (`environmentCredential`, `signIn`); a **control-face** document (`org-gateway`, `control-gateway`) names no agent credential scheme (`agentCredential`); an operation naming no scheme (the bootstrap exchange) is allowed on either. *Why*: the rule as first written ("`control-gateway.openapi.yaml` only `environmentCredential`") contradicts M1's contract, where S2's `issueEnvironmentCredential` accepts `signIn`; both are human credentials, so the face is what I6 separates | BR-WC2-10; I6; CG-WC-A5 A | Contract rule `checkOneFace`; QA TC-WC-014 |
| NFR-WC2-10 | **Every S5 envelope-bearing request body requires `draft`**; span submission has no `draft` and requires `Soorma-Span-Contract-Version` | BR-WC2-12, 24, 25 | Contract rule (from U4 on, as operations are added) |
| NFR-WC2-11 | **A family member always fits**: `eval:reference:` (15 characters) plus a 64-character `DomainName` is within `PermissionIdentifier`'s 128 | BR-WC2-27 | Contract rule over the two definitions' bounds |
| NFR-WC2-12 | **Bounds on the new request-side strings** (NFR-WC-07): `DomainName` 1 to 64; **`cursor` 1 to 512**, `^[A-Za-z0-9_-]+$` (base64url, no padding); `TraceIdentifier` exactly 32 and `SpanIdentifier` exactly 16 lowercase hex; `Soorma-Span-Contract-Version` `^[1-9][0-9]{0,2}$`; `limit` an integer of at least 1, with each list's maximum set by the face unit that adds it. Every new `pattern` is in the linear-time subset (NFR-WC-08) | WC-NFR-Q5 A; BR-WC2-27, 29, 31 | M1's existing rules (every request string bounded; patterns linear-time); fixtures at each bound |
| NFR-WC2-13 | **`UnmetCondition` uses the one open-enumeration shape** (NFR-WC-06), defined with no values at U1 | BR-WC2-18 | M1's existing rule |
| NFR-WC2-14 | **One Problem fixture per new code** under `fixtures/0.2.0/problem/`, each accepted by the `Problem` schema; and a fixture with an unknown code still accepted | BR-WC2-16; PF §7b (tolerate unknown values) | The fixture check |
| NFR-WC2-15 | **No new dependency in U1.** The dependency register, licence allowlist and cooldown are unchanged | WC-NFR-Q1 A; NFR-WC-13 to 15 | `check:deps` unchanged and green |

---

## 3. Security Compliance (per clause)

| Rule | Outcome | Basis |
|---|---|---|
| SECURITY-01 to 04 | N/A | No data store, intermediary, deployed component or HTML in U1 |
| SECURITY-05 | **Compliant** | Type, length and format bounds on every new request-side string (NFR-WC2-12); closed request bodies. Sanitization and injection: N/A in U1 (no handler, no query) |
| SECURITY-06, 07 | N/A | No IAM policy or network configuration |
| SECURITY-08 | **Compliant** | Unchanged from Functional Design: deny by default, authorization before every operation rule (BR-WC2-17) |
| SECURITY-09 | **Compliant** | Generic errors (BR-WC2-22); the toolchain stays on M1's pinned, current versions |
| SECURITY-10 | **Compliant**; 1 clause N/A for the milestone, carried | No new dependency (NFR-WC2-15); lockfile, scanning and pinned CI as NFR-WC-12 to 20. SBOM *(hosted)*: carried |
| SECURITY-11 | **Compliant** | Misuse cases (`business-logic-model.md` §5); the diff guards the contract against silent breaking change |
| SECURITY-12 | N/A | No authentication designed in U1 |
| SECURITY-13 | **Compliant** | Every contract change auditable (`CHANGELOG.md` plus the diff, NFR-WC2-03); released fixtures frozen (NFR-WC2-05); local references only (NFR-WC-11) |
| SECURITY-14 | N/A | No deployed component; *(hosted)* clauses carried |
| SECURITY-15 | **Compliant** | The diff fails closed: an unclassified difference or a missing baseline fails (NFR-WC2-03, 04) |

**Security findings**: none.

## 4. Invariant Coverage (what NFR Requirements adds)

| Code | Status | NFR basis |
|---|---|---|
| **I7** | Covered, strengthened | NFR-WC2-01 to 07, 14: the diff, frozen released fixtures, the three-place compatibility proof |
| I6 | Covered | NFR-WC2-09 (amended, CG-WC-A5 A): no document names both an agent and a human credential scheme |
| I1, I2, I3, I8, I9 | Covered, unchanged | `invariant-coverage-matrix.md` (Functional Design) |
| I4, I5, I10 | N/A for this unit | Unchanged |
| I11 | N/A | Construction selects technology by design |

`invariant-coverage-matrix.md` is not edited at this stage. Its verification targets are updated at
Code Generation, as the invariants extension directs; NFR-WC2-01 to 09 are the targets it will add
for I6 and I7.

**Invariant findings**: none.
