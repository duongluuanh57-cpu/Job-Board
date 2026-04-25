import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { UserService } from '../services/user.service.js';

import { ValidationError, AppError } from '../utils/errors.js';
import { 
  ipBlockerMiddleware, 
  handleFailedLogin, 
  handleSuccessfulLogin 
} from '../middleware/ip-blocker.js';

// Validation schemas
const registerSchema = z
  .object({
    email: z.string().email('Email không hợp lệ'),
    password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
    name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự').max(100, 'Tên không được quá 100 ký tự'),
    phone: z.string().optional(),
    role: z.enum(['user', 'employer']).default('user'),
    companyName: z.string().min(2, 'Tên công ty phải có ít nhất 2 ký tự').max(255, 'Tên công ty không được quá 255 ký tự').optional(),
  })
  .superRefine((val, ctx) => {
    if (val.role === 'employer' && (!val.companyName || val.companyName.length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Tên công ty là bắt buộc cho tài khoản nhà tuyển dụng',
        path: ['companyName'],
      });
    }
  });

const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(1, 'Mật khẩu là bắt buộc'),
});

const updateUserSchema = z.object({
  name: z.string().min(2, 'Tên phải có ít nhất 2 ký tự').max(100, 'Tên không được quá 100 ký tự').optional(),
  phone: z.string().optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
});

const paginationSchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().min(1).max(100).default(20),
});

const filterSchema = z.object({
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  email: z.string().optional(),
});

export async function userRoutes(app: FastifyInstance): Promise<void> {
  const userService = new UserService();

  // POST /api/v1/users/register - Public endpoint
  app.post('/register', {
    preHandler: ipBlockerMiddleware,
  }, async (request, reply) => {
    try {
      const parsed = registerSchema.safeParse(request.body);
      if (!parsed.success) {
        throw new ValidationError('Validation failed', parsed.error.errors);
      }

      console.log('Register request:', { email: parsed.data.email, name: parsed.data.name });

      const user = await userService.register({
        email: parsed.data.email,
        password_hash: parsed.data.password, // Frontend sends 'password', we map to 'password_hash'
        name: parsed.data.name,
        phone: parsed.data.phone,
        role: parsed.data.role,
        company_name:
          parsed.data.role === 'employer' ? (parsed.data.companyName ?? null) : null,
      });

      console.log('User registered successfully:', user.id);

      return reply.status(201).send({
        data: user,
      });
    } catch (error) {
      console.error('Register error:', error);
      throw error;
    }
  });

  // POST /api/v1/users/login - Public endpoint
  app.post('/login', {
    preHandler: ipBlockerMiddleware,
  }, async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    try {
      const result = await userService.login(parsed.data.email, parsed.data.password);
      
      // Clear failed attempts on successful login
      handleSuccessfulLogin(request);
      
      return reply.send({
        data: result,
      });
    } catch (error) {
      // Record failed login attempt
      if (error instanceof AppError && error.statusCode === 401) {
        handleFailedLogin(request);
      }
      throw error;
    }
  });

  // POST /api/v1/users/refresh - Refresh access token
  app.post('/refresh', async (request, reply) => {
    const { refreshToken } = request.body as { refreshToken?: string };

    if (!refreshToken) {
      throw new ValidationError('Refresh token là bắt buộc', []);
    }

    const result = await userService.refreshAccessToken(refreshToken);

    return reply.send({
      data: result,
    });
  });

  // POST /api/v1/users/logout - Logout user (protected)
  app.post('/logout', {
    preHandler: app.authenticate,
  }, async (request: FastifyRequest & { user?: { userId?: number } }, reply) => {
    const userId = request.user?.userId;
    
    if (!userId) {
      throw new ValidationError('User ID không tồn tại', []);
    }

    await userService.logout(userId);

    return reply.send({
      data: {
        message: 'Đăng xuất thành công',
      },
    });
  });

  // GET /api/v1/users - List users (protected)
  app.get('/', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const paginationParsed = paginationSchema.safeParse(request.query);
    const filterParsed = filterSchema.safeParse(request.query);

    if (!paginationParsed.success) {
      throw new ValidationError('Invalid pagination parameters', paginationParsed.error.errors);
    }

    const result = await userService.list(
      paginationParsed.data,
      filterParsed.success ? filterParsed.data : {}
    );

    return reply.send({
      data: result.data,
      meta: {
        has_next: result.has_next,
        has_prev: result.has_prev,
        next_cursor: result.next_cursor,
        prev_cursor: result.prev_cursor,
      },
      links: {
        self: `/api/v1/users?cursor=${paginationParsed.data.cursor || ''}&limit=${paginationParsed.data.limit}`,
        ...(result.next_cursor && {
          next: `/api/v1/users?cursor=${result.next_cursor}&limit=${paginationParsed.data.limit}`,
        }),
      },
    });
  });

  // GET /api/v1/users/:id - Get user by ID (protected)
  app.get('/:id', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const user = await userService.getById(parseInt(id, 10));

    return reply.send({
      data: user,
    });
  });

  // PATCH /api/v1/users/:id - Update user (protected)
  app.patch('/:id', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateUserSchema.safeParse(request.body);

    if (!parsed.success) {
      throw new ValidationError('Validation failed', parsed.error.errors);
    }

    const user = await userService.update(parseInt(id, 10), parsed.data);

    return reply.send({
      data: user,
    });
  });

  // DELETE /api/v1/users/:id - Delete user (protected)
  app.delete('/:id', {
    preHandler: app.authenticate,
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await userService.delete(parseInt(id, 10));

    return reply.status(204).send();
  });
}
