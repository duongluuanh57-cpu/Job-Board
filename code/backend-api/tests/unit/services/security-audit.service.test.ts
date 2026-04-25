import { describe, it, expect } from 'vitest';
import { securityAuditService } from '../../../src/services/security-audit.service';

describe('SecurityAuditService', () => {
  describe('runSecurityAudit', () => {
    it('should run comprehensive security audit', async () => {
      const report = await securityAuditService.runSecurityAudit();
      
      expect(report).toHaveProperty('issues');
      expect(report).toHaveProperty('users');
      expect(report).toHaveProperty('sslEnabled');
      expect(report).toHaveProperty('auditLogEnabled');
      expect(report).toHaveProperty('summary');
      
      expect(Array.isArray(report.issues)).toBe(true);
      expect(Array.isArray(report.users)).toBe(true);
      expect(typeof report.sslEnabled).toBe('boolean');
      expect(typeof report.auditLogEnabled).toBe('boolean');
      
      expect(report.summary).toHaveProperty('critical');
      expect(report.summary).toHaveProperty('high');
      expect(report.summary).toHaveProperty('medium');
      expect(report.summary).toHaveProperty('low');
    });

    it('should categorize issues by severity', async () => {
      const report = await securityAuditService.runSecurityAudit();
      
      for (const issue of report.issues) {
        expect(issue).toHaveProperty('severity');
        expect(issue).toHaveProperty('category');
        expect(issue).toHaveProperty('description');
        expect(issue).toHaveProperty('recommendation');
        
        expect(['critical', 'high', 'medium', 'low']).toContain(issue.severity);
      }
    });

    it('should provide user security information', async () => {
      const report = await securityAuditService.runSecurityAudit();
      
      if (report.users.length > 0) {
        const user = report.users[0];
        expect(user).toHaveProperty('user');
        expect(user).toHaveProperty('host');
        expect(user).toHaveProperty('hasPassword');
        expect(user).toHaveProperty('passwordExpired');
        expect(user).toHaveProperty('accountLocked');
        
        expect(typeof user.hasPassword).toBe('boolean');
        expect(typeof user.passwordExpired).toBe('boolean');
        expect(typeof user.accountLocked).toBe('boolean');
      }
    });
  });

  describe('getPasswordPolicy', () => {
    it('should return password policy settings', async () => {
      const policy = await securityAuditService.getPasswordPolicy();
      
      expect(typeof policy).toBe('object');
      // Policy may be empty if password validation plugin is not installed
    });
  });
});
