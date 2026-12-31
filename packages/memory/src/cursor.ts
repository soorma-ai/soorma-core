// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The lists' cursor (BR-MC-14; NFR-MC-09), in U5's form (`packages/trace/src/read.ts`): base64url
// of the keyset position and a SHA-256 digest of (E, the reader ['human', principal], the
// selection, the position), canonicalized. Sent back with another selection, by another reader,
// altered, or in any form but the one written, it is a CursorError, which S2 answers as
// malformed_request at /cursor. It is checked before the list's transaction.
import { createHash } from 'node:crypto';
import { canonicalize } from '@soorma/jcs';
import type { Environment } from './model.ts';

/** A cursor this list did not write for this reader and selection. */
export class CursorError extends Error {
  constructor() {
    super('the cursor is not one this list wrote for this reader and selection');
    this.name = 'CursorError';
  }
}

/** What a cursor is bound to: E, the reading human, and the list and its selection. */
export interface CursorBinding {
  readonly environment: Environment;
  readonly principal: string;
  /** The list and its selection, in one normalized form. */
  readonly selection: readonly string[];
}

function digest(binding: CursorBinding, position: readonly string[]): string {
  const e = binding.environment;
  const input = [
    e.organization,
    e.project,
    e.environment,
    ['human', binding.principal],
    [...binding.selection],
    [...position],
  ];
  return createHash('sha256').update(canonicalize(input).bytes).digest('base64url');
}

/** The cursor for the position after which the next page starts. */
export function cursorFor(binding: CursorBinding, position: readonly string[]): string {
  const payload = [...position, digest(binding, position)];
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/**
 * The position a cursor names, or CursorError: only the exact text `cursorFor` writes for this
 * binding is accepted. `size` is the position's length; `valid` checks each member's form.
 */
export function positionFrom(
  binding: CursorBinding,
  cursor: string,
  size: number,
  valid: (position: readonly string[]) => boolean,
): string[] {
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new CursorError();
  }
  if (
    !Array.isArray(payload) ||
    payload.length !== size + 1 ||
    !payload.every((member): member is string => typeof member === 'string')
  )
    throw new CursorError();
  const position: string[] = payload.slice(0, size);
  if (!valid(position) || cursorFor(binding, position) !== cursor) throw new CursorError();
  return position;
}
