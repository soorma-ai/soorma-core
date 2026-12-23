// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U3 identity-control: the grant:human ceiling over family members
// (BR-IC-11 to 13; NFR-IC-09; TC-IC-008 unit half; I1). No database; fake
// timers for the one 1-second deadline.
import type { EnvironmentRef } from '@soorma/policy-decision-seam';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkGrantCeiling,
  FAMILY_CHECK_DEADLINE_MS,
  PLANE_NOT_BUILT,
  type FamilyValidity,
  type Validity,
} from '../src/index.ts';

const E: EnvironmentRef = { organization: 'o1', project: 'p1', environment: 'e' };

/** A recording implementation: answers by parameter, after `delayMs`. */
function plane(
  answers: Record<string, Validity | 'throw' | 'never'>,
  delayMs = 0,
): FamilyValidity & { asked: [EnvironmentRef, string][]; maxInFlight: number } {
  let inFlight = 0;
  const impl = {
    asked: [] as [EnvironmentRef, string][],
    maxInFlight: 0,
    async isValid(environment: EnvironmentRef, parameter: string): Promise<Validity> {
      impl.asked.push([environment, parameter]);
      inFlight++;
      impl.maxInFlight = Math.max(impl.maxInFlight, inFlight);
      try {
        const answer = answers[parameter] ?? 'yes';
        if (answer === 'never') return await new Promise<Validity>(() => {});
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
        if (answer === 'throw') throw new Error('plane failed');
        return answer;
      } finally {
        inFlight--;
      }
    },
  };
  return impl;
}

const wire = (memory: FamilyValidity, evaluation: FamilyValidity = memory) =>
  new Map<string, FamilyValidity>([
    ['memory:approve:', memory],
    ['eval:reference:', evaluation],
  ]);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('BR-IC-11, 12: checkGrantCeiling asks the declaring plane, and aggregates', () => {
  it('the deadline is 1 second for the whole grant (NFR-IC-09)', () => {
    expect(FAMILY_CHECK_DEADLINE_MS).toBe(1000);
  });

  it('TC-IC-003 (unit): yes for every member is ok', async () => {
    const m = plane({ tax: 'yes' });
    expect(await checkGrantCeiling(E, ['trace:read', 'memory:approve:tax'], wire(m))).toEqual({
      kind: 'ok',
    });
    expect(m.asked).toEqual([[E, 'tax']]);
  });

  it('TC-IC-008 (unit): no points at every position of the member answered no, in order', async () => {
    const m = plane({ tax: 'no', legal: 'yes' });
    expect(
      await checkGrantCeiling(
        E,
        ['memory:approve:tax', 'memory:approve:legal', 'trace:read', 'memory:approve:tax'],
        wire(m),
      ),
    ).toEqual({ kind: 'no', positions: [0, 3] });
  });

  it('TC-IC-008 (unit): a throw is no answer, never a pass', async () => {
    expect(
      await checkGrantCeiling(E, ['memory:approve:tax'], wire(plane({ tax: 'throw' }))),
    ).toEqual({ kind: 'no-answer' });
  });

  it('TC-IC-008 (unit, NFR-IC-09): an answer after 1.001 s is no answer', async () => {
    const result = checkGrantCeiling(E, ['memory:approve:tax'], wire(plane({ tax: 'yes' }, 1001)));
    await vi.advanceTimersByTimeAsync(1001);
    expect(await result).toEqual({ kind: 'no-answer' });
  });

  it('an answer within 1 s is used', async () => {
    const result = checkGrantCeiling(E, ['memory:approve:tax'], wire(plane({ tax: 'yes' }, 999)));
    await vi.advanceTimersByTimeAsync(999);
    expect(await result).toEqual({ kind: 'ok' });
  });

  it('a plane that never answers is no answer at the deadline', async () => {
    const result = checkGrantCeiling(E, ['memory:approve:tax'], wire(plane({ tax: 'never' })));
    await vi.advanceTimersByTimeAsync(1000);
    expect(await result).toEqual({ kind: 'no-answer' });
  });

  it('TC-IC-008 (unit): no and no answer together is no', async () => {
    const m = plane({ tax: 'throw', legal: 'no' });
    expect(
      await checkGrantCeiling(E, ['memory:approve:tax', 'eval:reference:legal'], wire(m)),
    ).toEqual({ kind: 'no', positions: [1] });
  });

  it('a request with no family member asks nothing', async () => {
    const m = plane({});
    expect(await checkGrantCeiling(E, ['trace:read', 'grant:human'], wire(m))).toEqual({
      kind: 'ok',
    });
    expect(m.asked).toEqual([]);
  });

  it('asks once per distinct (family, parameter), the right plane for each family', async () => {
    const memory = plane({});
    const evaluation = plane({});
    await checkGrantCeiling(
      E,
      ['memory:approve:tax', 'memory:approve:tax', 'eval:reference:tax', 'memory:approve:legal'],
      wire(memory, evaluation),
    );
    expect(memory.asked).toEqual([
      [E, 'tax'],
      [E, 'legal'],
    ]);
    expect(evaluation.asked).toEqual([[E, 'tax']]);
  });

  it('asks one question at a time (NFR-IC-09), 32 distinct members at most per grant', async () => {
    const m = plane({}, 10);
    const members = Array.from({ length: 32 }, (_, i) => `memory:approve:d${i}`);
    const result = checkGrantCeiling(E, members, wire(m), { deadlineMs: 60_000 });
    await vi.advanceTimersByTimeAsync(32 * 10);
    expect(await result).toEqual({ kind: 'ok' });
    expect(m.asked).toHaveLength(32);
    expect(m.maxInFlight).toBe(1);
  });

  it('I1: every question names E, and only E', async () => {
    const m = plane({});
    await checkGrantCeiling(E, ['memory:approve:a', 'eval:reference:b'], wire(m));
    for (const [environment] of m.asked) expect(environment).toEqual(E);
  });

  it('a family with no wiring is no answer, never a pass', async () => {
    expect(
      await checkGrantCeiling(E, ['eval:reference:tax'], new Map([['memory:approve:', plane({})]])),
    ).toEqual({ kind: 'no-answer' });
  });
});

describe('BR-IC-13: the plane-not-built implementation', () => {
  it('answers no answer, so a family grant is unavailable until U6 and U8', async () => {
    expect(await PLANE_NOT_BUILT.isValid(E, 'tax')).toBe('no-answer');
    expect(await checkGrantCeiling(E, ['memory:approve:tax'], wire(PLANE_NOT_BUILT))).toEqual({
      kind: 'no-answer',
    });
  });
});
