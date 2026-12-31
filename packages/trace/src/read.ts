// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The read (BR-TD-25 to 29; NFR-TD-10), one path for two readers (M2 U5 F-1;
// BR-TC-15, 16): the agent, called by S5 after admission and authority
// (BR-TD-23, 24), and the human, called by S2 after its HC path and trace:read
// (BR-TC-14). One transaction: the page's keys first (the keyset position, the
// identifiers, each item's stored size), then only the page's items, then one
// attribution record (operation readTraces: the agent with chain and origin,
// BR-TD-29; or the human with the environment credential and no envelope,
// BR-TC-15). A failure rolls back whole: no items, no record (C-1).
//
// - Order and page: (recorded at, trace, span); at most `limit` items (1 to
//   512, default 512) and at most 4 MiB of items as serialized, and always at
//   least one: an item above 4 MiB is a page of its own.
// - The cursor: base64url of the keyset position and a SHA-256 digest of (E,
//   the reader: the caller's logical agent, or ['human', principal], which
//   never equals an agent's (BR-TC-16), the normalized selection, the
//   position). Sent back with another selection, by another reader, altered,
//   or in any form but the one written, it is a CursorError, which S5 and S2
//   answer as malformed_request at /cursor; it is checked before the
//   transaction.
// - Each item is returned as recorded, its numbers as stored (each number a
//   JSON.rawJSON of its stored text, read with @soorma/jcs's parseRawNumbers:
//   the departure recorded at RV118, accepted RV119), with the seven stamps
//   appended as soorma.* span attributes (BR-TD-27).
import { createHash } from 'node:crypto';
import { recordAttribution, type EnvelopeFacts } from '@soorma/attribution';
import { environmentParams, newRecordId, withTransaction } from '@soorma/env-store';
import { canonicalize, parseRawNumbers } from '@soorma/jcs';
import type { Clock, Queryable, Store } from '@soorma/service-kit';
import type { SpanRef } from './pins.ts';
import { RENDER_SQL, SQL } from './sql.ts';
import { renderStamps, unixNano, type Environment, type Submitter } from './stamp.ts';

/** The page bound (NFR-TD-10): items per page, and the default `limit`. */
export const PAGE_ITEMS = 512;
/** The page bound in bytes of items as serialized (NFR-TD-10). */
export const PAGE_BYTES = 4 * 1024 * 1024;

/** BR-TD-25: exactly one of a trace, or a window of recorded at, optionally narrowed. */
export type Selection =
  | { readonly traceId: string }
  | {
      readonly from: string;
      readonly to: string;
      readonly logicalAgents?: readonly string[];
      readonly kinds?: readonly string[];
    };

export interface ReadRequest {
  readonly requestId?: string;
  readonly environment: Environment;
  /** The reading agent, verified, and the credential presented. */
  readonly agent: Submitter & {
    readonly credential: { readonly kind: string; readonly id: string };
  };
  /** The stamped envelope's facts, for the record (BR-TD-29). */
  readonly envelope: EnvelopeFacts;
  readonly selection: Selection;
  readonly cursor?: string;
  readonly limit?: number;
}

/**
 * M2 U5 (F-1; BR-TC-15; CG-TC-D1 A): a human's read, as S2 calls it: the principal and the
 * environment credential presented, and no envelope. The agent's ReadRequest is unchanged.
 */
export interface HumanReadRequest {
  readonly requestId?: string;
  readonly environment: Environment;
  /** The reading human, verified, and the environment credential presented. */
  readonly human: {
    readonly principal: string;
    readonly credential: { readonly kind: 'environmentCredential'; readonly id: string };
  };
  readonly selection: Selection;
  readonly cursor?: string;
  readonly limit?: number;
}

type AnyReadRequest = ReadRequest | HumanReadRequest;

const isHuman = (request: AnyReadRequest): request is HumanReadRequest => 'human' in request;

export interface ReadPage {
  /** Each `{ resource, scope, span }`, with numbers as raw JSON: serialize with JSON.stringify. */
  readonly items: readonly unknown[];
  readonly nextCursor?: string;
}

export interface ReadDeps {
  /** E's store, as the caller's role: soorma_env_plane (S5) or soorma_env_app (S2). */
  readonly store: Store;
  readonly clock: Clock;
  readonly sponsorOf: (
    tx: Queryable,
    environment: Environment,
    agent: string,
  ) => Promise<string | undefined>;
}

/** A cursor this read did not write for this caller and selection (S5: malformed_request at /cursor). */
export class CursorError extends Error {
  constructor() {
    super('the cursor is not one this read wrote for this caller and selection');
    this.name = 'CursorError';
  }
}

interface Position {
  readonly recordedUs: string;
  readonly traceId: string;
  readonly spanId: string;
}

const MICROS = /^(0|[1-9][0-9]*)$/;
const TRACE = /^[0-9a-f]{32}$/;
const SPAN = /^[0-9a-f]{16}$/;

/** The selection in one form, so the same selection always digests the same. */
function normalized(selection: Selection): unknown {
  if ('traceId' in selection) return { traceId: selection.traceId };
  const set = (v: readonly string[] | undefined) => (v ? [...new Set(v)].sort() : null);
  return {
    from: selection.from,
    to: selection.to,
    logicalAgents: set(selection.logicalAgents),
    kinds: set(selection.kinds),
  };
}

function digest(request: AnyReadRequest, p: Position): string {
  const e = request.environment;
  const input = [
    e.organization,
    e.project,
    e.environment,
    // BR-TC-16: a human's reader input is an array, which never equals an agent's string.
    isHuman(request) ? ['human', request.human.principal] : request.agent.registration,
    normalized(request.selection),
    [p.recordedUs, p.traceId, p.spanId],
  ];
  return createHash('sha256').update(canonicalize(input).bytes).digest('base64url');
}

function cursorOf(request: AnyReadRequest, p: Position): string {
  const payload = [p.recordedUs, p.traceId, p.spanId, digest(request, p)];
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

/** The cursor's position, or CursorError: only the exact text this read writes is accepted. */
function positionOf(request: AnyReadRequest, cursor: string): Position {
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    throw new CursorError();
  }
  if (
    !Array.isArray(payload) ||
    payload.length !== 4 ||
    typeof payload[0] !== 'string' ||
    !MICROS.test(payload[0]) ||
    typeof payload[1] !== 'string' ||
    !TRACE.test(payload[1]) ||
    typeof payload[2] !== 'string' ||
    !SPAN.test(payload[2])
  ) {
    throw new CursorError();
  }
  const p: Position = { recordedUs: payload[0], traceId: payload[1], spanId: payload[2] };
  if (cursorOf(request, p) !== cursor) throw new CursorError();
  return p;
}

interface KeyRow {
  recorded_us: string;
  trace_id: string;
  span_id: string;
  bytes: number;
}

interface ItemRow {
  recorded_us: string;
  trace_id: string;
  span_id: string;
  logical_agent: string;
  instance: string;
  item_class: string;
  content_state: string;
  span_contract_version: string;
  item: string;
}

/** A stored item as returned: its numbers as stored, the seven stamps appended. */
function render(environment: Environment, row: ItemRow): unknown {
  const item = parseRawNumbers(row.item) as { span: Record<string, unknown> };
  const stamps = renderStamps(
    {
      environment: environment.environment,
      logicalAgent: row.logical_agent,
      instance: row.instance,
      itemClass: row.item_class,
      contentState: row.content_state,
      spanContractVersion: Number(row.span_contract_version),
    },
    unixNano(row.recorded_us),
  );
  const attributes: unknown[] = Array.isArray(item.span.attributes)
    ? (item.span.attributes as unknown[])
    : [];
  item.span.attributes = [...attributes, ...stamps];
  return item;
}

export async function readItems(
  deps: ReadDeps,
  request: ReadRequest | HumanReadRequest,
): Promise<ReadPage> {
  const limit = request.limit ?? PAGE_ITEMS;
  if (!Number.isInteger(limit) || limit < 1 || limit > PAGE_ITEMS) {
    throw new RangeError(`limit is 1 to ${PAGE_ITEMS}`);
  }
  const after = request.cursor === undefined ? undefined : positionOf(request, request.cursor);
  const { environment, selection } = request;
  const env = environmentParams(environment);
  const at = [after?.recordedUs ?? null, after?.traceId ?? null, after?.spanId ?? null];

  return withTransaction(deps.store, async (tx) => {
    const keys =
      'traceId' in selection
        ? await tx.query<KeyRow>(SQL.readKeysByTrace, [...env, selection.traceId, ...at, limit + 1])
        : await tx.query<KeyRow>(SQL.readKeysByWindow, [
            ...env,
            selection.from,
            selection.to,
            selection.logicalAgents ? [...selection.logicalAgents] : null,
            selection.kinds ? [...selection.kinds] : null,
            ...at,
            limit + 1,
          ]);

    // Only the items that can be on the page: while their stored sizes (each at most its
    // serialized size) stay within the bound, and the one that crosses it.
    const wanted: KeyRow[] = [];
    let stored = 0;
    for (const k of keys.slice(0, limit)) {
      wanted.push(k);
      stored += Number(k.bytes);
      if (stored > PAGE_BYTES) break;
    }
    const rows = await tx.query<ItemRow>(SQL.readItems, [
      ...env,
      wanted.map((k) => k.trace_id),
      wanted.map((k) => k.span_id),
    ]);

    const items: unknown[] = [];
    let last: ItemRow | undefined;
    let bytes = 0;
    for (const row of rows) {
      const item = render(environment, row);
      const size = Buffer.byteLength(JSON.stringify(item), 'utf8');
      if (items.length > 0 && bytes + size > PAGE_BYTES) break;
      items.push(item);
      bytes += size;
      last = row;
    }

    if (isHuman(request)) {
      // BR-TC-15: the human's record, no envelope; sponsorOf is never called for a human.
      const { human } = request;
      await recordAttribution(tx, {
        id: newRecordId(),
        recordedAt: deps.clock.now(),
        ...(request.requestId ? { requestId: request.requestId } : {}),
        environment,
        operation: 'readTraces',
        actor: {
          kind: 'human',
          principal: human.principal,
          credential: { kind: human.credential.kind, id: human.credential.id },
        },
      });
    } else {
      const { agent } = request;
      const sponsor = await deps.sponsorOf(tx, environment, agent.registration);
      if (sponsor === undefined) throw new Error('no registration for a verified agent');
      await recordAttribution(tx, {
        id: newRecordId(),
        recordedAt: deps.clock.now(),
        ...(request.requestId ? { requestId: request.requestId } : {}),
        environment,
        operation: 'readTraces',
        actor: {
          kind: 'agent',
          registration: agent.registration,
          instance: agent.instance,
          sponsor,
          credential: { kind: agent.credential.kind, id: agent.credential.id },
        },
        envelope: request.envelope,
      });
    }

    const more = items.length < keys.length;
    return {
      items,
      ...(more && last
        ? {
            nextCursor: cursorOf(request, {
              recordedUs: last.recorded_us,
              traceId: last.trace_id,
              spanId: last.span_id,
            }),
          }
        : {}),
    };
  });
}

/** A rendered span: its reference, and the item as readItems renders it. */
export interface RenderedSpan {
  readonly span: SpanRef;
  readonly item: unknown;
}

/** renderSpans' answer: the rendered spans, and the recorded references it stopped before. */
export interface RenderedSpans {
  readonly items: readonly RenderedSpan[];
  readonly stoppedBefore: readonly SpanRef[];
}

interface SizeRow {
  trace_id: string;
  span_id: string;
  bytes: number;
}

const keyOf = (traceId: string, spanId: string): string => `${traceId}\u0000${spanId}`;

/**
 * M2 U6 (BR-MC-12a as amended; F-1): the given spans recorded in E, each rendered as readItems
 * renders an item (the private render above, unchanged), in the given order while their total as
 * serialized stays within `budgetBytes`, always at least one; a span not recorded in E is omitted.
 * Returns the rendered spans and the recorded references it stopped before. In the caller's
 * transaction: no reader, no paging, no attribution record (BR-MC-45), no authority (review
 * decides which spans it passes). The stored sizes are read first, then only the items that can
 * fit, so at most the budget plus one item is held, as readItems' page (NFR-TD-10). Every
 * statement keys on E (BR-MC-12b (1)).
 */
export async function renderSpans(
  tx: Queryable,
  environment: Environment,
  spans: readonly SpanRef[],
  budgetBytes: number,
): Promise<RenderedSpans> {
  if (spans.length === 0) return { items: [], stoppedBefore: [] };
  const env = environmentParams(environment);
  const sizes = await tx.query<SizeRow>(RENDER_SQL.spanSizes, [
    ...env,
    spans.map((span) => span.traceId),
    spans.map((span) => span.spanId),
  ]);
  const stored = new Map(sizes.map((row) => [keyOf(row.trace_id, row.span_id), Number(row.bytes)]));
  const recorded = spans.filter((span) => stored.has(keyOf(span.traceId, span.spanId)));

  // Only the items that can fit: while their stored sizes (each at most its serialized size) stay
  // within the budget, and the one that crosses it.
  const wanted: SpanRef[] = [];
  let total = 0;
  for (const span of recorded) {
    wanted.push(span);
    total += stored.get(keyOf(span.traceId, span.spanId)) ?? 0;
    if (total > budgetBytes) break;
  }
  const rows =
    wanted.length === 0
      ? []
      : await tx.query<ItemRow>(SQL.readItems, [
          ...env,
          wanted.map((span) => span.traceId),
          wanted.map((span) => span.spanId),
        ]);
  const byKey = new Map(rows.map((row) => [keyOf(row.trace_id, row.span_id), row]));

  const items: RenderedSpan[] = [];
  let bytes = 0;
  let next = 0;
  for (; next < wanted.length; next++) {
    const span = wanted[next]!;
    const row = byKey.get(keyOf(span.traceId, span.spanId));
    if (row === undefined) continue;
    const item = render(environment, row);
    const size = Buffer.byteLength(JSON.stringify(item), 'utf8');
    if (items.length > 0 && bytes + size > budgetBytes) break;
    items.push({ span: { traceId: span.traceId, spanId: span.spanId }, item });
    bytes += size;
  }
  return {
    items,
    stoppedBefore: recorded
      .slice(next)
      .map((span) => ({ traceId: span.traceId, spanId: span.spanId })),
  };
}
