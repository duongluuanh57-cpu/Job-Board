import { getWriter } from '../config/database.js';
import { logger } from '../utils/logger.js';

export interface SecurityIssue {
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  description: string;
  recommendation: string;
}

export interface UserSecurityInfo {
  user: string;
  host: string;
  hasPassword: boolean;
  passwordExpired: boolean;
  accountLocked: boolean;
}

export interface SecurityAuditReport {
  issues: SecurityIssue[];
  users: UserSecurityInfo[];
  sslEnabled: boolean;
  auditLogEnabled: boolean;
  summary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export class SecurityAuditService {
  /**
   * Run comprehensive security audit
   */
  async runSecurityAudit(): Promise<SecurityAuditReport> {
    const issues: SecurityIssue[] = [];

    // Check for anonymous users
    const anonymousUsers = await this.checkAnonymousUsers();
    if (anonymousUsers.length > 0) {
      issues.push({
        severity: 'critical',
        category: 'Authentication',
        description: `Found ${anonymousUsers.length} anonymous user(s)`,
        recommendation: "DELETE FROM mysql.user WHERE user = ''",
      });
    }

    // Check for remote root access
    const remoteRootAccess = await this.checkRemoteRootAccess();
    if (remoteRootAccess) {
      issues.push({
        severity: 'critical',
        category: 'Authentication',
        description: 'Root user can login remotely',
        recommendation: "UPDATE mysql.user SET host = 'localhost' WHERE user = 'root'",
      });
    }

    // Check for users without passwords
    const usersWithoutPassword = await this.checkUsersWithoutPassword();
    if (usersWithoutPassword.length > 0) {
      issues.push({
        severity: 'high',
        category: 'Authentication',
        description: `Found ${usersWithoutPassword.length} user(s) without password`,
        recommendation: 'Set passwords for all users using ALTER USER',
      });
    }

    // Check SSL/TLS configuration
    const sslEnabled = await this.checkSSLEnabled();
    if (!sslEnabled) {
      issues.push({
        severity: 'high',
        category: 'Encryption',
        description: 'SSL/TLS is not enabled',
        recommendation: 'Enable SSL/TLS for encrypted connections',
      });
    }

    // Check password validation plugin
    const passwordValidation = await this.checkPasswordValidation();
    if (!passwordValidation) {
      issues.push({
        severity: 'medium',
        category: 'Password Policy',
        description: 'Password validation plugin is not installed',
        recommendation: "INSTALL PLUGIN validate_password SONAME 'validate_password.so'",
      });
    }

    // Check audit log
    const auditLogEnabled = await this.checkAuditLog();
    if (!auditLogEnabled) {
      issues.push({
        severity: 'medium',
        category: 'Auditing',
        description: 'Audit logging is not enabled',
        recommendation: 'Enable audit logging for security monitoring',
      });
    }

    // Check for weak passwords (if possible)
    const weakPasswords = await this.checkWeakPasswords();
    if (weakPasswords.length > 0) {
      issues.push({
        severity: 'high',
        category: 'Password Policy',
        description: `Found ${weakPasswords.length} user(s) with potentially weak passwords`,
        recommendation: 'Enforce strong password policy',
      });
    }

    // Get all users info
    const users = await this.getAllUsers();

    // Calculate summary
    const summary = {
      critical: issues.filter((i) => i.severity === 'critical').length,
      high: issues.filter((i) => i.severity === 'high').length,
      medium: issues.filter((i) => i.severity === 'medium').length,
      low: issues.filter((i) => i.severity === 'low').length,
    };

    return {
      issues,
      users,
      sslEnabled,
      auditLogEnabled,
      summary,
    };
  }

  /**
   * Check for anonymous users
   */
  private async checkAnonymousUsers(): Promise<string[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT host FROM mysql.user WHERE user = ''
      `) as any[];

      return rows.map((row: any) => row.host);
    } catch (error) {
      logger.error('Failed to check anonymous users', { error });
      return [];
    }
  }

  /**
   * Check for remote root access
   */
  private async checkRemoteRootAccess(): Promise<boolean> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT host FROM mysql.user WHERE user = 'root' AND host != 'localhost'
      `) as any[];

      return rows.length > 0;
    } catch (error) {
      logger.error('Failed to check remote root access', { error });
      return false;
    }
  }

  /**
   * Check for users without passwords
   */
  private async checkUsersWithoutPassword(): Promise<string[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT user, host 
        FROM mysql.user 
        WHERE authentication_string = '' OR authentication_string IS NULL
      `) as any[];

      return rows.map((row: any) => `${row.user}@${row.host}`);
    } catch (error) {
      logger.error('Failed to check users without password', { error });
      return [];
    }
  }

  /**
   * Check if SSL/TLS is enabled
   */
  private async checkSSLEnabled(): Promise<boolean> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SHOW VARIABLES LIKE 'have_ssl'
      `) as any[];

      return rows[0]?.Value === 'YES';
    } catch (error) {
      logger.error('Failed to check SSL status', { error });
      return false;
    }
  }

  /**
   * Check if password validation plugin is installed
   */
  private async checkPasswordValidation(): Promise<boolean> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT PLUGIN_NAME 
        FROM information_schema.PLUGINS 
        WHERE PLUGIN_NAME = 'validate_password'
      `) as any[];

      return rows.length > 0;
    } catch (error) {
      logger.error('Failed to check password validation plugin', { error });
      return false;
    }
  }

  /**
   * Check if audit log is enabled
   */
  private async checkAuditLog(): Promise<boolean> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SHOW VARIABLES LIKE 'audit_log%'
      `) as any[];

      return rows.length > 0;
    } catch (error) {
      // Audit log plugin might not be installed
      return false;
    }
  }

  /**
   * Check for weak passwords (basic check)
   */
  private async checkWeakPasswords(): Promise<string[]> {
    try {
      // This is a basic check - in production, use more sophisticated methods
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT user, host 
        FROM mysql.user 
        WHERE LENGTH(authentication_string) < 40
          AND authentication_string != ''
      `) as any[];

      return rows.map((row: any) => `${row.user}@${row.host}`);
    } catch (error) {
      logger.error('Failed to check weak passwords', { error });
      return [];
    }
  }

  /**
   * Get all users with security info
   */
  private async getAllUsers(): Promise<UserSecurityInfo[]> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SELECT 
          user,
          host,
          IF(authentication_string = '' OR authentication_string IS NULL, 0, 1) as hasPassword,
          password_expired as passwordExpired,
          account_locked as accountLocked
        FROM mysql.user
        WHERE user != ''
      `) as any[];

      return rows.map((row: any) => ({
        user: row.user,
        host: row.host,
        hasPassword: row.hasPassword === 1,
        passwordExpired: row.passwordExpired === 'Y',
        accountLocked: row.accountLocked === 'Y',
      }));
    } catch (error) {
      logger.error('Failed to get users info', { error });
      return [];
    }
  }

  /**
   * Remove anonymous users
   */
  async removeAnonymousUsers(): Promise<void> {
    try {
      const pool = getWriter();
      await pool.execute("DELETE FROM mysql.user WHERE user = ''");
      await pool.execute('FLUSH PRIVILEGES');
      logger.info('Anonymous users removed');
    } catch (error) {
      logger.error('Failed to remove anonymous users', { error });
      throw error;
    }
  }

  /**
   * Disable remote root login
   */
  async disableRemoteRootLogin(): Promise<void> {
    try {
      const pool = getWriter();
      await pool.execute(
        "UPDATE mysql.user SET host = 'localhost' WHERE user = 'root' AND host != 'localhost'"
      );
      await pool.execute('FLUSH PRIVILEGES');
      logger.info('Remote root login disabled');
    } catch (error) {
      logger.error('Failed to disable remote root login', { error });
      throw error;
    }
  }

  /**
   * Install password validation plugin
   */
  async installPasswordValidation(): Promise<void> {
    try {
      const pool = getWriter();
      await pool.execute("INSTALL PLUGIN validate_password SONAME 'validate_password.so'");
      logger.info('Password validation plugin installed');
    } catch (error) {
      logger.error('Failed to install password validation plugin', { error });
      throw error;
    }
  }

  /**
   * Configure password policy
   */
  async configurePasswordPolicy(options: {
    length?: number;
    mixedCase?: boolean;
    numberCount?: number;
    specialCharCount?: number;
  } = {}): Promise<void> {
    const {
      length = 8,
      mixedCase = true,
      numberCount = 1,
      specialCharCount = 1,
    } = options;

    try {
      const pool = getWriter();
      await pool.execute(`SET GLOBAL validate_password.length = ${length}`);
      await pool.execute(
        `SET GLOBAL validate_password.mixed_case_count = ${mixedCase ? 1 : 0}`
      );
      await pool.execute(`SET GLOBAL validate_password.number_count = ${numberCount}`);
      await pool.execute(
        `SET GLOBAL validate_password.special_char_count = ${specialCharCount}`
      );

      logger.info('Password policy configured', options);
    } catch (error) {
      logger.error('Failed to configure password policy', { error });
      throw error;
    }
  }

  /**
   * Get current password policy
   */
  async getPasswordPolicy(): Promise<Record<string, any>> {
    try {
      const pool = getWriter();
      const [rows] = await pool.execute(`
        SHOW VARIABLES LIKE 'validate_password%'
      `) as any[];

      const policy: Record<string, any> = {};
      for (const row of rows) {
        policy[row.Variable_name] = row.Value;
      }

      return policy;
    } catch (error) {
      logger.error('Failed to get password policy', { error });
      return {};
    }
  }
}

export const securityAuditService = new SecurityAuditService();
