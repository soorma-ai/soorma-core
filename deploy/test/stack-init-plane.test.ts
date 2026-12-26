// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U4 (Infrastructure Design §3, §14; D-ID-TD-03, 04): `stack:init` writes
// each environment's S5 secrets beside U4's, U6's and U7's (their tests
// unchanged): the plane role's password (base64url, 256 bits) and S5's TLS
// leaf, for its own environment's host; 0600, distinct per environment, and
// never overwritten. S5's agent verify half and seal key are S3's and S4's,
// written by their own steps.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { stackInit } from '../local/scripts/stack-init.ts';

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const S5_SECRETS = (env: string): string[] => [
  `${env}-db-plane-password`,
  `${env}-plane-gateway-tls`,
];

describe('D-ID-TD-03, 04: stack:init writes each environment’s S5 secrets, never overwriting them', () => {
  it('the password is 256 bits of base64url, distinct per environment; all 0600; a second run keeps them', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soorma-stack-'));
    dirs.push(dir);
    const first = stackInit({ dir });
    const all = [...S5_SECRETS('e'), ...S5_SECRETS('e2')];
    expect(first.created).toEqual(expect.arrayContaining(all));
    for (const name of all) expect(statSync(join(dir, name)).mode & 0o777, name).toBe(0o600);
    for (const env of ['e', 'e2']) {
      const text = readFileSync(join(dir, `${env}-db-plane-password`), 'utf8').trim();
      expect(text).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(Buffer.from(text, 'base64url').length).toBe(32);
    }
    expect(readFileSync(join(dir, 'e-db-plane-password'), 'utf8')).not.toBe(
      readFileSync(join(dir, 'e2-db-plane-password'), 'utf8'),
    );
    const before = Object.fromEntries(all.map((n) => [n, readFileSync(join(dir, n), 'utf8')]));
    const second = stackInit({ dir });
    expect(second.created).toEqual([]);
    for (const name of all) expect(readFileSync(join(dir, name), 'utf8'), name).toBe(before[name]);
  });

  it('S5’s TLS leaf names its own environment’s host, localhost and 127.0.0.1', () => {
    const dir = mkdtempSync(join(tmpdir(), 'soorma-stack-'));
    dirs.push(dir);
    stackInit({ dir });
    for (const env of ['e', 'e2']) {
      expect(existsSync(join(dir, `${env}-plane-gateway-tls`)), env).toBe(true);
      const pem = readFileSync(join(dir, `${env}-plane-gateway-tls`), 'utf8');
      const cert = pem.slice(pem.indexOf('-----BEGIN CERTIFICATE-----'));
      const text = execFileSync('openssl', ['x509', '-noout', '-ext', 'subjectAltName'], {
        input: cert,
        encoding: 'utf8',
      });
      expect(text).toContain(`DNS:plane-gateway.${env}.soorma.internal`);
      expect(text).toContain('DNS:localhost');
      expect(text).toContain('IP Address:127.0.0.1');
      expect(text).not.toContain(`plane-gateway.${env === 'e' ? 'e2' : 'e'}.soorma.internal`);
    }
  });
});
