// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G4.1 (CG-TC-B1 A; RV145-Q1 A): S2's one helper for a closed body's schema
// failures, used by M2 U5's setTraceSettings and readTraces only. An undefined
// top-level member is unknown_field at its pointer, every such member first and
// alone, ordered by pointer, at most 10; any other failure is malformed_request
// with the validator's errors. M1's and U3's operations do not call it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ProblemError } from '@soorma/perimeter';
import { describe, expect, it } from 'vitest';
import { judgeClosedBody } from '../src/closed-body.ts';

const MEMBERS = ['sampling', 'capture'] as const;
const failure = (value: unknown, errors: { pointer: string; detail: string }[] = []) => {
  const p = judgeClosedBody(MEMBERS, value, errors);
  return p === undefined
    ? undefined
    : {
        code: p.code,
        pointers: (p.errors ?? []).map((e) => e.pointer),
      };
};

describe('closed-body.ts: unknown_field first, then malformed_request', () => {
  it('a valid body: no failure', () => {
    expect(failure({ capture: 'drop_content' })).toBeUndefined();
  });

  it('undefined members are unknown_field, ordered by pointer, even beside other failures', () => {
    expect(
      failure({ zeta: 1, capture: 'keep half', alpha: 2 }, [
        { pointer: '/capture', detail: 'must be equal to one of the allowed values' },
        { pointer: '/zeta', detail: 'must NOT have additional properties' },
        { pointer: '/alpha', detail: 'must NOT have additional properties' },
      ]),
    ).toEqual({ code: 'unknown_field', pointers: ['/alpha', '/zeta'] });
  });

  it('at most ten pointers; a member name is escaped as a JSON Pointer', () => {
    const body: Record<string, number> = { 'a/b~c': 0 };
    for (let i = 0; i < 12; i++) body[`m${i.toString().padStart(2, '0')}`] = i;
    const f = failure(body);
    expect(f?.code).toBe('unknown_field');
    expect(f?.pointers).toHaveLength(10);
    expect(f?.pointers[0]).toBe('/a~1b~0c');
  });

  it('no undefined member: the validator’s errors as malformed_request', () => {
    expect(failure({ capture: 'keep half' }, [{ pointer: '/capture', detail: 'x' }])).toEqual({
      code: 'malformed_request',
      pointers: ['/capture'],
    });
    expect(failure({}, [{ pointer: '', detail: 'must NOT have fewer than 1 properties' }])).toEqual(
      { code: 'malformed_request', pointers: [''] },
    );
  });

  it('a body that is not an object has no members to judge: malformed_request', () => {
    for (const value of [[], 'text', 1, null])
      expect(failure(value, [{ pointer: '', detail: 'must be object' }])?.code, String(value)).toBe(
        'malformed_request',
      );
  });

  it('returns a ProblemError, and only U5’s two operations call it (M1’s and U3’s unchanged)', () => {
    expect(judgeClosedBody(MEMBERS, { x: 1 }, [])).toBeInstanceOf(ProblemError);
    const handlers = readFileSync(
      join(import.meta.dirname, '../src/edge/edge-handlers.ts'),
      'utf8',
    );
    const calls = [...handlers.matchAll(/judgeClosedBody\(/g)].length;
    expect(calls).toBe(2);
    for (const schema of [
      'GrantRequest',
      'RegistrationRequest',
      'RegistrationSecretRequest',
      'RegisterHumanRequest',
    ])
      expect(handlers, schema).toMatch(
        new RegExp(
          `validate\\('${schema}', value\\);\\n\\s+if \\(errors\\.length > 0\\) throw new ProblemError\\('malformed_request', \\{ errors \\}\\);`,
        ),
      );
  });
});
