// SPDX-License-Identifier: Apache-2.0
// The one reason table (M2 U4 trace-data; BR-TD-06; CG-TD-A4 A): U2's contract
// check and ingest share it. It lives in contract/span/reasons.ts, compiled
// into dist and exported as @soorma/contract/span-contract; the check imports
// and re-exports it, so the fixtures and the wire cannot hold two tables.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as check from '../scripts/checks/span-contract.ts';
import { contractRoot } from '../scripts/checks/model.ts';

type Json = Record<string, any>;

const pkg = JSON.parse(readFileSync(join(contractRoot, 'package.json'), 'utf8')) as Json;

describe('BR-TD-06: one reason table, shared by the contract check and ingest', () => {
  it('the package exports @soorma/contract/span-contract, from source in tests and dist when built', () => {
    expect(pkg.exports['./span-contract']).toEqual({
      source: './span/reasons.ts',
      types: './dist/span/reasons.d.ts',
      default: './dist/span/reasons.js',
    });
    expect(existsSync(join(contractRoot, 'span/reasons.ts'))).toBe(true);
  });

  it('the check uses the very table, reasons and mapping the export provides (identity, not equality)', async () => {
    const shared = await import('@soorma/contract/span-contract');
    expect(check.REASON_TABLE).toBe(shared.REASON_TABLE);
    expect(check.REASONS).toBe(shared.REASONS);
    expect(check.reasonOf).toBe(shared.reasonOf);
  });

  it('maps each fixture reason to its wire value in snake case (BR-TD-07)', async () => {
    const { REASONS, wireReason } = await import('@soorma/contract/span-contract');
    expect(REASONS.map((r) => wireReason(r))).toEqual([
      'missing_member',
      'identifier_malformed',
      'identifier_zero',
      'reserved_attribute',
      'reserved_event_name',
      'required_attribute_missing',
      'attribute_key_repeated',
      'continuation_member',
      'member_over_bound',
      'type',
    ]);
  });

  it('publishes span contract v1 files for ingest to read: the schema, bounds and structure list', () => {
    expect(pkg.exports['./span-contract/v1/*.json']).toBe('./span-contract/v1/*.json');
    expect(pkg.files).toContain('span-contract/v1/*.json');
    for (const f of ['span-item.schema.json', 'bounds.json', 'structure.json'])
      expect(existsSync(join(contractRoot, 'span-contract/v1', f)), f).toBe(true);
  });
});
