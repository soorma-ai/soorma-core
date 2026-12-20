# End-to-End Test Instructions

The e2e proofs (the M1 journey, then credential and event edge cases, and the backup and restore
round trip) run against a fresh local stack (README, *Run the end-to-end proofs*).

## Run

```sh
pnpm stack:init                               # once per clone
pnpm run build                                # the e2e tests import the built workspace
pnpm stack:down -v && pnpm stack:up           # fresh volumes, every time
pnpm test:e2e                                 # add --reporter=verbose for each test's duration
pnpm stack:down -v
```

## Expected

3 test files passed, 1 skipped; 27 tests passed, 1 skipped.

## Known timing margin

TC-AR-059 ("back up e, empty its store, restore, and the registrations survive",
`e2e/agent-registration.test.ts` L382) has a 30 s budget and takes 28.3 s to 29.6 s locally on
either the old or the new images; it timed out locally twice in this initiative and once in M2's
RV25 gate, and passes in CI in about 15 s (14751 ms in run 50591351987). A local timeout of this
test alone is the margin, not a regression (six alternating rounds, code summary, group C);
requirements.md, *Follow-ups* 8, gives it to its owning unit.
