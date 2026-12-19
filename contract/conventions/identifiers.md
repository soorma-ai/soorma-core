<!-- SPDX-License-Identifier: Apache-2.0 -->

# Identifiers and Times

## Comparison

Every identifier is **case-sensitive and compared exactly**: no normalization, trimming, or
case-folding. An identifier is unique within its scope (an environment for agents and
credentials; an organization for human principals): global uniqueness is composed with scope,
never allocated. An identifier is always a value, never interpolated into a query, path, or log
without encoding.

**An agent instance identifier is the agent's own assertion**, made at bootstrap: the platform
records it and never enforces it unique. Two live credentials of one agent may assert the same
instance identifier, as when a restarted instance bootstraps again under its old name while its
earlier credential runs out.

## Syntax per kind (request inputs only)

The shared definitions are in [`components.openapi.yaml`](components.openapi.yaml).

| Kind                                                       | Definition                 | Pattern          | Length     |
| ---------------------------------------------------------- | -------------------------- | ---------------- | ---------- |
| Organization, project, environment                         | `ConfiguredIdentifier`     | strict           | 1 to 64    |
| Logical agent                                              | `LogicalAgentIdentifier`   | strict           | 1 to 64    |
| Registration, credential, grant, secret, request reference | `PlatformReference`        | strict           | 1 to 64    |
| Agent instance                                             | `InstanceIdentifier`       | strict, plus `:` | 1 to 128   |
| Human principal                                            | `HumanPrincipalIdentifier` | human            | 1 to 256   |
| Permission                                                 | `PermissionIdentifier`     | permission       | 1 to 128   |
| Knowledge domain name                                      | `DomainName`               | domain           | 1 to 64    |
| Trace                                                      | `TraceIdentifier`          | trace            | exactly 32 |
| Span                                                       | `SpanIdentifier`           | span             | exactly 16 |
| List cursor                                                | `Cursor`                   | cursor           | 1 to 512   |

| Pattern          | Regular expression                         |
| ---------------- | ------------------------------------------ |
| strict           | `^[A-Za-z0-9][A-Za-z0-9._~-]*$`            |
| strict, plus `:` | `^[A-Za-z0-9][A-Za-z0-9._~:-]*$`           |
| human            | ``^[A-Za-z0-9!#$%&'*+/=?^_`{\|}~.@:-]+$``  |
| permission       | `^[a-z][a-z0-9._-]*(:[a-z][a-z0-9._-]*)+$` |
| domain           | `^[a-z][a-z0-9._-]*$`                      |
| trace            | `^[0-9a-f]{32}$`                           |
| span             | `^[0-9a-f]{16}$`                           |
| cursor           | `^[A-Za-z0-9_-]+$`                         |

In the human pattern, `\|` is the table's escape for the `|` character: the pattern itself
contains a single `|` (the vertical bar of `issuer|subject`).

A human principal identifier admits email addresses and external-subject forms (`issuer|subject`).
**Human principal identifiers are ASCII-only in this contract version**: internationalized email
addresses are not accepted. This is a delivery limit, and widening the pattern later is
compatible.

Every pattern is anchored and in the portable, linear-time subset (no lookaround, backreferences,
or named groups), and no `format` keyword is used anywhere in the contract.

## Identifiers M2 adds

**A knowledge domain name has a permission segment's syntax, so every family member,
`memory:approve:{name}` or `eval:reference:{name}`, is a valid permission identifier** (at most
79 characters of 128). The PRDs' example domains `Tax` and `Legal` are written `tax` and `legal`
on the wire.

**An all-zero trace or span identifier is invalid, checked in code**: the portable pattern subset
has no lookaround.

**Platform-allocated record identifiers are `PlatformReference`s.**

## Span references

**A request names a span as `{ trace, span }` (`SpanReferenceInput`), closed: it never carries
an environment**, which is always the presenting credential's. A citation naming another
environment is therefore refused, as `unknown_field`. **A response's `SpanReference` is
`{ environment, trace, span }`, its environment stamped**; its parts are opaque strings.

## Received identifiers are opaque

**Identifier patterns and lengths constrain only what the platform accepts.** Wherever an
identifier is received (in the envelope, the Delivery, or a response), it is a plain string.
**Do not validate the syntax of a received identifier.** So **widening a pattern or a length later
is compatible**: no consumer can be broken by an identifier it did not expect. The envelope as a
whole stays bounded (16 KiB on its JCS serialization).

## Times

Times are **RFC 3339 in UTC, with a `Z` suffix**.
