// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The judge (BR-TD-05 to 12; DO-9): each item of a submission accepted or
// rejected under span contract v1, in submission order.
//
// - The item bound first (BR-TD-05): items are counted over every entry of
//   every spans array in document order; from the (bound + 1)th on, each is
//   beyond_bound and not judged.
// - Each item within the bound is judged on its own: its resource, its scope
//   and its span, validated as a one-item request against the contract's
//   compiled schema. Every error of that validation is the item's, so a
//   resource's or a scope's failure rejects every item under it (BR-TD-08).
// - Errors map to reasons through the one shared table (BR-TD-06); a lone
//   surrogate anywhere in the item is `type` (BR-TD-09); the content budget
//   is judged after the schema, one value at a time, by RFC 8785 bytes (DO-9).
//   The item's reason is the first in SC §Item judgement's order (BR-TD-07).
//   An error the table does not map is a defect and throws: the judge fails
//   closed, never accepting what it cannot explain.
// - An accepted item is normalized for recording (BR-TD-10): members the
//   schema does not define, stringValueStrindex and keyStrindex, and any
//   attribute keyed "" are dropped, each with a warning naming its pointer,
//   never a value. The body is never changed in place.
import type { ErrorObject } from 'ajv';
import { reasonOf, wireReason, type Reason } from '@soorma/contract/span-contract';
import { canonicalize } from '@soorma/jcs';
import { BOUNDS } from './bounds.ts';
import { isPlatformCallName, spanContract, type SpanContract } from './contract.ts';

/** The recognised kinds (BR-TD-25), and `unrecognised`. */
export type RecognisedKind =
  | 'agent_invocation'
  | 'model_call'
  | 'tool_call'
  | 'publish'
  | 'delivery_processing'
  | 'platform_call'
  | 'continuation'
  | 'unrecognised';

type Json = Record<string, unknown>;

/** An item as it is recorded: OTLP JSON shapes, after BR-TD-10's drops. */
export interface RecordableItem {
  readonly resource: Json;
  readonly scope: Json;
  readonly span: Json;
}

interface Placed {
  /** The item's place in submission order, from 0. */
  readonly index: number;
  /** `/resourceSpans/{r}/scopeSpans/{s}/spans/{i}`. */
  readonly pointer: string;
}

export type ItemOutcome =
  | (Placed & {
      readonly outcome: 'accepted';
      readonly traceId: string;
      readonly spanId: string;
      readonly kind: RecognisedKind;
      readonly item: RecordableItem;
    })
  | (Placed & {
      readonly outcome: 'rejected';
      /** The wire reason (BR-TD-07). */
      readonly reason: string;
      readonly traceId?: string;
      readonly spanId?: string;
    });

/** A member dropped before recording (BR-TD-10): its pointer in the body, never its value. */
export interface DropWarning {
  readonly pointer: string;
  readonly member: 'undefined' | 'strindex' | 'empty-key';
}

/** An error the reason table cannot explain: a defect, so the submission fails, never passes. */
export class JudgeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'JudgeError';
  }
}

const isObject = (v: unknown): v is Json =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const listOf = (v: unknown, key: string): unknown[] =>
  isObject(v) && Array.isArray(v[key]) ? v[key] : [];

/**
 * SC §Item judgement's order: steps 1 to 8, and within a step its reasons in the order the text
 * gives them. Step 8's `missing-member` is a continuation's parent, told apart by its schema path.
 */
const STEP: Record<Reason, number> = {
  'missing-member': 1,
  type: 2,
  'identifier-malformed': 3,
  'identifier-zero': 3.1,
  'member-over-bound': 4,
  'reserved-attribute': 5,
  'attribute-key-repeated': 6,
  'reserved-event-name': 7,
  'continuation-member': 8.1,
  'required-attribute-missing': 8.2,
};
const CONTINUATION_PARENT = /\/then\/(required$|properties\/parentSpanId\/)/;
const stepOf = (reason: Reason, error?: ErrorObject): number =>
  reason === 'missing-member' && error && CONTINUATION_PARENT.test(error.schemaPath)
    ? 8
    : STEP[reason];

/** The recognitions by attribute (SC §Kinds), by the conventions' operation values. */
const BY_ATTRIBUTE: Record<string, Record<string, RecognisedKind>> = {
  'gen_ai.operation.name': {
    invoke_agent: 'agent_invocation',
    chat: 'model_call',
    generate_content: 'model_call',
    text_completion: 'model_call',
    realtime_inference: 'model_call',
    execute_tool: 'tool_call',
  },
  'messaging.operation.type': { send: 'publish', receive: 'delivery_processing' },
};

/** SC §Kinds' table order, then §Platform calls and §Continuation (CG-TD-C5 A). */
const KIND_ORDER: readonly RecognisedKind[] = [
  'agent_invocation',
  'model_call',
  'tool_call',
  'publish',
  'delivery_processing',
  'platform_call',
  'continuation',
];

/** Fails closed if the schema recognises a (key, value) the table above does not name. */
function checkRecognitions(contract: SpanContract): void {
  const inSchema = contract.recognitions.flatMap(({ key, values }) =>
    values.map((v) => `${key}=${v}`),
  );
  const inTable = Object.entries(BY_ATTRIBUTE).flatMap(([key, values]) =>
    Object.keys(values).map((v) => `${key}=${v}`),
  );
  if (inSchema.sort().join('\n') !== inTable.sort().join('\n')) {
    throw new Error('the schema’s recognitions and the judge’s kinds differ');
  }
}

/** True if any string or member name under `root` holds a lone surrogate. Iterative. */
function hasLoneSurrogate(root: unknown): boolean {
  const stack: unknown[] = [root];
  while (stack.length > 0) {
    const v = stack.pop();
    if (typeof v === 'string') {
      if (!v.isWellFormed()) return true;
    } else if (Array.isArray(v)) {
      for (const x of v) stack.push(x);
    } else if (isObject(v)) {
      for (const [k, x] of Object.entries(v)) {
        if (!k.isWellFormed()) return true;
        stack.push(x);
      }
    }
  }
  return false;
}

export interface Judge {
  /**
   * Judges every item of `body` under span contract `version`, in submission order. `warn` receives
   * each drop once per pointer.
   */
  judge(body: unknown, version: number, warn: (warning: DropWarning) => void): ItemOutcome[];
}

export function createJudge(contract: SpanContract = spanContract()): Judge {
  checkRecognitions(contract);

  const wellFormed = (fn: typeof contract.traceIdentifier, v: unknown): v is string =>
    typeof v === 'string' && fn(v) === true && /[^0]/.test(v);

  const identifiers = (span: unknown): { traceId?: string; spanId?: string } => {
    const s = isObject(span) ? span : {};
    return {
      ...(wellFormed(contract.traceIdentifier, s.traceId) ? { traceId: s.traceId } : {}),
      ...(wellFormed(contract.spanIdentifier, s.spanId) ? { spanId: s.spanId } : {}),
    };
  };

  /** The first reason in judgement order, or undefined when the item is well-formed. */
  const reasonFor = (request: Json, rs: Json, ss: Json, span: unknown): Reason | undefined => {
    let best: { reason: Reason; step: number } | undefined;
    const consider = (reason: Reason, error?: ErrorObject): void => {
      const step = stepOf(reason, error);
      if (!best || step < best.step) best = { reason, step };
    };
    if (!contract.validate(request)) {
      for (const error of contract.validate.errors ?? []) {
        const reason = reasonOf(error);
        if (reason === undefined) {
          throw new JudgeError(`no reason-table row for ${error.keyword} at ${error.schemaPath}`);
        }
        if (reason !== 'drop') consider(reason, error);
      }
    }
    // The item is its resource group less its other scope groups, its scope group less its other
    // spans, and its span: a lone surrogate in any of them is the item's.
    const except = (o: Json, key: string): Json =>
      Object.fromEntries(Object.entries(o).filter(([k]) => k !== key));
    if (hasLoneSurrogate([except(rs, 'scopeSpans'), except(ss, 'spans'), span])) {
      consider('type');
    } else if (isObject(span)) {
      // Step 4, after the schema: each content key's value against Bc, in RFC 8785 bytes.
      for (const a of listOf(span, 'attributes')) {
        if (!isObject(a) || typeof a.key !== 'string' || !contract.contentKeys.has(a.key)) continue;
        let bytes: number;
        try {
          bytes = canonicalize(a.value).bytes.length;
        } catch {
          // No RFC 8785 form (a non-finite number): not of its type.
          consider('type');
          continue;
        }
        if (bytes > BOUNDS.contentBudget) consider('member-over-bound');
      }
    }
    return best?.reason;
  };

  const recognise = (span: Json): RecognisedKind => {
    const kinds = new Set<RecognisedKind>();
    for (const a of listOf(span, 'attributes')) {
      if (!isObject(a) || typeof a.key !== 'string') continue;
      const table = BY_ATTRIBUTE[a.key];
      const value = isObject(a.value) ? a.value.stringValue : undefined;
      if (table && typeof value === 'string' && Object.hasOwn(table, value))
        kinds.add(table[value]!);
    }
    const name = typeof span.name === 'string' ? span.name : '';
    if (span.kind === 3 && isPlatformCallName(contract, name)) kinds.add('platform_call');
    if (span.kind === 1 && contract.continuationName.test(name)) kinds.add('continuation');
    // CG-TD-C5 A: an item matching more than one recognition takes the first of its kinds in SC
    // §Kinds' order (the seam: written into span-contract.md §Kinds at its next change).
    return KIND_ORDER.find((k) => kinds.has(k)) ?? 'unrecognised';
  };

  return {
    judge(body, version, warn) {
      if (version !== BOUNDS.spanContractVersion) {
        throw new JudgeError(`span contract version ${version} is not judged here`);
      }
      const warned = new Set<string>();
      const drop = (pointer: string, member: DropWarning['member']): void => {
        if (warned.has(pointer)) return;
        warned.add(pointer);
        warn({ pointer, member });
      };
      const n = new Normalizer(contract, drop);
      const out: ItemOutcome[] = [];
      listOf(body, 'resourceSpans').forEach((rs, r) => {
        listOf(rs, 'scopeSpans').forEach((ss, s) => {
          listOf(ss, 'spans').forEach((span, i) => {
            const index = out.length;
            const pointer = `/resourceSpans/${r}/scopeSpans/${s}/spans/${i}`;
            if (index >= BOUNDS.itemBound) {
              out.push({ index, pointer, outcome: 'rejected', reason: 'beyond_bound' });
              return;
            }
            const rsObj = rs as Json;
            const ssObj = ss as Json;
            const request = {
              resourceSpans: [{ ...rsObj, scopeSpans: [{ ...ssObj, spans: [span] }] }],
            };
            const reason = reasonFor(request, rsObj, ssObj, span);
            if (reason !== undefined) {
              out.push({
                index,
                pointer,
                outcome: 'rejected',
                reason: wireReason(reason),
                ...identifiers(span),
              });
              return;
            }
            const s0 = span as Json;
            out.push({
              index,
              pointer,
              outcome: 'accepted',
              traceId: s0.traceId as string,
              spanId: s0.spanId as string,
              kind: recognise(s0),
              item: {
                resource: n.object('Resource', rsObj.resource, `/resourceSpans/${r}/resource`),
                scope: n.object(
                  'InstrumentationScope',
                  ssObj.scope,
                  `/resourceSpans/${r}/scopeSpans/${s}/scope`,
                ),
                span: n.object('Span', s0, pointer),
              },
            });
          });
        });
      });
      return out;
    },
  };
}

/**
 * BR-TD-10's normalization of a well-formed item: a copy holding only the members each `$defs`
 * entry defines, without stringValueStrindex or keyStrindex, and without any attribute keyed "".
 * The input is never changed. It is called only on items the schema accepted, so every member it
 * descends into has the shape its definition gives; the descent is bounded by the schema's depth.
 */
class Normalizer {
  private readonly contract: SpanContract;
  private readonly drop: (pointer: string, member: DropWarning['member']) => void;

  constructor(
    contract: SpanContract,
    drop: (pointer: string, member: DropWarning['member']) => void,
  ) {
    this.contract = contract;
    this.drop = drop;
  }

  /** A message of definition `def` (absent: OTLP's empty message). */
  object(def: string, value: unknown, pointer: string): Json {
    if (!isObject(value)) return {};
    const defined = this.contract.members(def);
    const out: Json = {};
    for (const [k, v] of Object.entries(value)) {
      const at = `${pointer}/${token(k)}`;
      if (!defined.has(k)) {
        this.drop(at, 'undefined');
        continue;
      }
      out[k] = this.member(def, k, v, at);
    }
    return out;
  }

  private member(def: string, key: string, v: unknown, at: string): unknown {
    switch (`${def}.${key}`) {
      case 'Resource.attributes':
      case 'InstrumentationScope.attributes':
      case 'Span.attributes':
      case 'SpanEvent.attributes':
      case 'SpanLink.attributes':
        return this.attributes(v, at);
      case 'Span.events':
        return Array.isArray(v) ? v.map((e, j) => this.object('SpanEvent', e, `${at}/${j}`)) : v;
      case 'Span.links':
        return Array.isArray(v) ? v.map((l, j) => this.object('SpanLink', l, `${at}/${j}`)) : v;
      case 'Span.status':
        return this.object('SpanStatus', v, at);
      default:
        return v;
    }
  }

  /** An attribute collection: an attribute keyed "" is dropped whole (SC §Attributes). */
  private attributes(v: unknown, at: string): unknown {
    if (!Array.isArray(v)) return v;
    const out: unknown[] = [];
    v.forEach((a, j) => {
      if (isObject(a) && a.key === '') {
        this.drop(`${at}/${j}`, 'empty-key');
        return;
      }
      out.push(this.keyValue(a, `${at}/${j}`));
    });
    return out;
  }

  private keyValue(a: unknown, at: string): unknown {
    if (!isObject(a)) return a;
    const defined = this.contract.members('KeyValue');
    const out: Json = {};
    for (const [k, v] of Object.entries(a)) {
      const p = `${at}/${token(k)}`;
      if (k === 'keyStrindex') this.drop(p, 'strindex');
      else if (!defined.has(k)) this.drop(p, 'undefined');
      else out[k] = k === 'value' ? this.anyValue(v, p) : v;
    }
    return out;
  }

  private anyValue(value: unknown, at: string): unknown {
    if (!isObject(value)) return value;
    const defined = this.contract.members('AnyValue');
    const out: Json = {};
    for (const [k, v] of Object.entries(value)) {
      const p = `${at}/${token(k)}`;
      if (k === 'stringValueStrindex') this.drop(p, 'strindex');
      else if (!defined.has(k)) this.drop(p, 'undefined');
      else if (k === 'arrayValue')
        out[k] = this.list(v, p, 'ArrayValue', (x, q) => this.anyValue(x, q));
      else if (k === 'kvlistValue')
        out[k] = this.list(v, p, 'KeyValueList', (x, q) => this.keyValue(x, q));
      else out[k] = v;
    }
    return out;
  }

  private list(
    value: unknown,
    at: string,
    def: string,
    entry: (v: unknown, at: string) => unknown,
  ): unknown {
    if (!isObject(value)) return value;
    const defined = this.contract.members(def);
    const out: Json = {};
    for (const [k, v] of Object.entries(value)) {
      const p = `${at}/${token(k)}`;
      if (!defined.has(k)) this.drop(p, 'undefined');
      else out[k] = k === 'values' && Array.isArray(v) ? v.map((x, j) => entry(x, `${p}/${j}`)) : v;
    }
    return out;
  }
}

/** RFC 6901: '~' as '~0', '/' as '~1'. */
const token = (key: string): string => key.replaceAll('~', '~0').replaceAll('/', '~1');
