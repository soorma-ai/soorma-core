// SPDX-License-Identifier: FSL-1.1-ALv2
//
// TC-AR-031 (I5; U5 D-AR-07, 10; BR-SP-07): a human's held set is tested in
// one place. S2 and P4 call P3's evaluators and nothing else that tests a
// set; the human-only class has one definition, in packages/authority.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../../..');
const sources = (dir: string): { file: string; text: string }[] =>
  readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts'))
    .map((f) => ({ file: `${dir}/${f}`, text: readFileSync(join(root, dir, f), 'utf8') }));

const s2 = sources('services/control-gateway/src');
const p4 = sources('packages/registry/src');

describe('TC-AR-031: S2 and P4 import no evaluator or human-only class but P3', () => {
  it('neither calls the seam containment directly; S2 decides only through P3', () => {
    for (const { file, text } of [...s2, ...p4]) expect(text, file).not.toMatch(/\.contains\(/);
    const handlers = s2.find((s) => s.file.endsWith('edge/edge-handlers.ts'))!.text;
    for (const name of ['readHumanAuthority', 'checkRegistrationRequest', 'evaluateHuman'])
      expect(handlers).toContain(name);
    expect(handlers).toMatch(/from '@soorma\/authority'/);
  });

  it('no copy of the human-only class: only P4 accepted set names agent:delegate', () => {
    const naming = [...s2, ...p4].filter(({ text }) => text.includes("'agent:delegate'"));
    expect(naming.map((s) => s.file)).toEqual(['packages/registry/src/accepted.ts']);
    for (const { file, text } of [...s2, ...p4])
      expect(text, file).not.toContain('HUMAN_ONLY_PERMISSIONS');
  });

  it('P4 has no run-time dependency on P3', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'packages/registry/package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };
    expect(Object.keys(pkg.dependencies)).not.toContain('@soorma/authority');
  });
});

describe('TC-AR-046: nothing unassigned or commercial lands in core; the cap is a security bound (I8)', () => {
  const contract = readFileSync(join(root, 'contract/control-gateway.openapi.yaml'), 'utf8');

  it("no read surface for registrations or secrets, and no rotate, retire, suspend, or revoke: S2's GETs are readTraceSettings and M2 U6's five", () => {
    // M2 U5 (CG-TC-C1 A, class 3; BR-TC-10): S2's GET operations are exactly
    // readTraceSettings on /trace-settings, so any other GET, a registration or
    // secret read included, still fails. M2 U6 (C-2; MC-CG-A3 A, RV194): and
    // U6's five reads of domains, candidates and approval records, exactly.
    const gets: string[] = [];
    let path = '';
    const lines = contract.split('\n');
    lines.forEach((line, i) => {
      path = /^ {2}(\/[^:\s]*):\s*$/.exec(line)?.[1] ?? path;
      if (/^\s+get:/.test(line))
        gets.push(`${path} ${/operationId: (\S+)/.exec(lines[i + 1] ?? '')?.[1] ?? '?'}`);
    });
    expect(gets).toEqual([
      '/trace-settings readTraceSettings',
      '/knowledge-domains readDomains',
      '/knowledge-domains/{D} readDomain',
      '/knowledge-domains/{D}/candidates listCandidates',
      '/memory/candidates/{id} reviewCandidate',
      '/knowledge-domains/{D}/approval-records readApprovalHistory',
    ]);
    const paths = [...contract.matchAll(/^ {2}(\/[^:\s]*):\s*$/gm)].map((m) => m[1]);
    for (const p of paths) expect(p).not.toMatch(/retire|rotate|suspend|revoke|sponsor/);
  });

  it('the cap is a platform constant, not configuration; no registration quota exists', async () => {
    const { MAX_ACTIVE_SECRETS } = await import('@soorma/registry');
    expect(MAX_ACTIVE_SECRETS).toBe(10);
    const config = sources('packages/config/src')
      .map((s) => s.text)
      .join('\n');
    expect(config).not.toMatch(/secret.*(cap|limit|max)|quota|maxRegistrations/i);
    for (const { file, text } of [...s2, ...p4])
      // Code, not prose: the cap's own comment says it is not a quota.
      expect(text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, ''), file).not.toMatch(
        /quota|sponsorshipPolicy|maxRegistrations/i,
      );
  });
});
