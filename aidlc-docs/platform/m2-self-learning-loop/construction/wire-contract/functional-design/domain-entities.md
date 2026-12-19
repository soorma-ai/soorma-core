# Domain Entities: U1 `wire-contract`

**Unit**: U1. The contract's own entities, not tenant records: record schemas belong to the units
that own them (BR-WC2-37).

| Entity | Attributes | Constraints | Rules |
|---|---|---|---|
| **Contract version** | `0.2.0` (SemVer `0.y.z`) | One per contract; tagged `contract-v0.2.0` after U9 | BR-WC2-01 |
| **Accepted set** | `{0.1.0, 0.2.0}` | Exact match; a member leaves only after a published window | BR-WC2-01 |
| **Operation's minimum version** | `x-soorma-since` | On every operation; an accepted version | BR-WC2-02, 03 |
| **Client declaration** | `clientContractVersion` (draft) or `Soorma-Contract-Version` (header) | Required; a string | BR-WC2-06 |
| **Span contract declaration** | `Soorma-Span-Contract-Version` header | Required on span submission; an integer | BR-WC2-25 |
| **Surface document** | Name, service, security scheme, operations | Five documents; `plane-gateway.openapi.yaml` new, empty at U1 | BR-WC2-10 |
| **Error code** | `code`, status, *When* | An open set; five added | BR-WC2-16 |
| **Problem** | `type`, `title`, `status`, `code`, `instance`, `errors[]` | M1's form, unchanged | BR-WC2-22 |
| **Unmet condition** | `errors[].reason` value | `UnmetCondition`, an open enumeration, empty at U1; face units add values | BR-WC2-18 |
| **Check-order step** | Number, checks, codes | Steps 1 to 11; the first failing check decides | `business-logic-model.md` §2 |
| **Domain name** | `DomainName` | `^[a-z][a-z0-9._-]*$`, 1 to 64; unique within E | BR-WC2-27 |
| **Family member** | `{plane}:{verb}:{DomainName}` | A `PermissionIdentifier`, at most 128 | BR-WC2-27 |
| **Trace and span identifiers** | `TraceIdentifier`, `SpanIdentifier` | 32 and 16 lowercase hex; not all zero | BR-WC2-29 |
| **Span reference** | Request `{trace, span}`; response `{environment, trace, span}` | The environment is never caller-supplied | BR-WC2-30 |
| **Page** | Request `limit`, `cursor`; response `items`, `nextCursor` | Cursor opaque, bound to caller, environment and selection | BR-WC2-31, 32 |
| **Reserved span namespace** | `soorma.` | Never set by a submitter | BR-WC2-23 |
| **Changelog entry** | Change, classification | Every change, under its version | BR-WC2-07 |
| **Fixture classification** | Fixture path, outcome | Must match the observed outcome | BR-WC2-08 |
| **Pre-release statement** | Number, text | Extended, never contradicted | BR-WC2-35, 36 |

**Relationships**: a surface document holds operations; each operation has a minimum version
within the accepted set; a refusal is a Problem whose code is in the open set, decided at one
check-order step; a family member embeds one domain name; a citation holds one span reference.
