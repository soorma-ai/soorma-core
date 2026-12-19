<!-- SPDX-License-Identifier: Apache-2.0 -->

# Spans

What the wire contract fixes for spans. Span contract v1 itself, which says which spans an agent
emits and what each attribute means, is a separate document beside this one, with its own version.

## The reserved namespace

**The prefix `soorma.` is reserved for attributes the platform stamps at ingest**: the
environment, the logical agent, the instance, the class, the content state, the time it was
recorded, and the contract version, each as `soorma.{name}`. **An item that sets any attribute
starting `soorma.` is rejected, that item alone**, with its reason; the rest of the submission is
recorded.

## Span submission

Span submission is a **credential-only** operation on S5: it carries no envelope and no draft
([pre-release.md](pre-release.md), statement 3). It declares its client contract version in the
`Soorma-Contract-Version` header ([versioning.md](versioning.md)).

- **The request body is OTLP/HTTP JSON**: the JSON mapping of an OpenTelemetry
  `ExportTraceServiceRequest`, sent as `application/json`, and validated item by item against
  span contract v1. **Protobuf is not accepted in `0.2.0`**
- **Span submission declares its span contract version in the required request header
  `Soorma-Span-Contract-Version`**, an integer. A missing header, or a version outside the
  published transition window ([pre-release.md](pre-release.md), statement 12), refuses the whole
  submission: **refused with `unsupported_contract_version`, naming the header, with
  `supportedSpanContractVersions`** listing the span contract versions accepted
- **The response is soorma-defined: the accepted count, the rejected items each with a pointer
  into the request and a reason, the count dropped by sampling, and the current settings.** The
  operation and its response schema are added by the unit that builds span submission
