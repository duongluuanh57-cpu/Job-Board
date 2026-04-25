import { FastifyInstance } from 'fastify';
import { securityAuditService } from '../services/security-audit.service.js';

export async function securityRoutes(fastify: FastifyInstance) {
  // Run security audit
  fastify.get('/security/audit', async (_request, _reply) => {
    const report = await securityAuditService.runSecurityAudit();

    return {
      success: true,
      data: report,
    };
  });

  // Remove anonymous users
  fastify.post('/security/remove-anonymous-users', async (_request, reply) => {
    try {
      await securityAuditService.removeAnonymousUsers();

      return {
        success: true,
        message: 'Anonymous users removed successfully',
      };
    } catch (error) {
      reply.code(500);
      return {
        success: false,
        message: 'Failed to remove anonymous users',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });

  // Disable remote root login
  fastify.post('/security/disable-remote-root', async (_request, reply) => {
    try {
      await securityAuditService.disableRemoteRootLogin();

      return {
        success: true,
        message: 'Remote root login disabled successfully',
      };
    } catch (error) {
      reply.code(500);
      return {
        success: false,
        message: 'Failed to disable remote root login',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });

  // Install password validation plugin
  fastify.post('/security/install-password-validation', async (_request, reply) => {
    try {
      await securityAuditService.installPasswordValidation();

      return {
        success: true,
        message: 'Password validation plugin installed successfully',
      };
    } catch (error) {
      reply.code(500);
      return {
        success: false,
        message: 'Failed to install password validation plugin',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });

  // Configure password policy
  fastify.post('/security/configure-password-policy', async (request, reply) => {
    const { length, mixedCase, numberCount, specialCharCount } = request.body as {
      length?: number;
      mixedCase?: boolean;
      numberCount?: number;
      specialCharCount?: number;
    };

    try {
      await securityAuditService.configurePasswordPolicy({
        length,
        mixedCase,
        numberCount,
        specialCharCount,
      });

      return {
        success: true,
        message: 'Password policy configured successfully',
      };
    } catch (error) {
      reply.code(500);
      return {
        success: false,
        message: 'Failed to configure password policy',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  });

  // Get current password policy
  fastify.get('/security/password-policy', async (_request, _reply) => {
    const policy = await securityAuditService.getPasswordPolicy();

    return {
      success: true,
      data: policy,
    };
  });
}
