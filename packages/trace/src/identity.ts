// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The identity rule (BR-TD-20, 33, 34; NFR-TD-07), inside ingest's one
// transaction. An item is identified by (environment, trace, span); one item
// per identity, the first recorded (first committed) wins, and no recorded item
// is rewritten. Over the items sampling keeps, in submission order, each is:
//   (a) recorded, when no identity is recorded or spent, earlier items of the
//       same submission included: its identity row, then its item;
//   (b) alreadyRecorded, a repeat, when the recorded item is asserted, its
//       logical agent is the submitter's, and its structure matches (BR-TD-33):
//       nothing is written;
//   (c) duplicate otherwise: another agent, other structure, or a spent identity.
// A fixed number of statements whatever the item count: the in-memory pass,
// one sorted multi-row identity insert, one read of the conflicts, one
// multi-row item insert. packages/trace holds no UPDATE of a recorded item.
import { environmentParams } from '@soorma/env-store';
import type { Queryable } from '@soorma/service-kit';
import { sameStructure } from './capture.ts';
import type { RecognisedKind, RecordableItem } from './judge.ts';
import { SQL } from './sql.ts';
import type { Environment, Stamps } from './stamp.ts';

/** An item sampling kept, as it will be recorded (after capture). */
export interface Candidate {
  readonly traceId: string;
  readonly spanId: string;
  readonly kind: RecognisedKind;
  readonly item: RecordableItem;
}

export type IdentityOutcome = 'recorded' | 'alreadyRecorded' | 'duplicate';

const keyOf = (c: { traceId: string; spanId: string }): string => `${c.traceId}/${c.spanId}`;
const byIdentity = (a: Candidate, b: Candidate): number =>
  a.traceId < b.traceId
    ? -1
    : a.traceId > b.traceId
      ? 1
      : a.spanId < b.spanId
        ? -1
        : a.spanId > b.spanId
          ? 1
          : 0;

/** A fixed64 as the store's numeric text: a decimal string as sent, or a number's integer text. */
const nanos = (v: unknown): string => (typeof v === 'number' ? BigInt(v).toString() : String(v));

/** Decides and writes each candidate under the identity rule; one outcome per candidate, in order. */
export async function recordUnderIdentityRule(
  tx: Queryable,
  args: { environment: Environment; stamps: Stamps; candidates: readonly Candidate[] },
): Promise<IdentityOutcome[]> {
  const { environment, stamps, candidates } = args;
  const env = environmentParams(environment);

  // The in-memory pass: the first candidate of each identity leads; later ones meet it.
  const lead = new Map<string, number>();
  candidates.forEach((c, i) => {
    if (!lead.has(keyOf(c))) lead.set(keyOf(c), i);
  });
  const leads = [...lead.values()].map((i) => candidates[i]!).sort(byIdentity);

  const inserted = await tx.query<{ trace_id: string; span_id: string }>(SQL.insertIdentities, [
    ...env,
    stamps.recordedAt,
    leads.map((c) => c.traceId),
    leads.map((c) => c.spanId),
  ]);
  const held = new Set(inserted.map((r) => `${r.trace_id}/${r.span_id}`));
  const conflicts = leads.filter((c) => !held.has(keyOf(c)));
  const recorded = new Map(
    (
      await tx.query<{
        trace_id: string;
        span_id: string;
        item_class: string | null;
        logical_agent: string | null;
        item: string | null;
      }>(SQL.recordedForIdentities, [
        ...env,
        conflicts.map((c) => c.traceId),
        conflicts.map((c) => c.spanId),
      ])
    ).map((r) => [`${r.trace_id}/${r.span_id}`, r]),
  );

  const outcomes = candidates.map((c, i): IdentityOutcome => {
    const key = keyOf(c);
    if (held.has(key)) {
      const first = lead.get(key)!;
      if (i === first) return 'recorded';
      // Recorded earlier in this submission, by this submitter.
      return sameStructure(candidates[first]!.item, c.item) ? 'alreadyRecorded' : 'duplicate';
    }
    const r = recorded.get(key);
    // No row, or an identity with no item (spent): duplicate, failing closed.
    if (!r || r.item === null) return 'duplicate';
    const repeat =
      r.item_class === 'asserted' &&
      r.logical_agent === stamps.logicalAgent &&
      sameStructure(JSON.parse(r.item) as RecordableItem, c.item);
    return repeat ? 'alreadyRecorded' : 'duplicate';
  });

  const rows = candidates.filter((_c, i) => outcomes[i] === 'recorded');
  const span = (c: Candidate): Record<string, unknown> => c.item.span;
  await tx.query(SQL.insertItems, [
    ...env,
    stamps.logicalAgent,
    stamps.instance,
    stamps.itemClass,
    stamps.contentState,
    stamps.recordedAt,
    String(stamps.spanContractVersion),
    rows.map((c) => c.traceId),
    rows.map((c) => c.spanId),
    // A parentSpanId absent or "" marks a root (SC §Parenting): stored as null.
    rows.map((c) => {
      const p = span(c).parentSpanId;
      return typeof p === 'string' && p !== '' ? p : null;
    }),
    rows.map((c) => span(c).name as string),
    rows.map((c) => span(c).kind as number),
    rows.map((c) => nanos(span(c).startTimeUnixNano)),
    rows.map((c) => nanos(span(c).endTimeUnixNano)),
    rows.map((c) => {
      const status = span(c).status as { code?: number } | undefined;
      return status?.code ?? 0;
    }),
    rows.map((c) => c.kind),
    rows.map((c) => JSON.stringify(c.item)),
  ]);
  return outcomes;
}
