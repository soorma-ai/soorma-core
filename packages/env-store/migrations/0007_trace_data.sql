-- SPDX-License-Identifier: FSL-1.1-ALv2
--
-- Trace data (M2 U4 trace-data; BR-TD-16, 17, 20, 34; business-logic-model.md
-- §6, CG-TD-B3 A) and S5's role's privileges, and nothing more
-- (Infrastructure Design §5; TD-ID-Q7 A). soorma_env_plane is created by
-- env-roles.sql, as the other environment roles are. Run in {env}-migrate as
-- soorma_env_migrator, which owns the tables, as in M1.
--
-- Every table carries its environment as three columns, and every statement
-- constrains on them (D-EHA-29). No recorded item is ever rewritten and no
-- identity is ever deleted: S5's role holds SELECT and INSERT only, and no
-- other role holds anything on these tables at U4 (S2's settings writes come
-- with U5's migration; Eval's read with the unit that holds that path).

-- A trace item's identity, kept apart from the item (BR-TD-34): only the
-- identifiers and when it was recorded, no structure and no content. Created
-- with its item, in its transaction; never deleted. In M2 every identity has
-- its item; whole removal and expiry, when added, delete the item and leave
-- the identity spent, so a later item under it is `duplicate` (BR-TD-20).
CREATE TABLE trace_identities (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  trace_id text NOT NULL,
  span_id text NOT NULL,
  recorded_at timestamptz NOT NULL,
  -- One identity per (environment, trace, span): the first recorded wins.
  CONSTRAINT trace_identities_pkey
    PRIMARY KEY (organization, project, environment, trace_id, span_id)
);

-- A recorded trace item (OBS §7a Trace Item): its structure as columns, the
-- platform's stamps as columns (BR-TD-13), and the item as recorded after
-- capture, {resource, scope, span}, as JSON text, returned as recorded.
CREATE TABLE trace_items (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  trace_id text NOT NULL,
  span_id text NOT NULL,
  -- Absent for a trace's root.
  parent_span_id text,
  name text NOT NULL,
  -- OTLP's span kind (span contract v1: 1 to 5).
  kind integer NOT NULL,
  -- OTLP's fixed64 nanoseconds since the epoch.
  start_time_unix_nano numeric(20, 0) NOT NULL,
  end_time_unix_nano numeric(20, 0) NOT NULL,
  -- OTLP's status code; 0 (unset) when the span has none.
  status_code integer NOT NULL,
  -- The kind recognition assigned, or 'unrecognised', for the read's filter.
  recognised_kind text NOT NULL,
  -- The stamps (BR-TD-13): from the credential and the submission only.
  logical_agent text NOT NULL,
  instance text NOT NULL,
  -- 'asserted' at U4; an open set, readers tolerate values they do not know.
  item_class text NOT NULL,
  -- 'captured' or 'not_captured' at ingest; an open set (BR-TD-15).
  content_state text NOT NULL,
  recorded_at timestamptz NOT NULL,
  span_contract_version text NOT NULL,
  item text NOT NULL,
  CONSTRAINT trace_items_pkey
    PRIMARY KEY (organization, project, environment, trace_id, span_id),
  CONSTRAINT trace_items_identity_fkey
    FOREIGN KEY (organization, project, environment, trace_id, span_id)
    REFERENCES trace_identities (organization, project, environment, trace_id, span_id)
);

-- The read by recorded-at time (BR-TD-25, 26): its keyset order. The read by
-- trace uses the primary key.
CREATE INDEX trace_items_by_recorded_at
  ON trace_items (organization, project, environment, recorded_at, trace_id, span_id);

-- The capture and sampling settings, one history table (BR-TD-16; TD-Q6 A).
-- Empty at U4, so the built-in defaults apply. U5's setSettings adds rows; a
-- row applies from its own effective from, never retroactively. One row per
-- effective from, so the row in effect is unique (RV116-Q1 A).
CREATE TABLE trace_settings (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  effective_from timestamptz NOT NULL,
  -- span contract v1 §Sampling: 1 to 14 lowercase hex digits.
  sampling_threshold text NOT NULL,
  -- keep_content or drop_content; an open set.
  capture_value text NOT NULL,
  -- The attribution record of the change.
  set_by text NOT NULL,
  CONSTRAINT trace_settings_pkey
    PRIMARY KEY (organization, project, environment, effective_from),
  CONSTRAINT trace_settings_set_by_fkey FOREIGN KEY (set_by) REFERENCES attribution_records (id)
);

-- S5's role (Infrastructure Design §5's table). No UPDATE or DELETE on
-- anything, so S5 can rewrite or remove no item or identity.
REVOKE ALL ON trace_identities, trace_items, trace_settings FROM PUBLIC;
GRANT SELECT, INSERT ON trace_identities, trace_items TO soorma_env_plane;
GRANT SELECT ON trace_settings TO soorma_env_plane;
-- Agent facts and the sponsor, as S4 reads them (0006's eight columns).
GRANT SELECT (organization, project, environment, agent, autonomy_declared,
  re_broadening_declaration, standing_permissions, sponsor)
  ON registrations TO soorma_env_plane;
GRANT SELECT ON credential_revocations, agent_revocations TO soorma_env_plane;
GRANT INSERT ON attribution_records TO soorma_env_plane;
