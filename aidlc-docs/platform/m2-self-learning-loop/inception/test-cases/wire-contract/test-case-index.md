# Test Case Index: wire-contract

Unit abbreviation: WC = wire-contract

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 23 test cases, happy-path-negative scope: 10 happy path, 13 negative. 7 from the inception pass (2026-12-19), refined in place, and 16 added by the construction pass (2026-12-19).

Forward traceability: TC-WC-001 to 007 `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/` (set at inception, unchanged); TC-WC-008 to 023 `aidlc-docs/platform/m2-self-learning-loop/construction/wire-contract/code/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-WC-001 | The contract declares 0.2.0 and accepts 0.1.0 and 0.2.0 | wire-contract / M2-FR-01 | happy-path | High |
| TC-WC-002 | A 0.1.0 client reaches M1's operations unchanged | wire-contract / M2-FR-01 | happy-path | High |
| TC-WC-003 | The changelog records 0.2.0 with every change classified | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-004 | The new plane-gateway surface document exists with the agent credential scheme | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-005 | The pre-release statements are extended for span submission and the widened permissions | wire-contract / M2-FR-01 | happy-path | Medium |
| TC-WC-006 | A client declaring an unaccepted contract version is refused | wire-contract / M2-FR-01 | negative | High |
| TC-WC-007 | A 0.1.0 client cannot reach an M2 operation | wire-contract / M2-FR-01 | negative | Medium |
| TC-WC-008 | Every operation carries `x-soorma-since` naming an accepted version | wire-contract / M2-FR-01 (NFR-WC2-07; BR-WC2-02) | happy-path | High |
| TC-WC-009 | The OpenAPI diff reports U1's change as additions, and passes when the changelog records them | wire-contract / M2-FR-01 (NFR-WC2-01 to 03) | happy-path | High |
| TC-WC-010 | An unrecorded or misclassified difference fails the diff | wire-contract / M2-FR-01 (NFR-WC2-03) | negative | High |
| TC-WC-011 | An unclassified difference fails until the changelog classifies it | wire-contract / M2-FR-01 (NFR-WC2-02) | negative | High |
| TC-WC-012 | A missing baseline tag fails the diff, never skips it | wire-contract / M2-FR-01 (NFR-WC2-04) | negative | High |
| TC-WC-013 | An edit to a released version's fixture fails | wire-contract / M2-FR-01 (NFR-WC2-05) | negative | High |
| TC-WC-014 | A surface document naming both credential schemes fails | wire-contract / M2-FR-01 (NFR-WC2-09; I6) | negative | Medium |
| TC-WC-015 | A well-formed domain name is accepted, and its longest family member is a valid permission | wire-contract / M2-FR-01 (BR-WC2-27; NFR-WC2-11) | happy-path | High |
| TC-WC-016 | A malformed domain name is rejected | wire-contract / M2-FR-01 (BR-WC2-27; NFR-WC2-12) | negative | High |
| TC-WC-017 | Each new error code has a Problem fixture, and an unknown code is still accepted | wire-contract / M2-FR-01 (NFR-WC2-14; BR-WC2-16) | happy-path | Medium |
| TC-WC-018 | The conventions place the five codes in check-order step 11, after authority | wire-contract / M2-FR-01 (BR-WC2-17) | happy-path | High |
| TC-WC-019 | A cursor outside its bound or alphabet is rejected | wire-contract / M2-FR-01 (NFR-WC2-12) | negative | Medium |
| TC-WC-020 | A malformed trace or span identifier is rejected | wire-contract / M2-FR-01 (BR-WC2-29; NFR-WC2-12) | negative | Medium |
| TC-WC-021 | A span reference carrying an environment is rejected | wire-contract / M2-FR-01 (BR-WC2-30) | negative | High |
| TC-WC-022 | An S5 envelope-bearing body without a draft, or a span submission without its version header, fails the contract rule | wire-contract / M2-FR-01 (NFR-WC2-10) | negative | Medium |
| TC-WC-023 | An operation without `x-soorma-since` fails the contract rule | wire-contract / M2-FR-01 (NFR-WC2-07) | negative | High |

## Automation at Code Generation (U1 G4, 2026-12-19)

No TC is renumbered, reordered or reassigned, and the forward traceability links above are as
authored. Each case's test file and group are in
[code-summary.md](../../../construction/wire-contract/code/code-summary.md), *Test Cases*:

| Test Case ID | Automated in (`contract/test/`) |
|---|---|
| TC-WC-001, 008, 023 | `versions.test.ts` |
| TC-WC-002 | `versions.test.ts` (the contract half). The runtime half is U3's (DO-4) |
| TC-WC-003 | A reviewer's read of `CHANGELOG.md` `## 0.2.0`. Its `- diff` lines are enforced by `check:contract` and `diff.test.ts` |
| TC-WC-004, 014 | `plane-gateway.test.ts` |
| TC-WC-005 | `conventions-m2.test.ts` |
| TC-WC-006, 007 | Not in U1: U3, with the server's version gate (DO-4; CG-WC-A4 A) |
| TC-WC-009 to 013 | `diff.test.ts` |
| TC-WC-015, 016, 019, 020, 021 | `primitives.test.ts` |
| TC-WC-017, 018 | `errors-m2.test.ts` |
| TC-WC-022 | `rules-m2.test.ts`, on a fixture document. On real S5 operations: U4 |
