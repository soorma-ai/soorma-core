// SPDX-License-Identifier: Apache-2.0
// S5 plane-gateway's surface document, created empty by M2 U1 wire-contract (U4 adds its first two operations), and
// the one-face rule over every surface document: TC-WC-004, 014; BR-WC2-10;
// NFR-WC2-09 (as amended by CG-WC-A5 A).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { generatedDocuments } from '../scripts/generate-types.ts';
import { cloneContract, contractRoot, documentAt, type Contract } from '../scripts/checks/model.ts';
import { checkOneFace, contractFindings } from '../scripts/checks/rules.ts';
import { SURFACES } from '../scripts/validator.ts';
import { component, contract } from './helpers.ts';

type Json = Record<string, any>;

const PATH = 'plane-gateway.openapi.yaml';
const COMPONENTS_REF = 'conventions/components.openapi.yaml#/components/securitySchemes/';

describe("TC-WC-004: the plane-gateway surface document exists, with U4's two operations and the agent credential", () => {
  const text = existsSync(join(contractRoot, PATH))
    ? readFileSync(join(contractRoot, PATH), 'utf8')
    : '';
  const doc = (parse(text) ?? {}) as Json;

  it('is an OpenAPI 3.1 document at 0.2.0, under Apache 2.0, with the SPDX header', () => {
    expect(text.startsWith('# SPDX-License-Identifier: Apache-2.0\n')).toBe(true);
    expect(doc.openapi).toBe('3.1.1');
    expect(doc.info?.version).toBe('0.2.0');
    expect(doc.info?.license).toEqual({ name: 'Apache 2.0', identifier: 'Apache-2.0' });
  });

  // M2 U4 (CG-TD-A3 A, E-1): U4 adds submitSpans and readTraces; U7 and U9 add theirs.
  it("holds exactly U4's two operations, each a POST: submitSpans and readTraces", () => {
    expect(Object.keys((doc.paths ?? {}) as Json).sort()).toEqual(['/spans', '/trace-reads']);
    for (const path of ['/spans', '/trace-reads'])
      expect(Object.keys(doc.paths[path] as Json)).toEqual(['post']);
    expect(doc.paths['/spans'].post.operationId).toBe('submitSpans');
    expect(doc.paths['/trace-reads'].post.operationId).toBe('readTraces');
  });

  it('names only agentCredential, by reference to the shared components', () => {
    expect(doc.components?.securitySchemes).toEqual({
      agentCredential: { $ref: `${COMPONENTS_REF}agentCredential` },
    });
  });

  it('passes every structural contract check', () => {
    expect(contractFindings(contract)).toEqual([]);
  });

  it('describes agentCredential as accepted at S5', () => {
    expect(String(component('securitySchemes', 'agentCredential').description)).toContain('S5');
  });

  it('is a surface the validator, the type generator and the package exports know', () => {
    expect(SURFACES).toContain('plane-gateway');
    expect(generatedDocuments.map((g) => g.source)).toContain(
      'contract/plane-gateway.openapi.yaml',
    );
    const pkg = JSON.parse(readFileSync(join(contractRoot, 'package.json'), 'utf8')) as Json;
    expect(pkg.exports['./types/plane-gateway']).toEqual({
      source: './generated/plane-gateway.ts',
      types: './dist/plane-gateway.d.ts',
      default: './dist/plane-gateway.js',
    });
  });
});

describe('TC-WC-014: a surface document naming both an agent and a human scheme fails', () => {
  function mutated(path: string, change: (doc: Json) => void): Contract {
    const c = cloneContract(contract);
    change(documentAt(c, path).data as Json);
    return c;
  }

  it('finds nothing on the real contract', () => {
    expect(checkOneFace(contract)).toEqual([]);
  });

  it('flags the data-face plane-gateway naming a human scheme', () => {
    const findings = checkOneFace(
      mutated(PATH, (d) => (d.security = [{ environmentCredential: [] }])),
    );
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'plane-gateway.openapi.yaml: a data-face document names the human scheme environmentCredential',
    ]);
  });

  it('flags the control-face control-gateway naming the agent scheme', () => {
    const findings = checkOneFace(
      mutated('control-gateway.openapi.yaml', (d) => {
        d.paths['/grants'].post.security = [{ agentCredential: [] }];
      }),
    );
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'control-gateway.openapi.yaml: a control-face document names the agent scheme agentCredential',
    ]);
  });

  it('flags an unclassified scheme on a data-face document (RV27-Q1 A)', () => {
    const findings = checkOneFace(mutated(PATH, (d) => (d.security = [{ mutualTls: [] }])));
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'plane-gateway.openapi.yaml: a data-face document names the unclassified scheme mutualTls; it may name only agent schemes',
    ]);
  });

  it('flags an unclassified scheme on a control-face document (RV27-Q1 A)', () => {
    const findings = checkOneFace(
      mutated('control-gateway.openapi.yaml', (d) => {
        d.paths['/grants'].post.security = [{ mutualTls: [] }];
      }),
    );
    expect(findings.map((f) => `${f.location}: ${f.message}`)).toEqual([
      'control-gateway.openapi.yaml: a control-face document names the unclassified scheme mutualTls; it may name only human schemes',
    ]);
  });

  it('flags a surface document whose face is not classified', () => {
    const c = cloneContract(contract);
    c.documents.push({
      path: 'unclassified.openapi.yaml',
      data: { openapi: '3.1.1', info: { title: 'x', version: '0.2.0' }, paths: {} },
    });
    expect(checkOneFace(c).map((f) => `${f.location}: ${f.message}`)).toEqual([
      'unclassified.openapi.yaml: a surface document with no face; classify it as data or control',
    ]);
  });
});
