-- SPDX-License-Identifier: FSL-1.1-ALv2
--
-- Trace control (M2 U5 trace-control; Infrastructure Design §2 to §4): which
-- settings a settings row changed, the pin table, and S2's grants on the trace
-- tables, and nothing more. Run in {env}-migrate as soorma_env_migrator, which
-- owns the tables, as in M1 and U4, in the runner's one transaction. 0007 and
-- 0008 are not edited (F-2).

-- Which of the two settings a row changed (Infra §2; BR-TC-01, 30): exactly
-- one of the three non-empty subsets, in this order. Rows written before U5
-- read both (TC-TC-029), as does a row whose writer names neither.
ALTER TABLE trace_settings
  ADD COLUMN changed text[] NOT NULL DEFAULT ARRAY['sampling', 'capture'],
  ADD CONSTRAINT trace_settings_changed CHECK (
    changed IN (ARRAY['sampling'], ARRAY['capture'], ARRAY['sampling', 'capture'])
  );

-- A citing record's pin on a recorded item (Infra §3; BR-TC-18 to 22): held
-- while released_at is null. Its id is newRecordId()'s, so there is no
-- sequence to grant. The foreign key on the five columns means no pin names
-- an unrecorded item or another environment's.
CREATE TABLE trace_pins (
  id text NOT NULL,
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  trace_id text NOT NULL,
  span_id text NOT NULL,
  citing_plane text NOT NULL,
  citing_id text NOT NULL,
  pinned_at timestamptz NOT NULL,
  released_at timestamptz,
  CONSTRAINT trace_pins_pkey PRIMARY KEY (id),
  CONSTRAINT trace_pins_item_fkey
    FOREIGN KEY (organization, project, environment, trace_id, span_id)
    REFERENCES trace_items (organization, project, environment, trace_id, span_id),
  -- Widened by a later migration if a plane is added.
  CONSTRAINT trace_pins_citing_plane CHECK (citing_plane IN ('memory', 'eval')),
  CONSTRAINT trace_pins_citing_id CHECK (char_length(citing_id) BETWEEN 1 AND 128),
  CONSTRAINT trace_pins_released_at CHECK (released_at IS NULL OR released_at >= pinned_at)
);

-- At most one held pin per citing record and span (BR-TC-18, 19).
CREATE UNIQUE INDEX trace_pins_held
  ON trace_pins (organization, project, environment, citing_plane, citing_id, trace_id, span_id)
  WHERE released_at IS NULL;

-- isKept: whether a trace holds any held pin (BR-TC-21).
CREATE INDEX trace_pins_held_by_trace
  ON trace_pins (organization, project, environment, trace_id)
  WHERE released_at IS NULL;

-- The pin table is granted to no role (D-ID-TC-03). S2's role reads and
-- writes settings and reads items, and holds no UPDATE, DELETE or TRUNCATE on
-- any trace table, so trace_settings stays insert-only (Infra §4; D-ID-TC-02;
-- BR-TC-04). S5's role is unchanged.
REVOKE ALL ON trace_pins FROM PUBLIC;
GRANT SELECT, INSERT ON trace_settings TO soorma_env_app;
GRANT SELECT ON trace_items TO soorma_env_app;
