// SPDX-License-Identifier: Apache-2.0
// The written conventions at 0.2.0, M2 U1 wire-contract: TC-WC-005; BR-WC2-12 to 15
// (paths), 23 to 26 (spans), 27 to 30 (identifiers), 31 to 34 (lists, request bodies),
// 35 and 36 (pre-release statements).
import { describe, expect, it } from 'vitest';
import { convention } from './helpers.ts';

const readme = convention('README.md');
const envelope = convention('envelope.md');
const identifiers = convention('identifiers.md');
const preRelease = convention('pre-release.md');
const spans = convention('spans.md');

describe('TC-WC-005: the pre-release statements at 0.2.0', () => {
  it('hold for 0.2.0', () => {
    expect(preRelease).toContain('These hold for contract version `0.2.0`.');
  });

  it('extend statement 3 to span submission', () => {
    expect(preRelease).toContain(
      'The bootstrap exchange and credential renewal carry no envelope; nor does span submission, a credential-only operation',
    );
  });

  it('exercise statement 4, tenant-defined identifiers still refused', () => {
    expect(preRelease).toContain(
      '`0.2.0` widens them to the identifiers the Observability, Memory and Eval planes declare. Tenant-defined identifiers are still refused',
    );
  });

  it('add the statements on recall ranking, memory expiry, the span transition window and sessions', () => {
    expect(preRelease).toContain(
      'The order in which memory recall ranks its results is outside the compatibility guarantee',
    );
    expect(preRelease).toContain('Core expires no memory unless a tenant sets an expiry');
    expect(preRelease).toContain(
      'Span contract versions are accepted through a published transition window',
    );
    expect(preRelease).toContain(
      'Session scope for memory writes will be added without a breaking change',
    );
  });
});

describe('BR-WC2-12 to 15: paths and how a draft is carried', () => {
  it('carries an S5 draft as the body draft member, as on S4', () => {
    expect(envelope).toContain(
      "On S5, as on S4, an envelope-bearing operation's draft is the `draft` member of the request body",
    );
  });

  it('states the path rules', () => {
    expect(readme).toContain(
      'Every envelope-bearing operation on S5 is `POST`, its body `{ draft, …request }`',
    );
    expect(readme).toContain(
      'S5 reads with a selection are `POST` bodies: `/trace-reads`, `/eval/reads`',
    );
    expect(readme).toContain(
      'On S2, a human read with a simple selection is `GET` with query parameters; S2 trace and Eval reads use the same `POST` shape as S5 (`/trace-reads`, `/eval/reads`), without a draft',
    );
    expect(readme).toContain(
      'Paths are resource nouns. An act is `POST`; a state transition is a sub-resource',
    );
  });
});

describe('BR-WC2-31 to 34: lists, the cursor, and closed request bodies', () => {
  it('states the cursor convention', () => {
    expect(readme).toContain(
      'A list request takes an optional `limit` and an optional opaque `cursor`; a response carries `items` and, when more remain, `nextCursor`',
    );
    expect(readme).toContain(
      'A cursor is valid only for the same caller, environment and selection; any other cursor is `malformed_request`, naming the parameter',
    );
    expect(readme).toContain('Memory recall keeps its own result bound, with no cursor');
  });

  it('keeps request bodies closed, so a session on a memory write is unknown_field', () => {
    expect(readme).toContain(
      'Request bodies are closed: a member a request schema does not define is `unknown_field`',
    );
    expect(readme).toContain('A memory write naming a session is therefore `unknown_field`');
  });

  it('names the shared definitions G2 adds (RV29-Q1 A)', () => {
    const shared = readme.slice(readme.indexOf('## Shared definitions'));
    for (const name of [
      'UnmetCondition',
      'DomainName',
      'TraceIdentifier',
      'SpanIdentifier',
      'SpanReferenceInput',
      'SpanReference',
      'Cursor',
      'NextCursor',
      'Soorma-Span-Contract-Version',
    ])
      expect(shared).toContain(`\`${name}\``);
  });

  it('lists spans.md among the conventions', () => {
    expect(readme).toContain('[spans.md](spans.md)');
  });
});

describe('BR-WC2-23 to 26: spans', () => {
  it('reserves the soorma. prefix', () => {
    expect(spans).toContain(
      'The prefix `soorma.` is reserved for attributes the platform stamps at ingest',
    );
    expect(spans).toContain(
      'An item that sets any attribute starting `soorma.` is rejected, that item alone',
    );
  });

  it("states span submission's format, header and response", () => {
    expect(spans).toContain('The request body is OTLP/HTTP JSON');
    expect(spans).toContain('Protobuf is not accepted in `0.2.0`');
    expect(spans).toContain(
      'Span submission declares its span contract version in the required request header `Soorma-Span-Contract-Version`',
    );
    expect(spans).toContain(
      'refused with `unsupported_contract_version`, naming the header, with `supportedSpanContractVersions`',
    );
    // M2 U4 (DO-11, BR-TD-35; CG-TD-A3 A, E-3): the response gains the count already recorded.
    expect(spans).toContain(
      'The response is soorma-defined: the accepted count, the rejected items each with a pointer into the request and a reason, the count dropped by sampling, the count already recorded, and the current settings',
    );
  });

  it('DO-11: the rejection reasons are an open set, and a retry follows each outcome (BR-TD-35)', () => {
    expect(spans).toContain(
      'The rejection reasons are an open set: a reason a reader does not recognise is never fatal',
    );
    expect(spans).toContain('An item counted already recorded is done');
    expect(spans).toContain(
      'an item rejected `duplicate`, malformed, for a reserved attribute, or for a reason the reader does not recognise is final, never retried as sent',
    );
    expect(spans).toContain(
      'an item rejected `beyond_bound` may be submitted again in a later submission',
    );
  });
});

describe('BR-WC2-27 to 30: the identifiers M2 adds', () => {
  it('lists the new kinds with their definitions and lengths', () => {
    expect(identifiers).toMatch(/\| Knowledge domain name \| `DomainName` \| domain \| 1 to 64 \|/);
    expect(identifiers).toMatch(/\| Trace \| `TraceIdentifier` \| trace \| exactly 32 \|/);
    expect(identifiers).toMatch(/\| Span \| `SpanIdentifier` \| span \| exactly 16 \|/);
    expect(identifiers).toMatch(/\| List cursor \| `Cursor` \| cursor \| 1 to 512 \|/);
  });

  it('states the domain name rule, the all-zero rule, and platform references', () => {
    expect(identifiers).toContain(
      "A knowledge domain name has a permission segment's syntax, so every family member, `memory:approve:{name}` or `eval:reference:{name}`, is a valid permission identifier",
    );
    expect(identifiers).toContain('written `tax` and `legal` on the wire');
    expect(identifiers).toContain(
      'An all-zero trace or span identifier is invalid, checked in code',
    );
    expect(identifiers).toContain('Platform-allocated record identifiers are `PlatformReference`s');
  });

  it('states the span reference rule', () => {
    expect(identifiers).toContain(
      'A request names a span as `{ trace, span }` (`SpanReferenceInput`), closed: it never carries an environment',
    );
    expect(identifiers).toContain(
      "A response's `SpanReference` is `{ environment, trace, span }`, its environment stamped",
    );
  });
});
