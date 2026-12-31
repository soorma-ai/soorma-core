// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.2 (M2 U6 memory-control): the memory family's grant validity (BR-MC-07 to 09; MEM FR-026; ID
// FR-015 v1.1), against E's store as S2's role. domainActive answers yes exactly for a domain
// registered and active in E: no for an unregistered one, and no in E for a domain registered only
// in E2 (TC-MC-032's package half). memoryFamilyValidity wraps it in-process for U3's
// checkGrantCeiling, unchanged: yes is ok, no is unknown_permission's positions, and a store
// failure no-answer (TC-MC-003, TC-MC-012 step 2). Internal: no attribution record (BR-MC-09).
import { checkGrantCeiling, type FamilyWiring } from '@soorma/registry';
import { UnavailableError, type Queryable } from '@soorma/service-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { domainActive, registerDomain } from '../src/domains.ts';
import { memoryFamilyValidity } from '../src/validity.ts';
import { attributionCount, E, E2, H, openMemoryStore, type MemoryStore } from './support.ts';

let m: MemoryStore;
beforeAll(async () => {
  m = await openMemoryStore();
  await registerDomain(m.deps(), { environment: E, human: H, name: 'tax' });
  await registerDomain(m.deps(), { environment: E2, human: H, name: 'audit' });
});
afterAll(async () => {
  await m?.close();
});

const failing: Queryable = {
  query: () => Promise.reject(new UnavailableError('the env store cannot be reached')),
};
const wiring = (store: Queryable): FamilyWiring =>
  new Map([['memory:approve:', memoryFamilyValidity(store)]]);

describe('domainActive (BR-MC-07; TC-MC-032)', () => {
  it('yes for a domain registered in E; no for an unregistered one, and for E2’s in E', async () => {
    expect(await domainActive(m.app, E, 'tax')).toBe('yes');
    expect(await domainActive(m.app, E, 'nope')).toBe('no');
    expect(await domainActive(m.app, E, 'audit')).toBe('no');
    expect(await domainActive(m.app, E2, 'audit')).toBe('yes');
    expect(await domainActive(m.app, E2, 'tax')).toBe('no');
  });
});

describe('memoryFamilyValidity (BR-MC-08, 09; TC-MC-003, 012)', () => {
  it('answers U3’s FamilyValidity: yes, no, and no-answer on a store failure', async () => {
    const validity = memoryFamilyValidity(m.app);
    expect(await validity.isValid(E, 'tax')).toBe('yes');
    expect(await validity.isValid(E, 'nope')).toBe('no');
    expect(await validity.isValid(E, 'audit')).toBe('no');
    expect(await memoryFamilyValidity(failing).isValid(E, 'tax')).toBe('no-answer');
  });

  it('through U3’s checkGrantCeiling, unchanged: ok, no at the position, no-answer', async () => {
    expect(await checkGrantCeiling(E, ['memory:approve:tax'], wiring(m.app))).toEqual({
      kind: 'ok',
    });
    expect(
      await checkGrantCeiling(E, ['trace:read', 'memory:approve:nope'], wiring(m.app)),
    ).toEqual({ kind: 'no', positions: [1] });
    expect(await checkGrantCeiling(E, ['memory:approve:audit'], wiring(m.app))).toEqual({
      kind: 'no',
      positions: [0],
    });
    expect(await checkGrantCeiling(E, ['memory:approve:tax'], wiring(failing))).toEqual({
      kind: 'no-answer',
    });
  });

  it('writes no attribution record (BR-MC-09)', async () => {
    const before = await attributionCount(m);
    await memoryFamilyValidity(m.app).isValid(E, 'tax');
    await memoryFamilyValidity(m.app).isValid(E, 'nope');
    await domainActive(m.app, E, 'tax');
    expect(await attributionCount(m)).toBe(before);
  });
});
