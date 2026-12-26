// SPDX-License-Identifier: FSL-1.1-ALv2
//
// S5's two operations (contract/plane-gateway.openapi.yaml), in errors.md's
// check order (BR-TD-02 to 04, 23, 24, 28).
//
// submitSpans, credential-only (BR-TD-01; PF §25):
//   -  request permit, byte budget, deadline (hooks)            unavailable
//   1  the raw body over the body bound (Fastify)              payload_too_large
//   2-4 P1's checkAgentRequest: one soorma_ac_, no
//      Soorma-Delegation; O1 with E's verify halves; O2; O4
//      (E only); O3 through P5's cache                         credential_refused,
//                                                              credential_expired,
//                                                              unavailable
//   5  Soorma-Contract-Version, then Soorma-Span-Contract-
//      Version, naming the header, with [1]                    unsupported_contract_version
//   6  the parse boundary (parse.ts)                           malformed_request
//   then @soorma/trace's ingest: one transaction, held to the deadline; 200
//   with SubmissionResult only after the commit. A store failure is 503 with
//   nothing recorded; the judge's defect is internal_error.
//
// readTraces, envelope-bearing (BR-TD-23):
//   -  request permit, read permit (hooks)                      unavailable
//   1  the raw body over 64 KiB (Fastify)                      payload_too_large
//   2-4 as above
//   5-10 P3's admit, once, with the read's Body Form (step 6 judges the
//      members with the draft, CG-TD-D2 B), requiring trace:read  its codes
//   then @soorma/trace's readItems: the cursor (malformed_request at
//   /cursor, after authority: CG-TD-D6 A), the page and one attribution
//   record in one transaction.
//
// A refusal records nothing and carries no settings (BR-TD-04). Each logs one
// event: spans.refused or traces.read_denied, with its code and step; P3 also
// logs its own envelope.refused. No log names content, a value, the body, the
// credential or the cursor (BR-TD-31).
import type { Admitted, EnvelopeAdmission } from '@soorma/authority';
import { verifyAgentCredential } from '@soorma/credentials';
import { checkAgentRequest, rawHeaderValues, type AgentVerification } from '@soorma/perimeter';
import { sponsorForRecord } from '@soorma/registry';
import {
  ProblemError,
  problemResponse,
  UnavailableError,
  type SecretText,
} from '@soorma/service-kit';
import { rawBody } from '@soorma/service-kit/http';
import { CursorError, ingest, JudgeError, readItems } from '@soorma/trace';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { DeadlineStore, deadlineOf } from '../deadline.ts';
import type { Runtime } from '../runtime.ts';
import type { SecurityEvent } from '../security-log.ts';
import { SPAN_CONTRACT_VERSIONS } from '../settings.ts';
import { parseSubmission } from './parse.ts';
import { readBodyForm, readRequestOf } from './read-body.ts';
import { markReached } from './reached.ts';

/** Steps 2 to 4 passed: the verified agent, its instance, and the credential id. */
interface Presented {
  readonly agent: string;
  readonly instance: string;
  readonly cid: string;
}

/** A refusal that names its step, for the log; the response is its Problem. */
class Refusal extends Error {
  readonly problem: ProblemError;
  readonly step: number;
  readonly extra: Readonly<Record<string, unknown>>;
  readonly who: Partial<Presented>;

  constructor(
    problem: ProblemError,
    step: number,
    who: Partial<Presented> = {},
    extra: Readonly<Record<string, unknown>> = {},
  ) {
    super(problem.code);
    this.problem = problem;
    this.step = step;
    this.who = who;
    this.extra = extra;
  }
}

/** The step of each code P3's admit returns (errors.md, Check order). */
const ADMIT_STEP: Readonly<Record<string, number>> = Object.freeze({
  malformed_request: 6,
  unsupported_contract_version: 5,
  stamped_field_set: 6,
  unknown_field: 6,
  payload_too_large: 6,
  invalid_inbound_context: 7,
  chain_too_deep: 8,
  forbidden: 9,
  unavailable: 9,
  envelope_too_large: 10,
});

export class EdgeHandlers {
  private readonly rt: Runtime;
  private readonly admission: EnvelopeAdmission;

  constructor(runtime: Runtime) {
    this.rt = runtime;
    this.admission = runtime.admission;
  }

  // ---- submitSpans (BR-TD-01 to 04, 13 to 22) ------------------------------------

  async submitSpans(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    markReached(request);
    const deadline = deadlineOf(request);
    if (deadline?.answered) return;
    try {
      const presented = await this.present(request);
      this.spanVersions(request);
      let body: unknown;
      try {
        body = parseSubmission(rawBody(request), request.headers['content-type']);
      } catch (error) {
        if (error instanceof ProblemError) throw new Refusal(error, 6, presented);
        throw error;
      }
      const store = deadline ? new DeadlineStore(this.rt.store, deadline) : this.rt.store;
      const result = await ingest(
        {
          store,
          clock: this.rt.clock,
          sponsorOf: sponsorForRecord,
          log: this.rt.log,
          judge: this.rt.judge,
        },
        {
          requestId: request.id,
          environment: this.rt.environment,
          agent: {
            registration: presented.agent,
            instance: presented.instance,
            credential: { kind: 'agentCredential', id: presented.cid },
          },
          spanContractVersion: SPAN_CONTRACT_VERSIONS[0]!,
          body,
        },
      );
      if (deadline?.answered) return;
      this.rt.log.agentEvent('spans.accepted', request.id, {
        agent: presented.agent,
        instance: presented.instance,
        counts: {
          accepted: result.accepted,
          rejected: result.rejected.length,
          droppedBySampling: result.droppedBySampling,
          alreadyRecorded: result.alreadyRecorded,
        },
      });
      void reply.status(200).type('application/json').send(JSON.stringify(result));
    } catch (error) {
      if (deadline?.answered) return;
      if (error instanceof Refusal) return this.refuse(reply, request, 'spans.refused', error);
      // The judge's defect: internal_error, no reason. The filter logs only the request id and
      // internal_error, never an error's message or cause (flows.test.ts proves no item text).
      if (error instanceof JudgeError) throw new Error('internal_error', { cause: error });
      throw error;
    }
  }

  /**
   * Step 5 for a call without a draft: Soorma-Contract-Version, then the span
   * contract version, a plain decimal integer in the accepted set (SC §Version
   * and window), refused naming its header with supportedSpanContractVersions.
   */
  private spanVersions(request: FastifyRequest): void {
    const declared = rawHeaderValues(request.raw.rawHeaders, 'soorma-contract-version');
    const accepted = this.rt.versions.submitSpans;
    if (declared.length !== 1 || !accepted.includes(declared[0]!))
      throw new Refusal(
        new ProblemError('unsupported_contract_version', { supportedVersions: accepted }),
        5,
      );
    const span = rawHeaderValues(request.raw.rawHeaders, 'soorma-span-contract-version');
    const value = span.length === 1 ? span[0]! : undefined;
    const ok =
      value !== undefined &&
      /^(0|[1-9][0-9]*)$/.test(value) &&
      SPAN_CONTRACT_VERSIONS.includes(Number(value));
    if (!ok)
      throw new Refusal(
        new ProblemError('unsupported_contract_version', {
          supportedVersions: accepted,
          errors: [{ header: 'Soorma-Span-Contract-Version' }],
        }),
        5,
        {},
        { supportedSpanContractVersions: [...SPAN_CONTRACT_VERSIONS] },
      );
  }

  // ---- readTraces (BR-TD-23 to 29) ---------------------------------------------------

  async readTraces(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    markReached(request);
    try {
      const presented = await this.present(request);
      const body = this.parseRead(request, presented);
      const admitted = await this.admit(request, presented, body);
      const { selection, cursor, limit } = readRequestOf(body as Record<string, unknown>);
      const { actorChain, origin, reBroadeningLoadBearing } = admitted.outcome;
      let page;
      try {
        page = await readItems(
          { store: this.rt.store, clock: this.rt.clock, sponsorOf: sponsorForRecord },
          {
            requestId: request.id,
            environment: this.rt.environment,
            agent: {
              registration: presented.agent,
              instance: presented.instance,
              credential: { kind: 'agentCredential', id: presented.cid },
            },
            envelope: {
              chain: actorChain,
              origin: { originMode: origin },
              reBroadening: reBroadeningLoadBearing
                ? { loadBearing: true, hop: actorChain.length - 1 }
                : { loadBearing: false },
            },
            selection,
            ...(cursor === undefined ? {} : { cursor }),
            ...(limit === undefined ? {} : { limit }),
          },
        );
      } catch (error) {
        if (error instanceof CursorError)
          throw new Refusal(
            new ProblemError('malformed_request', { errors: [{ pointer: '/cursor' }] }),
            6,
            presented,
          );
        throw error;
      }
      // Items carry their numbers as raw JSON: JSON.stringify writes them as stored.
      void reply.status(200).type('application/json').send(JSON.stringify(page));
    } catch (error) {
      if (error instanceof Refusal) return this.refuse(reply, request, 'traces.read_denied', error);
      throw error;
    }
  }

  /** The read's body: JSON, as every envelope-bearing body is parsed; not JSON is step 5's "". */
  private parseRead(request: FastifyRequest, who: Presented): unknown {
    const bytes = rawBody(request);
    const type = request.headers['content-type'];
    const notJson = (): Refusal =>
      new Refusal(
        new ProblemError('malformed_request', {
          errors: [{ pointer: '', detail: 'The body must be JSON (application/json)' }],
        }),
        5,
        who,
      );
    if (
      bytes.length === 0 ||
      typeof type !== 'string' ||
      !/^application\/json\s*(;\s*charset=utf-8\s*)?$/i.test(type)
    )
      throw notJson();
    try {
      return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
    } catch {
      throw notJson();
    }
  }

  /** Steps 5 to 10: P3's admit, once, with the read's Body Form, requiring trace:read (BR-TD-24). */
  private async admit(request: FastifyRequest, who: Presented, body: unknown): Promise<Admitted> {
    const result = await this.admission.admit({
      body,
      bodyForm: readBodyForm(this.rt.validator),
      contractVersionHeader: rawHeaderValues(request.raw.rawHeaders, 'soorma-contract-version'),
      agent: { scope: this.rt.environment, agent: who.agent, instance: who.instance },
      required: ['trace:read'],
      requestId: request.id,
    });
    if ('refused' in result) {
      // admit has written its own envelope.refused event (NFR-AE-20).
      const { code, errors, retryAfterSeconds } = result.refused;
      throw new Refusal(
        new ProblemError(code, {
          ...(errors ? { errors: errors.map((e) => ({ ...e })) } : {}),
          ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }),
          ...(code === 'unsupported_contract_version'
            ? { supportedVersions: this.rt.versions.readTraces }
            : {}),
        }),
        ADMIT_STEP[code] ?? 6,
        who,
      );
    }
    return result.admitted;
  }

  // ---- Shared steps ------------------------------------------------------------------

  /** Steps 2 to 4 through P1, with E's verify-only ring and P5's cache. */
  private async present(request: FastifyRequest): Promise<Presented> {
    const environment = this.rt.environment;
    const now = this.rt.clock.now();
    const check = await checkAgentRequest(request.raw.rawHeaders, {
      verify: async (token: SecretText): Promise<AgentVerification> => {
        const verified = await verifyAgentCredential(token, this.rt.ring, environment, now);
        if (!verified.ok) return { ok: false, code: verified.code, reason: verified.reason };
        const { claims } = verified;
        return {
          ok: true,
          context: {
            scope: { ...claims.environment },
            agent: claims.agent,
            instance: claims.instance,
            cid: claims.cid,
          },
        };
      },
      // Throws UnavailableError with no answer younger than B: 503.
      revocation: (c) => this.rt.revocation.isRevoked({ environment, cid: c.cid, agent: c.agent }),
    });
    if (!check.accepted) {
      const who = check.context
        ? { agent: check.context.agent, instance: check.context.instance }
        : {};
      // The step, for the log: the presenter is 2; the environment and revocation are 4
      // (a revocation refusal carries the verified context); verification and expiry are 3.
      const step =
        check.reason === 'presenter'
          ? 2
          : check.reason === 'wrong_environment' || check.context
            ? 4
            : 3;
      throw new Refusal(new ProblemError(check.code), step, who, { reason: check.reason });
    }
    return { agent: check.context.agent, instance: check.context.instance, cid: check.context.cid };
  }

  /** The Problem, any member S5 adds to it, and one refusal event. */
  private refuse(
    reply: FastifyReply,
    request: FastifyRequest,
    event: SecurityEvent,
    refusal: Refusal,
  ): void {
    const { problem, step, who, extra } = refusal;
    if (problem.code === 'unavailable') {
      // Steps 4 and 9 when a read fails: an availability failure, never a refusal (BR-TD-19).
      throw new UnavailableError('unavailable', problem.retryAfterSeconds ?? 5);
    }
    this.rt.log.agentEvent(event, request.id, {
      ...(who.agent === undefined ? {} : { agent: who.agent }),
      ...(who.instance === undefined ? {} : { instance: who.instance }),
      code: problem.code,
      step,
      ...(typeof extra.reason === 'string' ? { reason: extra.reason } : {}),
    });
    const { status, headers, body } = problemResponse(problem, request.id);
    // The internal reason is the log's only; every other extra is a Problem member.
    const members = Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'reason'));
    void reply
      .status(status)
      .headers(headers)
      .send(JSON.stringify({ ...body, ...members }));
  }
}
