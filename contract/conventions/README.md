<!-- SPDX-License-Identifier: Apache-2.0 -->

# soorma Wire Contract Conventions

**Contract version**: `0.2.0` · **Status**: pre-release

This directory is the written half of the soorma wire contract. The machine-readable half is
[`../envelope.schema.json`](../envelope.schema.json), [`../delivery.schema.json`](../delivery.schema.json),
and the shared components in [`components.openapi.yaml`](components.openapi.yaml). Everything
here is readable without the code, so a raw caller that never links an SDK can build against it
and reaches identical enforcement: every rule is enforced by the platform's perimeter, and no rule
exists only in an SDK.

## Pre-release status

This contract is **pre-release** (`0.y.z`). **The operations, error codes, and credential
presentation may change between `0.y` versions.** **Envelope v1 does not**: it is held to the
envelope compatibility policy from this version on. **Event delivery semantics are unspecified
at this version.** See [pre-release.md](pre-release.md) for every pre-release statement.

## Contents

| Document                                                 | Covers                                                                                                                               |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [envelope.md](envelope.md)                               | The envelope, the draft, forwarded context, the seal, envelope-bearing operations, the envelope bound, and the rules checked in code |
| [errors.md](errors.md)                                   | Problem Details, the error codes, what each discloses, and the check order                                                           |
| [credentials.md](credentials.md)                         | Credential presentation, typed prefixes, and the security schemes                                                                    |
| [identifiers.md](identifiers.md)                         | Identifier syntax per kind, exact comparison, and times                                                                              |
| [versioning.md](versioning.md)                           | Contract versions, the client contract version, and change classification                                                            |
| [pre-release.md](pre-release.md)                         | The pre-release statements                                                                                                           |
| [spans.md](spans.md)                                     | The reserved span attribute namespace, and span submission's format, header and response                                             |
| [span-contract.md](../span-contract/v1/span-contract.md) | Span contract v1: the spans an agent emits, what each means, how an item is judged, and the bounds, with its own version             |
| [adding-an-operation.md](adding-an-operation.md)         | How a surface document adds an operation                                                                                             |

The valid fixtures in [`../fixtures/`](../fixtures/) double as examples of every schema.

## Paths

- **Every envelope-bearing operation on S5 is `POST`, its body `{ draft, …request }`**: the draft
  is the body's `draft` member, as on S4 ([envelope.md](envelope.md))
- S5 reads with a selection are `POST` bodies: `/trace-reads`, `/eval/reads`
- On S2, a human read with a simple selection is `GET` with query parameters; S2 trace and Eval
  reads use the same `POST` shape as S5 (`/trace-reads`, `/eval/reads`), without a draft
- Paths are resource nouns. An act is `POST`; a state transition is a sub-resource
  (`…/close`, `…/freeze`, `…/approval`, `…/rejection`). A surface refines a path within these
  rules when it adds the operation

## Lists

- **A list request takes an optional `limit` and an optional opaque `cursor`; a response carries
  `items` and, when more remain, `nextCursor`.** Each list sets its own maximum and default
  `limit`
- A cursor is valid only for the same caller, environment and selection; any other cursor is
  `malformed_request`, naming the parameter. A cursor reveals nothing about the records
- Memory recall keeps its own result bound, with no cursor: its ranking order is outside the
  compatibility guarantee ([pre-release.md](pre-release.md), statement 10)

## Request bodies

**Request bodies are closed: a member a request schema does not define is `unknown_field`.**
Adding a member later is compatible. A memory write naming a session is therefore
`unknown_field` until session scope is added ([pre-release.md](pre-release.md), statement 13).

## Shared definitions

Defined once, in [`components.openapi.yaml`](components.openapi.yaml), and referenced by every
surface document, never copied: `Envelope`, `Draft`, `Inbound`, `Delivery`, `ContractVersion`,
`Problem`, the identifier definitions, the `Soorma-Contract-Version` parameter and header, the
`Soorma-Request-Id` and `Retry-After` headers, and the security schemes `agentCredential`,
`environmentCredential`, and `signIn`.
`0.2.0` adds `UnmetCondition`, `DomainName`, `TraceIdentifier`, `SpanIdentifier`,
`SpanReferenceInput`, `SpanReference`, `Cursor`, `NextCursor`, and the
`Soorma-Span-Contract-Version` parameter.
