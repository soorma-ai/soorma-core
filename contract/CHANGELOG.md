<!-- SPDX-License-Identifier: Apache-2.0 -->

# Contract Changelog

Every change to the soorma wire contract is recorded here and classified under the compatibility
policy in [conventions/versioning.md](conventions/versioning.md).

## How changes are classified

| Change                                                                                      | Classification                                                           |
| ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Add an optional field, an operation, an error code, or a credential kind                    | Compatible                                                               |
| Widen a value set, or an identifier pattern or length                                       | Compatible                                                               |
| Add a required field; remove, rename, or re-mean a field; change what a credential binds to | Breaking. **No breaking change to envelope v1** in this contract version |
| Lower `maxChainDepth`, or change the actor chain's order or minimum length                  | Never within envelope v1                                                 |

## Fixture classifications

The compatibility test validates every fixture of every version in [`fixtures/`](fixtures/)
against the current schemas:

- **An earlier valid fixture that now fails is a breaking change**
- **An earlier invalid fixture that now passes is a widening**, which is compatible

Either outcome fails the test unless this changelog classifies that fixture's change, and the
classification must match the outcome. Record it under the version that makes the change, one line
per fixture, in exactly this form:

```text
- fixture `0.1.0/envelope/invalid/chain-33-entries.json`: compatible
- fixture `0.1.0/envelope/valid/sample.json`: breaking
```

## Diff classifications

The automated OpenAPI diff, `scripts/checks/diff.ts`, run by `check:contract`, compares each
`*.openapi.yaml` document with its copy at the baseline: the highest `contract-v*` tag reachable
from `HEAD`. Record every difference it reports under the version that makes it, one line per
difference, citing the `versioning.md` row or section it follows, in exactly this form:

```text
- diff `{document}` `{pointer}`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
```

Only lines under a version later than the baseline's are read. A difference with no line, a line
whose class disagrees with the diff's, and a line that matches no difference each fail the check. A
difference the diff cannot classify fails until its line classifies it.

## Obligations carried forward

- **An automated OpenAPI diff is added with the first change after `contract-v0.1.0` is tagged**,
  once a second contract version exists to compare against (NFR-WC-03). **Discharged at `0.2.0`**:
  the diff is `scripts/checks/diff.ts` (see _Diff classifications_)

## 0.2.0 (unreleased: tagged `contract-v0.2.0` after M2's last unit adds its operations)

M2's additions. Each M2 unit adds its rows under its own heading. Every change is compatible: no
version is removed and envelope v1 is unchanged.

### Added by M2 U1 `wire-contract` (for #61)

| Change                                                                                                                                                                                                                                                                                            | Classification                                                                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| The contract version is `0.2.0`, and the accepted set is `{0.1.0, 0.2.0}`; `0.1.0` stays accepted                                                                                                                                                                                                 | Compatible: a version added, none removed                                                       |
| Every operation states the version it was added in, as `x-soorma-since`: `0.1.0` on each of the fifteen `0.1.0` operations                                                                                                                                                                        | Compatible: an annotation; no operation's behaviour changes for a `0.1.0` client                |
| A declared version earlier than an operation's `x-soorma-since` is refused with `unsupported_contract_version`, listing the versions accepted for that operation                                                                                                                                  | Compatible: it applies only to operations added at `0.2.0`, which a `0.1.0` client never called |
| Every response's `Soorma-Contract-Version` is `0.2.0`, the server's version, whatever the client declared                                                                                                                                                                                         | Compatible: the header keeps its meaning, the server's version                                  |
| New document `plane-gateway.openapi.yaml` (S5), with no operation yet and the `agentCredential` scheme; `agentCredential`'s description names S5                                                                                                                                                  | Compatible: a new document; a description                                                       |
| `info.version` is `0.2.0` in every OpenAPI document                                                                                                                                                                                                                                               | Compatible: text                                                                                |
| Five error codes join the open set: `citation_refused` (400), `record_rule_violated` (400), `condition_not_met` (409), `name_taken` (409), `not_settled` (409)                                                                                                                                    | Compatible: the code set is open                                                                |
| Check order: step 10 (the envelope size) is "after authority" rather than "last"; a new step 11, operation rules, holds the five codes in a fixed order, each after authority                                                                                                                     | Compatible: no existing refusal moves; the new codes only refuse M2's operations                |
| `unavailable`'s _When_ widens to an internal query with no answer, a failed pin, an attribution record that cannot be written, and a seam with no answer; `unknown_permission`'s to a family member whose plane answers no                                                                        | Compatible: a wider _When_ for an existing code                                                 |
| `UnmetCondition`, an open string, carried in `ProblemFieldError.reason`, which widens from `SecretRejectedReason` to either                                                                                                                                                                       | Compatible: a new definition; a received value widened                                          |
| `Problem.supportedSpanContractVersions`, optional, an array of integers; `supportedVersions` described as the versions accepted for the operation called                                                                                                                                          | Compatible: an optional member of an open object; a description                                 |
| New definitions `DomainName`, `TraceIdentifier`, `SpanIdentifier`, `SpanReferenceInput` (closed), `SpanReference` (open), `Cursor`, `NextCursor`; the `Soorma-Span-Contract-Version` header parameter                                                                                             | Compatible: additions                                                                           |
| Conventions: paths, lists and the cursor, closed request bodies (conventions/README.md); S5's draft carried as on S4 (envelope.md); the new identifier kinds and span references (identifiers.md); new spans.md (the reserved `soorma.` namespace, span submission's format, header and response) | Compatible: text for additions                                                                  |
| Pre-release statements hold for `0.2.0`: statement 3 extends to span submission, statement 4 is exercised, and statements 10 to 13 are new                                                                                                                                                        | Compatible: statements extended, none contradicted                                              |
| `fixtures/0.2.0/problem/valid/`: one Problem per new code, and one with an unknown code                                                                                                                                                                                                           | Compatible (initial): the `0.2.0` additions to the corpus                                       |

The OpenAPI diff against `contract-v0.1.0+core.2`: no difference is breaking.

- diff `control-gateway.openapi.yaml` `/paths/~1environment-credentials/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `control-gateway.openapi.yaml` `/paths/~1environment-credentials~1current~1renewal/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `control-gateway.openapi.yaml` `/paths/~1environment-credentials~1current~1end/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `control-gateway.openapi.yaml` `/paths/~1grants/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `control-gateway.openapi.yaml` `/paths/~1registrations/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `control-gateway.openapi.yaml` `/paths/~1registration-secrets/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `conventions/components.openapi.yaml` `/components/schemas/Problem/properties/supportedSpanContractVersions`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/ProblemCode/anyOf/0/enum`: compatible (versioning.md row 2, Widen a value set)
- diff `conventions/components.openapi.yaml` `/components/schemas/ProblemFieldError/properties/reason/$ref`: compatible (versioning.md row 2, Widen a value set)
- diff `conventions/components.openapi.yaml` `/components/schemas/ProblemFieldError/properties/reason/anyOf`: compatible (versioning.md row 2, Widen a value set)
- diff `conventions/components.openapi.yaml` `/components/schemas/UnmetCondition`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/DomainName`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/TraceIdentifier`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/SpanIdentifier`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/SpanReferenceInput`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/SpanReference`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/Cursor`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/schemas/NextCursor`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `conventions/components.openapi.yaml` `/components/parameters/SoormaSpanContractVersion`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)
- diff `data-gateway.openapi.yaml` `/paths/~1agent-credentials/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `data-gateway.openapi.yaml` `/paths/~1agent-credentials~1current~1renewal/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `event-ingest.openapi.yaml` `/paths/~1events/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `event-ingest.openapi.yaml` `/paths/~1subscriptions/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `org-gateway.openapi.yaml` `/paths/~1first-authentication/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `org-gateway.openapi.yaml` `/paths/~1sign-ins/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `org-gateway.openapi.yaml` `/paths/~1sign-ins~1current~1renewal/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `org-gateway.openapi.yaml` `/paths/~1sign-ins~1current~1end/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `org-gateway.openapi.yaml` `/paths/~1material-changes/post/x-soorma-since`: compatible (versioning.md, The version each operation was added in)
- diff `plane-gateway.openapi.yaml` `/`: compatible (versioning.md row 1, Add an optional field, a new operation, a new error code, or a new credential kind)

### Added by M2 U2 `span-contract` (for #62)

| Change                                                                                                                                                                                                                                                                                                                          | Classification                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| New span contract v1 in `span-contract/v1/`, its version `1` declared in `Soorma-Span-Contract-Version`: the normative text `span-contract.md`, the item schema `span-item.schema.json`, the bounds `bounds.json`, the structure list `structure.json`, and its fixtures (per item, the sampling vectors, the submission order) | Compatible: a new document with its own version; no `*.openapi.yaml` and no file under `fixtures/` changes |

### Changed by M2 U3 `identity-control` (for #63)

| Change                                                                                                                                                                                              | Classification                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `human_only_permission` covers a registration's standing set or re-broadening declaration, and the class is the one the plane PRDs declare, not M1's three by name (`errors.md`, the code's _When_) | Compatible: a wider _When_ for an existing code; a request refused before is still refused                      |
| Check-order step 6, for a registration: the human-only class in both sets before the accepted identifiers, then the declaration within the standing set (`errors.md`)                               | Compatible: no request passes that was refused before; where both apply, the refusal is `human_only_permission` |
| Check-order step 11, appended: for a grant, the ceiling (`unknown_permission` on _no_, `unavailable` on no answer) is its operation rule, before the act (`errors.md`)                              | Compatible: it applies only to plane-declared family members, which `0.1.0` did not accept                      |

No fixture classifications: no fixture's outcome has changed. No OpenAPI document changes.

## 0.1.0 (tagged `contract-v0.1.0` on `c1e3d7f`)

The baseline. Every element is new, so each is classified **compatible (initial)**. The fixtures
in `fixtures/0.1.0/` are the baseline every later version is tested against.

| Element                                                                                                                              | Classification       |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| Envelope v1: seven fields, open at every level; `originMode` an open enumeration; `actorChain` 1 to 32 entries                       | Compatible (initial) |
| The draft: closed; platform-stamped fields forbidden by name; `clientContractVersion` and `traceContext` required                    | Compatible (initial) |
| Forwarded context (`inbound`): a closed wrapper around an open envelope, with its seal                                               | Compatible (initial) |
| Two `traceContext` definitions: closed in a draft, open in an envelope                                                               | Compatible (initial) |
| The Delivery: `{ envelope, seal, payload }`, open                                                                                    | Compatible (initial) |
| Problem Details: no required field; an open `code` set of fourteen codes                                                             | Compatible (initial) |
| Identifier definitions for request inputs, per kind                                                                                  | Compatible (initial) |
| The `Soorma-Contract-Version` parameter and header; the `Soorma-Request-Id` and `Retry-After` headers                                | Compatible (initial) |
| Security schemes `agentCredential`, `environmentCredential`, `signIn`; typed prefixes; `Soorma-Delegation` and `soorma_dc_` reserved | Compatible (initial) |
| The conventions: envelope-bearing operations, errors and check order, credentials, identifiers, versioning, pre-release statements   | Compatible (initial) |

### Added by U2 `org-identity` (S1 `org-gateway`), within unreleased 0.1.0

| Change                                                                                                                                                                                                                                   | Classification                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| New document `org-gateway.openapi.yaml`: `firstAuthenticate`, `authenticate`, `renewSignIn`, `endSignIn`, `changeMaterial`; request bodies closed, responses open                                                                        | Compatible: new operations                                                                                                                                      |
| New error code `authentication_failed` (403): every failure to authenticate a human, one code for every cause                                                                                                                            | Compatible: the code set is open                                                                                                                                |
| New error code `second_factor_enrollment_required` (403)                                                                                                                                                                                 | Compatible: the code set is open                                                                                                                                |
| New error code `second_factor_not_confirmed` (403)                                                                                                                                                                                       | Compatible: the code set is open                                                                                                                                |
| New error code `secret_rejected` (400), with one `errors[]` entry carrying `pointer` and `reason`                                                                                                                                        | Compatible: the code set is open                                                                                                                                |
| `ProblemFieldError.reason`, optional, typed as the new open enumeration `SecretRejectedReason` (`too_short`, `too_long`, `disallowed_character`, `breached`, `reused`, `context_word`)                                                   | Compatible: an optional member of an open object; an open value set                                                                                             |
| `too_many_attempts`: its _When_ widens to material change                                                                                                                                                                                | Compatible: a wider _When_ for an existing code                                                                                                                 |
| The 403 refusals carry no `WWW-Authenticate`                                                                                                                                                                                             | Compatible                                                                                                                                                      |
| New shared definitions `HumanPrincipalReferenceInput` (request side) and `HumanPrincipalReference` (received side)                                                                                                                       | Compatible: additions                                                                                                                                           |
| **Amendment A4**: on an operation that names no security scheme, a presented `Authorization` or `Soorma-Delegation` header is `malformed_request` (400) naming the header; `credential_refused` is scoped to operations that name one    | A change within unreleased 0.1.0: `contract-v0.1.0` is not tagged, so no client depends on the earlier text. Released, it would be breaking (a changed meaning) |
| **Amendment A4**: `ProblemFieldError.header`, optional, names a request header                                                                                                                                                           | Compatible: an optional member of an open object                                                                                                                |
| A call without a draft that sends no `Soorma-Contract-Version` header is refused with `unsupported_contract_version`, listing `supportedVersions`, at check-order step 5 (`versioning.md`, `errors.md`). Decided at U2's Code Generation | Compatible: states the behaviour of an existing code for a case the text left open, within unreleased 0.1.0                                                     |
| A request to a path or method no surface defines is a bare `404`, not a Problem, with the Soorma headers (`errors.md`, _Unknown paths_). Decided at U2's Code Generation                                                                 | Compatible: no code or body is defined; defining a Problem for it later is an addition                                                                          |
| The fixtures in `fixtures/0.1.0/org-gateway/` and the new `fixtures/0.1.0/problem/` fixtures                                                                                                                                             | Compatible (initial): part of the 0.1.0 baseline                                                                                                                |

No fixture classifications: no fixture's outcome has changed.

### Changed by U3 `authority-evaluation`, within unreleased 0.1.0

| Change                                                                                                                                                                                                                                                                                                                                                                    | Classification                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| **U1 amendment A6**: on a forwarded call, the stamped `traceContext` is the forwarded one's fields other than `traceparent` and `tracestate`, plus the draft's `traceparent`, plus the draft's `tracestate` only if the draft carries one. A forwarded `traceparent` or `tracestate` is never carried (`conventions/envelope.md`; the `EnvelopeTraceContext` description) | A change within unreleased 0.1.0, compatible in kind: the envelope's `traceContext` is already open, more is preserved, and nothing is removed |
| Version on a call with a draft: a missing or non-string `clientContractVersion` is `unsupported_contract_version`; a body that is not a JSON object is `malformed_request`; a `Soorma-Contract-Version` header that is repeated, or differs from the draft's value, is `malformed_request` naming the header (`versioning.md`; `errors.md`, check-order step 5)           | Compatible: states the refusal for cases the text left unstated                                                                                |
| Check-order step 6 precedence: stamped fields, then unknown fields, then any other failure; `errors[]` lists the fields failing with the winning code, ordered by pointer, at most 10 (`errors.md`)                                                                                                                                                                       | Compatible: a clarification                                                                                                                    |
| A forwarded envelope over the envelope bound is `invalid_inbound_context`, refused before its seal is computed (`envelope.md`; `errors.md`, step 7 and the code's _When_)                                                                                                                                                                                                 | Compatible: a clarification                                                                                                                    |
| Pre-release statement 9: an agent whose registration does not declare autonomy is refused (`forbidden`) on any request whose origin is `autonomous`, including one forwarding an autonomous envelope. The work-around for specification gap GAP-AE-001 (soorma-prd#30); allowing it later would be additive (`pre-release.md`)                                            | Compatible: states a work-around, as statement 5 does for GAP-INT-007                                                                          |

No fixture classifications: no fixture's outcome has changed.

### Added by U4 `env-human-access` (S2 `control-gateway`), within unreleased 0.1.0

| Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Classification                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| **`control-gateway.openapi.yaml`, new**, with S2's four human operations: `POST /environment-credentials` (`issueEnvironmentCredential`, `signIn`), `POST /environment-credentials/current/renewal` (`renewEnvironmentCredential`, `environmentCredential`), `POST /environment-credentials/current/end` (`endEnvironmentCredential`, `environmentCredential`), and `POST /grants` (`grantToHuman`, `environmentCredential`); statuses 200, 200, 204, 200; definitions `GrantRequest` (request side), `EnvironmentCredentialResponse` and `Grant` (received side); generated types in `generated/control-gateway.ts` | Compatible: new operations       |
| **`unknown_permission`** (400) and **`unknown_principal`** (400) in `ProblemCode` and `errors.md` (codes table; check-order steps 6 and 9)                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Compatible: the code set is open |

New fixtures under `fixtures/0.1.0/control-gateway/`. No fixture classifications: no existing
fixture's outcome has changed.

### Added by U5 `agent-registration` (S2 `control-gateway`), within unreleased 0.1.0

| Change                                                                                                                                                                                                                                                                                                                                                                                                                          | Classification                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Two operations in `control-gateway.openapi.yaml`: `POST /registrations` (`registerAgent`, `environmentCredential`) and `POST /registration-secrets` (`issueRegistrationSecret`, `environmentCredential`); request bodies `RegistrationRequest` and `RegistrationSecretRequest` closed, responses `Registration`, `RegistrationSecret`, and `EnvironmentReference` open; the secret's response carries `Cache-Control: no-store` | Compatible: new operations                              |
| **`human_only_permission`** (400), **`declaration_outside_standing`** (400), **`unknown_registration`** (400), **`exceeds_sponsor_ceiling`** (403), **`registration_exists`** (409), **`secret_limit_reached`** (409) in `ProblemCode` and `errors.md` (codes table; check-order steps 6 and 9)                                                                                                                                 | Compatible: the code set is open                        |
| `errors.md` _Disclosure_: within an environment, whether a logical agent identifier is taken is learnable by a holder of `agent:register`                                                                                                                                                                                                                                                                                       | Compatible: a statement of behaviour for new operations |

New fixtures under `fixtures/0.1.0/control-gateway/`. No fixture classifications: no existing
fixture's outcome has changed.

### Added by U6 `agent-credentials` (S3 `data-gateway`), within unreleased 0.1.0

| Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Classification                                                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| **`data-gateway.openapi.yaml`, new**, with S3's two agent operations, neither carrying an envelope: `POST /agent-credentials` (`exchangeBootstrap`, no security scheme) and `POST /agent-credentials/current/renewal` (`renewAgentCredential`, `agentCredential`, no request body); both answer 200 with `Cache-Control: no-store`; definitions `BootstrapRequest` and `BootstrapMaterial` (request side, closed), `AgentCredential` and `EnvironmentReference` (received side, open); generated types in `generated/data-gateway.ts` | Compatible: new operations                                                       |
| `errors.md`: **`authentication_failed`** widened to every failure to authenticate an agent instance at bootstrap; the check order states that bootstrap's body schema precedes its abuse bound, uncounted, and that the bound is admitted before any material is parsed or read                                                                                                                                                                                                                                                       | Compatible: the code set is open, and the code's meaning for humans is unchanged |
| `identifiers.md`: an agent instance identifier is the agent's own assertion, recorded and never enforced unique; two live credentials of one agent may assert the same one                                                                                                                                                                                                                                                                                                                                                            | Compatible: a statement                                                          |
| `credentials.md`, a new _Revocation and Lifetimes_ section: revocation reaches every request within 60 seconds (the platform's bound); an agent credential lives at most 15 minutes, and renewal never extends it past 24 hours from bootstrap, both upper bounds only; a client schedules renewal from `expiresAt`, bootstraps again on `credential_expired`, and never hard-codes either lifetime                                                                                                                                   | Compatible: a statement                                                          |

New fixtures under `fixtures/0.1.0/data-gateway/`. No fixture classifications: no existing
fixture's outcome has changed.

### Added by U7 `event-transport` (S4 `event-ingest`), within unreleased 0.1.0

The surface units are complete with this one: `contract-v0.1.0` is tagged on `main` after U7's code
is merged.

| Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Classification                                             |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| **`event-ingest.openapi.yaml`, new**, with S4's two agent operations, each `agentCredential` and envelope-bearing: `POST /events` (`publish`, `202` with no body) and `POST /subscriptions` (`subscribe`, `200` `text/event-stream`, its events named in `x-soorma-events`: `delivery`, whose data is the shared `Delivery` by reference, and `end`, whose data is `StreamEnd`); definitions `PublishRequest` (`{ draft, payload }`) and `SubscribeRequest` (`{ draft }`), request side, closed, the draft by reference; `StreamEnd` (`{ code }`) and `StreamEndCode` (an open set: `credential_expired`, `credential_refused`, `unavailable`, `superseded`, `overflow`), received side, open; generated types in `generated/event-ingest.ts`  | Compatible: new operations                                 |
| `envelope.md`, _Envelope-bearing operations_: on S4 the draft is the body's `draft` member, both bodies closed, checked at steps 5 and 6 with pointers from the body's root                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Compatible: a clarification                                |
| `errors.md`, _Check order_: step 5 for S4's body form (a body not an object, pointer `""`; a `draft` missing or not an object, pointer `/draft`; the version read at `/draft/clientContractVersion`); step 6, the body's members and the draft judged together under the published precedence, then a publish's payload bound                                                                                                                                                                                                                                                                                                                                                                                                                  | Compatible: a clarification                                |
| `errors.md`: **`payload_too_large`** widened to a publish's `payload` over the Delivery payload bound, which names the member: `errors[]` with the one `pointer` `/payload`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Compatible: an open code's scope widened, its meaning kept |
| `envelope.md`, _The Delivery_: **the Delivery payload bound is 64 KiB** on the payload's JCS serialization, each number counted by its source text; payload numbers are delivered as written, and I-JSON numbers are not required; payload strings must be well-formed Unicode; duplicate member names keep the last value; object members are delivered in RFC 8785 order (sorted by name), not the order sent, a clarification of "equal in value"; S4's body limits (publish 256 KiB, subscribe 64 KiB) and what they guarantee; compact JSON recommended, "compact, without HTML-safe or other ASCII escaping"; two rows added to _Rules checked in code_. `pre-release.md`: the line saying the bound is not set is replaced by the bound | Compatible: a value the conventions left to U7             |
| `envelope.md`, a new _The stream_ section: `delivery` events, heartbeats, exactly one `end` event and its open codes, the end at the credential's expiry, at most one stream per credential lineage (a later subscribe supersedes), no resumption (`Last-Event-ID` ignored). `pre-release.md` statement 2: a stream is not resumable                                                                                                                                                                                                                                                                                                                                                                                                           | Compatible: a statement                                    |

New fixtures under `fixtures/0.1.0/event-ingest/`. No fixture classifications: no existing
fixture's outcome has changed.

## 0.1.0+core.N: soorma-core revisions of 0.1.0

`contract-v0.1.0+core.N` is contract version `0.1.0` at soorma-core revision N, and
`contract-v0.1.0` is revision 0 ([conventions/versioning.md](conventions/versioning.md)). A
revision changes nothing on the wire: clients declare `0.1.0`, and the accepted set stays
`{0.1.0}`. The automated OpenAPI diff carried forward above still waits for a second contract
version.

### `+core.1`

No contract change. `README.md`'s wording only: a tag's schemas are taken "(the first is
`contract-v0.1.0`)" instead of "(`contract-v0.1.0` once published)".

### `+core.2`

| Change                                                                                                                                                                                                                                                                                                                                                                                                                                        | Classification                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `credentials.md`, _Revocation and Lifetimes_, and `renewAgentCredential`'s description in `data-gateway.openapi.yaml` (with its comment in `generated/data-gateway.ts`): renewal returns a new token for the same agent credential; a token issued before a renewal stays valid until its own `expiresAt` unless the credential or its agent is revoked, and renewing with it is accepted. 0.1.0 has behaved this way since `contract-v0.1.0` | Clarification of behaviour 0.1.0 already has; no wire change |
| `versioning.md`, a new _soorma-core revisions_ section: what a `+core.N` tag names, that revision 0 is the tag that first publishes a version, that N orders revisions because SemVer ignores build metadata, and that a revision may change only clarifying text                                                                                                                                                                             | Clarification; no wire change                                |
| This changelog's _0.1.0_ heading: 0.1.0 was tagged `contract-v0.1.0` on `c1e3d7f`, no longer "unreleased"                                                                                                                                                                                                                                                                                                                                     | Clarification; no wire change                                |

No fixture classifications: no fixture changed.
