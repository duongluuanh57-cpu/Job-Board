import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { ForbiddenError, ValidationError } from '../utils/errors.js';
import { 
  getBlockedIPs, 
  blockIP, 
  blockIPTemporarily, 
  unblockIP 
} from '../middleware/ip-blocker.js';

const blockIPSchema = z.object({
  ip: z.string().ip('IP address không hợp lệ'),
  permanent: z.boolean().default(false),
  duration: z.number().min(60000).optional(), // Minimum 1 minute
  reason: z.string().optional(),
});

const unblockIPSchema = z.object({
  ip: z.string().ip('IP address không hợp lệ'),
});

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  // All admin routes require authentication and admin role
  app.addHook('preHandler', app.authenticate);
  app.addHook('preHandler', async (request: FastifyRequest & { user?: { role?: string; email?: string } }, _reply) => {
    const user = request.user;
    if (!user || (user.role !== 'admin' && user.role !== 'subadmin')) {
      throw new ForbiddenError('Chỉ admin mới có quyền truy cập');
    }
  });

  // GET /api/v1/admin/blocked-ips - Get list of blocked IPs
  app.get('/blocked-ips', async (_request, reply) => {
    const blockedIPs = await getBlockedIPs();
    
    return reply.send({
      data: blockedIPs,
    });
  });

  // POST /api/v1/admin/block-ip - Block an IP
  app.post('/block-ip', async (request: FastifyRequest & { user?: { email?: string } }, reply) => {
    const parsed = blockIPSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    const { ip, permanent, duration, reason } = parsed.data;
    const user = request.user;

    if (permanent) {
      await blockIP(ip, reason, user?.email || 'admin');
    } else {
      await blockIPTemporarily(ip, duration, reason);
    }

    return reply.status(201).send({
      data: {
        ip,
        blocked: true,
        permanent,
        reason,
        ...(duration && { expiresIn: duration }),
      },
    });
  });

  // POST /api/v1/admin/unblock-ip - Unblock an IP
  app.post('/unblock-ip', async (request, reply) => {
    const parsed = unblockIPSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    const { ip } = parsed.data;
    const success = await unblockIP(ip);

    return reply.send({
      data: {
        ip,
        blocked: false,
        success,
      },
    });
  });
}
