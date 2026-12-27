// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.4: the reaches answer (BR-TC-25, 26; I5): reachesSpan by P11's containment of {trace:read}
// in the effective set the caller computed, never widening it (TC-TC-006, 011); spanExists keyed on
// E, against E's store as S2's role, soorma_env_app (TC-TC-027).
import { withTransaction } from '@soorma/env-store';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPolicyDecision, inMemoryGrantSource } from '../../policy-decision/src/index.ts';
import { reachesSpan, spanExists } from '../src/reach.ts';
import { seedItem } from './control-support.ts';
import { E, E2, openTraceStore, type TraceStore } from './store.ts';

let s: TraceStore;
const T = '7e7e7e7e7e7e7e7e7e7e7e7e7e7e7ea1';
const RECORDED = '00000000000000c1';
const ONLY_IN_E2 = '00000000000000c2';
beforeAll(async () => {
  s = await openTraceStore();
  await seedItem(s, E, T, RECORDED);
  await seedItem(s, E2, T, ONLY_IN_E2);
});
afterAll(async () => {
  await s?.close();
});

const P11 = createPolicyDecision({ environment: E, grants: inMemoryGrantSource([]) });
const span = { traceId: T, spanId: RECORDED };

describe('TC-TC-006: the reaches answer is yes for a citer whose read reaches the span (BR-TC-25)', () => {
  it('an effective set holding trace:read: yes', () => {
    expect(reachesSpan(E, span, new Set(['trace:read', 'memory:read']), P11)).toBe(true);
  });
});

describe('TC-TC-011: no for a citer without a reaching read; nothing widened (BR-TC-25; I5)', () => {
  it('without trace:read: no, whether or not the span exists; the empty set: no', async () => {
    expect(reachesSpan(E, span, new Set(['memory:read']), P11)).toBe(false);
    expect(reachesSpan(E, { traceId: T, spanId: 'ffffffffffffffff' }, new Set(), P11)).toBe(false);
    expect(await withTransaction(s.db.store, (tx) => spanExists(tx, E, span))).toBe(true);
  });

  it('asks containment of exactly {trace:read} in the set given, and leaves the set as it was', () => {
    const asked: [string[], string[]][] = [];
    const policy = {
      contains(effective: ReadonlySet<string>, required: ReadonlySet<string>): boolean {
        asked.push([[...effective], [...required]]);
        return P11.contains(effective, required);
      },
    };
    const effective = new Set(['memory:read']);
    expect(reachesSpan(E, span, effective, policy)).toBe(false);
    expect(asked).toEqual([[['memory:read'], ['trace:read']]]);
    expect([...effective]).toEqual(['memory:read']);
  });
});

describe('TC-TC-027: a span not recorded in E does not exist for a citation (BR-TC-26; I1)', () => {
  it('recorded in E: true; unrecorded: false; recorded only in E2: false in E', async () => {
    const exists = (env: typeof E, spanId: string) =>
      withTransaction(s.db.store, (tx) => spanExists(tx, env, { traceId: T, spanId }));
    expect(await exists(E, RECORDED)).toBe(true);
    expect(await exists(E, 'ffffffffffffffff')).toBe(false);
    expect(await exists(E, ONLY_IN_E2)).toBe(false);
    expect(await exists(E2, ONLY_IN_E2)).toBe(true);
  });
});
