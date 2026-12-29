// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.6 (CG-TC-A3 A): S2's start-up self-check, S5's (D-ID-TD-22). S2's human
// read returns recorded numbers as stored (each a JSON.rawJSON of its text,
// through readItems), so S2 refuses to start on a runtime that cannot write
// them: no fallback. The check runs first in start(), before any configuration.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ConfigurationError } from '@soorma/config';
import { describe, expect, it } from 'vitest';
import { checkRawJson } from '../src/raw-json-check.ts';

describe('CG-TC-A3 A: S2 refuses to start without JSON.rawJSON', () => {
  it('a runtime without it is a ConfigurationError; this runtime passes', () => {
    expect(() => checkRawJson()).not.toThrow();
    const json = JSON as unknown as Record<string, unknown>;
    const saved = json.rawJSON;
    try {
      delete json.rawJSON;
      expect(() => checkRawJson()).toThrow(ConfigurationError);
    } finally {
      json.rawJSON = saved;
    }
    expect(() => checkRawJson()).not.toThrow();
  });

  it('start() runs the check before reading any configuration', () => {
    const main = readFileSync(join(import.meta.dirname, '../src/main.ts'), 'utf8');
    const body = main.slice(main.indexOf('export async function start('));
    expect(body.indexOf('checkRawJson();')).toBeGreaterThan(-1);
    expect(body.indexOf('checkRawJson();')).toBeLessThan(body.indexOf('loadControlGateway('));
  });
});
