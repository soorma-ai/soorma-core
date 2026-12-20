# Unit Test Execution

The unit and integration suites are run by `pnpm test` (vitest 5.1.2), against the throwaway test
database (README, *Run the tests*).

## Run

```sh
pnpm db:test                  # starts the test database and prints TEST_DATABASE_URL and TEST_DATABASE_CONTAINER
export TEST_DATABASE_URL=…    # from its output
export TEST_DATABASE_CONTAINER=soorma-db-test
pnpm test
pnpm db:test:stop
```

In this initiative the two values were captured into environment variables in one shell command
and never printed, since the URL carries the database's superuser password (CGP-Q3 A).

## Expected

- 140 test files passed, 9 skipped; 1862 tests passed, 32 skipped (every gate in this initiative,
  and the fresh-clone walk)
- The skipped suites need a running stack or a performance flag (README, *Run the tests*)

## Static checks run beside the tests

`pnpm run check:deps`, `check:workflows`, `lint`, `format:check`, `check:code`, `check:secrets`,
`check:breached`, `check:generated`, `check:contract`, and `pnpm audit --audit-level moderate`
(README, *Checks and measurements*).

## If tests fail

Record the failed run and its cause (build-and-test.md, *Recording Runs*); a passing rerun does
not replace it. No test was changed by this initiative (NFR-01).
