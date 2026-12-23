// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The per-operation contract version gate (M2 U3 BR-IC-32; DO-4; U1
// BR-WC2-03): an operation accepts the supported versions from its own
// x-soorma-since on, read from the service's contract document, which ships
// in its image. Generic: a later operation is gated by its marker, with no
// code per operation. An operation that is missing, unmarked, or marked with
// a version the server does not support is an error at start-up, never a pass.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parse as parseYaml } from 'yaml';
import { ProblemError, SUPPORTED_VERSIONS } from './problems.ts';

const require = createRequire(import.meta.url);

/** The supported versions `operationId` accepts, oldest first. */
export function operationVersions(document: unknown, operationId: string): readonly string[] {
  const paths = (document as { paths?: Record<string, Record<string, unknown>> }).paths ?? {};
  for (const item of Object.values(paths))
    for (const operation of Object.values(item)) {
      const op = operation as { operationId?: unknown; 'x-soorma-since'?: unknown };
      if (op.operationId !== operationId) continue;
      const since = op['x-soorma-since'];
      if (since === undefined) throw new Error(`${operationId} has no x-soorma-since`);
      const from = typeof since === 'string' ? SUPPORTED_VERSIONS.indexOf(since) : -1;
      if (from < 0) {
        const named = typeof since === 'string' ? since : JSON.stringify(since);
        throw new Error(`${operationId} is since ${named}, not a supported version`);
      }
      return Object.freeze(SUPPORTED_VERSIONS.slice(from));
    }
  throw new Error(`no operation ${operationId}`);
}

/**
 * A service's document, relative to @soorma/contract (`event-ingest.openapi.yaml`),
 * read once; the answer for each of its operations.
 */
export function loadOperationVersions(
  document: string,
): (operationId: string) => readonly string[] {
  const parsed = parseYaml(
    readFileSync(require.resolve(`@soorma/contract/${document}`), 'utf8'),
  ) as unknown;
  return (operationId) => operationVersions(parsed, operationId);
}

/**
 * Check-order step 5 at an edge (BR-WC2-03): the declared version must be one
 * the operation accepts, by exact match; a missing one is not. Otherwise
 * unsupported_contract_version, listing the operation's versions.
 */
export function checkOperationVersion(
  declared: string | undefined,
  accepted: readonly string[],
): void {
  if (declared === undefined || !accepted.includes(declared))
    throw new ProblemError('unsupported_contract_version', { supportedVersions: accepted });
}
