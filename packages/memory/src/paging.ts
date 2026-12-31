// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The lists' page bound (NFR-MC-09; U4's page rule, NFR-TD-10): at most `limit` items (1 to 512,
// absent 512) and at most 4 MiB of items as serialized, always at least one. A list reads
// `limit + 1` rows, so it knows whether another page follows without a second statement.
import { cursorFor, type CursorBinding } from './cursor.ts';
import type { Page } from './model.ts';

/** Items per page, and the default `limit`. */
export const PAGE_ITEMS = 512;
/** Bytes of items per page, as serialized. */
export const PAGE_BYTES = 4 * 1024 * 1024;

/** The limit a list applies: 1 to 512, absent 512; anything else is a caller defect (S2 checks first). */
export function limitOf(limit: number | undefined): number {
  if (limit === undefined) return PAGE_ITEMS;
  if (!Number.isInteger(limit) || limit < 1 || limit > PAGE_ITEMS)
    throw new RangeError('a list limit is an integer from 1 to 512');
  return limit;
}

/**
 * A page of `rows` (read with `limit + 1`): each mapped, within the item and byte bounds, always
 * at least one; a cursor after the last item taken when any row is left.
 */
export function pageOf<R, T>(
  rows: readonly R[],
  limit: number,
  map: (row: R) => T,
  positionOf: (row: R) => readonly string[],
  binding: CursorBinding,
): Page<T> {
  const items: T[] = [];
  let bytes = 0;
  let taken = 0;
  for (const row of rows) {
    if (taken === limit) break;
    const item = map(row);
    const size = Buffer.byteLength(JSON.stringify(item), 'utf8');
    if (taken > 0 && bytes + size > PAGE_BYTES) break;
    items.push(item);
    bytes += size;
    taken += 1;
  }
  const last = rows[taken - 1];
  return taken < rows.length && last !== undefined
    ? { items, nextCursor: cursorFor(binding, positionOf(last)) }
    : { items };
}
