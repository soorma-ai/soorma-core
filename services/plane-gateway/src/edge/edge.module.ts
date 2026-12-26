// SPDX-License-Identifier: FSL-1.1-ALv2
//
// The edge listener's NestJS module: S5's two contract operations
// (contract/plane-gateway.openapi.yaml). S5 has no internal listener: nothing
// calls S5 but agent instances.
import { Controller, Inject, Module, Post, Req, Res, type DynamicModule } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Runtime } from '../runtime.ts';
import { EdgeHandlers } from './edge-handlers.ts';

export const EDGE_HANDLERS = Symbol('soorma.plane-gateway.edge.handlers');

@Controller()
export class EdgeController {
  private readonly handlers: EdgeHandlers;

  constructor(@Inject(EDGE_HANDLERS) handlers: EdgeHandlers) {
    this.handlers = handlers;
  }

  @Post('spans')
  submitSpans(@Req() request: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    return this.handlers.submitSpans(request, reply);
  }

  @Post('trace-reads')
  readTraces(@Req() request: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    return this.handlers.readTraces(request, reply);
  }
}

@Module({})
export class EdgeModule {
  static forRuntime(runtime: Runtime): DynamicModule {
    return {
      module: EdgeModule,
      controllers: [EdgeController],
      providers: [{ provide: EDGE_HANDLERS, useValue: new EdgeHandlers(runtime) }],
    };
  }
}
