// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The internal listener (BR-INT; P-06, P-07; logical-components §5): a
// separate NestJS application on its own Fastify instance and port, with the
// three read-only operations U4 calls and, since M2 U3 identity-control, one
// write, registerHuman (BR-IC-22, 31). Every call must carry a signed request
// from a configured environment, bound to its method, full target, and body.
// No endpoint here is unauthenticated, and network location is never the
// check (I3). Any failure is a refusal with no detail, logged as
// internal.call_refused.
import {
  Controller,
  Get,
  Inject,
  Module,
  Param,
  Post,
  Req,
  Res,
  type DynamicModule,
} from '@nestjs/common';
import { verifyInternalRequest } from '@soorma/service-kit';
import { ProblemError, rawHeaderValues } from '@soorma/perimeter';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { rawBody } from '@soorma/service-kit/http';
import type { Runtime } from '../runtime.ts';

export const INTERNAL_RUNTIME = Symbol('soorma.internal.runtime');

const IDENTIFIER = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.@:-]{1,256}$/;

/** M2 U3 NFR-IC-11: registerHuman's body, at most 4 KiB, refused before parsing. */
export const REGISTER_HUMAN_BODY_LIMIT = 4 * 1024;

/** The environment's request identifier (its Soorma-Request-Id), carried in the signed target. */
const REQUEST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasExactly = (value: Record<string, unknown>, keys: readonly string[]): boolean =>
  Object.keys(value).length === keys.length && keys.every((k) => Object.hasOwn(value, k));

const isIdentifier = (value: unknown): value is string =>
  typeof value === 'string' && IDENTIFIER.test(value);

/**
 * registerHuman's request (BR-IC-22): the query exactly `requestId`, and the
 * closed body `{ principal, registrar: { principal, credential } }`, each an
 * IDENTIFIER. Undefined when anything is outside that shape.
 */
function registration(
  query: unknown,
  raw: Buffer,
):
  | { principal: string; registrar: { principal: string; credential: string }; requestId: string }
  | undefined {
  if (!isObject(query) || !hasExactly(query, ['requestId'])) return undefined;
  const { requestId } = query;
  if (typeof requestId !== 'string' || !REQUEST_ID.test(requestId)) return undefined;
  let body: unknown;
  try {
    body = JSON.parse(raw.toString('utf8')) as unknown;
  } catch {
    return undefined;
  }
  if (!isObject(body) || !hasExactly(body, ['principal', 'registrar'])) return undefined;
  const { principal, registrar } = body;
  if (!isIdentifier(principal) || !isObject(registrar)) return undefined;
  if (!hasExactly(registrar, ['principal', 'credential'])) return undefined;
  if (!isIdentifier(registrar.principal) || !isIdentifier(registrar.credential)) return undefined;
  return {
    principal,
    registrar: { principal: registrar.principal, credential: registrar.credential },
    requestId,
  };
}

export class InternalHandlers {
  private readonly rt: Runtime;

  constructor(runtime: Runtime) {
    this.rt = runtime;
  }

  /**
   * The calling environment, or a refusal (logged, no detail). The three reads
   * take no body: Fastify does not read a body on GET, so one sent anyway
   * could not be hashed as received (P-06 bsh), and a request declaring a body
   * is refused. A write (`withBody`) is verified over the exact bytes received.
   */
  async caller(request: FastifyRequest, options: { withBody?: boolean } = {}): Promise<string> {
    const length = Number(request.headers['content-length'] ?? 0);
    const declaresBody = length > 0 || request.headers['transfer-encoding'] !== undefined;
    const environment =
      declaresBody && options.withBody !== true
        ? undefined
        : await verifyInternalRequest(
            {
              method: request.method,
              target: request.raw.url ?? '',
              body: rawBody(request),
              authorization: rawHeaderValues(request.raw.rawHeaders, 'Authorization'),
            },
            this.rt.keys,
            this.rt.organization,
            this.rt.clock.now(),
          );
    if (environment === undefined) this.refuse(request);
    return environment;
  }

  /** A refusal with no detail, logged as internal.call_refused (M1). */
  refuse(
    request: FastifyRequest,
    code: 'credential_refused' | 'malformed_request' = 'credential_refused',
  ): never {
    this.rt.log.event('internal.call_refused', request.id);
    throw new ProblemError(code);
  }

  json(reply: FastifyReply, body: unknown): void {
    void reply
      .status(200)
      .header('Content-Type', 'application/json; charset=utf-8')
      .send(JSON.stringify(body));
  }
}

@Controller()
export class InternalController {
  private readonly handlers: InternalHandlers;
  private readonly rt: Runtime;

  constructor(@Inject(INTERNAL_RUNTIME) runtime: Runtime) {
    this.rt = runtime;
    this.handlers = new InternalHandlers(runtime);
  }

  /** verifyOnlyMaterial: the verify keys as a JWKS, public only (BR-INT-03). */
  @Get('verify-keys')
  async verifyKeys(@Req() request: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    await this.handlers.caller(request);
    this.handlers.json(reply, this.rt.identity.verifyOnlyMaterial());
  }

  /**
   * registerHuman (M2 U3 BR-IC-22, 31): the body bounded before parsing
   * (NFR-IC-11), the signature over the exact bytes, the closed shape, then
   * the registrar and one transaction (P10). `created` carries the enrollment
   * material, once, not cacheable; `principalExists` wrote nothing; every
   * refusal has no detail. Neither the material nor a principal is logged.
   */
  @Post('humans')
  async registerHuman(@Req() request: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    const raw = rawBody(request);
    if (raw.length > REGISTER_HUMAN_BODY_LIMIT) this.handlers.refuse(request);
    const environment = await this.handlers.caller(request, { withBody: true });
    const parsed = registration(request.query, raw);
    if (parsed === undefined) this.handlers.refuse(request, 'malformed_request');
    const outcome = await this.rt.identity.registerHuman({ environment, ...parsed });
    if (outcome.outcome === 'refused') this.handlers.refuse(request);
    if (outcome.outcome === 'principalExists') {
      this.handlers.json(reply, { outcome: 'principalExists' });
      return;
    }
    void reply.header('Cache-Control', 'no-store');
    this.handlers.json(reply, {
      outcome: 'created',
      principal: outcome.principal,
      registeredAt: outcome.registeredAt.toISOString(),
      enrollmentMaterial: outcome.enrollmentMaterial,
    });
  }

  /** principalExists: yes or no, and nothing else (BR-INT-04). */
  @Get('principals/exists')
  async principalExists(@Req() request: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    await this.handlers.caller(request);
    const query = request.query as Record<string, unknown>;
    const { organization, principal } = query;
    if (
      Object.keys(query).length !== 2 ||
      typeof organization !== 'string' ||
      typeof principal !== 'string' ||
      !IDENTIFIER.test(principal) ||
      organization.length === 0 ||
      organization.length > 64
    )
      throw new ProblemError('malformed_request', {
        errors: [{ pointer: '', detail: 'organization and principal are each required once' }],
      });
    const exists =
      organization === this.rt.organization &&
      (await this.rt.identity.principalExists({ organization, principal }));
    this.handlers.json(reply, { exists });
  }

  /**
   * signInStatus (BR-INT-05, as amended by A7): `{ status: 'live', expiresAt }`
   * (RFC 3339) for a live, unexpired sign-in of an active principal;
   * `{ status: 'ended' }`; `{ status: 'unknown' }`. Nothing else.
   */
  @Get('sign-ins/:id/status')
  async signInStatus(
    @Param('id') id: string,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<void> {
    await this.handlers.caller(request);
    const answer = /^[0-9a-f]{32}$/.test(id)
      ? await this.rt.identity.signInStatus(id)
      : { status: 'unknown' as const };
    this.handlers.json(
      reply,
      answer.status === 'live'
        ? { status: 'live', expiresAt: answer.expiresAt.toISOString() }
        : { status: answer.status },
    );
  }
}

@Module({})
export class InternalModule {
  static forRuntime(runtime: Runtime): DynamicModule {
    return {
      module: InternalModule,
      controllers: [InternalController],
      providers: [{ provide: INTERNAL_RUNTIME, useValue: runtime }],
    };
  }
}
