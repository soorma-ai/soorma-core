# Tech Stack Decisions: U2 `span-contract` (M2)

**Unit**: U2 `span-contract` (for #62). **Scope**: what U2 adds to the workspace toolchain that M1's U1
chose (m1-walking-skeleton `construction/wire-contract/nfr-requirements/tech-stack-decisions.md`, T-01 to
T-14) and M2's U1 extended (T2-01 to T2-03). Every earlier decision stands unchanged. **No new dependency.**

| ID | Area | Choice | Kind | Rationale | Serves |
|---|---|---|---|---|---|
| T-SC-01 | Span schema | **JSON Schema 2020-12**, validated by the existing **Ajv** `Ajv2020` in strict mode (T-08; `contract/scripts/validator.ts`:103), with no custom keyword | Contract, CI | U1's validator as written (SC-Q11 A); the content depth unrolled into `$defs`, so no recursion and no keyword Ajv strict would reject | NFR-SC-05, 07, 08; NFR-WC-10 |
| T-SC-02 | Published values | **`contract/span-contract/v1/bounds.json`**, plain JSON with an SPDX `$comment` | Contract | One machine-readable source read by U4 and soorma-sdk, checked against the schema and the §Bounds table | SC-NFR-Q10 A; NFR-SC-11 |
| T-SC-03 | Floor, publication and budget checks | **TypeScript in U2's `contract/scripts/checks/span-contract.ts`**, run by `check:contract` (`run.ts`), reusing U1's exported helpers unedited (BR-SC-29) | Development, CI | The protection check's file; closed-form arithmetic over the schema needs no library | SC-NFR-Q11 A; NFR-SC-12, 13 |
| T-SC-04 | The budget measure in U2's check | **UTF-8 length of `JSON.stringify`** of the parsed value, equal to the RFC 8785 byte length wherever JCS has a form | Development | `@soorma/jcs` is FSL-1.1-ALv2 and not a dependency of the Apache-2.0 `contract/` package; importing it would change U1's manifest and mix licences in what soorma-sdk copies. Key order does not change length; numbers and strings are written as JCS writes them (`packages/jcs/README.md`) | SC-NFR-Q7 A; NFR-SC-13 |
| T-SC-05 | The budget measure at ingest | **U4's**: `@soorma/jcs` `canonicalize`'s `bytes`, available to a core service, or the T-SC-04 equivalent; stated at U4's design (DO-9) | Runtime (U4) | The seam: U4 owns ingest's order and memory | DO-9 |
| T-SC-06 | Tests | **Vitest** (T-09), in `contract/test/`, red then green | Development | The suite already runs every contract test | NFR-SC-11, 12, 13 |

**Considered and not chosen**:
- **A custom Ajv keyword** for the byte budget: it needs `ajv.addKeyword` in U1's `validator.ts`, a change
  to U1's code that is not a foreseen change (F1 to F3).
- **Importing `@soorma/jcs` into `contract/`**: a new workspace dependency in U1's manifest, and an FSL
  package inside the Apache-2.0 contract (T-SC-04).
- **A recursive `AnyValue` with a depth counted in code**: U1's `checkBounds` walks without following
  `$ref`, and the depth would then not be in the schema ingest applies.

**Versions**: no new version is pinned. `ajv` 8.20.0, `typescript` 6.0.3 and `yaml` 2.9.1 as in
`contract/package.json` at `ea4da44`.
