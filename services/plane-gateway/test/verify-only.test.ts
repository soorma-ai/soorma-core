// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5 verifies and never seals (TD-ID-Q2 A; shared-infrastructure.md §1),
// proven on S5's own code (CG-TD-D1 A): no source of S5's imports
// @soorma/envelope (TC-AE-039 says so for every service), calls `seal(` or
// `createSealer`, or reads the admitted seal. S5 reaches the seal ring only
// through P3's admit, which verifies a forwarded seal at step 7; the seal P3
// computes at step 10 is discarded by S5 and carried with TD-ID-Q2 D.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '../src');
const FIXTURE = join(import.meta.dirname, 'fixtures/sealing-source.txt');

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sources(path) : path.endsWith('.ts') ? [path] : [];
  });
}

/** Comments removed, so a comment naming the rule is not a use. */
const code = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

const RULES: readonly [string, RegExp][] = [
  [
    'imports @soorma/envelope',
    /from\s+['"]@soorma\/envelope(\/[^'"]*)?['"]|import\(\s*['"]@soorma\/envelope/,
  ],
  ['calls seal(', /\bseal\s*\(/],
  ['names createSealer', /\bcreateSealer\b/],
  ['reads the admitted seal', /\.seal\b|\[\s*['"]seal['"]\s*\]/],
];

export function violations(text: string): string[] {
  const body = code(text);
  return RULES.filter(([, re]) => re.test(body)).map(([rule]) => rule);
}

describe('TD-ID-Q2 A (CG-TD-D1 A): S5 verifies and never seals', () => {
  it('the check finds each kind of sealing in a source that seals (the control)', () => {
    expect(violations(readFileSync(FIXTURE, 'utf8'))).toEqual([
      'imports @soorma/envelope',
      'calls seal(',
      'names createSealer',
      'reads the admitted seal',
    ]);
  });

  it('S5 has sources to check', () => {
    expect(sources(SRC).length).toBeGreaterThan(5);
  });

  it.each(sources(SRC).map((p) => [p.slice(SRC.length + 1), p]))(
    '%s: no sealing',
    (_name, path) => {
      expect(violations(readFileSync(path, 'utf8'))).toEqual([]);
    },
  );
});
