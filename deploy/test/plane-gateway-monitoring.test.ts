// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U4 (Infrastructure Design §13; D-ID-TD-16; NFR-TD-17): S5's events and
// alert rules, as S4's (event-ingest-monitoring.test.ts). alerts.yaml lists
// every S5 event once; S5's overlap with S1 to S4 is exactly
// envelope.refused, store.unavailable and throttle.refused; S5's two rules
// carry their thresholds, by code (CG-TD-E10 A), both warning (CG-TD-E11 A);
// spans.accepted and spans.dropped carry none (CG-TD-E12 B); the shared rules
// count S5's events with no codes filter, and their descriptions name S5
// (CG-TD-E7 A, E12 B); S5 emits every event and every overload limit in its
// source. Nothing evaluates them in M2 (SECURITY-14, carried).
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { SECURITY_EVENTS as S1_EVENTS } from '../../services/org-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S2_EVENTS } from '../../services/control-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S3_EVENTS } from '../../services/data-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S4_EVENTS } from '../../services/event-ingest/src/security-log.ts';
import { SECURITY_EVENTS as S5_EVENTS } from '../../services/plane-gateway/src/security-log.ts';

const root = resolve(import.meta.dirname, '../..');
const dir = join(root, 'deploy/monitoring');

interface Rule {
  id: string;
  event: string;
  groupBy: string;
  codes?: string[];
  threshold: { count: number; windowMinutes: number };
  severity: string;
  description: string;
}
const text = readFileSync(join(dir, 'alerts.yaml'), 'utf8');
const alerts = parse(text) as { events: string[]; rules: Rule[] };
const schema = JSON.parse(readFileSync(join(dir, 'alerts.schema.json'), 'utf8')) as object;
const rule = (id: string): Rule | undefined => alerts.rules.find((r) => r.id === id);

/** S5's overload limits (security-log.ts's Limit; NFR-TD-17). */
const LIMITS = ['requests', 'bytes', 'reads', 'deadline'] as const;

const src = join(root, 'services/plane-gateway/src');
const source = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.ts') && !f.endsWith('security-log.ts'))
  .map((f) => readFileSync(join(src, f), 'utf8'))
  .join('\n')
  // The security log's own methods emit spans.dropped, envelope.refused and throttle.refused.
  .concat(readFileSync(join(src, 'security-log.ts'), 'utf8').split('SECURITY_EVENTS')[2] ?? '');

describe('D-ID-TD-16: S5’s events and alert rules, the overlap pinned', () => {
  it('the file validates; every S5 event is listed exactly once', () => {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    expect(ajv.validate(schema, alerts), ajv.errorsText()).toBe(true);
    for (const event of S5_EVENTS)
      expect(
        alerts.events.filter((e) => e === event),
        event,
      ).toHaveLength(1);
  });

  it('S5’s overlap with S1 to S4 is exactly envelope.refused, store.unavailable and throttle.refused', () => {
    const others = new Set<string>([...S1_EVENTS, ...S2_EVENTS, ...S3_EVENTS, ...S4_EVENTS]);
    expect(S5_EVENTS.filter((e) => others.has(e)).sort()).toEqual([
      'envelope.refused',
      'store.unavailable',
      'throttle.refused',
    ]);
  });

  it('S5’s two rules: 20 in 5 minutes, by code, warning', () => {
    for (const [id, event] of [
      ['spans-refused-burst', 'spans.refused'],
      ['traces-read-denied-burst', 'traces.read_denied'],
    ] as const) {
      expect(rule(id), id).toMatchObject({
        event,
        groupBy: 'code',
        threshold: { count: 20, windowMinutes: 5 },
        severity: 'warning',
      });
      expect(rule(id)?.codes, id).toBeUndefined();
    }
  });

  it('spans.accepted and spans.dropped carry no rule', () => {
    for (const event of ['spans.accepted', 'spans.dropped'])
      expect(
        alerts.rules.filter((r) => r.event === event).map((r) => r.id),
        event,
      ).toEqual([]);
  });

  it('the shared rules count S5’s events unfiltered, and their descriptions name S5', () => {
    expect(rule('env-store-unavailable')).toMatchObject({ event: 'store.unavailable' });
    expect(rule('env-store-unavailable')?.codes).toBeUndefined();
    expect(rule('throttle-refused')).toMatchObject({
      event: 'throttle.refused',
      groupBy: 'environment',
      threshold: { count: 1, windowMinutes: 5 },
      severity: 'warning',
    });
    expect(rule('throttle-refused')?.codes).toBeUndefined();
    for (const service of ['S2', 'S4', 'S5'])
      expect(rule('throttle-refused')?.description, service).toContain(service);
    // The comment above the rule names S5's four codes (CG-TD-E7 A).
    const before = text.slice(0, text.indexOf('- id: throttle-refused'));
    const comment = before.slice(before.lastIndexOf('\n\n'));
    for (const limit of LIMITS) expect(comment, limit).toContain(`\`${limit}\``);
    expect(rule('envelope-refused-burst')).toMatchObject({
      event: 'envelope.refused',
      groupBy: 'code',
      threshold: { count: 20, windowMinutes: 5 },
    });
    expect(rule('envelope-refused-burst')?.codes).toBeUndefined();
    expect(rule('envelope-refused-burst')?.description).toContain('S5');
  });

  it('every S5 event, and every overload limit, is emitted in S5’s source', () => {
    for (const event of S5_EVENTS) expect(source, event).toContain(`'${event}'`);
    for (const limit of LIMITS)
      expect(source, limit).toMatch(new RegExp(`overload\\([^)]*'${limit}'\\)`));
  });
});
