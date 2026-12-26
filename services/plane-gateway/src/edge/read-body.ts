// SPDX-License-Identifier: FSL-1.1-ALv2
//
// readTraces' body at check step 6 (BR-TD-23, 25; NFR-TD-10; CG-TD-D2 B): P3's
// Body Form with the draft in `draft` and the read's members, every one
// optional, judged with the draft under errors.md's precedence (stamped, then
// unknown, then any other). The members are validated against the contract's
// TraceReadRequest (exactly one selection, each bound, the cursor's form), and
// `from` before `to` in code, as the contract says. Draft errors and unknown
// members are P3's to report, so the validator leaves them out.
import type { BodyForm, BodyValidator } from '@soorma/authority';
import type { Selection } from '@soorma/trace';
import type { ContractValidator } from '../contract-validator.ts';

/** TraceReadRequest's members beside the draft (plane-gateway.openapi.yaml). */
export const READ_MEMBERS = Object.freeze([
  'traceId',
  'from',
  'to',
  'logicalAgents',
  'kinds',
  'limit',
  'cursor',
] as const);

const MEMBERS: ReadonlySet<string> = new Set(READ_MEMBERS);

const RFC3339 =
  /^([0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2})(?:\.([0-9]{1,9}))?(Z|[+-][0-9]{2}:[0-9]{2})$/;

/** An RFC 3339 instant as nanoseconds since the epoch, or undefined if it names none. */
export function instantNs(text: string): bigint | undefined {
  const m = RFC3339.exec(text);
  if (!m) return undefined;
  const ms = Date.parse(`${m[1]}${m[3]}`);
  if (Number.isNaN(ms)) return undefined;
  return BigInt(ms) * 1_000_000n + BigInt((m[2] ?? '').padEnd(9, '0'));
}

/** The validator S5 hands P3: the contract's rules over the read's own members. */
export function readValidator(contract: ContractValidator): BodyValidator {
  return (body) => {
    const errors = contract.validate('TraceReadRequest', body).filter((e) => {
      const pointer = e.pointer ?? '';
      if (pointer === '/draft' || pointer.startsWith('/draft/')) return false;
      // An unknown top-level member is P3's unknown_field.
      const top = pointer.split('/')[1];
      return pointer === '' || top === undefined || MEMBERS.has(top);
    });
    if (errors.length === 0 && typeof body.from === 'string' && typeof body.to === 'string') {
      const from = instantNs(body.from);
      const to = instantNs(body.to);
      if (from === undefined || to === undefined || from >= to)
        return [{ pointer: '/from', detail: 'from must be before to' }];
    }
    return errors.map((e) => ({ ...(e.pointer === undefined ? {} : { pointer: e.pointer }) }));
  };
}

export function readBodyForm(contract: ContractValidator): BodyForm {
  return Object.freeze({
    draft: 'draft',
    members: READ_MEMBERS.map((name) => Object.freeze({ name, optional: true })),
    validate: readValidator(contract),
  });
}

/** The selection and paging of a body P3 has admitted. */
export function readRequestOf(body: Record<string, unknown>): {
  selection: Selection;
  cursor?: string;
  limit?: number;
} {
  const selection: Selection =
    typeof body.traceId === 'string'
      ? { traceId: body.traceId }
      : {
          from: body.from as string,
          to: body.to as string,
          ...(Array.isArray(body.logicalAgents)
            ? { logicalAgents: body.logicalAgents as string[] }
            : {}),
          ...(Array.isArray(body.kinds) ? { kinds: body.kinds as string[] } : {}),
        };
  return {
    selection,
    ...(typeof body.cursor === 'string' ? { cursor: body.cursor } : {}),
    ...(typeof body.limit === 'number' ? { limit: body.limit } : {}),
  };
}
