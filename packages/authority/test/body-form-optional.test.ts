// SPDX-License-Identifier: FSL-1.1-ALv2
// The Body Form's optional members and the caller's body validator (M2 U4
// CG-TD-D2 B; errors.md step 6): S5's readTraces carries only optional members
// beside its draft, with rules across them. A member marked optional may be
// absent, and is measured when present. A validator the caller supplies
// returns field errors, pointed from the body's root, judged in step 6 with
// the draft's under the fixed precedence (stamped, then unknown, then any
// other); a failure of its alone is malformed_request and stops before step 7.
// Without either, a Body Form behaves exactly as before (body-form.test.ts,
// unedited).
import type { BodyForm, EnvelopeRequest, MemberMeasure } from '../src/index.ts';
import { describe, expect, it } from 'vitest';
import { admissionE, draft, envelope, request } from './support.ts';

const READ = { standing: ['trace:read'] };

/** A stub: a value's JSON length in bytes. */
const stub: MemberMeasure = (value) => ({ bytes: Buffer.byteLength(JSON.stringify(value)) });

/** The validator under test: `limit`, when present, is 1 to 9; `from` needs `to`. */
const validate: BodyForm['validate'] = (body) => {
  const errors: { pointer: string }[] = [];
  const limit = body.limit;
  if (limit !== undefined && (typeof limit !== 'number' || limit < 1 || limit > 9))
    errors.push({ pointer: '/limit' });
  if (body.from !== undefined && body.to === undefined) errors.push({ pointer: '/to' });
  return errors;
};

const FORM: BodyForm = {
  draft: 'draft',
  members: [
    { name: 'limit', optional: true },
    { name: 'from', optional: true },
    { name: 'to', optional: true },
    { name: 'cursor', optional: true, measure: stub, maxBytes: 12 },
  ],
  validate,
};

async function admit(
  form: BodyForm,
  body: unknown,
): Promise<{ result: unknown; reasons: string[]; reads: number }> {
  const { admission, log, facts } = admissionE({ a: READ });
  const req: EnvelopeRequest = {
    ...request('a', body, { required: ['trace:read'] }),
    bodyForm: form,
  };
  const result = await admission.admit(req);
  return { result, reasons: log.events.map((e) => e.reason), reads: facts.calls.length };
}

/** A forwarded context whose seal no ring made: step 7 refuses it. */
const forged = { envelope: envelope(['b']), seal: `v1.k1.${'A'.repeat(43)}` };

describe('CG-TD-D2 B: optional members', () => {
  it('a body holding only its draft is admitted when every member is optional', async () => {
    expect((await admit(FORM, { draft: draft() })).result).toHaveProperty('admitted');
  });

  it('present optional members are admitted, and a member the form does not name is still unknown', async () => {
    expect((await admit(FORM, { draft: draft(), limit: 3 })).result).toHaveProperty('admitted');
    expect((await admit(FORM, { draft: draft(), limit: 3, extra: 1 })).result).toEqual({
      refused: { code: 'unknown_field', errors: [{ pointer: '/extra' }] },
    });
  });

  it('a present optional member is still measured against its bound', async () => {
    const over = await admit(FORM, { draft: draft(), cursor: '12345678901' });
    expect(over.result).toEqual({
      refused: { code: 'payload_too_large', errors: [{ pointer: '/cursor' }] },
    });
    expect(over.reasons).toEqual(['member_too_large']);
  });
});

describe("CG-TD-D2 B: the caller's body validator, in step 6", () => {
  it('its errors are malformed_request at their pointers, reason schema', async () => {
    const r = await admit(FORM, { draft: draft(), limit: 0, from: 'x' });
    expect(r.result).toEqual({
      refused: { code: 'malformed_request', errors: [{ pointer: '/limit' }, { pointer: '/to' }] },
    });
    expect(r.reasons).toEqual(['schema']);
  });

  it('it is given the body', async () => {
    const seen: unknown[] = [];
    const form: BodyForm = {
      ...FORM,
      validate: (body) => {
        seen.push(body);
        return [];
      },
    };
    const body = { draft: draft(), limit: 2 };
    await admit(form, body);
    expect(seen).toEqual([body]);
  });

  it('a validator failure stops before step 7: no seal checked, no facts read', async () => {
    const r = await admit(FORM, { draft: draft({ inbound: forged }), limit: 0 });
    expect(r.result).toEqual({
      refused: { code: 'malformed_request', errors: [{ pointer: '/limit' }] },
    });
    expect(r.reads).toBe(0);
    // The control: the same forged context with a valid body is refused at step 7.
    const control = await admit(FORM, { draft: draft({ inbound: forged }), limit: 1 });
    expect(control.result).toMatchObject({ refused: { code: 'invalid_inbound_context' } });
  });

  it("its errors and the draft's other failures are listed together, by pointer", async () => {
    const body = { draft: draft({ traceContext: { traceparent: 'nope' } }), limit: 0 };
    const { result } = await admit(FORM, body);
    expect(result).toMatchObject({ refused: { code: 'malformed_request' } });
    const pointers = (result as { refused: { errors: { pointer: string }[] } }).refused.errors.map(
      (e) => e.pointer,
    );
    expect(pointers).toContain('/limit');
    expect(pointers.some((p) => p.startsWith('/draft/traceContext'))).toBe(true);
    expect([...pointers].sort()).toEqual(pointers);
  });

  it('a missing required member and its errors are listed together, at most 10', async () => {
    const many: BodyForm = {
      draft: 'draft',
      members: [{ name: 'payload' }],
      validate: () => Array.from({ length: 12 }, (_, i) => ({ pointer: `/v${i + 10}` })),
    };
    const { result } = await admit(many, { draft: draft() });
    const errors = (result as { refused: { errors: { pointer: string }[] } }).refused.errors;
    expect(errors.map((e) => e.pointer)).toEqual([
      '/payload',
      ...Array.from({ length: 9 }, (_, i) => `/v${i + 10}`),
    ]);
  });

  it('a stamped draft field wins over a validator failure', async () => {
    expect((await admit(FORM, { draft: draft({ scope: {} }), limit: 0 })).result).toEqual({
      refused: { code: 'stamped_field_set', errors: [{ pointer: '/draft/scope' }] },
    });
  });

  it('an unknown member wins over a validator failure', async () => {
    expect((await admit(FORM, { draft: draft(), limit: 0, extra: 1 })).result).toEqual({
      refused: { code: 'unknown_field', errors: [{ pointer: '/extra' }] },
    });
  });
});
