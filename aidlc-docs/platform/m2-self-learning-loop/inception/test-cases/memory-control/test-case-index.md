# Test Case Index: memory-control

Unit abbreviation: MC = memory-control

Canonical source: [test-specs-narrative.md](test-specs-narrative.md). 34 test cases, happy-path-negative scope: 12 happy path, 22 negative (construction pass, 2026-12-30, RV190 and RV191: TC-MC-001 to 015 refined in place, TC-MC-015's step 2 changed by MC-QA-2 B, TC-MC-016 to 034 added; inception pass, 2026-12-19: 15 cases, 7 happy path, 8 negative).

Forward traceability: TC-MC-001 to 015, `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/`; TC-MC-016 to 034, `aidlc-docs/platform/m2-self-learning-loop/construction/memory-control/code/`

| Test Case ID | Title | Source | Scope | Priority |
|---|---|---|---|---|
| TC-MC-001 | A human registers a knowledge domain and reads it | memory-control / M2-FR-21 | happy-path | High |
| TC-MC-002 | A holder of memory:approve:{D} reads D's record | memory-control / M2-FR-21 | happy-path | Medium |
| TC-MC-003 | The grant-validity query lets memory:approve:{Tax} be granted | memory-control / M2-FR-28; M2-FR-10 | happy-path | High |
| TC-MC-004 | A domain holder lists and reviews a candidate | memory-control / M2-FR-24 | happy-path | High |
| TC-MC-005 | A domain holder approves a candidate, with grant provenance captured | memory-control / M2-FR-25; M2-FR-23; M2-FR-27 | happy-path | High |
| TC-MC-006 | A domain holder rejects a candidate, and its pins are released | memory-control / M2-FR-25; M2-FR-23; M2-FR-27 | happy-path | High |
| TC-MC-007 | A domain holder reads the domain's approval history | memory-control / M2-FR-27 | happy-path | Medium |
| TC-MC-008 | An agent cannot approve | memory-control / M2-FR-26 | negative | High |
| TC-MC-009 | A human holding another domain's authority cannot approve | memory-control / M2-FR-26 | negative | High |
| TC-MC-010 | A domain name registered before, or malformed, is refused | memory-control / M2-FR-21 | negative | Medium |
| TC-MC-011 | Registering a domain needs memory:domain-manage, and no agent registers one | memory-control / M2-FR-21 | negative | High |
| TC-MC-012 | A grant of memory:approve:{D} is refused for an unregistered D, or when Memory gives no answer | memory-control / M2-FR-28; M2-FR-10 | negative | High |
| TC-MC-013 | An unsettled act makes no transition | memory-control / M2-FR-25 | negative | High |
| TC-MC-014 | Only a candidate can be approved | memory-control / M2-FR-23 | negative | Medium |
| TC-MC-015 | Another environment's credential sees nothing of E's memory control face | memory-control / M2-FR-28; M2-FR-04 | negative | High |
| TC-MC-016 | A holder of only memory:approve:{Tax} lists the domains and sees Tax alone *(construction pass)* | memory-control / M2-FR-21 | happy-path | Medium |
| TC-MC-017 | Each list pages at its limit, each item once *(construction pass)* | memory-control / M2-FR-21; M2-FR-24; M2-FR-27 | happy-path | Medium |
| TC-MC-018 | A rejection without a reason is recorded, and the history shows no reason *(construction pass)* | memory-control / M2-FR-25; M2-FR-27 | happy-path | Medium |
| TC-MC-019 | Review renders the reached spans within its budget, and returns the rest as references *(construction pass)* | memory-control / M2-FR-24 | happy-path | Medium |
| TC-MC-020 | An approval as procedural under two grants records both, in order *(construction pass)* | memory-control / M2-FR-25; M2-FR-27 | happy-path | High |
| TC-MC-021 | S2's database role holds exactly U6's grants *(construction pass)* | memory-control / M2-FR-21; M2-FR-27 | negative | High |
| TC-MC-022 | A domain-manage holder reading an unregistered domain is told it is not registered *(construction pass)* | memory-control / M2-FR-21 | negative | Medium |
| TC-MC-023 | A human with no domain authority learns nothing of the domains *(construction pass)* | memory-control / M2-FR-21 | negative | High |
| TC-MC-024 | Another domain's holder cannot list, review or read Tax's history *(construction pass)* | memory-control / M2-FR-24; M2-FR-27 | negative | High |
| TC-MC-025 | A request body outside its form is refused, and nothing changes *(construction pass)* | memory-control / M2-FR-21; M2-FR-25 | negative | Medium |
| TC-MC-026 | A list's limit or cursor outside its form is refused *(construction pass)* | memory-control / M2-FR-21; M2-FR-24 | negative | Medium |
| TC-MC-027 | An act on a rejected candidacy's identifier, after the record is proposed again, acts on nothing *(construction pass)* | memory-control / M2-FR-23; M2-FR-25 | negative | High |
| TC-MC-028 | A reviewer whose trace read does not reach the cited spans sees their references only *(construction pass)* | memory-control / M2-FR-24 | negative | High |
| TC-MC-029 | A seam that throws, or answers in the other direction, settles nothing *(construction pass)* | memory-control / M2-FR-25 | negative | High |
| TC-MC-030 | A reached citation whose span is not recorded in the environment is returned as its reference *(construction pass)* | memory-control / M2-FR-24; M2-FR-04 | negative | Medium |
| TC-MC-031 | A candidacy identifier of E2's, presented in E, is refused like an absent one *(construction pass)* | memory-control / M2-FR-28; M2-FR-04 | negative | High |
| TC-MC-032 | A domain registered only in E2 is not valid for a grant in E *(construction pass)* | memory-control / M2-FR-28; M2-FR-10 | negative | Medium |
| TC-MC-033 | A grant revoked between review and act denies the act *(construction pass)* | memory-control / M2-FR-26 | negative | High |
| TC-MC-034 | A U6 read with a query parameter it does not define is refused *(construction pass)* | memory-control / M2-FR-28; M2-FR-04 | negative | High |
