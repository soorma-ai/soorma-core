// SPDX-License-Identifier: FSL-1.1-ALv2
//
// M2 U4's own Compose assertions for S5 (Infrastructure Design §1, §3, §7, §8,
// §14; D-ID-TD-01, 02, 04, 05, 10, 17), over `docker compose config` rendered
// with every profile, beside U4's rules (compose-model.test.ts): one S5 per
// environment with no replicas, its memory limit, its secrets (the seal ring
// and the verify halves only in event-ingest/ and plane-gateway/), its
// network, its edge and hardening, and its variables.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../..');
const local = join(root, 'deploy/local');

interface Volume {
  type: string;
  source?: string;
  target: string;
  read_only?: boolean;
  volume?: { subpath?: string };
}
interface Service {
  environment?: Record<string, string | null> | null;
  networks?: Record<string, { aliases?: string[] } | null> | null;
  ports?: { host_ip?: string; published?: string; target: number }[];
  volumes?: Volume[];
  secrets?: { source: string }[];
  depends_on?: Record<string, { condition?: string }>;
  read_only?: boolean;
  cap_drop?: string[];
  security_opt?: string[];
  tmpfs?: string[];
  image?: string;
  mem_limit?: string | number;
  scale?: number;
  deploy?: { replicas?: number } | null;
}

const compose = ['compose', '-f', join(local, 'compose.yaml')];
const run = (args: string[]): string =>
  execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const profiles = run([...compose, 'config', '--profiles'])
  .split('\n')
  .filter((p) => p.length > 0);
const model = JSON.parse(
  run([...compose, ...profiles.flatMap((p) => ['--profile', p]), 'config', '--format', 'json']),
) as { services: Record<string, Service>; secrets?: Record<string, unknown> };
const services = model.services;
const ENVIRONMENTS = ['e', 'e2'] as const;
const PORTS = { e: '8448', e2: '8449' } as const;
const MEM_LIMIT = 768 * 1024 * 1024;

/** env.sh's `copy <subpath> <uid> <secret>...` lists, for {env}. */
function copies(env: string): Record<string, string[]> {
  const script = readFileSync(join(local, 'secrets-init/env.sh'), 'utf8').replace(/\\\n\s*/g, ' ');
  const out: Record<string, string[]> = {};
  for (const m of script.matchAll(/^copy (\S+) (\d+) (.+)$/gm))
    out[m[1]!] = m[3]!
      .trim()
      .split(/\s+/)
      .map((n) => n.replace(/"/g, '').replace('$env', env));
  return out;
}

/** env.sh's owner for a subdirectory. */
function ownerOf(dir: string): string | undefined {
  const script = readFileSync(join(local, 'secrets-init/env.sh'), 'utf8');
  return new RegExp(`^copy ${dir} (\\d+) `, 'm').exec(script)?.[1];
}

const subpathOf = (s: Service | undefined): string | undefined =>
  (s?.volumes ?? []).find((v) => (v.source ?? '').endsWith('-secrets'))?.volume?.subpath;

describe('D-ID-TD-01, 17: one S5 per environment, no replicas', () => {
  it.each(ENVIRONMENTS)('%s: exactly one plane-gateway service, never scaled', (env) => {
    const s5 = Object.keys(services).filter((n) => n === `${env}-plane-gateway`);
    expect(s5).toEqual([`${env}-plane-gateway`]);
    const s = services[`${env}-plane-gateway`]!;
    expect(s.deploy?.replicas ?? 1).toBe(1);
    expect(s.scale ?? 1).toBe(1);
  });

  it('no other service runs S5’s image, and no third S5 exists', () => {
    const running = Object.entries(services)
      .filter(([, s]) => s.image === 'soorma/plane-gateway:local')
      .map(([n]) => n)
      .sort();
    expect(running).toEqual(['e-plane-gateway', 'e2-plane-gateway']);
  });
});

describe('D-ID-TD-10: each S5’s memory limit is the recorded 768m', () => {
  it.each(ENVIRONMENTS)('%s', (env) => {
    expect(Number(services[`${env}-plane-gateway`]?.mem_limit)).toBe(MEM_LIMIT);
  });
});

describe('D-ID-TD-04, 05: S5’s secrets', () => {
  it.each(ENVIRONMENTS)(
    '%s: plane-gateway/ holds exactly S5’s five secrets, owned by 65532, mounted as its subpath',
    (env) => {
      expect(copies(env)['plane-gateway']?.sort()).toEqual(
        [
          `${env}-plane-gateway-tls`,
          'stack-ca-cert',
          `${env}-db-plane-password`,
          `${env}-agent-verify-key-1`,
          `${env}-seal-key-1`,
        ].sort(),
      );
      expect(ownerOf('plane-gateway')).toBe('65532');
      expect(subpathOf(services[`${env}-plane-gateway`])).toBe('plane-gateway');
    },
  );

  it.each(ENVIRONMENTS)(
    '%s: each of them is listed on %s-secrets-init and declared under the secrets',
    (env) => {
      const listed = (services[`${env}-secrets-init`]?.secrets ?? []).map((x) => x.source);
      expect(copies(env)['plane-gateway'] ?? []).toHaveLength(5);
      for (const n of copies(env)['plane-gateway'] ?? []) {
        expect(listed, n).toContain(n);
        expect(Object.keys(model.secrets ?? {}), n).toContain(n);
      }
    },
  );

  it.each(ENVIRONMENTS)(
    '%s: seal keys and verify halves only in this environment’s event-ingest/ and plane-gateway/',
    (env) => {
      for (const level of ENVIRONMENTS)
        for (const [dir, names] of Object.entries(copies(level)))
          for (const n of names)
            if (n.startsWith(`${env}-seal-key-`) || n.startsWith(`${env}-agent-verify-key-`)) {
              expect(level, n).toBe(env);
              expect(['event-ingest', 'plane-gateway'], n).toContain(dir);
            }
      expect(copies(env)['plane-gateway'] ?? []).toContain(`${env}-seal-key-1`);
      expect(copies(env)['plane-gateway'] ?? []).toContain(`${env}-agent-verify-key-1`);
    },
  );

  it.each(ENVIRONMENTS)(
    '%s: no agent signing key, human ring, caller key, log-pseudonym key, or other role’s password',
    (env) => {
      const pg = copies(env)['plane-gateway'] ?? [];
      expect(pg.length).toBeGreaterThan(0);
      for (const n of pg) {
        expect(n, n).not.toMatch(/-agent-signing-key-|-signing-key-/);
        expect(n, n).not.toMatch(/-caller-key|-log-pseudonym-key|-bootstrap-counter-secret/);
      }
      for (const n of [
        `${env}-db-app-password`,
        `${env}-db-migrator-password`,
        `${env}-db-data-password`,
        `${env}-db-ingest-password`,
        `${env}-db-superuser-password`,
      ])
        expect(pg).not.toContain(n);
    },
  );
});

describe('D-ID-TD-01, 02: S5’s network, edge, hardening, and variables', () => {
  it.each(ENVIRONMENTS)(
    '%s: on its own network only, never org-internal, under its alias',
    (env) => {
      const s = services[`${env}-plane-gateway`];
      expect(Object.keys(s?.networks ?? {})).toEqual([env]);
      expect(s?.networks?.[env]?.aliases).toEqual([`plane-gateway.${env}.soorma.internal`]);
    },
  );

  it.each(ENVIRONMENTS)(
    '%s: published on its own loopback port only; hardened; never waits for S1, S2, S3, or S4',
    (env) => {
      const s = services[`${env}-plane-gateway`];
      expect(
        (s?.ports ?? []).map((p) => `${p.host_ip ?? '0.0.0.0'}:${p.published ?? ''}->${p.target}`),
      ).toEqual([`127.0.0.1:${PORTS[env]}->8443`]);
      expect(s?.read_only).toBe(true);
      expect(s?.cap_drop).toEqual(['ALL']);
      expect(s?.security_opt).toEqual(['no-new-privileges:true']);
      expect(s?.tmpfs).toEqual(['/tmp']);
      expect(Object.keys(s?.depends_on ?? {}).sort()).toEqual(
        [`${env}-migrate`, `${env}-secrets-init`].sort(),
      );
    },
  );

  it('S5 reads only its allowlisted variables', () => {
    const allowed = ['SOORMA_ENVIRONMENT', 'SOORMA_HEALTH_PORT', 'SOORMA_PROJECT'];
    for (const env of ENVIRONMENTS)
      expect(Object.keys(services[`${env}-plane-gateway`]?.environment ?? {}).sort()).toEqual(
        allowed,
      );
    const src = join(root, 'services/plane-gateway/src');
    const read = new Set(
      readdirSync(src, { recursive: true, encoding: 'utf8' })
        .filter((f) => f.endsWith('.ts'))
        .flatMap((f) => [
          ...readFileSync(join(src, f), 'utf8').matchAll(/process\.env\.([A-Z_]+)/g),
        ])
        .map((m) => m[1]!),
    );
    // SOORMA_CONFIG and SOORMA_SECRETS_DIR are test-only path overrides, unset in Compose.
    for (const name of read)
      if (!['SOORMA_CONFIG', 'SOORMA_SECRETS_DIR'].includes(name))
        expect(allowed, name).toContain(name);
  });
});
