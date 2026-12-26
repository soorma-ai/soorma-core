// SPDX-License-Identifier: FSL-1.1-ALv2
//
// An environment's S5 part (M2 U4 Infrastructure Design §6, §6.1; D-ID-TD-07,
// 08; shared-infrastructure.md §2). S5 reads only its own environment's part,
// its agent verify halves, and the environment's seal ring, and connects as
// soorma_env_plane only. P9's no-shared-secret check gains one narrow
// exception (TD-ID-Q3 A): within one environment, S4's and S5's parts may both
// name the agent verify halves and the seal ring, each in the same role
// (CG-TD-D5 A). Everything else is refused as before: another environment's
// part, S2's or S3's part, the organization level; and S5's TLS and database
// password are shared with no part. U2's, U4's, U6's and U7's configuration
// tests are unchanged.
import { randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { stringify } from 'yaml';
import {
  ConfigurationError,
  EVENT_INGEST_ROLE,
  loadDataGateway,
  loadEventIngest,
  loadPlaneGateway,
  PLANE_GATEWAY_ROLE,
} from '../src/index.ts';

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const key = (): string => randomBytes(32).toString('base64url');

const database = (env: string, user: string, password: string) => ({
  host: `env-db.${env}.soorma.internal`,
  port: 5432,
  name: 'soorma_env',
  user,
  password,
  ca: 'stack-ca-cert',
});

function environment(env: string): Record<string, any> {
  return {
    id: env,
    firstAdmin: 'h@example.com',
    sealKeys: { current: 's1', keys: [{ id: 's1', secret: `${env}-seal-key-1` }] },
    controlGateway: {
      edge: { port: 8443, tls: `${env}-control-gateway-tls` },
      health: { port: 8080 },
      database: database(env, 'soorma_env_app', `${env}-db-app-password`),
      migrator: { user: 'soorma_env_migrator', password: `${env}-db-migrator-password` },
      keys: {
        signing: `${env}-signing-key-1`,
        verify: [`${env}-signing-key-1`],
        caller: `${env}-caller-key`,
        logPseudonym: `${env}-log-pseudonym-key`,
      },
      organizationLevel: { host: 'org-gateway.soorma.internal', port: 9443, ca: 'stack-ca-cert' },
    },
    dataGateway: {
      edge: { port: 8443, tls: `${env}-data-gateway-tls` },
      health: { port: 8080 },
      database: database(env, 'soorma_env_data', `${env}-db-data-password`),
      keys: { signing: `${env}-agent-signing-key-1`, verify: [`${env}-agent-signing-key-1`] },
      bound: { counter: `${env}-bootstrap-counter-secret` },
    },
    eventIngest: {
      edge: { port: 8443, tls: `${env}-event-ingest-tls` },
      health: { port: 8080 },
      database: database(env, EVENT_INGEST_ROLE, `${env}-db-ingest-password`),
      keys: { agentVerify: [`${env}-agent-verify-key-1`] },
    },
    planeGateway: {
      edge: { port: 8443, tls: `${env}-plane-gateway-tls` },
      health: { port: 8080 },
      database: database(env, PLANE_GATEWAY_ROLE, `${env}-db-plane-password`),
      keys: { agentVerify: [`${env}-agent-verify-key-1`] },
    },
  };
}

function tenancy(): Record<string, any> {
  return {
    organization: 'o1',
    secondFactorRequired: false,
    organizationLevel: {
      edge: { port: 8443, tls: 'org-gateway-tls' },
      internal: { port: 9443, tls: 'org-gateway-tls' },
      health: { port: 8080 },
      database: {
        host: 'org-db.soorma.internal',
        port: 5432,
        name: 'soorma_org',
        user: 'soorma_org_app',
        password: 'org-db-app-password',
        ca: 'stack-ca-cert',
      },
      migrator: { user: 'soorma_org_migrator', password: 'org-db-migrator-password' },
      keys: {
        signing: 'org-signing-key',
        seed: { current: 's1', keys: [{ id: 's1', secret: 'org-seed-key' }] },
        counter: 'org-counter-secret',
        logPseudonym: 'org-log-pseudonym-key',
      },
      enrollment: [{ principal: 'h@example.com', secret: 'org-enrollment-1' }],
    },
    projects: [{ id: 'p1', environments: ['e', 'e2'].map(environment) }],
  };
}

const envSecrets = (env: string): Record<string, string> => ({
  [`${env}-plane-gateway-tls`]: `PLANE-TLS-${env}`,
  [`${env}-db-plane-password`]: `plane-${env}`,
  [`${env}-event-ingest-tls`]: `INGEST-TLS-${env}`,
  [`${env}-db-ingest-password`]: `ingest-${env}`,
  [`${env}-agent-verify-key-1`]: `AGENT-VERIFY-${env}`,
  [`${env}-seal-key-1`]: key(),
  [`${env}-data-gateway-tls`]: `DATA-TLS-${env}`,
  [`${env}-db-data-password`]: `data-${env}`,
  [`${env}-agent-signing-key-1`]: `AGENT-SIGNING-${env}`,
  [`${env}-bootstrap-counter-secret`]: key(),
});

const secrets: Record<string, string> = {
  'stack-ca-cert': 'CA',
  ...envSecrets('e'),
  ...envSecrets('e2'),
};

function setup(
  config: Record<string, any> = tenancy(),
  values: Record<string, string> = secrets,
): { configPath: string; secretsDir: string } {
  const dir = mkdtempSync(join(tmpdir(), 'soorma-config-'));
  dirs.push(dir);
  const configPath = join(dir, 'tenancy.yaml');
  writeFileSync(configPath, stringify(config));
  for (const [name, value] of Object.entries(values)) writeFileSync(join(dir, name), value);
  return { configPath, secretsDir: dir };
}

function problems(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    if (error instanceof ConfigurationError) return error.problems.join('\n');
    throw error;
  }
  throw new Error('expected a ConfigurationError');
}

const env = (config: Record<string, any>, i: number): Record<string, any> =>
  (config.projects as { environments: Record<string, any>[] }[])[0]!.environments[i]!;
const E = { project: 'p1', environment: 'e' };

describe("S5 loads only its own environment's part (D-ID-TD-07)", () => {
  it("loads E's settings, its own role, its verify halves and E's seal ring; nothing of S2's, S3's, S4's or E2's", () => {
    const loaded = loadPlaneGateway(setup(), E);
    expect(loaded.settings).toEqual({
      organization: 'o1',
      project: 'p1',
      environment: 'e',
      edge: { port: 8443 },
      health: { port: 8080 },
      database: {
        host: 'env-db.e.soorma.internal',
        port: 5432,
        name: 'soorma_env',
        user: 'soorma_env_plane',
      },
    });
    expect(loaded.secrets.edgeTls).toEqual(Buffer.from('PLANE-TLS-e'));
    expect(loaded.secrets.databasePassword).toBe('plane-e');
    expect(loaded.secrets.databaseCa).toEqual(Buffer.from('CA'));
    expect(loaded.secrets.agentVerifyKeys).toEqual([
      { name: 'e-agent-verify-key-1', pem: Buffer.from('AGENT-VERIFY-e') },
    ]);
    expect(loaded.secrets.sealKeys.current).toBe('s1');
    expect(loaded.secrets.sealKeys.keys[0]!.key).toEqual(
      Buffer.from(secrets['e-seal-key-1']!, 'base64url'),
    );
  });

  it('S5 starts with only its own five files present: no S2, S3 or S4 secret is read', () => {
    const own = Object.fromEntries(
      [
        'stack-ca-cert',
        'e-plane-gateway-tls',
        'e-db-plane-password',
        'e-agent-verify-key-1',
        'e-seal-key-1',
      ].map((n) => [n, secrets[n]!]),
    );
    expect(() => loadPlaneGateway(setup(tenancy(), own), E)).not.toThrow();
  });

  it("S3 and S4 load unchanged beside S5's part", () => {
    expect(loadDataGateway(setup(), E).settings.database.user).toBe('soorma_env_data');
    expect(loadEventIngest(setup(), E).settings.database.user).toBe('soorma_env_ingest');
  });

  it('refuses an unconfigured environment, one with no planeGateway, and one with no sealKeys', () => {
    expect(problems(() => loadPlaneGateway(setup(), { project: 'p1', environment: 'e9' }))).toBe(
      'environment p1/e9 is not configured',
    );
    const noPart = tenancy();
    delete env(noPart, 0).planeGateway;
    expect(problems(() => loadPlaneGateway(setup(noPart), E))).toBe(
      'environment p1/e has no planeGateway',
    );
    const noSeal = tenancy();
    delete env(noSeal, 0).sealKeys;
    expect(problems(() => loadPlaneGateway(setup(noSeal), E))).toBe(
      'environment p1/e has no sealKeys',
    );
  });

  it('refuses a missing secret by its name, never its value', () => {
    for (const missing of ['e-db-plane-password', 'e-plane-gateway-tls', 'e-agent-verify-key-1']) {
      const values: Record<string, string> = { ...secrets };
      delete values[missing];
      const found = problems(() => loadPlaneGateway(setup(tenancy(), values), E));
      expect(found).toBe(`secret ${missing} cannot be read`);
      for (const value of Object.values(values)) expect(found).not.toContain(value);
    }
  });

  it('its part names no bound, budget, deadline or time value', () => {
    const schema = JSON.parse(
      readFileSync(join(import.meta.dirname, '../schema/tenancy.schema.json'), 'utf8'),
    ) as { $defs: Record<string, unknown> };
    const names: string[] = [];
    const walk = (node: unknown): void => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (node !== null && typeof node === 'object') {
        const o = node as Record<string, unknown>;
        if (o.properties && typeof o.properties === 'object')
          names.push(...Object.keys(o.properties));
        Object.values(o).forEach(walk);
      }
    };
    walk(schema.$defs.PlaneGateway);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((n) => /bound|budget|deadline|ttl|timeout|seconds|ms$/i.test(n))).toEqual(
      [],
    );
  });
});

describe('loadPlaneGateway refuses another role (Infra §6)', () => {
  it.each([
    ["S2's role", 'soorma_env_app'],
    ["S3's role", 'soorma_env_data'],
    ["S4's role", 'soorma_env_ingest'],
    ["the migrator's role", 'soorma_env_migrator'],
  ])('refuses %s as its database user', (_name, user) => {
    const config = tenancy();
    env(config, 0).planeGateway.database.user = user;
    expect(problems(() => loadPlaneGateway(setup(config), E))).toBe(
      `/projects/0/environments/0/planeGateway/database/user: ${user} is not S5's own role (soorma_env_plane)`,
    );
  });
});

describe('The sharing exception (shared-infrastructure §2; Infra §6.1; CG-TD-D5 A)', () => {
  type Change = (c: Record<string, any>) => void;
  const s5verify = (c: Record<string, any>, name: string): void => {
    env(c, 0).planeGateway.keys.agentVerify = [name];
  };
  const seal = (c: Record<string, any>, name: string): void => {
    env(c, 0).sealKeys.keys[0].secret = name;
  };

  it("accepted: a verify half and the seal ring, each named by S4's and S5's parts of E", () => {
    // The default configuration is exactly that case: e-agent-verify-key-1 in both
    // agentVerify lists, and E's seal ring read by both.
    const config = tenancy();
    expect(env(config, 0).eventIngest.keys.agentVerify).toEqual(['e-agent-verify-key-1']);
    expect(env(config, 0).planeGateway.keys.agentVerify).toEqual(['e-agent-verify-key-1']);
    expect(() => loadPlaneGateway(setup(config), E)).not.toThrow();
    expect(() => loadEventIngest(setup(config), E)).not.toThrow();
  });

  it('accepted: a second verify half named by both, during a rotation', () => {
    const config = tenancy();
    for (const part of ['eventIngest', 'planeGateway'])
      env(config, 0)[part].keys.agentVerify = ['e-agent-verify-key-1', 'e-agent-verify-key-2'];
    const values = { ...secrets, 'e-agent-verify-key-2': 'AGENT-VERIFY-2' };
    expect(loadPlaneGateway(setup(config, values), E).secrets.agentVerifyKeys).toHaveLength(2);
  });

  it("accepted: S5's part in an environment with no S4 part still reads the seal ring", () => {
    const config = tenancy();
    delete env(config, 0).eventIngest;
    expect(() => loadPlaneGateway(setup(config), E)).not.toThrow();
  });

  // Each refused case keeps one cause: the one shared name.
  const refused: [string, Change, string][] = [
    // A verify half named by S5's part and by another owner.
    [
      "a verify half shared with E2's parts",
      (c) => s5verify(c, 'e2-agent-verify-key-1'),
      'e2-agent-verify-key-1',
    ],
    [
      "a verify half shared with S2's part",
      (c) => s5verify(c, 'e-signing-key-1'),
      'e-signing-key-1',
    ],
    [
      "a verify half shared with S3's part",
      (c) => s5verify(c, 'e-agent-signing-key-1'),
      'e-agent-signing-key-1',
    ],
    [
      'a verify half shared with the organization level',
      (c) => s5verify(c, 'org-signing-key'),
      'org-signing-key',
    ],
    // The seal ring, which S5's part reads, named by another owner.
    ["the seal ring shared with E2's parts", (c) => seal(c, 'e2-seal-key-1'), 'e2-seal-key-1'],
    [
      "the seal ring shared with S2's part",
      (c) => seal(c, 'e-log-pseudonym-key'),
      'e-log-pseudonym-key',
    ],
    [
      "the seal ring shared with S3's part",
      (c) => seal(c, 'e-bootstrap-counter-secret'),
      'e-bootstrap-counter-secret',
    ],
    [
      'the seal ring shared with the organization level',
      (c) => seal(c, 'org-counter-secret'),
      'org-counter-secret',
    ],
    // S5's TLS and database password, shared with any other part, S4's included.
    [
      "S5's TLS shared with S4's part",
      (c) => (env(c, 0).planeGateway.edge.tls = 'e-event-ingest-tls'),
      'e-event-ingest-tls',
    ],
    [
      "S5's TLS shared with S2's part",
      (c) => (env(c, 0).planeGateway.edge.tls = 'e-control-gateway-tls'),
      'e-control-gateway-tls',
    ],
    [
      "S5's TLS shared with S3's part",
      (c) => (env(c, 0).planeGateway.edge.tls = 'e-data-gateway-tls'),
      'e-data-gateway-tls',
    ],
    [
      "S5's TLS shared with E2's S5",
      (c) => (env(c, 0).planeGateway.edge.tls = 'e2-plane-gateway-tls'),
      'e2-plane-gateway-tls',
    ],
    [
      "S5's TLS shared with the organization level",
      (c) => (env(c, 0).planeGateway.edge.tls = 'org-gateway-tls'),
      'org-gateway-tls',
    ],
    [
      "S5's database password shared with S4's part",
      (c) => (env(c, 0).planeGateway.database.password = 'e-db-ingest-password'),
      'e-db-ingest-password',
    ],
    [
      "S5's database password shared with S2's part",
      (c) => (env(c, 0).planeGateway.database.password = 'e-db-app-password'),
      'e-db-app-password',
    ],
    [
      "S5's database password shared with S3's part",
      (c) => (env(c, 0).planeGateway.database.password = 'e-db-data-password'),
      'e-db-data-password',
    ],
    [
      "S5's database password shared with E2's S5",
      (c) => (env(c, 0).planeGateway.database.password = 'e2-db-plane-password'),
      'e2-db-plane-password',
    ],
    [
      "S5's database password shared with the organization level",
      (c) => (env(c, 0).planeGateway.database.password = 'org-db-app-password'),
      'org-db-app-password',
    ],
    // CG-TD-D5 A: the same name in another role is no shared verify half or seal key.
    [
      "S5's verify half naming E's seal key (another role in S4's part)",
      (c) => s5verify(c, 'e-seal-key-1'),
      'e-seal-key-1',
    ],
    [
      "S5's verify half naming S4's TLS",
      (c) => s5verify(c, 'e-event-ingest-tls'),
      'e-event-ingest-tls',
    ],
  ];

  it.each(refused)('refused: %s, naming the secret', (_name, change, secret) => {
    const config = tenancy();
    change(config);
    const found = problems(() => loadPlaneGateway(setup(config), E));
    expect(found).toContain(secret);
    for (const line of found.split('\n'))
      expect(line).toMatch(/is also named by environment|is an organization-level secret/);
  });

  it("accepts the stack's committed tenancy.yaml once it has S5's part", () => {
    const stack = join(import.meta.dirname, '../../../deploy/local/config/tenancy.yaml');
    const text = readFileSync(stack, 'utf8');
    expect(text).toContain('planeGateway');
    const dir = setup().secretsDir;
    expect(() => loadPlaneGateway({ configPath: stack, secretsDir: dir }, E)).not.toThrow();
  });
});
