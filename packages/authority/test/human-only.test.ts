// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control: the human-only class, one definition (BR-IC-04;
// PF §8b; TC-IC-007 unit half). Flat members literally; any identifier with a
// family prefix, well formed or not.
import { describe, expect, it } from 'vitest';
import { HUMAN_ONLY_PERMISSIONS, HUMAN_ONLY_PREFIXES, isHumanOnly } from '../src/index.ts';

const FLAT = [
  'grant:human',
  'human:manage',
  'agent:delegate',
  'trace:configure',
  'memory:domain-manage',
  'eval:domain-manage',
  'eval:define',
  'memory:inspect',
];

describe('BR-IC-04: isHumanOnly', () => {
  it('holds M1’s three and M2’s five flat identifiers, and the two family prefixes, frozen', () => {
    expect([...HUMAN_ONLY_PERMISSIONS].sort()).toEqual([...FLAT].sort());
    expect(HUMAN_ONLY_PREFIXES).toEqual(['memory:approve:', 'eval:reference:']);
    expect(Object.isFrozen(HUMAN_ONLY_PERMISSIONS)).toBe(true);
    expect(Object.isFrozen(HUMAN_ONLY_PREFIXES)).toBe(true);
  });

  it.each([
    ...FLAT.map((p) => [p, true] as const),
    ['memory:approve:tax', true],
    ['memory:approve:Tax', true],
    ['memory:approve:', true],
    ['eval:reference:legal', true],
    ['eval:reference:1x', true],
    ['memory:approve', false],
    ['memory:read', false],
    ['trace:read', false],
    ['event:publish', false],
    ['Grant:human', false],
  ] as const)('%s → %s', (identifier, expected) => {
    expect(isHumanOnly(identifier)).toBe(expected);
  });
});
