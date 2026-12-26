// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.2: sampling at ingest (BR-TD-14; L1 row 6): U2's frozen vectors, R >= T over 56-bit integers.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { keepTrace } from '../src/sampling.ts';
import { FIXTURES } from './support.ts';

interface Vector {
  id: string;
  traceId: string;
  th: string;
  decision: 'keep' | 'drop';
  case: string;
}
const { vectors } = JSON.parse(
  readFileSync(join(FIXTURES, 'sampling', 'vectors.json'), 'utf8'),
) as { vectors: Vector[] };

describe('sampling over U2’s vectors (BR-TD-14; SC §Sampling)', () => {
  it('the vectors hold both decisions', () => {
    expect(new Set(vectors.map((v) => v.decision))).toEqual(new Set(['keep', 'drop']));
  });

  it.each(vectors.map((v) => [v.id, v] as const))('%s', (_id, v) => {
    expect(keepTrace(v.traceId, v.th)).toBe(v.decision === 'keep');
  });

  it('a threshold outside SamplingThreshold fails closed, never keeps or drops by a guess', () => {
    for (const th of ['', 'F', '0x1', '000000000000000', 'g']) {
      expect(() => keepTrace('4bf92f3577b34da6a3ce929d0e0e4736', th), th).toThrow();
    }
  });
});
