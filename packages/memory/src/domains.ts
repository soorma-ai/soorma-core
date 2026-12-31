// SPDX-License-Identifier: FSL-1.1-ALv2
//
// Knowledge domains (M2 U6 memory-control; BR-MC-01 to 07, 45; MEM FR-015, FR-026). Each
// principal's operation runs in one transaction with its attribution record (C-1): register, the
// list, and one domain. A refusal writes none. The step 9 decision of the domain reads
// (domainReadScope, domainReadAccess) is made here over U3's HumanAuthority, read once by S2, so
// a human's held set is tested only through its one evaluator (I5); S2 calls these at step 9.
// domainActive is the internal answer the memory family's validity query wraps (BR-MC-07, 08): no
// principal, no record (C-2).
import { recordAttribution } from '@soorma/attribution';
import type { HumanAuthority } from '@soorma/authority';
import { environmentParams, newRecordId } from '@soorma/env-store';
import { DOMAIN_NAME } from '@soorma/registry';
import type { Queryable } from '@soorma/service-kit';
import { positionFrom, type CursorBinding } from './cursor.ts';
import type { Environment, HumanRequest, MemoryDeps, Page, Paging } from './model.ts';
import { limitOf, pageOf } from './paging.ts';
import { MEMORY_SQL } from './sql.ts';

/** A knowledge domain (domain-entities §1.5, §2). */
export interface KnowledgeDomain {
  readonly name: string;
  readonly state: 'active' | 'retired';
  /** The registering human's principal. */
  readonly registeredBy: string;
  /** The registration's attribution record. */
  readonly attribution: string;
  readonly registeredAt: Date;
}

export type RegisterOutcome =
  | { readonly kind: 'registered'; readonly domain: KnowledgeDomain }
  | { readonly kind: 'name_taken' };

export type ReadDomainOutcome =
  | { readonly kind: 'found'; readonly domain: KnowledgeDomain }
  | { readonly kind: 'not_registered' };

/** Which domains a list reads (BR-MC-04): every domain in E, or the named ones the caller holds. */
export type DomainScope =
  { readonly kind: 'all' } | { readonly kind: 'held'; readonly domains: readonly string[] };

const DOMAIN_MANAGE = 'memory:domain-manage';
const APPROVE = 'memory:approve:';

/** Whether a name is the contract's DomainName (U3's DOMAIN_NAME). */
export function isDomainName(name: string): boolean {
  return (
    name.length >= DOMAIN_NAME.minLength &&
    name.length <= DOMAIN_NAME.maxLength &&
    DOMAIN_NAME.pattern.test(name)
  );
}

function checkName(name: string): void {
  if (!isDomainName(name)) throw new RangeError('a domain name is the contract’s DomainName');
}

interface DomainRow {
  name: string;
  state: 'active' | 'retired';
  registered_by: string;
  attribution_ref: string;
  registered_at: Date;
}

const domainOf = (row: DomainRow): KnowledgeDomain => ({
  name: row.name,
  state: row.state,
  registeredBy: row.registered_by,
  attribution: row.attribution_ref,
  registeredAt: row.registered_at,
});

/** A refusal inside a transaction: thrown to roll the transaction back, then answered. */
class Refused extends Error {}

function humanActor(request: HumanRequest) {
  return {
    kind: 'human' as const,
    principal: request.human.principal,
    credential: request.human.credential,
  };
}

/** BR-MC-01, 02: registers D in E, active; a name ever registered in E is name_taken. */
export async function registerDomain(
  deps: MemoryDeps,
  request: HumanRequest & { readonly name: string },
): Promise<RegisterOutcome> {
  checkName(request.name);
  const env = environmentParams(request.environment);
  const at = deps.clock.now();
  const attribution = newRecordId();
  try {
    return await deps.store.transaction(async (tx) => {
      await recordAttribution(tx, {
        id: attribution,
        recordedAt: at,
        ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
        environment: request.environment,
        operation: 'registerDomain',
        actor: humanActor(request),
        target: { kind: 'knowledgeDomain', id: request.name },
      });
      const rows = await tx.query(MEMORY_SQL.insertDomain, [
        ...env,
        request.name,
        request.human.principal,
        attribution,
        at,
      ]);
      // The unique key: a concurrent duplicate waits for the first to commit, then inserts nothing.
      if (rows.length === 0) throw new Refused();
      return {
        kind: 'registered' as const,
        domain: {
          name: request.name,
          state: 'active' as const,
          registeredBy: request.human.principal,
          attribution,
          registeredAt: at,
        },
      };
    });
  } catch (error) {
    if (error instanceof Refused) return { kind: 'name_taken' };
    throw error;
  }
}

function scopeSelection(scope: DomainScope): string[] {
  return ['readDomains', scope.kind];
}

/**
 * BR-MC-04: a page of the domains in scope, by name; one readDomains record. The cursor binds the
 * scope's kind, not its names, so a member granted between pages does not void it.
 */
export async function readDomains(
  deps: MemoryDeps,
  request: HumanRequest & Paging & { readonly scope: DomainScope },
): Promise<Page<KnowledgeDomain>> {
  const limit = limitOf(request.limit);
  const binding: CursorBinding = {
    environment: request.environment,
    principal: request.human.principal,
    selection: scopeSelection(request.scope),
  };
  const after =
    request.cursor === undefined
      ? null
      : positionFrom(binding, request.cursor, 1, ([name]) => isDomainName(name ?? ''))[0]!;
  const env = environmentParams(request.environment);
  return deps.store.transaction(async (tx) => {
    const rows =
      request.scope.kind === 'all'
        ? await tx.query<DomainRow>(MEMORY_SQL.listDomains, [...env, after, limit + 1])
        : await tx.query<DomainRow>(MEMORY_SQL.listDomainsIn, [
            ...env,
            [...request.scope.domains],
            after,
            limit + 1,
          ]);
    await recordAttribution(tx, {
      id: newRecordId(),
      recordedAt: deps.clock.now(),
      ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
      environment: request.environment,
      operation: 'readDomains',
      actor: humanActor(request),
    });
    return pageOf(rows, limit, domainOf, (row) => [row.name], binding);
  });
}

/** BR-MC-05: one domain in E, and one readDomain record; an unregistered one is not_registered. */
export async function readDomain(
  deps: MemoryDeps,
  request: HumanRequest & { readonly name: string },
): Promise<ReadDomainOutcome> {
  checkName(request.name);
  try {
    return await deps.store.transaction(async (tx) => {
      const [row] = await tx.query<DomainRow>(MEMORY_SQL.readDomain, [
        ...environmentParams(request.environment),
        request.name,
      ]);
      if (!row) throw new Refused();
      await recordAttribution(tx, {
        id: newRecordId(),
        recordedAt: deps.clock.now(),
        ...(request.requestId === undefined ? {} : { requestId: request.requestId }),
        environment: request.environment,
        operation: 'readDomain',
        actor: humanActor(request),
        target: { kind: 'knowledgeDomain', id: request.name },
      });
      return { kind: 'found' as const, domain: domainOf(row) };
    });
  } catch (error) {
    if (error instanceof Refused) return { kind: 'not_registered' };
    throw error;
  }
}

/**
 * The list's step 9 (BR-MC-04; RV177-Q3 A): memory:domain-manage reads every domain; otherwise the
 * domains whose memory:approve: member the human holds; holding neither is forbidden.
 */
export function domainReadScope(
  authority: HumanAuthority,
): DomainScope | { readonly kind: 'forbidden' } {
  if (authority.allows([DOMAIN_MANAGE])) return { kind: 'all' };
  const domains = authority
    .snapshot()
    .filter((p) => p.startsWith(APPROVE))
    .map((p) => p.slice(APPROVE.length))
    .filter((d) => isDomainName(d) && authority.allows([`${APPROVE}${d}`]));
  return domains.length === 0 ? { kind: 'forbidden' } : { kind: 'held', domains };
}

/**
 * One domain's step 9 (BR-MC-05; RV177-Q4 A): `manage` (an unregistered D is then not_registered),
 * `member` (memory:approve:{D}), or `forbidden`, whether or not D exists.
 */
export function domainReadAccess(
  authority: HumanAuthority,
  name: string,
): 'manage' | 'member' | 'forbidden' {
  if (authority.allows([DOMAIN_MANAGE])) return 'manage';
  if (isDomainName(name) && authority.allows([`${APPROVE}${name}`])) return 'member';
  return 'forbidden';
}

/** BR-MC-07: whether D is registered and active in E. Internal: no principal, no record. */
export async function domainActive(
  tx: Queryable,
  environment: Environment,
  name: string,
): Promise<'yes' | 'no'> {
  if (!isDomainName(name)) return 'no';
  const [row] = await tx.query<{ active: boolean }>(MEMORY_SQL.domainActive, [
    ...environmentParams(environment),
    name,
  ]);
  return row?.active === true ? 'yes' : 'no';
}
