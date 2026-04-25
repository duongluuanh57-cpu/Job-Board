import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserRepository, type CreateUserData, type UpdateUserData, type UserFilters, type UserRow } from '../repositories/user.repository.js';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors.js';
import { env } from '../config/env.js';
import type { PaginationQuery } from '../types/api.js';
import type { JWTPayload } from '../middleware/auth.js';
import { cacheService } from './cache.service.js';
import type { FastifyRequest } from 'fastify';
import crypto from 'crypto';

export type UserRoleValue = 'user' | 'employer' | 'admin' | 'subadmin';

export interface UserResponse {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  role: UserRoleValue;
  company_name: string | null;
  status: string;
  email_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface LoginResponse {
  user: UserResponse;
  token: string;
  refreshToken: string;
  expires_in: string;
}

export class UserService {
  private userRepo: UserRepository;

  constructor() {
    this.userRepo = new UserRepository();
  }

  private normalizeRole(raw: string | null | undefined): UserRoleValue {
    if (raw === 'employer' || raw === 'admin' || raw === 'subadmin') {
      return raw;
    }
    return 'user';
  }

  private signAccessToken(payload: JWTPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
    });
  }

  private signRefreshToken(payload: { userId: number; email: string; type: 'refresh' }): string {
    return jwt.sign(payload, env.JWT_REFRESH_SECRET || env.JWT_SECRET, {
      expiresIn: (env.JWT_REFRESH_EXPIRES_IN || '30d') as jwt.SignOptions['expiresIn'],
    });
  }

  private toUserResponse(user: UserRow): UserResponse {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: this.normalizeRole(user.role),
      company_name: user.company_name ?? null,
      status: user.status,
      email_verified: !!user.email_verified_at,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }

  async register(data: CreateUserData, req?: FastifyRequest): Promise<UserResponse> {
    try {
      console.log('Register service called with:', { email: data.email, name: data.name });

      // Check if email exists
      const existing = await this.userRepo.findByEmail(data.email, req);
      if (existing) {
        // Check if trying to register with different role
        const requestedRole = data.role === 'employer' ? 'employer' : 'user';
        const existingRole = this.normalizeRole(existing.role);
        
        if (existingRole !== requestedRole) {
          throw new ConflictError(
            `Email này đã tồn tại với loại tài khoản ${existingRole === 'employer' ? 'nhà tuyển dụng' : 'người dùng'}. Vui lòng sử dụng email khác hoặc đăng nhập.`
          );
        }
        
        throw new ConflictError('Email đã được đăng ký');
      }

      // Hash password - handle both 'password' and 'password_hash' fields
      const passwordToHash = (data as CreateUserData & { password?: string }).password || data.password_hash;
      if (!passwordToHash) {
        throw new Error('Mật khẩu là bắt buộc');
      }
      
      console.log('Hashing password...');
      const password_hash = await bcrypt.hash(passwordToHash, 10);

      // Create user
      console.log('Creating user in database...');
      const role = data.role === 'employer' ? 'employer' : 'user';
      const company_name = role === 'employer' ? (data.company_name ?? null) : null;

      const insertPayload = {
        email: data.email,
        name: data.name,
        phone: data.phone || null, // Ensure null instead of undefined
        password_hash,
        role,
        company_name,
      };
      const result = await this.userRepo.create(insertPayload as Partial<UserRow>, req);

      console.log('User created with ID:', result.insertId);

      const user = await this.userRepo.findById(result.insertId, req);
      if (!user) {
        throw new Error('Không thể tạo tài khoản');
      }

      return this.toUserResponse(user);
    } catch (error) {
      console.error('Register service error:', error);
      throw error;
    }
  }

  async login(email: string, password: string, req?: FastifyRequest): Promise<LoginResponse> {
    // Find user
    const user = await this.userRepo.findByEmail(email, req);
    if (!user) {
      throw new UnauthorizedError('Email hoặc mật khẩu không đúng');
    }

    // Check status
    if (user.status !== 'active') {
      throw new UnauthorizedError('Tài khoản chưa được kích hoạt');
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError('Email hoặc mật khẩu không đúng');
    }

    // Generate access token (short-lived)
    const accessPayload: JWTPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const token = this.signAccessToken(accessPayload);

    // Generate refresh token (long-lived)
    const refreshPayload = {
      userId: user.id,
      email: user.email,
      type: 'refresh',
    } as const;

    const refreshToken = this.signRefreshToken(refreshPayload);

    // Optimized: Use SHA-256 for refresh token in DB (it's already a high-entropy JWT)
    const hashedRefreshToken = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30); // 30 days
    await this.userRepo.saveRefreshToken(user.id, hashedRefreshToken, expiresAt, req);

    return {
      user: this.toUserResponse(user),
      token,
      refreshToken,
      expires_in: env.JWT_EXPIRES_IN,
    };
  }

  async refreshAccessToken(refreshToken: string, req?: FastifyRequest): Promise<{ token: string; refreshToken: string; expires_in: string }> {
    try {
      // Verify refresh token JWT
      const decoded = jwt.verify(
        refreshToken,
        env.JWT_REFRESH_SECRET || env.JWT_SECRET
      ) as JWTPayload & { type?: string };

      // Check if it's a refresh token
      if (decoded.type !== 'refresh') {
        throw new UnauthorizedError('Token không hợp lệ');
      }

      // Verify user still exists and is active
      const user = await this.userRepo.findById(decoded.userId, req);
      if (!user) {
        throw new UnauthorizedError('Người dùng không tồn tại');
      }

      if (user.status !== 'active') {
        throw new UnauthorizedError('Tài khoản chưa được kích hoạt');
      }

      // Validate refresh token against database (check if revoked)
      const isValid = await this.userRepo.validateRefreshToken(decoded.userId, refreshToken, req);
      if (!isValid) {
        throw new UnauthorizedError('Refresh token không hợp lệ hoặc đã hết hạn');
      }

      // Generate new access token
      const accessPayload: JWTPayload = {
        userId: user.id,
        email: user.email,
        role: user.role,
      };

      const token = this.signAccessToken(accessPayload);

      // Token rotation: Generate new refresh token
      const newRefreshPayload = {
        userId: user.id,
        email: user.email,
        type: 'refresh',
      } as const;

      const newRefreshToken = this.signRefreshToken(newRefreshPayload);

      // Optimized: Use SHA-256 for refresh token in DB
      const hashedRefreshToken = crypto.createHash('sha256').update(newRefreshToken).digest('hex');
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days
      await this.userRepo.saveRefreshToken(user.id, hashedRefreshToken, expiresAt, req);

      return {
        token,
        refreshToken: newRefreshToken,
        expires_in: env.JWT_EXPIRES_IN,
      };
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new UnauthorizedError('Refresh token không hợp lệ');
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('Refresh token đã hết hạn. Vui lòng đăng nhập lại.');
      }
      throw error;
    }
  }

  async getById(id: number, req?: FastifyRequest): Promise<UserResponse> {
    const cacheKey = `user:${id}`;
    return cacheService.getOrSet(cacheKey, async () => {
      const user = await this.userRepo.findById(id, req);
      if (!user) {
        throw new NotFoundError('Không tìm thấy người dùng');
      }
      return this.toUserResponse(user);
    }, 3600);
  }

  async list(pagination: PaginationQuery, filters: UserFilters) {
    const result = await this.userRepo.list(pagination, filters);
    return {
      ...result,
      data: result.data.map(user => this.toUserResponse(user)),
    };
  }

  async update(id: number, data: UpdateUserData, req?: FastifyRequest): Promise<UserResponse> {
    const user = await this.userRepo.findById(id, req);
    if (!user) {
      throw new NotFoundError('Không tìm thấy người dùng');
    }

    await this.userRepo.update(id, data as Partial<UserRow>, req);
    
    // Invalidate cache
    await cacheService.del(`user:${id}`, req);
    
    const updated = await this.userRepo.findById(id, req);
    return this.toUserResponse(updated!);
  }

  async delete(id: number, req?: FastifyRequest): Promise<void> {
    const user = await this.userRepo.findById(id, req);
    if (!user) {
      throw new NotFoundError('Không tìm thấy người dùng');
    }

    await this.userRepo.softDelete(id, req);
    
    // Invalidate cache
    await cacheService.del(`user:${id}`, req);
  }

  /**
   * Logout user by revoking refresh token
   */
  async logout(userId: number): Promise<void> {
    await this.userRepo.revokeRefreshToken(userId);
  }
}
