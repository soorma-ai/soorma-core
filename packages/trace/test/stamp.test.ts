// SPDX-License-Identifier: FSL-1.1-ALv2
//
// G3.2: the stamps (BR-TD-13, 27; L1 rows 2, 3; I3; TC-TD-001's resource-claims case): from the
// verified credential and the submission only, never from the item; rendered as the seven
// soorma.* span attributes span contract v1 §Reserved names lists.
import { describe, expect, it } from 'vitest';
import { renderStamps, stampsFor, unixNano } from '../src/stamp.ts';

const E = { organization: 'o1', project: 'p1', environment: 'e' };
const submitter = { registration: 'agent-a', instance: 'i-1' };
const recordedAt = new Date('2026-12-25T10:00:00.123Z');

describe('stamping (BR-TD-13; I3)', () => {
  it('every stamp from the credential and the submission: no item is an input', () => {
    expect(stampsFor(E, submitter, 'captured', recordedAt, 1)).toEqual({
      environment: 'e',
      logicalAgent: 'agent-a',
      instance: 'i-1',
      itemClass: 'asserted',
      contentState: 'captured',
      recordedAt,
      spanContractVersion: 1,
    });
    // stampsFor takes no item, so a resource claiming service.instance.id or gen_ai.agent.id
    // cannot reach a stamp (TC-TD-001's resource-claims case at ingest is in ingest.test.ts).
    expect(stampsFor.length).toBe(5);
  });

  it('soorma.environment is the environment identifier alone (CG-TD-C3 A)', () => {
    expect(stampsFor(E, submitter, 'captured', recordedAt, 1).environment).toBe('e');
  });
});

describe('the rendered stamps (BR-TD-27)', () => {
  it('the seven soorma.* attributes, in §Reserved names’ order and types', () => {
    const stamps = stampsFor(E, submitter, 'not_captured', recordedAt, 1);
    expect(renderStamps(stamps, '1798200000123456000')).toEqual([
      { key: 'soorma.environment', value: { stringValue: 'e' } },
      { key: 'soorma.logical_agent', value: { stringValue: 'agent-a' } },
      { key: 'soorma.instance', value: { stringValue: 'i-1' } },
      { key: 'soorma.class', value: { stringValue: 'asserted' } },
      { key: 'soorma.content_state', value: { stringValue: 'not_captured' } },
      { key: 'soorma.recorded_at', value: { intValue: '1798200000123456000' } },
      { key: 'soorma.span_contract_version', value: { intValue: '1' } },
    ]);
  });

  it('recorded at in Unix nanoseconds, exact, from the store’s microseconds', () => {
    expect(unixNano('1798200000123456')).toBe('1798200000123456000');
    expect(unixNano('0')).toBe('0');
    expect(() => unixNano('1.5')).toThrow();
  });
});
