// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U4 (Infrastructure Design §12; D-ID-TD-15), as S4's TC-ET-087: S5's
// README keeps its Operations notes. The limits it names equal the constants
// and the span contract's body bound, so the notes cannot drift silently; both
// rotations say "in step" with S4's and "both" (the seal ring's three steps,
// the third waiting at least the lineage's maximum age); the store, S1, one
// S5 and the upgrade say what they must. S4's README names S5 in its seal
// rotation (CG-TD-E9 A), its own assertions unchanged.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AGENT_CREDENTIAL_LIFETIME_MS,
  LINEAGE_MAX_AGE_MS,
} from '../../packages/credentials/src/lifetimes.ts';
import * as settings from '../../services/plane-gateway/src/settings.ts';

const root = resolve(import.meta.dirname, '../..');
const read = (path: string): string => readFileSync(join(root, path), 'utf8');
const readme = read('services/plane-gateway/README.md');
const bounds = JSON.parse(read('contract/span-contract/v1/bounds.json')) as { bodyBound: number };

/** The text of a `###` section, up to the next heading of level 2 or 3. */
function section(text: string, heading: string): string {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trim() === `### ${heading}`);
  expect(start, heading).toBeGreaterThanOrEqual(0);
  const end = lines.findIndex((l, i) => i > start && /^#{2,3} /.test(l));
  return lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join('\n')
    .replace(/\s+/g, ' ');
}
const s5 = (heading: string): string => section(readme, heading);

describe('D-ID-TD-15: S5’s README Operations match the code', () => {
  it('has the Operations section and each of its notes', () => {
    expect(readme).toMatch(/^## Operations$/m);
    for (const heading of [
      'The limits',
      'When the store is down',
      'When the organization level is down',
      'One S5 per environment',
      "Rotating E's agent verify key",
      "Rotating E's seal key",
      'Upgrading a local stack to U4',
    ])
      expect(s5(heading).length, heading).toBeGreaterThan(0);
  });

  it('the limits name the constants and the span contract’s body bound', () => {
    const text = s5('The limits');
    expect(settings.PERMIT_WAIT_MS).toBe(1000);
    expect(settings.BUDGET_WAIT_MS).toBe(1000);
    expect(settings.READ_WAIT_MS).toBe(1000);
    expect(text).toContain(`at most ${settings.REQUEST_PERMITS} requests in flight`);
    expect(text).toContain('each wait at most 1 second');
    expect(settings.BYTE_BUDGET).toBe(bounds.bodyBound);
    expect(text).toContain(`${bounds.bodyBound.toLocaleString('en-US')} bytes`);
    expect(text).toContain('`bounds.json`');
    expect(text).toContain(`at most ${settings.READ_PERMITS} reads at a time`);
    expect(text).toContain(`a ${settings.INGEST_DEADLINE_MS / 1000}-second deadline`);
    expect(text).toContain(`\`Retry-After: ${settings.RETRY_AFTER_SECONDS}\``);
  });

  it('the store, S1, and one S5 say what they must', () => {
    const store = s5('When the store is down');
    expect(store).toContain('`503`');
    expect(store).toContain(`\`Retry-After: ${settings.RETRY_AFTER_SECONDS}\``);
    expect(store).toContain('nothing is recorded');
    expect(s5('When the organization level is down')).toContain('no dependency on S1');
    expect(s5('One S5 per environment')).toContain('exactly one S5 per environment');
    expect(s5('One S5 per environment')).toContain('per instance');
  });

  it('the verify-key rotation is in step with S4’s, in both parts', () => {
    const text = s5("Rotating E's agent verify key");
    expect(text).toContain('In step with S4');
    expect(text).toContain('`eventIngest.keys.agentVerify`');
    expect(text).toContain('`planeGateway.keys.agentVerify`');
    expect(text).toContain('both');
    expect(text).toContain(`wait at least ${AGENT_CREDENTIAL_LIFETIME_MS / 60_000} minutes`);
  });

  it('the seal rotation: three steps, S4 and S5 restarted together at each', () => {
    const text = s5("Rotating E's seal key");
    expect(text).toContain('restarting S4 and S5 together');
    const steps = text.split(/ (?=\d\. )/).filter((s) => /^\d\. /.test(s));
    expect(steps).toHaveLength(3);
    expect(steps[0]).toContain('`sealKeys.keys`');
    expect(steps[1]).toContain('`sealKeys.current`');
    expect(steps[2]).toContain(
      `Wait at least ${LINEAGE_MAX_AGE_MS / 3_600_000} hours after step 2`,
    );
    for (const step of steps) expect(step).toContain('restart both');
    expect(text).toContain('S5 only verifies');
  });

  it('the upgrade note names the role, the migration and the commands', () => {
    const text = s5('Upgrading a local stack to U4');
    expect(text).toContain('`soorma_env_plane`');
    expect(text).toContain('`0007`');
    expect(text).toContain('`pnpm stack:down -v`, `pnpm stack:init`, `pnpm stack:up`');
    expect(text).toContain('CI always starts fresh');
  });
});

describe('CG-TD-E9 A: S4’s seal rotation names S5', () => {
  it('E’s S5 holds the ring too and restarts with S4 at each step', () => {
    const text = section(read('services/event-ingest/README.md'), "Rotating E's seal key");
    expect(text).toContain("E's S5 holds the seal ring too");
    expect(text).toContain('restart it with S4 at each step');
  });
});
