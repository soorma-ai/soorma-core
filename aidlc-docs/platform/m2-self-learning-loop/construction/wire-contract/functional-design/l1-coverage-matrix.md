# L1 Coverage Matrix: U1 `wire-contract`

**L1 sources**: PF §6, §7a, §7b (with *Compatibility Policy*), and §17, which extracts §7b, at
`prd-platform-foundations-v1.4` (commit `3bba87f`). Gate run 2026-12-19T07:05:21Z.
**Result**: Covered 8, N/A 1, Missing 0.

**Code Generation (G4, 2026-12-19)**: Verified 3 (rows 4, 5, 8), Implemented 5 (rows 1, 2, 3, 6, 7),
N/A 1, Missing 0. A row is `Verified` when every verification target it names ran green in U1's
CI. It is `Implemented` when U1's part is green and the rest of its target belongs to a later
unit, which the row names. Build and Test verifies each `Implemented` row once those units are
built. CI runs: G1 50470943545, G2 50522178289, G3 50527592711, all success. Evidence:
`construction/wire-contract/code/code-summary.md`.

| # | L1 requirement | Source | Status | Implementation target | Verification target |
|---|---|---|---|---|---|
| 1 | The client contract version is distinct from the envelope version | PF §7b *Envelope Fields* | **Implemented** (G1). U1's part green: TC-WC-001; M1's `draft.test.ts` (a draft refuses `envelopeVersion`) and envelope fixtures, unchanged, against `0.2.0`. A draft literally declaring `0.2.0` admitted at runtime: U3 (DO-4) | `versioning.md` (`0.2.0`; `envelopeVersion` stays `1`); BR-WC2-01, 06 | Contract test: a draft declaring `0.2.0` with `envelopeVersion` absent from the draft; M1's envelope fixtures pass unchanged |
| 2 | Every client contract version ever accepted stays accepted until a published deprecation window elapses | PF §17 *SDK Surface and Compatibility Guarantee* | **Implemented** (G1). U1's part green: TC-WC-001, TC-WC-002 (contract half). TC-WC-002's runtime half: U3 (DO-4) | `versioning.md` *Accepted versions* `{0.1.0, 0.2.0}`; BR-WC2-01, 04 | Contract test: M1's operations accept `0.1.0` and `0.2.0`; QA TC-WC-002 |
| 3 | A credential-only operation carries no envelope (v1.4) | PF §7b, first obligation | **Implemented** (G2). U1's part green: TC-WC-005, 022. A draft on span submission refused: U4 | `pre-release.md` statement 3 extended to span submission; BR-WC2-24, 25 (no draft; headers only); BR-WC2-35 | QA TC-WC-005; U4's tests that a draft on span submission is refused |
| 4 | The envelope's fields and compatibility policy: no breaking change to envelope v1 | PF §7b *Envelope Fields*, *Compatibility Policy* | **Verified** (G1, G3): M1's `compatibility.test.ts` over `fixtures/0.1.0/`, unchanged; `diff.test.ts` on the real contract, no difference breaking (CI run 50527592711) | `CHANGELOG.md` `## 0.2.0` (no envelope change); BR-WC2-07 | The compatibility test over `fixtures/0.1.0/envelope/`; the OpenAPI diff (BR-WC2-09) |
| 5 | Consumers tolerate unknown values in enumerated fields | PF §7b; §17 *Compatibility Rules* | **Verified** (G2): TC-WC-017, the unknown-code Problem fixture (CI run 50522178289) | The open code set gains five codes; `UnmetCondition` is open; BR-WC2-16, 18 | Problem fixtures with an unknown code accepted by the `Problem` schema |
| 6 | Never set a platform-stamped field; preserve and forward unknown envelope fields | PF §7b | **Implemented** (G2). U1's part green: M1's draft fixtures; TC-WC-022 on a fixture document. A stamped field refused on S5: U4, U7, U9 (S5's operations) | M1's draft rules applied to every S5 draft (BR-WC2-12); `envelope.md` lists S5's envelope-bearing operations as each face unit adds them | M1's draft fixtures; per face unit, a draft with a stamped field refused on S5 |
| 7 | Identifiers are unique within an environment; global uniqueness composed with scope, never allocated | PF §6; §17 *Namespacing Rules* | **Implemented** (G2). U1's part green: TC-WC-015, 016, 020, 021. The same domain name in two environments: each face unit that adds a domain-scoped operation | `DomainName` unique within E; `PlatformReference` reused; span references never carry a caller-supplied environment; BR-WC2-27, 28, 30 | Fixtures for `DomainName`, `SpanReferenceInput`; per face unit, the same domain name in two environments is two domains |
| 8 | The envelope contract keys on the platform: one definition | PF §6 (*The envelope contract*: Platform) | **Verified** (G1): TC-WC-004, `plane-gateway` references the shared components and passes every structural check (CI run 50470943545) | `plane-gateway.openapi.yaml` references the shared envelope and components (BR-WC2-10) | Contract lint: every surface references the one envelope definition |
| 9 | Platform-owned records: registration, credential, revocation state, grant, registration secret | PF §7a | N/A | — | — |

**Row 9, N/A**: U1 changes no record schema. The widened identifiers accepted in grants and
registrations are U3's, which carries PF §7a in its own L1 sources.
