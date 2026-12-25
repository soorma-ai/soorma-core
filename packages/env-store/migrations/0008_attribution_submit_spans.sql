-- SPDX-License-Identifier: FSL-1.1-ALv2
--
-- submitSpans is an agent operation that never carries an envelope (M2 U4
-- BR-TD-18; functional design, Departures 1): its record names the instance as
-- actor, with no chain, origin, or re-broadening outcome (PF §25). P7's
-- ENVELOPE_FREE_AGENT_OPERATIONS lists it, and the store repeats the rule both
-- ways, as M1's U6 and U7 did for the two credential operations: 0004's
-- envelope-free list and 0005's envelope-bearing exception list each gain
-- submitSpans. Each constraint is dropped and added again under its own name,
-- in this one transaction; 0004 and 0005 are not edited (RE-Q2 A). Grants
-- nothing (Infrastructure Design §5).
ALTER TABLE attribution_records
  DROP CONSTRAINT attribution_envelope_free_operations,
  ADD CONSTRAINT attribution_envelope_free_operations CHECK (
    operation NOT IN ('exchangeBootstrap', 'renewAgentCredential', 'submitSpans')
    OR (actor_kind = 'agent' AND chain IS NULL)
  ),
  DROP CONSTRAINT attribution_envelope_bearing_operations,
  ADD CONSTRAINT attribution_envelope_bearing_operations CHECK (
    actor_kind <> 'agent'
    OR operation IN ('exchangeBootstrap', 'renewAgentCredential', 'submitSpans')
    OR chain IS NOT NULL
  );
