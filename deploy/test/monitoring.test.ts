// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The monitoring files as a whole (TC-EHA-087; U4 Infrastructure Design §9;
// D-CG-EHA-17): both validate against their schemas; `events` is exactly the
// union of every service's security events (S1's, S2's, and, since U6, S3's,
// each name once); every rule and panel names one of them; U4's five rules
// carry §9's thresholds; and each S2 event has a panel grouped by environment.
// S1's and S2's events are disjoint; S3 shares exactly NFR-AC-22's four names
// with them. M2 U5 (Infrastructure Design §9): S2's three trace rules carry
// their thresholds, and S2's four trace events each have a panel. Nothing
// evaluates them in M1 (SECURITY-14, the user's decision).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { SECURITY_EVENTS as S1_EVENTS } from '../../services/org-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S2_EVENTS } from '../../services/control-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S3_EVENTS } from '../../services/data-gateway/src/security-log.ts';
import { SECURITY_EVENTS as S4_EVENTS } from '../../services/event-ingest/src/security-log.ts';
import { SECURITY_EVENTS as S5_EVENTS } from '../../services/plane-gateway/src/security-log.ts';

const dir = resolve(import.meta.dirname, '../monitoring');
const load = (name: string): unknown => parse(readFileSync(join(dir, name), 'utf8')) as unknown;
const schema = (name: string): object =>
  JSON.parse(readFileSync(join(dir, name), 'utf8')) as object;

interface Alerts {
  events: string[];
  rules: {
    id: string;
    event: string;
    groupBy: string;
    threshold: { count: number; windowMinutes: number };
    severity: string;
    codes?: string[];
  }[];
}
interface Dashboard {
  panels: { events: string[]; groupBy?: string }[];
}

const alerts = load('alerts.yaml') as Alerts;
const dashboard = load('dashboard.yaml') as Dashboard;
const union: string[] = [...S1_EVENTS, ...S2_EVENTS];
/** Every service's events, each name once (U6: S3 shares four of S2's names). */
const all: string[] = [...new Set([...union, ...S3_EVENTS, ...S4_EVENTS, ...S5_EVENTS])];

describe('TC-EHA-087: the monitoring files validate, and name only defined events', () => {
  it('validate against their schemas', () => {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    expect(ajv.validate(schema('alerts.schema.json'), alerts), ajv.errorsText()).toBe(true);
    expect(ajv.validate(schema('dashboard.schema.json'), dashboard), ajv.errorsText()).toBe(true);
  });

  it("list exactly the union of S1's to S5's events, each once", () => {
    expect(new Set(union).size).toBe(union.length);
    expect(S3_EVENTS.filter((e) => union.includes(e)).sort()).toEqual(
      ['credential.issued', 'credential.renewed', 'store.unavailable', 'throttle.refused'].sort(),
    );
    // U7: S4 shares exactly store.unavailable and throttle.refused with S1 to S3.
    expect(S4_EVENTS.filter((e) => [...union, ...S3_EVENTS].includes(e)).sort()).toEqual(
      ['store.unavailable', 'throttle.refused'].sort(),
    );
    expect(new Set(alerts.events).size).toBe(alerts.events.length);
    expect([...alerts.events].sort()).toEqual([...all].sort());
  });

  it('name only listed events, in every rule and panel', () => {
    for (const rule of alerts.rules) expect(all, rule.id).toContain(rule.event);
    for (const panel of dashboard.panels)
      for (const event of panel.events) expect(all).toContain(event);
  });

  it("carry U4's five rules with §9's thresholds", () => {
    const rule = (id: string) => alerts.rules.find((r) => r.id === id);
    expect(rule('credential-refused-repeated')).toMatchObject({
      event: 'credential.refused',
      groupBy: 'pseudonym',
      threshold: { count: 5, windowMinutes: 15 },
      severity: 'warning',
    });
    expect(rule('grant-denied')).toMatchObject({
      event: 'grant.denied',
      groupBy: 'pseudonym',
      threshold: { count: 1, windowMinutes: 15 },
      severity: 'warning',
    });
    expect(rule('orglevel-unavailable')).toMatchObject({
      event: 'orglevel.unavailable',
      groupBy: 'environment',
      threshold: { count: 1, windowMinutes: 5 },
      severity: 'critical',
    });
    expect(rule('env-store-unavailable')).toMatchObject({
      event: 'store.unavailable',
      groupBy: 'environment',
      threshold: { count: 1, windowMinutes: 5 },
      severity: 'critical',
    });
    expect(rule('throttle-refused')).toMatchObject({
      event: 'throttle.refused',
      groupBy: 'environment',
      threshold: { count: 1, windowMinutes: 5 },
      severity: 'warning',
    });
    expect(new Set(alerts.rules.map((r) => r.id)).size).toBe(alerts.rules.length);
  });

  it('give each S2 event a panel, grouped by environment', () => {
    for (const event of S2_EVENTS)
      expect(
        dashboard.panels.some((p) => p.events.includes(event) && p.groupBy === 'environment'),
        event,
      ).toBe(true);
  });
});

describe("TC-AR-067: U5's three rules validate and name only defined events (NFR-AR-19)", () => {
  it('carry the registration and secret refusals, per human and per reason', () => {
    const rule = (id: string) => alerts.rules.find((r) => r.id === id);
    expect(rule('registration-refused-repeated')).toMatchObject({
      event: 'registration.refused',
      groupBy: 'pseudonym',
      threshold: { count: 5, windowMinutes: 15 },
    });
    expect(rule('secret-refused-repeated')).toMatchObject({
      event: 'secret.refused',
      groupBy: 'pseudonym',
      threshold: { count: 5, windowMinutes: 15 },
    });
    expect(rule('registration-refused-burst')).toMatchObject({
      event: 'registration.refused',
      groupBy: 'code',
      threshold: { count: 20, windowMinutes: 15 },
    });
    for (const event of ['registration.refused', 'secret.refused'])
      expect(S2_EVENTS).toContain(event);
  });
});

describe("M2 U5: S2's three trace rules carry Infrastructure Design §9's thresholds (TC-ID-Q1 B, Q2 A)", () => {
  const rule = (id: string) => alerts.rules.find((r) => r.id === id);

  it('a refused settings change is caught at once, for its forbidden code only, per human', () => {
    expect(rule('trace-settings-refused')).toMatchObject({
      event: 'trace_settings.refused',
      groupBy: 'pseudonym',
      codes: ['forbidden'],
      threshold: { count: 1, windowMinutes: 15 },
      severity: 'warning',
    });
  });

  it('repeated denied settings reads and human trace reads are caught per human, every code counted', () => {
    for (const [id, event] of [
      ['trace-settings-read-denied-repeated', 'trace_settings.read_denied'],
      ['traces-human-read-denied-repeated', 'traces.human_read_denied'],
    ] as const) {
      expect(rule(id), id).toMatchObject({
        event,
        groupBy: 'pseudonym',
        threshold: { count: 5, windowMinutes: 15 },
        severity: 'warning',
      });
      expect(rule(id)?.codes, id).toBeUndefined();
    }
  });

  it('trace_settings.set carries no rule, and each of the four is an S2 event', () => {
    expect(alerts.rules.filter((r) => r.event === 'trace_settings.set')).toEqual([]);
    for (const event of [
      'trace_settings.set',
      'trace_settings.refused',
      'trace_settings.read_denied',
      'traces.human_read_denied',
    ])
      expect(S2_EVENTS).toContain(event);
  });
});
