// SPDX-License-Identifier: FSL-1.1-ALv2
//
// packages/trace's statements (decision 3: the trace queries live here, as
// packages/attribution keeps its own). Every statement constrains on the
// environment's three columns, $1 to $3, from environmentParams (BR-TD-28;
// D-EHA-29). S5's role, soorma_env_plane, holds SELECT and INSERT on the trace
// tables and SELECT on the settings, and nothing here updates or deletes.
import { statement } from '@soorma/service-kit';

const sql = statement;

export const SQL = {
  /** BR-TD-16: the row with the latest effective from at or before $4. */
  settingsInEffect: sql(
    `SELECT sampling_threshold, capture_value
       FROM trace_settings
      WHERE organization = $1 AND project = $2 AND environment = $3 AND effective_from <= $4
      ORDER BY effective_from DESC
      LIMIT 1`,
  ),

  /**
   * BR-TD-20, 34; NFR-TD-07: the submission's identities, one row each, in the order given (the
   * caller sorts by trace, then span, so racing submissions lock in one order). A conflict waits on a
   * concurrent uncommitted insert, then does nothing; RETURNING names the identities this
   * transaction now holds.
   */
  insertIdentities: sql(
    `INSERT INTO trace_identities (organization, project, environment, trace_id, span_id, recorded_at)
     SELECT $1, $2, $3, u.trace_id, u.span_id, $4
       FROM unnest($5::text[], $6::text[]) WITH ORDINALITY AS u(trace_id, span_id, n)
      ORDER BY u.n
     ON CONFLICT DO NOTHING
     RETURNING trace_id, span_id`,
  ),

  /**
   * The identities that conflicted, each with its recorded item if it has one: an identity with no
   * item is spent (BR-TD-34). Only what the repeat decision reads: class, logical agent, item.
   */
  recordedForIdentities: sql(
    `SELECT i.trace_id, i.span_id, t.item_class, t.logical_agent, t.item
       FROM trace_identities i
       LEFT JOIN trace_items t
         ON t.organization = i.organization AND t.project = i.project
        AND t.environment = i.environment AND t.trace_id = i.trace_id AND t.span_id = i.span_id
      WHERE i.organization = $1 AND i.project = $2 AND i.environment = $3
        AND (i.trace_id, i.span_id) IN (SELECT * FROM unnest($4::text[], $5::text[]))`,
  ),

  /**
   * BR-TD-25, 26: the read's keys first, by trace: the keyset position (recorded at in
   * microseconds, exact), the identifiers and each item's stored size, after the cursor's
   * position ($5 to $7, or none), up to $8 rows. Only the page's items are read after.
   */
  readKeysByTrace: sql(
    `SELECT (extract(epoch FROM recorded_at) * 1000000)::bigint::text AS recorded_us,
            trace_id, span_id, octet_length(item) AS bytes
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4
        AND ($5::bigint IS NULL OR (recorded_at, trace_id, span_id) >
             ('epoch'::timestamptz + $5::bigint * interval '1 microsecond', $6::text, $7::text))
      ORDER BY recorded_at, trace_id, span_id
      LIMIT $8`,
  ),

  /** The read's keys over a window of recorded at, [$4, $5), narrowed by agents $6 and kinds $7. */
  readKeysByWindow: sql(
    `SELECT (extract(epoch FROM recorded_at) * 1000000)::bigint::text AS recorded_us,
            trace_id, span_id, octet_length(item) AS bytes
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND recorded_at >= $4::timestamptz AND recorded_at < $5::timestamptz
        AND ($6::text[] IS NULL OR logical_agent = ANY ($6::text[]))
        AND ($7::text[] IS NULL OR recognised_kind = ANY ($7::text[]))
        AND ($8::bigint IS NULL OR (recorded_at, trace_id, span_id) >
             ('epoch'::timestamptz + $8::bigint * interval '1 microsecond', $9::text, $10::text))
      ORDER BY recorded_at, trace_id, span_id
      LIMIT $11`,
  ),

  /** The page's items and stamps, by their keys, in the read's order. */
  readItems: sql(
    `SELECT (extract(epoch FROM recorded_at) * 1000000)::bigint::text AS recorded_us,
            trace_id, span_id, logical_agent, instance, item_class, content_state,
            span_contract_version, item
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND (trace_id, span_id) IN (SELECT * FROM unnest($4::text[], $5::text[]))
      ORDER BY recorded_at, trace_id, span_id`,
  ),

  /**
   * BR-TD-30: Eval's facts of one trace, never content: the item count, the parentless items and
   * their instance, the distinct logical agents, the earliest recorded at.
   */
  traceFacts: sql(
    `SELECT count(*)::integer AS items,
            count(*) FILTER (WHERE parent_span_id IS NULL)::integer AS roots,
            min(instance) FILTER (WHERE parent_span_id IS NULL) AS root_instance,
            array_agg(DISTINCT logical_agent) AS agents,
            min(recorded_at) AS ingested
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3 AND trace_id = $4`,
  ),

  /** The recorded items, one multi-row insert: the stamps once ($4 to $9), each item's columns as arrays. */
  insertItems: sql(
    `INSERT INTO trace_items (organization, project, environment, trace_id, span_id, parent_span_id,
       name, kind, start_time_unix_nano, end_time_unix_nano, status_code, recognised_kind,
       logical_agent, instance, item_class, content_state, recorded_at, span_contract_version, item)
     SELECT $1, $2, $3, u.trace_id, u.span_id, u.parent_span_id, u.name, u.kind,
            u.start_ns::numeric(20, 0), u.end_ns::numeric(20, 0), u.status_code, u.recognised_kind,
            $4, $5, $6, $7, $8, $9, u.item
       FROM unnest($10::text[], $11::text[], $12::text[], $13::text[], $14::integer[], $15::text[],
                   $16::text[], $17::integer[], $18::text[], $19::text[])
         AS u(trace_id, span_id, parent_span_id, name, kind, start_ns, end_ns, status_code,
              recognised_kind, item)`,
  ),
};

/**
 * M2 U5 trace-control's statements (CG-TC-D2 A), kept apart from U4's SQL, whose every entry
 * U4's grants test runs as soorma_env_plane. The settings write and read, and spanExists, run as
 * S2's role, soorma_env_app (0009: SELECT, INSERT on trace_settings; SELECT on trace_items;
 * attribution_records as M1); the pin statements as the store's owner in U5, no role holding the
 * pin table (D-ID-TC-03). releasePins is the one statement in this file that updates, and only the
 * pin table, never a trace item or a settings row. Every statement but the lock constrains on the
 * environment's three columns, $1 to $3; the lock's key is derived from them (BR-TC-07; T-TC-05).
 */
export const CONTROL_SQL = {
  /** BR-TC-07; T-TC-05: E's settings write lock, held to the end of the transaction. */
  lockSettings: sql(`SELECT pg_advisory_xact_lock($1::bigint)`),

  /** BR-TC-01, 07: E's latest settings row, whatever its effective from; none in an empty history. */
  latestSettings: sql(
    `SELECT effective_from, sampling_threshold, capture_value
       FROM trace_settings
      WHERE organization = $1 AND project = $2 AND environment = $3
      ORDER BY effective_from DESC
      LIMIT 1`,
  ),

  /** BR-TC-08: the new row: both values, what it changed, and its record. */
  insertSettings: sql(
    `INSERT INTO trace_settings (organization, project, environment, effective_from,
       sampling_threshold, capture_value, changed, set_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7::text[], $8)`,
  ),

  /**
   * BR-TC-11: per setting, the latest row at or before $4 whose changed names it, with the
   * attribution record it names (its actor's kind and principal). No row: the setting is absent.
   */
  settingsView: sql(
    `SELECT s.setting, t.effective_from, t.sampling_threshold, t.capture_value, t.set_by,
            a.actor_kind, a.principal
       FROM (VALUES ('sampling'), ('capture')) AS s(setting)
       CROSS JOIN LATERAL (
         SELECT effective_from, sampling_threshold, capture_value, set_by
           FROM trace_settings
          WHERE organization = $1 AND project = $2 AND environment = $3
            AND effective_from <= $4 AND s.setting = ANY (changed)
          ORDER BY effective_from DESC
          LIMIT 1
       ) t
       LEFT JOIN attribution_records a
         ON a.organization = $1 AND a.project = $2 AND a.environment = $3 AND a.id = t.set_by`,
  ),

  /** BR-TC-19, 22: how many of the named (trace, span) pairs are items recorded in E. */
  recordedSpans: sql(
    `SELECT count(*)::integer AS n
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND (trace_id, span_id) IN (SELECT * FROM unnest($4::text[], $5::text[]))`,
  ),

  /**
   * BR-TC-19; NFR-TC-12: one held pin per span not already held for the citing record, one
   * multi-row insert in the order given (the caller sorts by trace, then span, so racing citations
   * lock in one order); a held repeat waits on a concurrent insert, then does nothing. Pinned at
   * the transaction's time (CG-TC-D7 A).
   */
  insertPins: sql(
    `INSERT INTO trace_pins (id, organization, project, environment, trace_id, span_id,
       citing_plane, citing_id, pinned_at)
     SELECT u.id, $1, $2, $3, u.trace_id, u.span_id, $7, $8, now()
       FROM unnest($4::text[], $5::text[], $6::text[]) WITH ORDINALITY AS u(id, trace_id, span_id, n)
      ORDER BY u.n
     ON CONFLICT (organization, project, environment, citing_plane, citing_id, trace_id, span_id)
       WHERE released_at IS NULL
       DO NOTHING`,
  ),

  /** BR-TC-20: every held pin of the citing record released, at the transaction's time. */
  releasePins: sql(
    `UPDATE trace_pins SET released_at = now()
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND citing_plane = $4 AND citing_id = $5 AND released_at IS NULL
     RETURNING id`,
  ),

  /**
   * BR-TC-21: kept while a held pin is on the span or a descendant. From each held pin in (E,
   * trace), up the parent links to recorded parents only; UNION keeps each span once, so a cycle
   * of agent-asserted parent links ends (the visited set).
   */
  isKept: sql(
    `WITH RECURSIVE up(span_id) AS (
       SELECT p.span_id
         FROM trace_pins p
        WHERE p.organization = $1 AND p.project = $2 AND p.environment = $3
          AND p.trace_id = $4 AND p.released_at IS NULL
       UNION
       SELECT parent.span_id
         FROM up
         JOIN trace_items child
           ON child.organization = $1 AND child.project = $2 AND child.environment = $3
          AND child.trace_id = $4 AND child.span_id = up.span_id
         JOIN trace_items parent
           ON parent.organization = $1 AND parent.project = $2 AND parent.environment = $3
          AND parent.trace_id = $4 AND parent.span_id = child.parent_span_id
     )
     SELECT EXISTS (SELECT 1 FROM up WHERE span_id = $5) AS kept`,
  ),

  /** BR-TC-26: whether an item is recorded in E for (trace, span). */
  spanExists: sql(
    `SELECT EXISTS (
       SELECT 1 FROM trace_items
        WHERE organization = $1 AND project = $2 AND environment = $3
          AND trace_id = $4 AND span_id = $5
     ) AS exists`,
  ),
};

/**
 * M2 U6 memory-control's statement for renderSpans (BR-MC-12a as amended; plan §6 decision 4), a
 * third object so U5's CONTROL_SQL, whose every entry U5's control-grants test runs, is unchanged.
 * It runs as S2's role, soorma_env_app (SELECT on trace_items), and constrains on the
 * environment's three columns, $1 to $3 (BR-MC-12b (1)). The items themselves are read with U4's
 * SQL.readItems.
 */
export const RENDER_SQL = {
  /** The given (trace, span) pairs recorded in E, each with its item's stored size. */
  spanSizes: sql(
    `SELECT trace_id, span_id, octet_length(item) AS bytes
       FROM trace_items
      WHERE organization = $1 AND project = $2 AND environment = $3
        AND (trace_id, span_id) IN (SELECT * FROM unnest($4::text[], $5::text[]))`,
  ),
};
