// SPDX-License-Identifier: Apache-2.0
// The error codes M2 adds and where they sit in the check order, M2 U1 wire-contract:
// TC-WC-017, 018; BR-WC2-03, 16 to 22, 25; NFR-WC2-14; CG-WC-A8 A.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contractRoot } from '../scripts/checks/model.ts';
import { component, contractFile, convention, valid } from './helpers.ts';

const errors = convention('errors.md');
const NEW_CODES: [string, number][] = [
  ['citation_refused', 400],
  ['record_rule_violated', 400],
  ['condition_not_met', 409],
  ['name_taken', 409],
  ['not_settled', 409],
];

describe('TC-WC-017: each new code has a Problem fixture, and an unknown code is still accepted', () => {
  it("lists the five codes among ProblemCode's known values, the set still open", () => {
    const [known, open] = component('schemas', 'ProblemCode').anyOf as [
      { enum: string[] },
      { type: string },
    ];
    for (const [code] of NEW_CODES) expect(known.enum).toContain(code);
    expect(open).toEqual({ type: 'string' });
  });

  it('holds one valid Problem fixture per new code, and one with an unknown code', () => {
    const dir = join(contractRoot, 'fixtures', '0.2.0', 'problem', 'valid');
    const names = readdirSync(dir).sort();
    expect(names).toEqual([
      'citation-refused.json',
      'condition-not-met.json',
      'name-taken.json',
      'not-settled.json',
      'record-rule-violated.json',
      'unknown-code.json',
    ]);
    for (const name of names) {
      const problem = JSON.parse(contractFile(`fixtures/0.2.0/problem/valid/${name}`)) as unknown;
      expect(valid('Problem', problem), name).toBe(true);
    }
  });
});

describe('TC-WC-018: the codes in errors.md, in check-order step 11, after authority', () => {
  it.each(NEW_CODES)('lists %s with status %i', (code, status) => {
    expect(errors).toMatch(new RegExp(`\\| \`${code}\` \\| ${status} \\|`));
  });

  it('gives citation_refused no reason that tells absent from unreadable', () => {
    expect(errors).toMatch(
      /\| `citation_refused` \| 400 \| [^|]+ \| `errors\[\]`, a `pointer` to each refused citation, and no `reason`: nothing tells an absent span from an unreadable one \|/,
    );
  });

  it("names condition_not_met's condition in its reason, an open set", () => {
    expect(errors).toMatch(
      /\| `condition_not_met` \| 409 \| [^|]+ \| `errors\[\]` with one entry: its `reason`, the unmet condition, an open set \(`UnmetCondition`\) each operation defines \|/,
    );
  });

  it('widens unavailable and unknown_permission for the planes', () => {
    expect(errors).toMatch(
      /\| `unavailable` \| 503 \| [^|]*an internal query that gives no answer, a pin that fails, an attribution record that cannot be written, or a seam that gives no answer: never a pass \|/,
    );
    expect(errors).toMatch(
      /\| `unknown_permission` \| 400 \| [^|]*a family member whose declaring plane answers no \(no answer is `unavailable`\) \|/,
    );
  });

  it('places the five in step 11, in order, after authority and the envelope size', () => {
    const order = errors.slice(errors.indexOf('## Check order'));
    expect(order).toContain(
      '10. The size of the envelope to be stamped, after authority: `envelope_too_large`',
    );
    expect(order).toContain(
      '11. Operation rules, in this order, each after authority, so that a caller who may not perform the operation learns only `forbidden`: a record rule (`record_rule_violated`); then citations (`citation_refused`); then preconditions (`condition_not_met`); then name uniqueness (`name_taken`); then the act itself: the promotion-approval seam answering not settled (`not_settled`), or a dependency giving no answer (`unavailable`)',
    );
  });
});

describe('CG-WC-A8 A: the Problem members BR-WC2-03 and 25 imply', () => {
  it('describes supportedVersions as the versions accepted for the operation called', () => {
    const problem = component('schemas', 'Problem') as { properties: Record<string, any> };
    expect(problem.properties.supportedVersions.description).toBe(
      'On unsupported_contract_version, the contract versions accepted for the operation called.',
    );
  });

  it('adds supportedSpanContractVersions, an optional array of integers', () => {
    const problem = component('schemas', 'Problem') as { properties: Record<string, any> };
    expect(problem.properties.supportedSpanContractVersions).toEqual({
      description:
        'On unsupported_contract_version for span submission, the span contract versions accepted.',
      type: 'array',
      items: { type: 'integer' },
    });
    const p = (v: unknown): boolean =>
      valid('Problem', { code: 'unsupported_contract_version', supportedSpanContractVersions: v });
    expect(p([1])).toBe(true);
    expect(p(['1'])).toBe(false);
  });
});

describe('M2 U3 identity-control (for #63): the human-only class and the grant ceiling in errors.md', () => {
  it('BR-IC-07: human_only_permission covers both sets, the class the plane PRDs declare', () => {
    expect(errors).toMatch(
      /\| `human_only_permission` \| 400 \| A registration's standing set or re-broadening declaration contains a human-only permission \(the class the plane PRDs declare\)[^|]* \| `errors\[\]`, a `pointer` to each such entry, at most 10 \|/,
    );
  });

  it('BR-IC-07: step 6 puts the human-only class before the accepted identifiers for a registration', () => {
    const order = errors.slice(errors.indexOf('## Check order'));
    const step6 = order.slice(order.indexOf('6. Request body'), order.indexOf('7. Forwarded'));
    const registration = step6.slice(step6.indexOf('for a registration'));
    expect(registration.indexOf('`human_only_permission`')).toBeGreaterThan(-1);
    expect(registration.indexOf('`human_only_permission`')).toBeLessThan(
      registration.indexOf('`unknown_permission`'),
    );
    expect(registration.indexOf('`unknown_permission`')).toBeLessThan(
      registration.indexOf('`declaration_outside_standing`'),
    );
  });

  it("BR-IC-16: step 11 appends the grant's ceiling, U1's sentence unchanged before it", () => {
    const order = errors.slice(errors.indexOf('## Check order'));
    const u1 = 'or a dependency giving no answer (`unavailable`)';
    const appended =
      'For a grant, the ceiling (`unknown_permission` on _no_, `unavailable` on no answer) is its operation rule, before the act.';
    expect(order).toContain(`${u1}. ${appended}`);
  });
});
