// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Span contract v1's bounds, read from @soorma/contract's bounds.json, never a
// constant (BR-TD-02, 05, 09): the item bound (512), the body bound
// (16,777,216 bytes) and the content budget Bc (98,304 bytes).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

export interface Bounds {
  readonly spanContractVersion: number;
  /** Items per submission (SC §Bounds). */
  readonly itemBound: number;
  /** The body bound, in bytes. */
  readonly bodyBound: number;
  /** Bc: each content key's value, in RFC 8785 bytes (DO-9). */
  readonly contentBudget: number;
}

function read(): Bounds {
  const require = createRequire(import.meta.url);
  const path = require.resolve('@soorma/contract/span-contract/v1/bounds.json');
  const file = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
  const number = (key: string): number => {
    const v = file[key];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 1) {
      throw new Error(`bounds.json has no positive integer ${key}`);
    }
    return v;
  };
  return Object.freeze({
    spanContractVersion: number('spanContractVersion'),
    itemBound: number('itemBound'),
    bodyBound: number('bodyBound'),
    contentBudget: number('contentBudget'),
  });
}

/** Span contract v1's bounds, read once. */
export const BOUNDS: Bounds = read();
