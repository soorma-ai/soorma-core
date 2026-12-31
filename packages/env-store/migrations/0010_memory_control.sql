-- SPDX-License-Identifier: FSL-1.1-ALv2
--
-- Memory control (M2 U6 memory-control; Infrastructure Design §2 to §4): the
-- five memory tables, their indexes, and S2's grants on them and on
-- trace_pins, and nothing more. Run in {env}-migrate as soorma_env_migrator,
-- which owns the tables, as in M1, U4 and U5, in the runner's one
-- transaction. 0001 to 0009 are not edited (F-2). Every id is
-- newRecordId()'s, so there is no sequence to grant. Every foreign key within
-- the environment names the triple and the identifier, so no row refers to
-- another environment's (I1); an attribution reference names the record's id,
-- its key.

-- A registered knowledge domain (Infra §2; domain-entities §1.5; BR-MC-01, 03):
-- never renamed, never removed.
CREATE TABLE knowledge_domains (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  name text NOT NULL,
  state text NOT NULL,
  registered_by text NOT NULL,
  attribution_ref text NOT NULL,
  registered_at timestamptz NOT NULL,
  CONSTRAINT knowledge_domains_pkey PRIMARY KEY (organization, project, environment, name),
  CONSTRAINT knowledge_domains_attribution_fkey
    FOREIGN KEY (attribution_ref) REFERENCES attribution_records (id),
  CONSTRAINT knowledge_domains_name CHECK (
    char_length(name) BETWEEN 1 AND 64 AND name ~ '^[a-z][a-z0-9._-]*$'
  ),
  CONSTRAINT knowledge_domains_state CHECK (state IN ('active', 'retired'))
);

-- A memory record (Infra §2; domain-entities §1.1, §1.2's R1 to R8). It is
-- written with current_candidacy null; openCandidacy then sets it, so the
-- foreign key to memory_candidacies, added below once that table exists, needs
-- no deferral.
CREATE TABLE memory_records (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  id text NOT NULL,
  tier text NOT NULL,
  provenance text NOT NULL,
  scope text NOT NULL,
  session_id text,
  approval_state text NOT NULL,
  domain text,
  content text,
  content_removed_at timestamptz,
  writer_registration text,
  writer_instance text,
  writer_principal text,
  attribution_ref text NOT NULL,
  created_at timestamptz NOT NULL,
  current_candidacy text,
  CONSTRAINT memory_records_pkey PRIMARY KEY (organization, project, environment, id),
  CONSTRAINT memory_records_attribution_fkey
    FOREIGN KEY (attribution_ref) REFERENCES attribution_records (id),
  -- R1: the enumerations.
  CONSTRAINT memory_records_tier CHECK (tier IN ('working', 'episodic', 'semantic', 'procedural')),
  CONSTRAINT memory_records_provenance CHECK (provenance IN ('agent-written', 'human-curated')),
  CONSTRAINT memory_records_scope CHECK (scope IN ('session', 'agent', 'environment')),
  CONSTRAINT memory_records_approval_state CHECK (
    approval_state IN ('none', 'candidate', 'approved', 'deprecated')
  ),
  -- R2: an agent-written record not yet approved is working or episodic, and
  -- session- or agent-scoped.
  CONSTRAINT memory_records_agent_written_unapproved CHECK (
    provenance <> 'agent-written'
    OR approval_state NOT IN ('none', 'candidate')
    OR (tier IN ('working', 'episodic') AND scope IN ('session', 'agent'))
  ),
  -- R3: an approved record is semantic or procedural, environment-scoped, with
  -- its domain, whatever its provenance; an agent-written one names the
  -- candidacy that approved it.
  CONSTRAINT memory_records_approved CHECK (
    approval_state <> 'approved'
    OR (
      tier IN ('semantic', 'procedural')
      AND scope = 'environment'
      AND domain IS NOT NULL
      AND (provenance <> 'agent-written' OR current_candidacy IS NOT NULL)
    )
  ),
  -- R4: a candidate is episodic, with its domain and its candidacy.
  CONSTRAINT memory_records_candidate CHECK (
    approval_state <> 'candidate'
    OR (tier = 'episodic' AND domain IS NOT NULL AND current_candidacy IS NOT NULL)
  ),
  -- R5: a record never proposed has no domain and no candidacy.
  CONSTRAINT memory_records_none CHECK (
    approval_state <> 'none' OR (domain IS NULL AND current_candidacy IS NULL)
  ),
  -- R6: session scope exactly when a session is named.
  CONSTRAINT memory_records_session CHECK ((scope = 'session') = (session_id IS NOT NULL)),
  -- R7: an agent-written record names its writer's registration and instance;
  -- a human-curated one its principal, and is semantic or procedural and
  -- environment-scoped.
  CONSTRAINT memory_records_writer CHECK (
    (
      provenance = 'agent-written'
      AND writer_registration IS NOT NULL
      AND writer_instance IS NOT NULL
      AND writer_principal IS NULL
    )
    OR (
      provenance = 'human-curated'
      AND writer_registration IS NULL
      AND writer_instance IS NULL
      AND writer_principal IS NOT NULL
      AND tier IN ('semantic', 'procedural')
      AND scope = 'environment'
    )
  ),
  -- R8: content is null only once removed.
  CONSTRAINT memory_records_content CHECK (content IS NOT NULL OR content_removed_at IS NOT NULL)
);

-- A record's citation of a span (Infra §2; domain-entities §1.3). No foreign
-- key to trace_items: a span need not be recorded to be cited.
CREATE TABLE memory_citations (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  record text NOT NULL,
  trace_id text NOT NULL,
  span_id text NOT NULL,
  accepted_at timestamptz NOT NULL,
  CONSTRAINT memory_citations_pkey
    PRIMARY KEY (organization, project, environment, record, trace_id, span_id),
  CONSTRAINT memory_citations_record_fkey
    FOREIGN KEY (organization, project, environment, record)
    REFERENCES memory_records (organization, project, environment, id)
);

-- A record's candidacy for a domain (Infra §2; domain-entities §1.4).
CREATE TABLE memory_candidacies (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  id text NOT NULL,
  record text NOT NULL,
  domain text NOT NULL,
  proposal_attribution_ref text NOT NULL,
  proposed_at timestamptz NOT NULL,
  outcome text NOT NULL,
  settled_at timestamptz,
  reject_reason text,
  release_pending boolean NOT NULL DEFAULT false,
  CONSTRAINT memory_candidacies_pkey PRIMARY KEY (organization, project, environment, id),
  CONSTRAINT memory_candidacies_record_fkey
    FOREIGN KEY (organization, project, environment, record)
    REFERENCES memory_records (organization, project, environment, id),
  CONSTRAINT memory_candidacies_domain_fkey
    FOREIGN KEY (organization, project, environment, domain)
    REFERENCES knowledge_domains (organization, project, environment, name),
  CONSTRAINT memory_candidacies_proposal_attribution_fkey
    FOREIGN KEY (proposal_attribution_ref) REFERENCES attribution_records (id),
  CONSTRAINT memory_candidacies_outcome CHECK (outcome IN ('open', 'approved', 'rejected')),
  CONSTRAINT memory_candidacies_settled_at CHECK ((outcome = 'open') = (settled_at IS NULL)),
  CONSTRAINT memory_candidacies_reject_reason CHECK (
    reject_reason IS NULL OR (outcome = 'rejected' AND char_length(reject_reason) <= 1024)
  ),
  CONSTRAINT memory_candidacies_release_pending CHECK (NOT release_pending OR outcome = 'rejected')
);

ALTER TABLE memory_records
  ADD CONSTRAINT memory_records_current_candidacy_fkey
    FOREIGN KEY (organization, project, environment, current_candidacy)
    REFERENCES memory_candidacies (organization, project, environment, id);

-- An approval decision, or a later curated write or deprecation, which settles
-- no candidacy (Infra §2; domain-entities §1.5). Insert-only.
CREATE TABLE approval_records (
  organization text NOT NULL,
  project text NOT NULL,
  environment text NOT NULL,
  id text NOT NULL,
  record text NOT NULL,
  candidacy text,
  outcome text NOT NULL,
  domain text NOT NULL,
  approver text NOT NULL,
  grant_provenance jsonb NOT NULL,
  decided_by text,
  recorded_at timestamptz NOT NULL,
  attribution_ref text NOT NULL,
  CONSTRAINT approval_records_pkey PRIMARY KEY (organization, project, environment, id),
  CONSTRAINT approval_records_record_fkey
    FOREIGN KEY (organization, project, environment, record)
    REFERENCES memory_records (organization, project, environment, id),
  CONSTRAINT approval_records_candidacy_fkey
    FOREIGN KEY (organization, project, environment, candidacy)
    REFERENCES memory_candidacies (organization, project, environment, id),
  CONSTRAINT approval_records_domain_fkey
    FOREIGN KEY (organization, project, environment, domain)
    REFERENCES knowledge_domains (organization, project, environment, name),
  CONSTRAINT approval_records_attribution_fkey
    FOREIGN KEY (attribution_ref) REFERENCES attribution_records (id),
  CONSTRAINT approval_records_outcome CHECK (outcome IN ('approved', 'rejected', 'deprecated')),
  CONSTRAINT approval_records_grant_provenance CHECK (
    jsonb_typeof(grant_provenance) = 'array' AND grant_provenance <> '[]'::jsonb
  ),
  CONSTRAINT approval_records_decided_by CHECK ((outcome = 'deprecated') = (decided_by IS NULL))
);

-- The indexes (Infra §3), besides the keys.
-- At most one open candidacy per record (domain-entities §3).
CREATE UNIQUE INDEX memory_candidacies_one_open
  ON memory_candidacies (organization, project, environment, record)
  WHERE outcome = 'open';
-- listCandidates: a domain's open candidacies, oldest first (BR-MC-10).
CREATE INDEX memory_candidacies_list
  ON memory_candidacies (organization, project, environment, domain, proposed_at, id)
  WHERE outcome = 'open';
-- The rejections whose pins are still to release.
CREATE INDEX memory_candidacies_release_pending
  ON memory_candidacies (organization, project, environment)
  WHERE release_pending;
-- A domain's approval history, oldest first.
CREATE INDEX approval_records_history
  ON approval_records (organization, project, environment, domain, recorded_at, id);

-- S2's role (Infra §4; D-ID-MC-02; BR-MC-50 as amended): no INSERT on
-- records, citations or candidacies, which the store's owner writes; UPDATE
-- only of the listed columns, so a domain is never renamed and an approval
-- record never changed; no DELETE or TRUNCATE on anything. S5's role holds
-- nothing on the five tables. trace_items, attribution_records and grants are
-- unchanged.
REVOKE ALL ON knowledge_domains, memory_records, memory_citations, memory_candidacies, approval_records FROM PUBLIC;
GRANT SELECT, INSERT ON knowledge_domains, approval_records TO soorma_env_app;
GRANT SELECT ON memory_records, memory_citations, memory_candidacies TO soorma_env_app;
GRANT UPDATE (approval_state, tier, scope, session_id, domain, current_candidacy) ON memory_records TO soorma_env_app;
GRANT UPDATE (outcome, settled_at, reject_reason, release_pending) ON memory_candidacies TO soorma_env_app;
GRANT SELECT ON trace_pins TO soorma_env_app;
GRANT UPDATE (released_at) ON trace_pins TO soorma_env_app;
