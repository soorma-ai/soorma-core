// SPDX-License-Identifier: FSL-1.1-ALv2
//
// CG-TD-C7 E (RV120): a drop warning's pointer as S5 logs it. A member name
// the agent sent is written as it is only when it is an index or a field name
// of OTLP 1.12.0 (the four proto files at the span contract's pin, both name
// forms); any other name is written as its length. packages/trace's
// DropWarning is unchanged: the pointer is rewritten only where S5 logs it.
import { describe, expect, it } from 'vitest';
import { loggedPointer, OTLP_FIELD_NAMES, SecurityLog } from '../src/security-log.ts';
import { CapturedLog } from './support.ts';

const SPAN = '/resourceSpans/0/scopeSpans/1/spans/2';

describe('CG-TD-C7 E: the pointer of a drop warning, as logged', () => {
  it('a secret-shaped member name is written as its length', () => {
    // Secret-shaped, and a placeholder: no provider's prefix or token format.
    const secret = 'Authorization: Bearer PLACEHOLDER-not-a-real-token';
    const logged = loggedPointer(`${SPAN}/${secret}`);
    expect(logged).toBe(`${SPAN}/<undefined, ${secret.length} chars>`);
    expect(logged).not.toContain(secret);
  });

  it('a 10 MB member name is written as its length', () => {
    const huge = 'x'.repeat(10 * 1024 * 1024);
    const logged = loggedPointer(`${SPAN}/attributes/0/value/${huge}`);
    expect(logged).toBe(`${SPAN}/attributes/0/value/<undefined, ${huge.length} chars>`);
    expect(logged.length).toBeLessThan(200);
  });

  it('entityRefs, an OTLP 1.12.0 field v1 does not define, is written as it is', () => {
    expect(loggedPointer('/resourceSpans/0/resource/entityRefs')).toBe(
      '/resourceSpans/0/resource/entityRefs',
    );
    // Its original proto name too (ProtoJSON parsers accept it).
    expect(loggedPointer('/resourceSpans/0/resource/entity_refs')).toBe(
      '/resourceSpans/0/resource/entity_refs',
    );
  });

  it('indexes and the names v1 defines are written as they are; an escaped name is unescaped to count', () => {
    expect(loggedPointer(`${SPAN}/attributes/3/value/stringValueStrindex`)).toBe(
      `${SPAN}/attributes/3/value/stringValueStrindex`,
    );
    expect(loggedPointer(`${SPAN}/a~1b~0c`)).toBe(`${SPAN}/<undefined, 5 chars>`);
    expect(loggedPointer(`${SPAN}/\u{1F600}`)).toBe(`${SPAN}/<undefined, 1 chars>`);
  });

  it('the fixed list holds 45 fields, both forms of each', () => {
    expect(OTLP_FIELD_NAMES).toHaveLength(45);
    expect(new Set(OTLP_FIELD_NAMES.flat()).size).toBe(73);
    expect(OTLP_FIELD_NAMES).toContainEqual(['entityRefs', 'entity_refs']);
  });

  it('the spans.dropped event carries the rewritten pointer and the member kind, nothing else', () => {
    const sink = new CapturedLog();
    const log = new SecurityLog(sink, 'e');
    log.dropped('r-1', { pointer: `${SPAN}/password=hunter2`, member: 'undefined' });
    expect(sink.events()).toEqual([
      {
        event: 'spans.dropped',
        requestId: 'r-1',
        environment: 'e',
        pointer: `${SPAN}/<undefined, 16 chars>`,
        member: 'undefined',
      },
    ]);
    expect(sink.lines.join('')).not.toContain('hunter2');
  });
});
