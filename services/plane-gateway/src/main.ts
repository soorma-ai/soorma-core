// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5 plane-gateway's start-up (D-ID-TD-22; as S4's): first the JSON.rawJSON
// self-check (no fallback); then configuration and secrets for its own
// environment only (P9's loadPlaneGateway); E's agent verify halves (P5's
// verify-only ring: no signing key); E's seal ring, verify only
// (seal-verify.ts); the store as soorma_env_plane, refused unless its session
// reports synchronous_commit = on (NFR-TD-08); then the edge and health
// listeners. A failure in any step before listening stops start-up. S5 never
// calls the organization level: it has no client for it, and starts and
// serves with S1 stopped.
//
// Shutdown: the edge stops taking requests, in-flight requests get up to 5
// seconds, then the store closes.
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import {
  ConfigurationError,
  loadPlaneGateway,
  type PlaneGatewayConfiguration,
} from '@soorma/config';
import { loadVerifyKeyRing } from '@soorma/credentials';
import { connectEnvStore, SQL } from '@soorma/env-store';
import {
  asSecretBytes,
  KeyMaterialError,
  listenHealth,
  systemClock,
  type ConnectionSettings,
  type Store,
} from '@soorma/service-kit';
import { createEdgeApp } from './apps.ts';
import { checkRawJson } from './raw-json-check.ts';
import { assembleRuntime } from './runtime.ts';
import { verificationRing } from './seal-verify.ts';
import { SecurityLog } from './security-log.ts';
import { SHUTDOWN_MS } from './settings.ts';

export const DEFAULT_CONFIG = '/etc/soorma/tenancy.yaml';

export interface Started {
  stop(): Promise<void>;
}

/** The store connection S5 opens: its own role, and the stack CA (TLS 1.3, verify-full). */
export function storeSettings(
  settings: PlaneGatewayConfiguration['settings'],
  secrets: PlaneGatewayConfiguration['secrets'],
): ConnectionSettings {
  return {
    host: settings.database.host,
    port: settings.database.port,
    database: settings.database.name,
    user: settings.database.user,
    password: secrets.databasePassword,
    ca: secrets.databaseCa,
  };
}

/** NFR-TD-08: S5 refuses to serve unless E's store commits synchronously. */
export async function checkSynchronousCommit(store: Store): Promise<void> {
  const [commit] = await store.query<{ synchronous_commit: string }>(SQL.synchronousCommit);
  if (commit?.synchronous_commit !== 'on')
    throw new ConfigurationError(['the environment store must run with synchronous_commit = on']);
}

const within = (ms: number, work: Promise<unknown>): Promise<unknown> =>
  Promise.race([work, new Promise((resolve) => setTimeout(resolve, ms).unref())]);

/** Shutdown's order: the edge stops taking requests; in-flight requests get up to `waitMs`. */
export async function drain(edge: NestFastifyApplication, waitMs = SHUTDOWN_MS): Promise<void> {
  await within(waitMs, edge.close());
}

export async function start(options: {
  project: string;
  environment: string;
  configPath?: string;
  secretsDir?: string;
  log?: SecurityLog;
}): Promise<Started> {
  // Before anything else: no runtime that cannot return numbers as stored runs S5.
  checkRawJson();
  const { settings, secrets }: PlaneGatewayConfiguration = loadPlaneGateway(
    {
      configPath: options.configPath ?? DEFAULT_CONFIG,
      ...(options.secretsDir === undefined ? {} : { secretsDir: options.secretsDir }),
    },
    { project: options.project, environment: options.environment },
  );
  const log = options.log ?? new SecurityLog(undefined, settings.environment);
  const ring = loadVerifyKeyRing({
    verify: secrets.agentVerifyKeys.map((k) => ({ name: k.name, pem: asSecretBytes(k.pem) })),
  });
  const sealKeys = verificationRing(secrets.sealKeys);
  const store = connectEnvStore(storeSettings(settings, secrets));
  try {
    await checkSynchronousCommit(store);
  } catch (error) {
    await store.close();
    throw error;
  }

  const runtime = assembleRuntime({
    environment: {
      organization: settings.organization,
      project: settings.project,
      environment: settings.environment,
    },
    store,
    ring,
    sealKeys,
    clock: systemClock,
    log,
  });

  const edge = await createEdgeApp(runtime, { pem: secrets.edgeTls });
  await edge.listen(settings.edge.port, '0.0.0.0');
  const health = await listenHealth(settings.health.port);
  log.notice('started');

  return {
    async stop() {
      log.notice('stopping');
      health.close();
      await drain(edge);
      await store.close();
    },
  };
}

/**
 * Start-up errors whose messages carry no secret, by construction. The seal
 * ring's error is known by name: its message names key ids and sizes only.
 */
const SAFE_ERRORS = [ConfigurationError, KeyMaterialError];
const SAFE_NAMES = new Set(['SealKeyRingError']);

if (import.meta.main) {
  const project = process.env.SOORMA_PROJECT;
  const environment = process.env.SOORMA_ENVIRONMENT;
  if (!project || !environment) {
    console.error('SOORMA_PROJECT and SOORMA_ENVIRONMENT name the environment this S5 serves');
    process.exit(1);
  }
  start({
    project,
    environment,
    ...(process.env.SOORMA_CONFIG ? { configPath: process.env.SOORMA_CONFIG } : {}),
    ...(process.env.SOORMA_SECRETS_DIR ? { secretsDir: process.env.SOORMA_SECRETS_DIR } : {}),
  })
    .then((started) => {
      let stopping = false;
      const stop = (): void => {
        if (stopping) return;
        stopping = true;
        started.stop().then(
          () => process.exit(0),
          () => process.exit(1),
        );
      };
      process.once('SIGTERM', stop);
      process.once('SIGINT', stop);
    })
    .catch((error: unknown) => {
      const safe =
        SAFE_ERRORS.some((E) => error instanceof E) ||
        (error instanceof Error && SAFE_NAMES.has(error.name));
      console.error(safe ? (error as Error).message : 'start-up failed');
      process.exit(1);
    });
}
