// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control: the permission vocabulary P4 accepts (BR-IC-01 to
// 05; TC-IC-009, TC-IC-015 unit halves). No database.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isHumanOnly } from '@soorma/authority';
import { describe, expect, it } from 'vitest';
import {
  accept,
  ACCEPTED_PERMISSIONS,
  DOMAIN_NAME,
  PERMISSION_FAMILIES,
  unacceptedPositions,
} from '../src/index.ts';

const M1 = [
  'agent:register',
  'credential:revoke',
  'agent:retire',
  'grant:human',
  'event:publish',
  'event:subscribe',
  'attribution:read',
  'human:manage',
  'agent:delegate',
];
const M2 = [
  'trace:read',
  'trace:configure',
  'memory:write',
  'memory:read',
  'memory:propose',
  'memory:domain-manage',
  'eval:domain-manage',
  'eval:define',
  'eval:run',
  'eval:score',
  'eval:compare',
  'eval:read',
  'eval:reference-read',
];

describe('BR-IC-01: the accepted flat set is M1’s nine and M2’s thirteen', () => {
  it('accepts each of the 22 as flat, and only those', () => {
    expect([...ACCEPTED_PERMISSIONS].sort()).toEqual([...M1, ...M2].sort());
    for (const p of [...M1, ...M2]) expect(accept(p), p).toEqual({ kind: 'flat' });
  });

  it('TC-IC-009 (unit half): memory:inspect and a tenant-defined identifier are unknown', () => {
    for (const p of ['memory:inspect', 'tenant:custom', 'Agent:register', 'trace:Read'])
      expect(accept(p), p).toEqual({ kind: 'unknown' });
  });
});

describe('BR-IC-02, 03: two plane-declared families, a member by prefix and DomainName', () => {
  it('declares memory:approve: (Memory) and eval:reference: (Eval), and nothing else', () => {
    expect(PERMISSION_FAMILIES).toEqual([
      { prefix: 'memory:approve:', plane: 'memory' },
      { prefix: 'eval:reference:', plane: 'eval' },
    ]);
    expect(Object.isFrozen(PERMISSION_FAMILIES)).toBe(true);
  });

  it('accepts a well-formed member as its family and parameter', () => {
    expect(accept('memory:approve:tax')).toEqual({
      kind: 'family',
      family: 'memory:approve:',
      parameter: 'tax',
    });
    expect(accept(`eval:reference:${'a'.repeat(64)}`)).toEqual({
      kind: 'family',
      family: 'eval:reference:',
      parameter: 'a'.repeat(64),
    });
    expect(accept('eval:reference:legal.v2_x-y')).toMatchObject({ parameter: 'legal.v2_x-y' });
  });

  it('TC-IC-015 (unit half): a malformed member, or the prefix alone, is unknown (IC-Q7 A)', () => {
    for (const p of [
      'memory:approve:Tax',
      'memory:approve:',
      'eval:reference:1x',
      'memory:approve',
      `memory:approve:${'a'.repeat(65)}`,
      'memory:approve:tax:x',
    ])
      expect(accept(p), p).toEqual({ kind: 'unknown' });
  });

  it('unknown_permission positions count only unknown identifiers, a member not among them', () => {
    expect(
      unacceptedPositions(['memory:approve:tax', 'x:y', 'trace:read', 'memory:approve:Tax']),
    ).toEqual([1, 3]);
  });
});

describe('DOMAIN_NAME is the contract’s DomainName (BR-IC-02; U1 BR-WC2-27)', () => {
  it('has the same pattern and bounds as components.openapi.yaml', () => {
    const text = readFileSync(
      join(import.meta.dirname, '../../../contract/conventions/components.openapi.yaml'),
      'utf8',
    );
    const block = /\n {4}DomainName:\n((?: {6}.*\n| {8}.*\n)+)/.exec(text)![1]!;
    expect(/pattern: '(.*)'/.exec(block)![1]).toBe(DOMAIN_NAME.pattern.source);
    expect(Number(/minLength: (\d+)/.exec(block)![1])).toBe(DOMAIN_NAME.minLength);
    expect(Number(/maxLength: (\d+)/.exec(block)![1])).toBe(DOMAIN_NAME.maxLength);
  });
});

describe('BR-IC-04: every family prefix is human-only, by P3’s one definition', () => {
  it('answers isHumanOnly for each family’s members', () => {
    for (const { prefix } of PERMISSION_FAMILIES) expect(isHumanOnly(`${prefix}tax`)).toBe(true);
  });
});
