import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (
      request: import('fastify').FastifyRequest,
      reply: import('fastify').FastifyReply
    ) => Promise<void>;
  }
}

async function decoratorsPlugin(fastify: FastifyInstance) {
  fastify.decorate('authenticate', authMiddleware);
}

export const registerDecorators = fp(decoratorsPlugin, {
  name: 'decorators',
});
