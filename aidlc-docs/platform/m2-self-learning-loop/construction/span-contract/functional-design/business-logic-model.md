# Business Logic Model: U2 `span-contract`

U2 builds a contract, not a service. The "logic" here is what span contract v1 states, which soorma-sdk
emits under and U4's ingest applies. Rules are in `business-rules.md` (BR-SC-nn). Nothing here runs at
this stage.

---

## 1. Judging one item (OBS FR-008; SC-Q4 A, SC-Q5 A, SC-Q13 A)

An item is one span in its context: `(resource, scope, span)`. A submission is judged item by item.

*(run 2)* Before any item is judged, the **item bound** is counted over every item in **submission order**,
whatever its form (OBS v1.1 971, 975-980; BR-SC-18). Items from the one after the bound onward are
rejected per item as ***beyond bound*** and are not judged below. *(RV55, SC-FD-A17 A)* U4 counts at
ingest; U2 ships `fixtures/submission-order/`, the order as pointer lists, with no value. The wire value
is `beyond_bound` (SC-FD-A20 A). Ingest's order of the whole-submission checks before the count is U4's.

```text
n = 0
for each item in submission order (resourceSpans[r], scopeSpans[s], spans[i]; depth first)
  n = n + 1
  n > item bound  -> rejected: beyond bound (not judged for its form)        (run 2)
  otherwise       -> judged as below
```

```text
for each resourceSpans[r]
  for each scopeSpans[s]
    for each spans[i]                              -> one item, pointer /resourceSpans/r/scopeSpans/s/spans/i
      1. base shape (BR-SC-01)                     -> malformed: missing member
      2. type (BR-SC-19)                           -> malformed: type
      3. identifiers (BR-SC-03)                    -> malformed: identifier
      4. bounds inside the item (BR-SC-17)         -> malformed: member over bound (run 2: renamed, SC-FD-A20 A)
      5. reserved keys on span, events, links,
         and on its resource and scope (BR-SC-10, 11)
                                                   -> rejected: reserved attribute
      6. a capped key repeated (BR-SC-11b)         -> malformed: attribute key repeated
      7. reserved event names (BR-SC-08)           -> malformed: reserved event name
      8. recognised kind? (BR-SC-02, 04)
           continuation (run 2; SC-FD-A19 A: INTERNAL, name "continue ...")
               -> parent present?                  -> malformed: missing member
               -> no attributes; events only the
                  three contract-named?            -> malformed: continuation member
           yes -> its required attribute present?  -> malformed: required attribute missing
           no  -> unrecognised, recorded as asserted
      9. otherwise well-formed                     -> accepted (U4 stamps, samples, records)
```

**The order is SC-FD-A12 A** (RV43): `type` right after the base shape, since every later rule reads
values; SC-FD-A11 B's `attribute-key-repeated` right after the reserved keys, since both are about
attribute keys. SC-FD-A10 B adds no reason: an empty key is accepted, and U4 drops that attribute
before recording (BR-SC-11a). The order above is the order the fixtures name reasons in. Each invalid fixture carries exactly one
reason (SC-Q6 A), so the order decides nothing in v1's fixtures. If U4 reports one reason per rejected
item, it uses this order; that is U4's to confirm.

A reserved key on a resource or scope rejects every item under it, each listed with its own pointer.

**Not judged per item**: the declared version (whole submission, BR-SC-24); the body's size and
parse (U4, DO-6); submission-level counts (**held**, GAP-SC-001). *(run 2)* Now: the declared version
(BR-SC-24); the body bound (BR-SC-32), checked first, and the parse (refused whole; U4, M2-TECH-10;
OBS v1.1 973, 1004-1005); the item bound, counted as above before items are judged (BR-SC-18). Each
item's members are judged against their member bounds at step 4 (BR-SC-17; 972). A continuation is
judged as any item, recognised by kind INTERNAL and the name prefix `continue ` (SC-FD-A19 A), and
judged at step 8 below.

## 2. Version declaration and the window (OBS FR-007, §7b *Versioning*; SC-Q9 A)

```text
header Soorma-Span-Contract-Version
  missing, or not in the accepted set {1}  -> refuse the whole submission:
                                              unsupported_contract_version, naming the header,
                                              supportedSpanContractVersions (U1 BR-WC2-25)
  in the set                               -> judge each item under that version (section 1)
```

When v2 ships, the set becomes `{1, 2}` for the window's length (set at NFR Requirements; *(run 2; RV61-Q1 A)* settled there: NFR-SC-17, SC-NFR-Q5 A, the length published with v2), then `{2}`.
Each item is judged under the version its submission declares.

## 3. The sampling rule (OBS FR-009, §7a §4; SC-Q3 D)

```text
T = int(th right-padded with "0" to 14 hex digits, base 16)     default th = "0", so T = 0
R = int(last 14 hex characters of the trace identifier, base 16)
keep the trace  iff  R >= T
```

- The run's root (soorma-sdk) decides with this rule and sets the sampled flag; children follow it.
- Ingest applies the same rule to each emitted item's trace identifier and drops the items of traces
  it does not keep, whatever their flag. A run is kept or dropped whole, because one trace follows it.
- Derived items are recorded whatever the rule says.
- `rv` in the trace state is ignored, so the rule stays "over the trace identifier".
- Both sides compare two 56-bit integers; no floating point is involved. Because `th` is
  lowercase hex right-padded to a fixed width, the comparison is also lexicographic on the
  14-character strings.

Test vectors V1 to V11 are in BR-SC-21.

## 4. Parenting and links (OBS §7a §3; FR-005)

| Span | Parent | Links |
|---|---|---|
| Delivery processing | the received context | the tenant's active span, if any and not the received context |
| Forwarding publish | the received context | as above |
| Agent invocation, model call, tool call within a delivery | the delivery-processing span, or the span it runs under | none |
| Publish not acting on a delivery | the tenant's active span, if any; else a root | none |
| Unparseable received context | none: a root | the active span, if any |
| A batch of deliveries | none | one per received context |

The received context wins over an ambient span; the ambient span becomes a link. This departs from
OpenTelemetry's usual ambient parenting so that one trace follows the event across hops, and the
contract states the departure and its reason. Ingest cannot check it: an emitter obligation.

## 5. Classifying a change to the span contract (OBS §7b *Compatibility Policy*; SC-Q1 A)

```text
a change to contract/span-contract/
  meaning changed (what a span, attribute or class value means)?   -> breaking; review obligation
  required attribute added?                                         -> breaking
  attribute, kind or event removed or renamed?                      -> breaking
  attribute moved across the structure/content line?                -> breaking (structure.json changes)
  conventions pin moved, renaming or removing a role's attribute?   -> breaking
  sampling mapping changed?                                          -> breaking (vectors change)
  a bound tightened?                                                 -> breaking (a valid fixture turns invalid)
  what a continuation span carries changed?                          -> breaking (run 2; OBS v1.1 959)
  optional attribute, kind or event added; class values widened;
  a bound loosened, the floor and one-of-each still held             -> compatible (run 2: the condition, 954, 1006-1010)
breaking -> a new span contract version, the window, a changelog row
```

U2's protection check (BR-SC-29) enforces the syntactic half: released span fixtures,
`structure.json` and the sampling vectors cannot change silently; a valid fixture must stay valid. The
meaning half is review.
