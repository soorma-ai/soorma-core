# Tech Stack Decisions: U3 `identity-control`

**No new dependency.** Everything U3 needs is already in M1's stack, at M1's pinned versions (the
lock file, unchanged).

| Need | Choice | Already in | Why |
|---|---|---|---|
| Random enrollment material (BR-IC-23) | Node's `crypto.randomBytes`, 32 bytes, unpadded base64url | M1 (`packages/org-identity`, token generation) | The platform's CSPRNG; no library |
| The verifier (NFR-IC-14) | Argon2id through Node's `crypto.argon2`, M1's parameters and hashing permit | M1 (`secret-hash.ts`, NFR-OI-11) | One verification path for all material (IC-NFR-Q7 A) |
| The org store's new table and columns (BR-IC-28, 29) | PostgreSQL 18, a new migration under `packages/org-identity/migrations/`, M1's runner | M1 (NFR-OI-15, NFR-OI-18) | The organization's records live in its store |
| The internal write (BR-IC-22, 31) | M1's signed internal request (Ed25519 JWS), Fastify's body limit on S1's internal app | M1 (`internal-request.ts`; `apps.ts`) | Same caller key and checks as M1's reads |
| The S2 → S1 call (NFR-IC-08) | `node:https`, M1's keep-alive pool and semaphore | M1 (`org-level.ts`, `settings.ts`) | A fourth operation on the existing caller |
| The family check's deadline (NFR-IC-09) | A timer over in-process calls, M1's `Timers` and `Clock` | M1 (`@soorma/service-kit`) | Clock-controlled tests, as M1's |
| Tests | Vitest and the test database, as M1 | M1 | No change |

**Not chosen**: a replay store (IC-NFR-Q5 A); a second hash for generated material (IC-NFR-Q7 A); a
separate permit pool for writes (IC-NFR-Q1 B).
