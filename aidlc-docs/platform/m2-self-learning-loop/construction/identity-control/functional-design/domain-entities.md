# Domain Entities: U3 `identity-control`

**Rules**: `business-rules.md` (BR-IC-nn). Records owned by ID @ `prd-identity-v1.1` §7a and PF @
`prd-platform-foundations-v1.4` §7a.

| Entity | Scope and store | Attributes U3 reads or writes | Lifecycle | Source |
|---|---|---|---|---|
| **Human Principal** | Organization; the org store (`principals`) | Organization; identifier (`HumanPrincipalIdentifier`), unique within the organization and composed with it; state; registered-at; registered-by: the environment, and for a registrar also the principal and the credential presented (BR-IC-29) | Created `pending` holding nothing (BR-IC-22); `active` at first authentication (M1). Never deleted, never pruned. Suspension and deactivation are *Out* in M2 | ID §7a, FR-001, FR-002 |
| **Human Authentication Material (enrollment)** | Organization; the org store (`materials`) | Principal; class K; state; the verifier only; enrolled-at; enrolled-by: `configuration` or `registrar` with the registrar's environment and principal (BR-IC-29) | `enrollment` at registration → `active` at first authentication, replaced by the human's own K (M1, single use) → `retired`. No expiry (BR-IC-23) | ID §7a, FR-006, FR-007 |
| **Enrollment material (value)** | Never stored | `soorma_em_` + 43 base64url characters (BR-IC-23) | Exists only in S1's created answer and S2's answer | ID FR-007 |
| **Organization-Level Attribution** | Organization; the org store (`org_attributions`, new) | Identifier; organization (scope); recorded-at; operation; actor: environment, principal, credential kind and identifier; target principal; environments checked; S2's request identifier (BR-IC-28) | Written once, on success; immutable; prunable (retention at NFR Requirements) | ID §7a, FR-018 |
| **Attribution record in E** | Environment; E's store (`attribution`, M1) | Operation `registerHuman`, actor human with its environment credential, target the principal (BR-IC-26); `grantToHuman` as M1 with self-grant | Written once, on success | PF FR-025 |
| **Permission identifier** | — | A string; by `accept`: `flat`, `{family, parameter}` or `unknown` (BR-IC-03); by `isHumanOnly`: in the class or not (BR-IC-04) | — | PF §7a, §8b; ID FR-015 |
| **Family declaration** | Code (P4) | Prefix; declaring plane; parameter syntax `DomainName` (BR-IC-02) | Fixed per release | ID §18; MEM FR-025; EVAL FR-016 |
| **FamilyValidity answer** | Per request, not stored | `yes`, `no`, `no-answer` for (E, parameter) (BR-IC-12) | Asked at each grant naming a member; never cached by U3 | ID FR-015 v1.1 |
| **Permission Grant** | Environment; E's store (`grants`, M1) | Principal; environment; permission set (flat strings, set semantics, a family member included); granted-at; granted-by; self-grant (BR-IC-15) | Written once, immutable (M1); revocation is *Out* in M2 | PF §7a; ID FR-015 |
| **Grant provenance** | Read, not stored by U3 | Per grant holding the permission: grant identifier, granted-by, granted-at, self-grant; ordered (BR-IC-14) | — | MEM FR-021 (consumer, U6); EVAL FR-003 (consumer, U8) |

## Relationships

```
Organization 1 ---- * Human Principal 1 ---- * Authentication Material
Organization 1 ---- * Organization-Level Attribution * ---- 1 Human Principal (target)
Environment  1 ---- * Permission Grant * ---- 1 Human Principal (by reference)
Permission Grant * ---- * Permission identifier (flat, or a family member)
Family declaration 1 ---- * family member ---- answered by the declaring plane (FamilyValidity)
```

Text alternative: an organization holds many human principals, each with many material records,
and many organization-level records, each naming one target principal. An environment holds many
grants, each naming one principal by reference and a set of identifiers. Each family member belongs
to one family declaration, whose declaring plane answers its validity.

## Constraints

- A principal's identifier is unique within its organization (`principals` primary key); a second
  registration is `principal_exists` (BR-IC-24)
- A registrar's registered-by is all present or all absent (BR-IC-29)
- Records are immutable: the app role has no `UPDATE` or `DELETE` on `org_attributions` or `grants`
  (BR-IC-30; M1)
- No permission in the human-only class is ever in an agent's standing set or declaration
  (BR-IC-07)
