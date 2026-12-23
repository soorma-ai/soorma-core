-- SPDX-License-Identifier: FSL-1.1-ALv2
--
-- M2 U3 identity-control: human registration by a registrar (BR-IC-22, 28 to
-- 30; NFR-IC-02, 10). Run once, in org-migrate, as soorma_org_migrator. The
-- principal, its enrollment record and the organization-level record are
-- written in one transaction by OrgIdentity.registerHuman; synchronous_commit
-- stays on (Infrastructure Design §5, asserted at start-up).

-- Registered-by (BR-IC-29): a first Admin is registered by configuration, with
-- only its environment; a registrar's registration also names the registrar
-- and the credential it presented. Both are present or both absent.
ALTER TABLE principals
  ADD COLUMN registered_by_principal text,
  ADD COLUMN registered_by_credential text,
  ADD CONSTRAINT principals_registered_by_shape
    CHECK ((registered_by_principal IS NULL) = (registered_by_credential IS NULL));

-- Enrolled-by (BR-IC-29): configuration, or a registrar with its environment
-- and principal recorded beside it. Neither column is half-filled, and they
-- are present exactly when the material was enrolled by a registrar.
ALTER TABLE materials
  DROP CONSTRAINT materials_enrolled_by_check,
  ADD COLUMN enrolled_by_environment text,
  ADD COLUMN enrolled_by_principal text,
  ADD CONSTRAINT materials_enrolled_by_check
    CHECK (enrolled_by IN ('configuration', 'registrar')),
  ADD CONSTRAINT materials_enrolled_by_registrar_shape
    CHECK ((enrolled_by_environment IS NULL) = (enrolled_by_principal IS NULL)),
  ADD CONSTRAINT materials_enrolled_by_registrar
    CHECK ((enrolled_by IS NOT DISTINCT FROM 'registrar') = (enrolled_by_principal IS NOT NULL));

-- The organization-level attribution record (BR-IC-28; ID FR-018, §7a):
-- written once, on success, and immutable. Kept, never pruned in M2
-- (NFR-IC-10); a later attribution pruner includes this table. The operation
-- and the credential kind are open text, so a later organization-level
-- operation needs no migration of its own here.
CREATE TABLE org_attributions (
  id text PRIMARY KEY,
  organization text NOT NULL,
  recorded_at timestamptz NOT NULL,
  operation text NOT NULL,
  actor_environment text NOT NULL,
  actor_principal text NOT NULL,
  actor_credential_kind text NOT NULL,
  actor_credential text NOT NULL,
  target_principal text NOT NULL,
  environments_checked text[] NOT NULL CHECK (cardinality(environments_checked) >= 1),
  request_id text NOT NULL,
  FOREIGN KEY (organization, target_principal) REFERENCES principals (organization, principal)
);

-- The app role reads and inserts records; no UPDATE or DELETE (BR-IC-30).
-- Nothing else changes in 0001's grants.
GRANT SELECT, INSERT ON org_attributions TO soorma_org_app;
