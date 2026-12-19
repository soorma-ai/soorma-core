# Unit of Work Story Map: soorma-core M2

**Stage**: INCEPTION - Units Generation
**Stories**: `inception/user-stories/stories.md` (US-01 to US-28, journeys G1 to G7)

**Columns** (as the tickets extension reads them):
- **Primary unit**: the one unit that builds the story's main operations.
- **Contributing units**: other units whose work the story's acceptance needs. A contributing
  unit that comes *after* the primary unit in build order is covered by the fixture rule or a
  test implementation (`unit-of-work-dependency.md`, §2).
- **Completes**: the story's last unit in build order. Its acceptance passes in full there.

A unit of work is never called a story (tickets extension). The two map many-to-many here.

---

| Story | Journey | Primary unit | Contributing units | Completes | Operations (`services.md` §2) |
|---|---|---|---|---|---|
| US-01 Register a second human | G1 | U3 | — | U3 | 12 `registerHuman` |
| US-02 Register knowledge domains | G1 | U6 | — | U6 | 18 `registerDomain`, 19 `readDomains` |
| US-03 Grant domain approval and ground-truth authority | G1 | U3 | U6 (`memory:approve:{D}`), U8 (`eval:reference:{D}`) | U8 | 13 `grantToHuman` |
| US-04 Configure capture and sampling | G1 | U5 | — | U5 | 15 `setTraceSettings`, 16 `readTraceSettings` |
| US-05 Register the tenant's agents with M2's permissions | G1 | U3 | — | U3 | 14 `registerAgent` |
| US-06 The working agent's run is recorded | G2 | U4 | U2 (span contract v1) | U4 | 1 `submitSpans` |
| US-07 Sampling and capture apply at ingest | G2 | U4 (at the defaults) | U2; U5 (settings set) | U5 | 1 `submitSpans` |
| US-08 Read a run | G2 | U5 | — | U5 | 17 `readTraces` (human) |
| US-09 Read a run out of the request path | G3 | U4 | — | U4 | 2 `readTraces` (agent) |
| US-10 Write an episodic record citing the run's spans | G3 | U7 | — | U7 | 3 `writeMemoryRecord` |
| US-11 Propose the record into a domain, its spans pinned | G3 | U7 | — | U7 | 5 `proposeCandidate` |
| US-12 List and review the candidates in my domain | G4 | U6 (fixture candidates) | U7 (proposed candidates) | U7 | 20 `listCandidates`, 21 `reviewCandidate` |
| US-13 Approve a candidate into curated memory | G4 | U6 (fixture candidates) | U7 (end to end) | U7 | 22 `approveCandidate` |
| US-14 Reject a candidate | G4 | U6 (fixture candidates) | U7 (end to end) | U7 | 23 `rejectCandidate` |
| US-15 Read my domain's approval history | G4 | U6 (fixture candidates) | U7 (end to end) | U7 | 24 `readApprovalHistory` |
| US-16 Recall promoted knowledge, with its provenance | G5 | U7 | — | U7 | 4 `recall` |
| US-17 See the source spans under my own read | G5 | U4 | U7 (citations from recall) | U7 | 2 `readTraces` (agent) |
| US-18 Record a knowledge domain for ground truth | G6 | U8 | — | U8 | 25 `recordEvalDomain` |
| US-19 Build and freeze ground truth for my domain | G6 | U8 | — | U8 | 26 to 29 |
| US-20 Define the evaluation | G6 | U8 | — | U8 | 30 `defineEvaluation` |
| US-21 Run the evaluated agent and bind each trial to its trace | G6 | U9 | — | U9 | 6 `startRun`, 7 `bindTrial`, 8 `closeRun` |
| US-22 Score each trial | G6 | U9 | — | U9 | 9 `readEval` (agent), 10 `submitScore` |
| US-23 Compare before and after, and see what changed | G6 | U8 (the human's, fixture runs) | U9 (the agent's; the human's end to end) | U9 | 31, 11 `requestComparison` |
| US-24 Read results without seeing what I may not | G6 | U8 (fixture runs) | U9 (real runs) | U9 | 32 `readEval` (human) |
| US-25 Observability holds the environment boundary | G7 | U4 | U5 | U5 | Observability's operations |
| US-26 Memory holds the environment boundary | G7 | U6 | U7 | U7 | Memory's operations |
| US-27 Eval holds the environment boundary | G7 | U8 | U9 | U9 | Eval's operations |
| US-28 Reach the whole loop with raw calls, on a stable contract | G7 | U1 (the `0.1.0` client against `0.2.0`) | U3 to U9 (each surface's raw calls) | U9 | Every surface |

---

## Stories per Unit

| Unit | Primary for | Contributes to | Completes |
|---|---|---|---|
| U1 `wire-contract` | US-28 | None | None |
| U2 `span-contract` | None | US-06, US-07 | None |
| U3 `identity-control` | US-01, US-03, US-05 | US-28 | US-01, US-05 |
| U4 `trace-data` | US-06, US-07, US-09, US-17, US-25 | US-28 | US-06, US-09 |
| U5 `trace-control` | US-04, US-08 | US-07, US-25, US-28 | US-04, US-07, US-08, US-25 |
| U6 `memory-control` | US-02, US-12, US-13, US-14, US-15, US-26 | US-03, US-28 | US-02 |
| U7 `memory-data` | US-10, US-11, US-16 | US-12, US-13, US-14, US-15, US-17, US-26, US-28 | US-10, US-11, US-12, US-13, US-14, US-15, US-16, US-17, US-26 |
| U8 `eval-control` | US-18, US-19, US-20, US-23, US-24, US-27 | US-03, US-28 | US-03, US-18, US-19, US-20 |
| U9 `eval-data` | US-21, US-22 | US-23, US-24, US-27, US-28 | US-21, US-22, US-23, US-24, US-27, US-28 |

Every story US-01 to US-28 has exactly one primary unit, and is completed in exactly one unit:
its last contributing unit in build order.
