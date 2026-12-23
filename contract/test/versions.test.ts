// SPDX-License-Identifier: Apache-2.0
// The contract at 0.2.0: the accepted set, the per-operation minimum version, and
// the server's version on every response. M2 U1 wire-contract: TC-WC-001, 002
// (the contract half), 008, 023; BR-WC2-01 to 06; NFR-WC2-06, 07.
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
  compatFindings,
  loadFixtures,
  parseClassifications,
  readChangelog,
} from '../scripts/checks/compat.ts';
import { cloneContract, documentAt, type Contract } from '../scripts/checks/model.ts';
import { ACCEPTED_VERSIONS, checkSince } from '../scripts/checks/rules.ts';
import { contract, contractFile, convention, validator } from './helpers.ts';

type Json = Record<string, any>;

const M1_SURFACES = ['org-gateway', 'control-gateway', 'data-gateway', 'event-ingest'];
const ALL_DOCUMENTS = [
  ...M1_SURFACES.map((s) => `${s}.openapi.yaml`),
  'plane-gateway.openapi.yaml',
  'conventions/components.openapi.yaml',
];
const METHODS = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace'];

/** The fifteen operations of contract 0.1.0, by operationId (E-21: a fixed list of M1's). */
const M1_OPERATION_IDS = [
  'firstAuthenticate',
  'authenticate',
  'renewSignIn',
  'endSignIn',
  'changeMaterial',
  'issueEnvironmentCredential',
  'renewEnvironmentCredential',
  'endEnvironmentCredential',
  'grantToHuman',
  'registerAgent',
  'issueRegistrationSecret',
  'exchangeBootstrap',
  'renewAgentCredential',
  'publish',
  'subscribe',
];

/** Every operation of a surface document, as `{path} {method}` and the operation. */
function operations(doc: Json): [string, Json][] {
  const out: [string, Json][] = [];
  for (const [path, item] of Object.entries((doc.paths ?? {}) as Json)) {
    for (const method of METHODS) {
      if (item[method]) out.push([`${path} ${method}`, item[method] as Json]);
    }
  }
  return out;
}

const versioning = convention('versioning.md');

describe('TC-WC-001: the contract declares 0.2.0 and accepts 0.1.0 and 0.2.0', () => {
  it('states the accepted set, matched exactly, with 0.1.0 kept', () => {
    expect(versioning).toContain('The accepted set in this version is `{0.1.0, 0.2.0}`');
    expect(versioning).toContain('Matching is exact; no ranges');
    expect(versioning).toContain(
      'A version once accepted stays accepted until a published deprecation window, longer than zero, elapses',
    );
  });

  it('states the per-operation minimum version and its refusal', () => {
    expect(versioning).toContain(
      'Every operation states the version it was added in, as the operation extension `x-soorma-since`',
    );
    expect(versioning).toContain(
      "A declared version earlier than the operation's `x-soorma-since` is refused with `unsupported_contract_version`, listing in `supportedVersions` the versions accepted for that operation",
    );
  });

  it("states the server's version on every response, whatever the client declared", () => {
    expect(versioning).toContain(
      "Every response carries `Soorma-Contract-Version: 0.2.0`, the server's contract version, whatever version the client declared",
    );
  });

  it('declares 0.2.0 in both READMEs and in every OpenAPI document', () => {
    expect(contractFile('README.md')).toContain('**Contract version**: `0.2.0`');
    expect(convention('README.md')).toContain('Contract version: `0.2.0` · Status: pre-release');
    for (const path of ALL_DOCUMENTS) {
      const doc = parse(contractFile(path)) as Json;
      expect(doc.info.version, path).toBe('0.2.0');
    }
  });
});

describe('TC-WC-002 (contract half): M1 operations still admit a 0.1.0 client', () => {
  it('marks every M1 operation x-soorma-since 0.1.0', () => {
    // E-21 (M2 U3, class 3 narrowed): every operation whose operationId was in
    // 0.1.0 is 0.1.0; registerHuman, the first M2 operation, is 0.2.0.
    const found: string[] = [];
    for (const surface of M1_SURFACES) {
      const doc = parse(contractFile(`${surface}.openapi.yaml`)) as Json;
      const ops = operations(doc);
      expect(ops.length, surface).toBeGreaterThan(0);
      for (const [at, op] of ops) {
        if (!M1_OPERATION_IDS.includes(op.operationId as string)) continue;
        found.push(op.operationId as string);
        expect(op['x-soorma-since'], `${surface} ${at}`).toBe('0.1.0');
      }
    }
    expect(found.sort()).toEqual([...M1_OPERATION_IDS].sort());
    const control = parse(contractFile('control-gateway.openapi.yaml')) as Json;
    expect(control.paths['/humans'].post).toMatchObject({
      operationId: 'registerHuman',
      'x-soorma-since': '0.2.0',
    });
  });

  it('still validates every 0.1.0 fixture as it did, with no classification needed', () => {
    expect(
      compatFindings(loadFixtures(), validator.validate, parseClassifications(readChangelog())),
    ).toEqual([]);
  });
});

describe('TC-WC-008: every operation carries x-soorma-since naming an accepted version', () => {
  it('accepts exactly 0.1.0 and 0.2.0', () => {
    expect([...ACCEPTED_VERSIONS]).toEqual(['0.1.0', '0.2.0']);
  });

  it('finds nothing on the real contract', () => {
    expect(checkSince(contract)).toEqual([]);
  });
});

describe('TC-WC-023: an operation without x-soorma-since fails the contract rule', () => {
  function mutated(change: (doc: Json) => void): Contract {
    const c = cloneContract(contract);
    change(documentAt(c, 'event-ingest.openapi.yaml').data as Json);
    return c;
  }

  it('flags a missing marker', () => {
    const findings = checkSince(mutated((d) => delete d.paths['/events'].post['x-soorma-since']));
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'event-ingest.openapi.yaml#/paths/~1events/post: has no x-soorma-since',
    ]);
  });

  it('flags a marker naming a version that is not accepted', () => {
    const findings = checkSince(
      mutated((d) => (d.paths['/events'].post['x-soorma-since'] = '0.3.0')),
    );
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'event-ingest.openapi.yaml#/paths/~1events/post: x-soorma-since 0.3.0 is not an accepted version',
    ]);
  });
});
