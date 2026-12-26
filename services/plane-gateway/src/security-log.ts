// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's log helper (BR-TD-31; NFR-TD-17; SECURITY-03): @soorma/service-kit's,
// typed by S5's security events, and U3's security-log port (envelopeRefused).
// An event names E, the logical agent and the asserted instance once known,
// the contract code, the check step, the internal reason, and counts, each a
// JSON value. There is no field for a span's content, an attribute value, the
// body, the credential or the cursor, so none can reach a log by mistake.
//
// Drop warnings (BR-TD-10) carry a pointer and what was dropped, never a value.
// **CG-TD-C7 E**: in the pointer, a member name the agent sent is written as
// it is only when it is an index or a field name of OTLP 1.12.0; any other
// name is written as its length, `<undefined, 17 chars>`, so a secret sent as
// a member name, or a 10 MB name, never reaches the log.
import { ConsoleLogger } from '@nestjs/common';
import type { EnvelopeRefusedEvent, SecurityLog as EnvelopeSecurityLog } from '@soorma/authority';
import { SecurityLog as ServiceSecurityLog, type LogSink } from '@soorma/service-kit/http';
import type { DropWarning } from '@soorma/trace';

export type { LogSink } from '@soorma/service-kit/http';

export const SECURITY_EVENTS = [
  'spans.accepted',
  'spans.refused',
  'spans.dropped',
  'traces.read_denied',
  'envelope.refused',
  'store.unavailable',
  'throttle.refused',
] as const;

export type SecurityEvent = (typeof SECURITY_EVENTS)[number];

/** Fixed operational messages: the only free text the service logs. */
export type Notice = 'started' | 'stopping';

/** The limits an overload names in throttle.refused (NFR-TD-17). */
export type Limit = 'requests' | 'bytes' | 'reads' | 'deadline';

/**
 * Every field name of OTLP 1.12.0's trace export, in its JSON name and its
 * original proto name (CG-TD-C7 E), taken from the four files at the span
 * contract's pin, open-telemetry/opentelemetry-proto
 * 0373fe874d44dc914aff4d7e9bc1e064d4a10a50:
 * - opentelemetry/proto/trace/v1/trace.proto
 * - opentelemetry/proto/common/v1/common.proto
 * - opentelemetry/proto/resource/v1/resource.proto
 * - opentelemetry/proto/collector/trace/v1/trace_service.proto
 * Each message field, as [JSON name, proto name]: 45 fields, 73 names. A fixed
 * list, never extended at run time.
 */
export const OTLP_FIELD_NAMES: readonly (readonly [string, string])[] = Object.freeze([
  ['arrayValue', 'array_value'],
  ['attributes', 'attributes'],
  ['boolValue', 'bool_value'],
  ['bytesValue', 'bytes_value'],
  ['code', 'code'],
  ['descriptionKeys', 'description_keys'],
  ['doubleValue', 'double_value'],
  ['droppedAttributesCount', 'dropped_attributes_count'],
  ['droppedEventsCount', 'dropped_events_count'],
  ['droppedLinksCount', 'dropped_links_count'],
  ['endTimeUnixNano', 'end_time_unix_nano'],
  ['entityRefs', 'entity_refs'],
  ['errorMessage', 'error_message'],
  ['events', 'events'],
  ['flags', 'flags'],
  ['idKeys', 'id_keys'],
  ['intValue', 'int_value'],
  ['key', 'key'],
  ['keyStrindex', 'key_strindex'],
  ['kind', 'kind'],
  ['kvlistValue', 'kvlist_value'],
  ['links', 'links'],
  ['message', 'message'],
  ['name', 'name'],
  ['parentSpanId', 'parent_span_id'],
  ['partialSuccess', 'partial_success'],
  ['rejectedSpans', 'rejected_spans'],
  ['resource', 'resource'],
  ['resourceSpans', 'resource_spans'],
  ['schemaUrl', 'schema_url'],
  ['scope', 'scope'],
  ['scopeSpans', 'scope_spans'],
  ['spanId', 'span_id'],
  ['spans', 'spans'],
  ['startTimeUnixNano', 'start_time_unix_nano'],
  ['status', 'status'],
  ['stringValue', 'string_value'],
  ['stringValueStrindex', 'string_value_strindex'],
  ['timeUnixNano', 'time_unix_nano'],
  ['traceId', 'trace_id'],
  ['traceState', 'trace_state'],
  ['type', 'type'],
  ['value', 'value'],
  ['values', 'values'],
  ['version', 'version'],
] as const);

const ALLOWED: ReadonlySet<string> = new Set(OTLP_FIELD_NAMES.flat());
const INDEX = /^(0|[1-9][0-9]*)$/;

/** A string's length in code points, counted without copying it (a name may be 10 MB). */
function codePoints(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const d = s.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) i += 1;
    }
    n += 1;
  }
  return n;
}

/** A JSON Pointer segment, unescaped (RFC 6901). */
const unescape = (segment: string): string => segment.replace(/~1/g, '/').replace(/~0/g, '~');

/**
 * A drop warning's pointer as logged (CG-TD-C7 E): each index and each OTLP
 * field name as it is; any other segment as `<undefined, N chars>`, N its
 * length in code points, unescaped.
 */
export function loggedPointer(pointer: string): string {
  if (pointer === '') return '';
  return pointer
    .slice(1)
    .split('/')
    .map((segment) => {
      if (INDEX.test(segment)) return segment;
      const name = unescape(segment);
      if (ALLOWED.has(name)) return segment;
      return `<undefined, ${codePoints(name)} chars>`;
    })
    .reduce((out, s) => `${out}/${s}`, '');
}

/** What an event may carry: identifiers, codes and counts, never content. */
export interface AgentFields {
  /** The verified logical agent identifier. */
  readonly agent?: string;
  /** The asserted instance identifier. */
  readonly instance?: string;
  /** The contract code. */
  readonly code?: string;
  /** The check step of a refusal (errors.md, Check order). */
  readonly step?: number;
  /** The internal reason, never in a response. */
  readonly reason?: string;
  /** spans.accepted: the counts only. */
  readonly counts?: {
    readonly accepted: number;
    readonly rejected: number;
    readonly droppedBySampling: number;
    readonly alreadyRecorded: number;
  };
}

export class SecurityLog
  extends ServiceSecurityLog<SecurityEvent, Notice>
  implements EnvelopeSecurityLog
{
  private readonly out: LogSink;
  private readonly environment: string | undefined;

  constructor(
    sink: LogSink = new ConsoleLogger('plane-gateway', { json: true }),
    environment?: string,
  ) {
    super(sink);
    this.out = sink;
    this.environment = environment;
  }

  /** An event about an agent in E, naming the agent and instance as values. */
  agentEvent(name: SecurityEvent, requestId: string, fields: AgentFields = {}): void {
    this.out.log({
      event: name,
      requestId,
      ...(this.environment === undefined ? {} : { environment: this.environment }),
      ...(fields.agent === undefined ? {} : { agent: fields.agent }),
      ...(fields.instance === undefined ? {} : { instance: fields.instance }),
      ...(fields.code === undefined ? {} : { code: fields.code }),
      ...(fields.step === undefined ? {} : { step: fields.step }),
      ...(fields.reason === undefined ? {} : { reason: fields.reason }),
      ...(fields.counts === undefined ? {} : { counts: { ...fields.counts } }),
    });
  }

  /** An overload, naming its limit (NFR-TD-17). */
  overload(requestId: string, limit: Limit): void {
    this.event('throttle.refused', requestId, { code: limit });
  }

  /** A drop warning (BR-TD-10): the pointer as CG-TD-C7 E writes it, and what was dropped. */
  dropped(requestId: string | undefined, warning: DropWarning): void {
    this.out.log({
      event: 'spans.dropped',
      ...(requestId === undefined ? {} : { requestId }),
      ...(this.environment === undefined ? {} : { environment: this.environment }),
      pointer: loggedPointer(warning.pointer),
      member: warning.member,
    });
  }

  /** U3's port (NFR-AE-20): one event per refusal from `admit`. */
  envelopeRefused(event: EnvelopeRefusedEvent): void {
    this.agentEvent('envelope.refused', event.requestId, {
      agent: event.agent,
      instance: event.instance,
      code: event.code,
      reason: event.reason,
    });
  }
}
