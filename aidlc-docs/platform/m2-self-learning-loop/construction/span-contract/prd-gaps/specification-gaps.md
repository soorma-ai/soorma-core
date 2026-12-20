# Specification Gaps: U2 `span-contract`

Gaps found while building U2, classified under `prd-gap-classification.md`. A Team artifact.

---

## GAP-SC-001: May span contract v1 bound how many spans one submission carries, and may span submission cap its body size?

**Raised**: 2026-12-20T09:01:56Z
**Stage**: CONSTRUCTION, U2 `span-contract`, Functional Design Part 2
**Raised against**: OBS — soorma-ai/soorma-prd/`aiprd-docs/observability/requirements/prd.md` @ `prd-observability-v1.0` (`3bba87f5e7b390fe8795ca1909fb7e8e6b56e704`)
**PRD section**: OBS §7a *Span Semantics* §5; OBS FR-008; OBS §9 *Volume (CF-23)*; OBS §12 *Enforcement Position*; OBS §15 I8
**Owner**: Observability (OBS)
**Unit**: U2 `span-contract` (the count); U4 `trace-data` (ingest applies the count, and the body-size cap, DO-6, folded in by RV37-Q1 A)
**Issue**: https://github.com/soorma-ai/soorma-prd/issues/54 (raised 2026-12-20, RV37, linking this entry at `fb6e114`)
**Resolved by**: —

### What the build needs

Span contract v1's item schema is request-side under U1's rules (SC-Q11 A). U1's `checkBounds`
(`contract/scripts/checks/rules.ts:127`, NFR-WC-07) requires a `maxItems` on every request-side
array, which includes the three arrays that hold a submission's items:
`ExportTraceServiceRequest.resourceSpans`, `ResourceSpans.scopeSpans` and `ScopeSpans.spans`.
SC-Q13 A says items beyond such a count are rejected per item, never refusing the submission. The
enabled security baseline requires "maximum sizes on arrays and payloads" and "Request body size
limits" (SECURITY-05), as a hard constraint.

The build needs to know whether core may bound the number of spans in one submission at all, and
if so, what happens to a submission over the bound. Without it, the schema's three
submission-level `maxItems`, and the matching invalid fixture, cannot be written.

### What the PRD says

- §7a *Span Semantics* §5: "**One submission** carries spans from **one instance in one
  environment**, any number of them."
- FR-008: "an item that is **malformed** — not well-formed under the span contract version the
  submission declares: a required attribute of its kind missing, or an identifier not well-formed
  under the trace-context standard (PF §7b) — or that sets a reserved attribute, is rejected and
  listed with its reason, and the rest of the submission is recorded. A submission is refused only
  for its credential, its declared version, its environment, or a delegation credential."
- §9 *Volume (CF-23)*: "**No numeric cap in core** (*How the boundary is enforced*). Self-hosted
  capacity is the operator's own." Commercial quotas are "at the Gateway or in Access Policy".
- §12 *Enforcement Position*: "**No numeric cap in core.** … Volume quotas exist only at the hosted
  edge (CF-23)." §15 cites it as I8's evidence ("no numeric cap (§12 *Enforcement Position*)").

### Why this is specification, not technology

Two PRD statements cannot both be read as freely as the build needs:
- "any number of them" (§7a §5) and "No numeric cap in core" (§9, §12) read naturally as: no core
  limit on how many spans a submission carries;
- a per-submission count bound, as U1's rules and SECURITY-05 require of every request-side array,
  is a numeric limit in core.

One reading treats a per-request technical bound as outside "volume": the SDK splits a batch to fit,
nothing is lost, and the quota sense of "cap" is untouched. The other reads §5's "any number" as
excluding it. Two competent engineers could choose differently, and one answer is required, because
the bound is on the published contract and its packaging evidence (I8) is the PRD's. By the Step 1
test, that makes it specification. The answer also decides how an over-bound submission is treated:
FR-008's refusal list is closed, and SC-Q13 A's "rejected per item" for items beyond a count
reads FR-008's malformed examples as examples, which the human chose for bounds *inside* an item.

### Options considered

The reading I would choose is option (a); it is an option here, not the answer.

- **(a) A per-submission technical bound is permitted and is not a volume cap.** v1 states a count
  (and U4 a body size) that the SDK splits under; items beyond the count are rejected per item with
  their reason, the rest recorded (SC-Q13 A as answered). Volume over time stays unbounded in core.
  Effect: OBS §5 would read "any number of them, across submissions". With the OpenTelemetry batch
  span processor's default `maxExportBatchSize` of 512 (OpenTelemetry Specification @
  `0600e6cfbf0b01174c853d478395bc1a099547fa`, `specification/trace/sdk.md` § *Batching processor*),
  a count of at least 512 rejects no default batch.
- **(b) Permitted, but an over-bound submission is refused whole.** A new submission-level refusal
  ground beside FR-008's four. Effect: a clearer signal to a misconfigured SDK; a new refusal reason
  in U4's response.
- **(c) Not permitted.** Core bounds only what is inside an item. Effect: the three arrays carry no
  `maxItems`, which U1's `checkBounds` reports as a finding, and SECURITY-05's array clause is not
  met for them. Meeting (c) needs either a U1 rule change (an exemption, which SC-Q11 B described and
  the human did not choose) or a security-baseline exception the human records.

### The body-size cap (DO-6, folded in by RV37-Q1 A)

U4 builds span submission and needs a body-size cap: SECURITY-05 requires "Request body size limits"
configured at the framework or gateway. It is the same question for bytes, with one difference: an
over-size or unparseable body cannot be judged item by item, so the only behaviour available is to
refuse it whole. FR-008's refusal list ("only for its credential, its declared version, its environment,
or a delegation credential") does not include it, and §9 and §12's "No numeric cap in core" may exclude
it. The readings:
- **(d)** A body-size cap is a technical bound, not a volume cap; an over-size or unparseable body is
  refused whole, as a fifth refusal ground FR-008 would name.
- **(e)** No body-size cap in core; the hosted edge bounds it. A self-hosted operator's ingest then has
  no limit of its own, and SECURITY-05's body-size clause is not met in core.

The reading I would choose is (d); it is an option, not the answer. Publish already refuses an
over-size body (`payload_too_large`, 256 KiB; soorma-core `contract/conventions/envelope.md`).

### Blocked

- U2 Functional Design approval: business rule BR-SC-18 (the submission-level counts) and its
  invalid fixture are held. Everything else in U2's design proceeds.
- U2 Code Generation: the three submission-level `maxItems` in `span-item.schema.json`.
- U4 `trace-data`: the body-size cap and its refusal (DO-6).

### Route (RV37)

The human chose **A with D**:
- **A**: raised against OBS on soorma-ai/soorma-prd (Issue, above).
- **D**: U2 continues on everything else. **Left unbuilt until OBS answers**:
  - BR-SC-18: the `maxItems` on `ExportTraceServiceRequest.resourceSpans`, `ResourceSpans.scopeSpans` and
    `ScopeSpans.spans`, and the rule for items beyond them;
  - its invalid fixture, `fixtures/invalid/over-bound--submission-count.json`;
  - what they hold open: U2's L1 row 10 (OBS §7a §5, "any number of them") and the SECURITY-05 clause
    "maximum sizes on arrays" for those three arrays;
  - U4's body-size cap and its refusal (DO-6), at U4.

  U2's Functional Design is not reported complete while this gap blocks part of it.

**Status**: Open. Worked around under option D (RV37): see *Route*
