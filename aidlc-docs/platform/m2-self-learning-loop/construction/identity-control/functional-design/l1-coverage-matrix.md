# L1 Coverage Matrix: U3 `identity-control`

**L1 sources**: ID §7a, FR-002, FR-007, FR-014 (as it reaches registration), FR-015 with §18, §8a
and §22, at `prd-identity-v1.1` (commit `f16e179`); PF §7a (Permission Grant), §8a, §8b and FR-025,
at `prd-platform-foundations-v1.4` (commit `3bba87f`). Read with `git show`, never at HEAD. Gate run
2026-12-22T17:29:39Z; this matrix written at Functional Design Part 2 (RV83).
**Result**: Covered 16, N/A 3, Missing 0.

| # | L1 requirement | Source | Status | Implementation target | Verification target |
|---|---|---|---|---|---|
| 1 | A Human Principal is organization-scoped, its identifier unique within the organization and composed with it; created `pending`; registered-at and registered-by recorded; never pruned | ID §7a *Human Principal*; FR-001, FR-002 | Covered | `OrgIdentity.registerHuman`; `principals` with registrar columns (BR-IC-22, 29); no pruning path | TC-IC-001; `internal.test.ts` (the row, its registered-by); migration test (BR-IC-29) |
| 2 | The Human Principal's `suspended` and `deactivated` states | ID §7a | N/A | — | — N/A for U3: suspension and deactivation are *Out* in M2; M1 built `pending` and `active` only |
| 3 | Human Authentication Material: a class-K enrollment record at registration, established-by recorded, `enrollment → active → retired` | ID §7a *Human Authentication Material* | Covered | `materials` record, enrolled-by the registrar (BR-IC-22, 29); activation by M1's first authentication, unchanged | TC-IC-002 (enrolled and active through M1's path); TC-IC-010 |
| 4 | Human Environment Credential: the registered human obtains one in E once granted there | ID §7a; FR-010 (as M1 built it) | Covered | M1's issuance, unchanged; U3 adds the principal and the grant | TC-IC-002 (an environment credential for E after a grant) |
| 5 | Organization-Level Attribution: scope the organization; actor and credential presented; target; operation; environments checked; prunable | ID §7a; FR-018; M2-FR-09 | Covered | `org_attributions` (new, `0002`), written in S1's transaction (BR-IC-22, 28) | `internal.test.ts`: every field recovered from the row alone; TC-IC-001 |
| 6 | Registration needs `human:manage` in some environment and creates a `pending` principal holding nothing, with enrollment material | ID FR-002; §8a *Register a human* | Covered | S2 `registerHuman` steps 9 and 11 (BR-IC-17, 20, 22) | TC-IC-001 (holds no grant in E); TC-IC-005 |
| 7 | Enrollment material is single use, replaced at first authentication; the registrar never holds a working credential; a retried registration is consistent with that (DO-1) | ID FR-007, FR-006 | Covered | Generated material, verifier only (BR-IC-23); a second registration refused, nothing re-issued (BR-IC-24); DL-1 recorded | TC-IC-010; the register-twice test (BR-IC-24); TC-IC-001 (format, no-store) |
| 8 | Coverage at registration: authority in some environment; a denial names no environment; coverage that cannot be established is insufficient | ID FR-014; M2-FR-08 | Covered | S2 in E, environments checked `[E]` (BR-IC-21, 28) | TC-IC-005 (body names no environment); the store-unavailable test (`unavailable`) |
| 9 | The `grant:human` ceiling: any permission valid in E, to any human, self included, never requiring the Admin to hold it; self-grants recorded | ID FR-015; PF §8a grant row | Covered | M1's `grantToHuman` and `createGrant`, unchanged (BR-IC-10, 15) | M1's grant tests, green; TC-IC-003 (self-grant recorded) |
| 10 | A family member is valid in E exactly while the declaring plane registers its parameter there, active; the ceiling check asks the declaring plane internally, no principal, and refuses on *no* or no answer | ID FR-015 v1.1; §8a grant row; §22 | Covered | `accept`, `FamilyValidity`, `checkGrantCeiling` (BR-IC-03, 11, 12); S2's wiring (BR-IC-13); the real planes at U6 and U8 | TC-IC-003, TC-IC-008 with the test implementation; the U3-build test (`unavailable`); U6 and U8 prove the real answers |
| 11 | The same ceiling check applies to a grant mapping's configuration | ID FR-015 v1.1 | N/A | — | — N/A: grant mappings (ID FR-025) are *Out* in M2. `checkGrantCeiling` is the seam they reuse |
| 12 | Which other permissions are valid in E (tenant-defined) is not answered: refused | ID FR-015 ("#24 stays open"); C-3 | Covered | `accept` returns `unknown` (BR-IC-05) | TC-IC-009 |
| 13 | *Grantable set* for `grant:human` includes family members while registered and active; *plane-declared parameterised family* defined | ID §18 | Covered | BR-IC-02, 03, 11 | As rows 10 and 12 |
| 14 | Registering a human: never an agent, at the Gateway, control face | ID §8a | Covered | S2 only, environment credentials only (BR-IC-17) | TC-IC-006 |
| 15 | A grant naming a retired domain stays recorded and confers nothing | ID §22 *Unchanged* | N/A | — | — N/A for U3: Memory refuses every act in a retired domain (U6); U3's grants stay immutable as M1 built them |
| 16 | Granting standing permissions at registration: within what the sponsor holds, with no human-only permission | PF §8a; FR-016 | Covered | `checkRegistrationRequest` with `isHumanOnly` first (BR-IC-07); the sponsor ceiling, M1 (BR-IC-08) | TC-IC-004, TC-IC-007; M1's registration tests |
| 17 | The human-only class is the union the plane PRDs declare and is never grantable to an agent | PF §8b | Covered | `isHumanOnly` (BR-IC-04): M2's flat additions, `memory:inspect`, the two prefixes | TC-IC-007; the `isHumanOnly` table test |
| 18 | Every platform-resource operation produces an attribution record | PF FR-025 | Covered | `registerHuman`: the organization-level record and E's (BR-IC-26, 28); `grantToHuman`, `registerAgent`: M1. The internal reads (`FamilyValidity`, `grantProvenance`) write none, #28's work-around (C-2) | TC-IC-001 (both records); M1's tests |
| 19 | A grant holds flat, opaque permission identifiers with set semantics | PF §7a *Permission Grant* | Covered | M1's `asStoredSet`; a family member stored as its string (BR-IC-15) | TC-IC-003 (the stored set holds `memory:approve:{D}` as written) |

No row is `Missing`. No specification gap is raised by this matrix.
