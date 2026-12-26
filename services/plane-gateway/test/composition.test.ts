// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's composition (D-ID-TD-22; NFR-TD-08): start-up refuses a store whose
// session does not report synchronous_commit = on, and refuses a runtime
// without JSON.rawJSON, each before any listener opens; S5's sources never
// link the organization level or a signing key (as S4's TC-ET-075 and
// TC-ET-083's source half).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ConfigurationError } from '@soorma/config';
import type { Store } from '@soorma/service-kit';
import { describe, expect, it } from 'vitest';
import { checkSynchronousCommit } from '../src/main.ts';
import { checkRawJson } from '../src/raw-json-check.ts';

const SRC = join(import.meta.dirname, '../src');

/** A store whose session reports `rows` for SHOW synchronous_commit, and records each statement. */
function reporting(rows: unknown[]): { store: Store; statements: string[] } {
  const statements: string[] = [];
  const store = {
    query: (statement: string) => {
      statements.push(String(statement));
      return Promise.resolve(rows);
    },
  } as unknown as Store;
  return { store, statements };
}

const startBody = (): string => {
  const main = readFileSync(join(SRC, 'main.ts'), 'utf8');
  return main.slice(main.indexOf('export async function start('));
};

describe('NFR-TD-08: S5 refuses to serve unless E’s store commits synchronously', () => {
  it('synchronous_commit = on passes, asked by SHOW synchronous_commit', async () => {
    const { store, statements } = reporting([{ synchronous_commit: 'on' }]);
    await expect(checkSynchronousCommit(store)).resolves.toBeUndefined();
    expect(statements).toEqual(['SHOW synchronous_commit']);
  });

  it.each([['off'], ['local'], ['remote_write'], ['remote_apply']])(
    'synchronous_commit = %s is a ConfigurationError',
    async (value) => {
      const { store } = reporting([{ synchronous_commit: value }]);
      await expect(checkSynchronousCommit(store)).rejects.toBeInstanceOf(ConfigurationError);
    },
  );

  it('no row is a ConfigurationError', async () => {
    const { store } = reporting([]);
    await expect(checkSynchronousCommit(store)).rejects.toBeInstanceOf(ConfigurationError);
  });

  it('start() checks before the edge is built or any listener opens, and closes the store on refusal', () => {
    const body = startBody();
    const check = body.indexOf('await checkSynchronousCommit(store);');
    expect(check).toBeGreaterThan(-1);
    expect(check).toBeLessThan(body.indexOf('createEdgeApp('));
    expect(check).toBeLessThan(body.indexOf('.listen('));
    expect(check).toBeLessThan(body.indexOf('listenHealth('));
    expect(body.slice(check, body.indexOf('assembleRuntime('))).toContain('await store.close();');
  });
});

describe('D-ID-TD-22: S5 refuses to start without JSON.rawJSON', () => {
  it('a runtime without it is a ConfigurationError; this runtime passes', () => {
    expect(() => checkRawJson()).not.toThrow();
    const json = JSON as unknown as Record<string, unknown>;
    const saved = json.rawJSON;
    try {
      delete json.rawJSON;
      expect(() => checkRawJson()).toThrow(ConfigurationError);
    } finally {
      json.rawJSON = saved;
    }
    expect(() => checkRawJson()).not.toThrow();
  });

  it('start() runs the check before reading any configuration', () => {
    const body = startBody();
    expect(body.indexOf('checkRawJson();')).toBeGreaterThan(-1);
    expect(body.indexOf('checkRawJson();')).toBeLessThan(body.indexOf('loadPlaneGateway('));
  });
});

describe('S5 never links the organization level or a signing key (as TC-ET-083’s source half)', () => {
  const sources = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory()
        ? sources(join(dir, e.name))
        : e.name.endsWith('.ts')
          ? [join(dir, e.name)]
          : [],
    );

  it('no source imports an organization-level package or loads a signing ring', () => {
    const files = sources(SRC);
    expect(files.length).toBeGreaterThan(10);
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      expect(text, file).not.toMatch(
        /from '@soorma\/(org-identity|identity-resolution|agent-identity|abuse-bound)'/,
      );
      expect(text, file).not.toMatch(/\bloadEnvironmentKeyRing\b|\bmintAgentCredential\b/);
    }
  });
});
