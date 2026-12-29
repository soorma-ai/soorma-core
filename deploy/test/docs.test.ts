// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The operations notes (U4 Infrastructure Design §10; TC-EHA-081): S1's
// signing-key rotation keeps "wait at least 5 minutes" at its step 2, with the
// reason, so the note cannot drift silently from S2's 5-minute verify-key
// refresh (NFR-EHA-08). S2's README keeps its operations sections, U5's backup
// and restore section (TC-AR-055), and M2 U5's trace notes, whose values are
// checked against S2's code (U5 Infrastructure Design §11).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  PERMIT_WAIT_MS,
  REQUEST_PERMITS,
  RETRY_AFTER_SECONDS,
  SETTINGS_WRITE_DEADLINE_MS,
  TRACE_READ_PERMITS,
} from '../../services/control-gateway/src/settings.ts';

const root = resolve(import.meta.dirname, '../..');
const read = (path: string): string => readFileSync(join(root, path), 'utf8');

/** The text of a `###` section, up to the next heading of level 2 or 3. */
function section(markdown: string, heading: string): string | undefined {
  const lines = markdown.split('\n');
  const start = lines.findIndex((l) => l.trim() === `### ${heading}`);
  if (start < 0) return undefined;
  const end = lines.findIndex((l, i) => i > start && /^#{2,3} /.test(l));
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
}

/** A numbered list's items, each joined into one line. */
function steps(text: string): string[] {
  return text
    .split(/\n(?=\d+\. )/)
    .filter((s) => /^\d+\. /.test(s.trimStart()))
    .map((s) => s.replace(/\s+/g, ' ').trim());
}

describe("TC-EHA-081: S1's README says wait at least 5 minutes in its rotation steps", () => {
  const readme = read('services/org-gateway/README.md');

  it('has the Operations section, with the rotation and internal-caller notes', () => {
    expect(readme).toMatch(/^## Operations$/m);
    expect(section(readme, 'Rotating the signing key')).toBeDefined();
    expect(section(readme, 'Internal callers')).toBeDefined();
  });

  it('says "wait at least 5 minutes" at step 2, and why', () => {
    const rotation = section(readme, 'Rotating the signing key') ?? '';
    const [, second] = steps(rotation.slice(rotation.search(/^1\. /m)));
    expect(second).toMatch(/^2\. /);
    expect(second?.toLowerCase()).toContain('wait at least 5 minutes');
    expect(rotation).toMatch(
      /\*\*Why at least 5 minutes:\*\*[^]*refreshes S1's verify keys every 5 minutes/,
    );
  });
});

describe("S2's README keeps its operations notes", () => {
  const readme = read('services/control-gateway/README.md');

  it('has its Operations sections', () => {
    expect(readme).toMatch(/^## Operations$/m);
    for (const heading of [
      "Rotating E's minting key",
      "Rotating E's caller key",
      'When the organization level is down',
      'Trace settings and human reads',
    ])
      expect(section(readme, heading), heading).toBeDefined();
  });

  it("M2 U5: the trace notes state S2's limits as its code holds them (Infrastructure Design §11)", () => {
    const flat = (section(readme, 'Trace settings and human reads') ?? '').replace(/\s+/g, ' ');
    const human = `${TRACE_READ_PERMITS} human trace read${TRACE_READ_PERMITS === 1 ? '' : 's'}`;
    expect(flat).toContain(`${human} in flight`);
    expect(flat).toContain(`inside the ${REQUEST_PERMITS} requests`);
    expect(flat).toContain(`a ${PERMIT_WAIT_MS / 1000} s wait`);
    expect(flat).toContain(`the settings write's ${SETTINGS_WRITE_DEADLINE_MS / 1000} s deadline`);
    expect(flat).toContain(`\`Retry-After: ${RETRY_AFTER_SECONDS}\``);
    expect(flat).toContain('never scheduled, back-dated or cancelled');
    expect(flat).toContain('`0009`');
  });

  it("lists each of S2's operations in its table", () => {
    for (const operation of [
      'registerHuman',
      'setTraceSettings',
      'readTraceSettings',
      'readTraces',
    ])
      expect(readme, operation).toMatch(new RegExp(`^\\| \`${operation}\` +\\|`, 'm'));
    expect(readme).toContain('The ten operations, in the check order');
  });
});

describe("TC-AR-055: S2's README documents backup and restore (U5 NFR-AR-09)", () => {
  const readme = read('services/control-gateway/README.md');
  const text = section(readme, "Backing up and restoring the environment's store") ?? '';

  it('has the section, with both commands', () => {
    expect(text.length).toBeGreaterThan(0);
    expect(text).toContain('pnpm stack:backup e');
    expect(text).toContain('pnpm stack:restore e <file>');
  });

  it('says the dump contains human identifiers, where it goes, its mode, and never the repository', () => {
    const flat = text.replace(/\s+/g, ' ');
    expect(flat).toContain('A dump contains human identifiers');
    expect(flat).toContain('deploy/local/.backups/');
    expect(flat).toContain('git-ignored');
    expect(flat).toContain('mode `0600`');
    expect(flat).toContain('It never goes into the repository');
  });

  it('names how the password arrives, and the archive check', () => {
    const flat = text.replace(/\s+/g, ' ');
    expect(flat).toContain('PGPASSFILE');
    expect(flat).toContain('verify-full');
    expect(flat).toContain('`PGDMP`');
    expect(flat).toContain('pg_restore --file=/dev/null');
  });
});
