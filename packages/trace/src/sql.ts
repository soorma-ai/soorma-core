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
