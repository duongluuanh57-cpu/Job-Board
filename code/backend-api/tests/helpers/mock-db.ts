// Mock database for testing when MySQL is not available
// This simulates database operations for demonstration purposes

interface MockUser {
  id: number;
  email: string;
  password_hash: string;
  name: string;
  phone: string | null;
  role: 'user' | 'employer' | 'admin' | 'subadmin';
  company_name: string | null;
  status: 'active' | 'inactive' | 'suspended';
  email_verified_at: Date | null;
  refresh_token: string | null;
  refresh_token_expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

interface MockJob {
  id: number;
  company_id: number;
  title: string;
  slug: string;
  description: string;
  location: string;
  work_type: 'remote' | 'hybrid' | 'onsite';
  experience_level: 'junior' | 'middle' | 'senior' | 'lead';
  job_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  salary_min?: number;
  salary_max?: number;
  currency: string;
  status: 'draft' | 'published' | 'closed' | 'archived';
  badge?: 'hot' | 'new' | 'urgent' | null;
  views_count: number;
  applications_count: number;
  published_at?: Date | null;
  expires_at?: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

interface MockBlockedIp {
  id: number;
  ip: string;
  reason?: string;
  blocked_at: Date;
  expires_at?: Date | null;
  is_permanent: boolean;
  blocked_by?: string | null;
  deleted_at: Date | null;
}

interface MockRefreshToken {
  id: number;
  user_id: number;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

interface MockTestItem {
  id: number;
  name: string;
  email: string;
  status: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

interface MockNotification {
  id: number;
  user_id: number;
  type: 'job_alert' | 'application_status' | 'message' | 'system';
  title: string;
  message: string;
  data: string | null;
  is_read: boolean;
  read_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

class MockDatabase {
  private users: MockUser[] = [];
  private jobs: MockJob[] = [];
  private blockedIps: MockBlockedIp[] = [];
  private refreshTokens: MockRefreshToken[] = [];
  private testItems: MockTestItem[] = [];
  private notifications: MockNotification[] = [];
  private nextUserId = 1;
  private nextJobId = 1;
  private nextBlockedIpId = 1;
  private nextRefreshTokenId = 1;
  private nextTestItemId = 1;
  private nextNotificationId = 1;

  // Pool-like interface
  async getConnection(): Promise<MockDatabase> {
    return this;
  }

  release(): void {
    // Mock connection release
  }

  async execute(query: string, params: any[] = []): Promise<[any[], any]> {
    const normalizedQuery = query.trim().toLowerCase();

    // Handle CREATE TABLE queries
    if (normalizedQuery.startsWith('create table')) {
      return [[], null];
    }

    // Handle DROP TABLE queries
    if (normalizedQuery.startsWith('drop table')) {
      return this.handleDrop(query);
    }

    // Handle SET queries
    if (normalizedQuery.startsWith('set ')) {
      return [[], null];
    }

    // Handle SELECT queries
    if (normalizedQuery.startsWith('select')) {
      return this.handleSelect(query, params);
    }

    // Handle INSERT queries
    if (normalizedQuery.startsWith('insert')) {
      return this.handleInsert(query, params);
    }

    // Handle UPDATE queries
    if (normalizedQuery.startsWith('update')) {
      return this.handleUpdate(query, params);
    }

    // Handle DELETE queries
    if (normalizedQuery.startsWith('delete')) {
      return this.handleDelete(query, params);
    }

    // Handle TRUNCATE queries
    if (normalizedQuery.startsWith('truncate')) {
      return this.handleTruncate(query);
    }

    // Default response
    return [[], null];
  }

  private async handleDrop(query: string): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();
    
    if (normalizedQuery.includes('test_items')) {
      this.testItems = [];
      this.nextTestItemId = 1;
    }
    
    return [[], null];
  }

  private async handleSelect(query: string, params: any[]): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();

    // Simple test query
    if (normalizedQuery.includes('select 1 as test')) {
      return [[{ test: 1 }], null];
    }

    // Count queries
    if (normalizedQuery.includes('count(*)')) {
      if (normalizedQuery.includes('from users')) {
        return [[{ count: this.users.filter(u => !u.deleted_at).length }], null];
      }
      if (normalizedQuery.includes('from jobs')) {
        return [[{ count: this.jobs.filter(j => !j.deleted_at).length }], null];
      }
      if (normalizedQuery.includes('from blocked_ips')) {
        return [[{ count: this.blockedIps.filter(b => !b.deleted_at).length }], null];
      }
      if (normalizedQuery.includes('from test_items')) {
        return [[{ count: this.testItems.filter(t => !t.deleted_at).length }], null];
      }
      if (normalizedQuery.includes('from notifications')) {
        let results = [...this.notifications];

        if (normalizedQuery.includes('where user_id = ?')) {
          const userId = params[0];
          results = results.filter(notification => notification.user_id === userId);
        }

        if (normalizedQuery.includes('type = ?')) {
          const type = params.find(param => typeof param === 'string');
          if (type !== undefined) {
            results = results.filter(notification => notification.type === type);
          }
        }

        if (normalizedQuery.includes('is_read = false')) {
          results = results.filter(notification => !notification.is_read);
        } else if (normalizedQuery.includes('is_read = true')) {
          results = results.filter(notification => notification.is_read);
        } else if (normalizedQuery.includes('is_read = ?')) {
          const isReadParam = params.find(param => typeof param === 'boolean');
          if (isReadParam !== undefined) {
            results = results.filter(notification => notification.is_read === isReadParam);
          }
        }

        return [[{ count: results.length }], null];
      }
    }

    // Test items queries
    if (normalizedQuery.includes('from test_items')) {
      let results = [...this.testItems];
      
      // Filter out soft-deleted
      if (normalizedQuery.includes('deleted_at is null')) {
        results = results.filter(item => !item.deleted_at);
      }
      
      // Filter by ID
      if (normalizedQuery.includes('where id = ?') && params.length > 0) {
        results = results.filter(item => item.id === params[0]);
      }
      
      // Cursor filter: id > ?
      if (normalizedQuery.includes('id >') && params.length > 0) {
        const cursorId = params.find(p => typeof p === 'number');
        if (cursorId !== undefined) {
          results = results.filter(item => item.id > cursorId);
        }
      }
      
      // Order by
      if (normalizedQuery.includes('order by id asc')) {
        results.sort((a, b) => a.id - b.id);
      }
      
      // Limit (handle both LIMIT N and LIMIT ?)
      if (normalizedQuery.includes('limit')) {
        const limitMatch = query.match(/limit\s+(\d+)/i);
        if (limitMatch) {
          const limit = parseInt(limitMatch[1]);
          results = results.slice(0, limit);
        } else if (normalizedQuery.includes('limit ?')) {
          const limitParam = [...params].reverse().find(p => typeof p === 'number');
          if (limitParam !== undefined) {
            results = results.slice(0, limitParam);
          }
        }
      }
      
      return [results, null];
    }

    // Notifications queries
    if (normalizedQuery.includes('from notifications')) {
      let results = [...this.notifications];
      
      if (normalizedQuery.includes('where id = ?') && !normalizedQuery.includes('user_id')) {
        const id = params[0];
        results = results.filter(n => n.id === id);
      } else if (normalizedQuery.includes('where user_id = ? and is_read = false') && normalizedQuery.includes('count(*)')) {
        const userId = params[0];
        const count = this.notifications.filter(n => n.user_id === userId && !n.is_read).length;
        return [[{ count }], null];
      } else if (normalizedQuery.includes('count(*)')) {
        // Handle countByUserId with filters
        let pIdx = 0;
        const userId = params[pIdx++];
        results = results.filter(n => n.user_id === userId);
        if (normalizedQuery.includes('type = ?')) {
          const type = params[pIdx++];
          results = results.filter(n => n.type === type);
        }
        if (normalizedQuery.includes('is_read = ?')) {
          const isRead = Boolean(params[pIdx++]);
          results = results.filter(n => n.is_read === isRead);
        }
        return [[{ count: results.length }], null];
      } else {
        // Handle findByUserId with filters
        let pIdx = 0;
        const userId = params[pIdx++];
        results = results.filter(n => n.user_id === userId);
        if (normalizedQuery.includes('type = ?')) {
          const type = params[pIdx++];
          results = results.filter(n => n.type === type);
        }
        if (normalizedQuery.includes('is_read = ?')) {
          const isRead = Boolean(params[pIdx++]);
          results = results.filter(n => n.is_read === isRead);
        }
        
        // Sorting
        results.sort((a, b) => b.created_at.getTime() - a.created_at.getTime());
        
        // Pagination
        if (normalizedQuery.includes('limit ? offset ?')) {
          const limit = params[pIdx++];
          const offset = params[pIdx++];
          results = results.slice(offset, offset + limit);
        }
      }
      return [results, null];
    }

    // Users queries
    if (normalizedQuery.includes('from users')) {
      let results = [...this.users];
      
      // Filter out soft-deleted
      if (normalizedQuery.includes('deleted_at is null')) {
        results = results.filter(user => !user.deleted_at);
      }
      
      // Filter by email exactly
      if (normalizedQuery.includes('where email =') && params.length > 0) {
        results = results.filter(user => user.email === params[0]);
      }
      
      // Filter by email LIKE (pattern search)
      if (normalizedQuery.includes('email like') && params.length > 0) {
        const pattern = (params.find(p => typeof p === 'string' && p.includes('%')) || '').replace(/%/g, '');
        if (pattern) {
          results = results.filter(user => user.email.includes(pattern));
        }
      }
      
      // Filter by ID = ?
      if ((normalizedQuery.includes('where id =') || normalizedQuery.includes('where id=')) && params.length > 0) {
        const idParam = params.find(p => typeof p === 'number');
        if (idParam !== undefined) {
          results = results.filter(user => user.id === idParam);
        }
      }

      // Cursor: id > ?
      if (normalizedQuery.includes('id >') && params.length > 0) {
        const cursorId = params.find(p => typeof p === 'number');
        if (cursorId !== undefined) {
          results = results.filter(user => user.id > cursorId);
        }
      }

      // Filter by status = ?
      if (normalizedQuery.includes('status = ?')) {
        const statusParam = params.find(p => typeof p === 'string' && ['active', 'inactive', 'suspended'].includes(p));
        if (statusParam) {
          results = results.filter(user => user.status === statusParam);
        }
      }

      // Order by id asc
      if (normalizedQuery.includes('order by id asc')) {
        results.sort((a, b) => a.id - b.id);
      }

      // Strip password_hash if SELECT doesn't include it (e.g. list query)
      if (normalizedQuery.includes('select id,') || normalizedQuery.includes('select \n        id,') || 
          (normalizedQuery.includes('select') && !normalizedQuery.includes('password_hash') && !normalizedQuery.includes('select *'))) {
        results = results.map(user => {
          const { password_hash: _, ...rest } = user as any;
          return rest as typeof user;
        });
      }

      return [results, null];
    }

    // Jobs queries
    if (normalizedQuery.includes('from jobs')) {
      let results = [...this.jobs];
      
      // Filter out soft-deleted
      if (normalizedQuery.includes('deleted_at is null')) {
        results = results.filter(job => !job.deleted_at);
      }
      
      // Filter by slug
      if (normalizedQuery.includes('where slug') && params.length > 0) {
        results = results.filter(job => job.slug === params[0]);
      }

      // Filter by exact job id (WHERE j.id = ? or WHERE id = ?)
      if ((normalizedQuery.includes('where j.id =') || normalizedQuery.includes('where id =')) && params.length > 0) {
        const idParam = params.find(p => typeof p === 'number');
        if (idParam !== undefined) {
          results = results.filter(job => job.id === idParam);
        }
      }
      
      // Filter by status (handles both `status = ?` and `status = "published"`)
      if (normalizedQuery.includes('status = ?')) {
        const statusParam = params.find(p => typeof p === 'string' && ['draft', 'published', 'closed', 'archived', 'expired'].includes(p));
        if (statusParam) {
          results = results.filter(job => job.status === statusParam);
        }
      }
      if (normalizedQuery.includes('status = "published"') || normalizedQuery.includes("status = 'published'")) {
        results = results.filter(job => job.status === 'published');
      }
      
      // Filter by badge (handles `j.badge = ?` or `badge = ?`)
      if (normalizedQuery.includes('badge = ?')) {
        const badgeParam = params.find(p => typeof p === 'string' && ['hot', 'new', 'urgent'].includes(p));
        if (badgeParam) {
          results = results.filter(job => job.badge === badgeParam);
        }
      }

      // Filter by company_id (handles `j.company_id = ?`)
      if (normalizedQuery.includes('company_id = ?')) {
        const companyParam = params.find(p => typeof p === 'number');
        if (companyParam !== undefined) {
          results = results.filter(job => job.company_id === companyParam);
        }
      }

      // Filter by location LIKE (j.location like ?)
      if (normalizedQuery.includes('location like') && params.length > 0) {
        const locationParam = params.find(p => typeof p === 'string' && p.includes('%'));
        if (locationParam) {
          const loc = locationParam.replace(/%/g, '').toLowerCase();
          results = results.filter(job => job.location.toLowerCase().includes(loc));
        }
      }

      // Filter by work_type (j.work_type = ?)
      if (normalizedQuery.includes('work_type = ?')) {
        const workTypeParam = params.find(p => typeof p === 'string' && ['remote', 'hybrid', 'onsite'].includes(p));
        if (workTypeParam) {
          results = results.filter(job => job.work_type === workTypeParam);
        }
      }

      // Filter by experience_level (j.experience_level = ?)
      if (normalizedQuery.includes('experience_level = ?')) {
        const expParam = params.find(p => typeof p === 'string' && ['junior', 'middle', 'senior', 'lead'].includes(p));
        if (expParam) {
          results = results.filter(job => job.experience_level === expParam);
        }
      }

      // Filter by job_type (j.job_type = ?)
      if (normalizedQuery.includes('job_type = ?')) {
        const jtParam = params.find(p => typeof p === 'string' && ['full-time', 'part-time', 'contract', 'internship'].includes(p));
        if (jtParam) {
          results = results.filter(job => job.job_type === jtParam);
        }
      }

      // Search in title and description (title like ? or description like ?)
      if (normalizedQuery.includes('title like') && normalizedQuery.includes('description like')) {
        const searchParam = params.find(p => typeof p === 'string' && p.includes('%'));
        if (searchParam) {
          const term = searchParam.replace(/%/g, '').toLowerCase();
          results = results.filter(job =>
            job.title.toLowerCase().includes(term) ||
            job.description.toLowerCase().includes(term)
          );
        }
      }

      // Handle MATCH() AGAINST() for FULLTEXT search (Phase 3.2)
      if (normalizedQuery.includes('match(') && normalizedQuery.includes('against')) {
        const searchTerm = params.find(p => typeof p === 'string' && !String(p).includes('%'));
        if (searchTerm) {
          const term = String(searchTerm).toLowerCase();
          results = results.filter(job =>
            job.title.toLowerCase().includes(term) ||
            job.description.toLowerCase().includes(term) ||
            job.location.toLowerCase().includes(term)
          );
        }
      }

      // Cursor: j.id > ? or id > ?
      if ((normalizedQuery.includes('j.id >') || normalizedQuery.includes('id >')) && params.length > 0) {
        const cursorId = params.find(p => typeof p === 'number');
        if (cursorId !== undefined) {
          results = results.filter(job => job.id > cursorId);
        }
      }

      // Order by views_count DESC for trending
      if (normalizedQuery.includes('order by') && normalizedQuery.includes('views_count desc')) {
        results.sort((a, b) => b.views_count - a.views_count || b.applications_count - a.applications_count);
      }

      // Order by published_at DESC
      if (normalizedQuery.includes('order by') && normalizedQuery.includes('published_at desc')) {
        results.sort((a, b) => {
          const aDate = a.published_at ? new Date(a.published_at).getTime() : 0;
          const bDate = b.published_at ? new Date(b.published_at).getTime() : 0;
          return bDate - aDate;
        });
      }

      // Order by j.id ASC
      if (normalizedQuery.includes('order by j.id asc') || normalizedQuery.includes('order by id asc')) {
        results.sort((a, b) => a.id - b.id);
      }

      // Limit results (handle both LIMIT N and LIMIT ?)
      if (normalizedQuery.includes('limit')) {
        const limitMatch = query.match(/limit\s+(\d+)/i);
        if (limitMatch) {
          const limit = parseInt(limitMatch[1]);
          results = results.slice(0, limit);
        } else if (normalizedQuery.includes('limit ?')) {
          // Find the limit param - it's typically the last numeric param
          const limitParam = [...params].reverse().find(p => typeof p === 'number');
          if (limitParam !== undefined) {
            results = results.slice(0, limitParam);
          }
        }
      }

      // Simulate LEFT JOIN companies - add company_name/company_logo
      // In this mock system, jobs use user.id as company_id (employer users)
      if (normalizedQuery.includes('join companies') || normalizedQuery.includes('left join companies')) {
        results = results.map(job => {
          // Look up the user with matching id as the "company"
          const companyUser = this.users.find(u => u.id === job.company_id);
          return {
            ...job,
            company_name: companyUser?.company_name ?? companyUser?.name ?? null,
            company_logo: null, // No logo in mock
          };
        });
      }

      return [results, null];
    }

    // Blocked IPs queries
    if (normalizedQuery.includes('from blocked_ips')) {
      let results = [...this.blockedIps];
      
      // Filter out soft-deleted
      if (normalizedQuery.includes('deleted_at is null')) {
        results = results.filter(ip => !ip.deleted_at);
      }
      
      // Filter by exact IP (WHERE ip = ?)
      if ((normalizedQuery.includes('where ip =') || normalizedQuery.includes('where ip=')) && params.length > 0) {
        results = results.filter(ip => ip.ip === params[0]);
      }

      // isBlocked query: WHERE ip = ? AND (is_permanent = TRUE OR expires_at IS NULL OR expires_at > NOW())
      if (normalizedQuery.includes('is_permanent') && normalizedQuery.includes('expires_at')) {
        const now = new Date();
        results = results.filter(ip => 
          ip.is_permanent === true || 
          !ip.expires_at || 
          new Date(ip.expires_at) > now
        );
      }

      // listBlocked query: WHERE is_permanent = TRUE OR expires_at IS NULL OR expires_at > NOW()
      if (normalizedQuery.includes('is_permanent = true') || 
          (normalizedQuery.includes('is_permanent') && normalizedQuery.includes('or expires_at is null'))) {
        const now = new Date();
        results = results.filter(ip =>
          ip.is_permanent === true ||
          !ip.expires_at ||
          new Date(ip.expires_at) > now
        );
      }

      // Order by blocked_at DESC
      if (normalizedQuery.includes('order by blocked_at desc')) {
        results.sort((a, b) => new Date(b.blocked_at).getTime() - new Date(a.blocked_at).getTime());
      }
      
      return [results, null];
    }

    // Refresh tokens queries
    if (normalizedQuery.includes('from refresh_tokens')) {
      let results = [...this.refreshTokens];
      
      // Filter by user_id
      if (normalizedQuery.includes('user_id = ?') && params.length > 0) {
        results = results.filter(token => token.user_id === params[0]);
      }
      
      // Filter by token_hash
      if (normalizedQuery.includes('token_hash = ?') && params.length > 0) {
        results = results.filter(token => token.token_hash === params[0]);
      }
      
      // Filter not revoked
      if (normalizedQuery.includes('revoked_at is null')) {
        results = results.filter(token => !token.revoked_at);
      }
      
      return [results, null];
    }

    return [[], null];
  }

  private async handleInsert(query: string, params: any[]): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();

    if (normalizedQuery.includes('into test_items')) {
      // Parse column names from INSERT statement
      const columnsMatch = query.match(/\(([^)]+)\)\s*values/i);
      const columns = columnsMatch ? columnsMatch[1].split(',').map(c => c.trim()) : ['name', 'email', 'status'];
      
      const item: MockTestItem = {
        id: this.nextTestItemId++,
        name: '',
        email: '',
        status: 'active',
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null
      };
      
      // Map params to columns
      columns.forEach((col, idx) => {
        if (params[idx] !== undefined) {
          (item as any)[col] = params[idx];
        }
      });
      
      this.testItems.push(item);
      return [{ insertId: item.id, affectedRows: 1 } as any, []];
    }

    if (normalizedQuery.includes('into users')) {
      // Parse column names from INSERT statement
      const columnsMatch = query.match(/\(([^)]+)\)\s*values/i);
      const columns = columnsMatch ? columnsMatch[1].split(',').map(c => c.trim()) : [];
      
      const user: MockUser = {
        id: this.nextUserId++,
        email: '',
        password_hash: '',
        name: '',
        phone: null,
        role: 'user',
        company_name: null,
        status: 'active',
        email_verified_at: null,
        refresh_token: null,
        refresh_token_expires_at: null,
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null
      };
      
      // Map params to columns
      columns.forEach((col, idx) => {
        if (params[idx] !== undefined) {
          (user as any)[col] = params[idx];
        }
      });
      
      this.users.push(user);
      return [{ insertId: user.id, affectedRows: 1 } as any, []];
    }

    if (normalizedQuery.includes('into jobs')) {
      // Parse column names from INSERT statement
      const columnsMatch = query.match(/\(([^)]+)\)\s*values/i);
      const columns = columnsMatch ? columnsMatch[1].split(',').map(c => c.trim()) : [];
      
      const job: MockJob = {
        id: this.nextJobId++,
        company_id: 0,
        title: '',
        slug: '',
        description: '',
        location: '',
        work_type: 'remote',
        experience_level: 'junior',
        job_type: 'full-time',
        salary_min: undefined,
        salary_max: undefined,
        currency: 'USD',
        status: 'draft',
        badge: null,
        views_count: 0,
        applications_count: 0,
        published_at: null,
        expires_at: null,
        created_at: new Date(),
        updated_at: new Date(),
        deleted_at: null
      };
      
      // Map params to columns
      columns.forEach((col, idx) => {
        if (params[idx] !== undefined) {
          (job as any)[col] = params[idx];
        }
      });
      
      this.jobs.push(job);
      return [{ insertId: job.id, affectedRows: 1 } as any, []];
    }

    if (normalizedQuery.includes('into blocked_ips')) {
      // Parse column names from INSERT statement
      const columnsMatch = query.match(/\(([^)]+)\)\s*values/i);
      const columns = columnsMatch ? columnsMatch[1].split(',').map(c => c.trim()) : [];
      
      const blockedIp: MockBlockedIp = {
        id: this.nextBlockedIpId++,
        ip: '',
        reason: undefined,
        is_permanent: false,
        blocked_at: new Date(),
        expires_at: null,
        blocked_by: null,
        deleted_at: null
      };
      
      // Map params to columns
      columns.forEach((col, idx) => {
        if (params[idx] !== undefined) {
          (blockedIp as any)[col] = params[idx];
        }
      });
      
      this.blockedIps.push(blockedIp);
      return [{ insertId: blockedIp.id, affectedRows: 1 } as any, []];
    }

    if (normalizedQuery.includes('into refresh_tokens')) {
      const token: MockRefreshToken = {
        id: this.nextRefreshTokenId++,
        user_id: params[0],
        token_hash: params[1],
        expires_at: params[2],
        revoked_at: null,
        created_at: new Date()
      };
      this.refreshTokens.push(token);
      return [{ insertId: token.id, affectedRows: 1 } as any, []];
    }

    if (normalizedQuery.includes('into notifications')) {
      const columnsMatch = query.match(/\(([^)]+)\)\s*values/i);
      const columns = columnsMatch ? columnsMatch[1].split(',').map(c => c.trim()) : [];
      
      const notification: MockNotification = {
        id: this.nextNotificationId++,
        user_id: 0,
        type: 'system',
        title: '',
        message: '',
        data: null,
        is_read: false,
        read_at: null,
        created_at: new Date(),
        updated_at: new Date()
      };
      
      columns.forEach((col, idx) => {
        if (params[idx] !== undefined) {
          (notification as any)[col] = params[idx];
        }
      });
      
      this.notifications.push(notification);
      return [{ insertId: notification.id, affectedRows: 1 } as any, []];
    }

    return [{ insertId: 1, affectedRows: 1 } as any, []];
  }

  private async handleUpdate(query: string, params: any[]): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();

    if (normalizedQuery.includes('update test_items')) {
      const itemId = params[params.length - 1];
      const itemIndex = this.testItems.findIndex(item => item.id === itemId && !item.deleted_at);
      
      if (itemIndex >= 0) {
        // Soft delete
        if (normalizedQuery.includes('deleted_at = now()')) {
          this.testItems[itemIndex].deleted_at = new Date();
        } else {
          // Parse SET clause to update fields dynamically
          const setMatch = query.match(/set\s+(.+?)\s+where/i);
          if (setMatch) {
            const setPairs = setMatch[1].split(',').map(p => p.trim());
            let paramIndex = 0;
            setPairs.forEach(pair => {
              const [field] = pair.split('=').map(p => p.trim());
              if (field !== 'updated_at' && params[paramIndex] !== undefined) {
                (this.testItems[itemIndex] as any)[field] = params[paramIndex];
                paramIndex++;
              }
            });
          }
        }
        this.testItems[itemIndex].updated_at = new Date();
        return [{ affectedRows: 1 } as any, []];
      }
      return [{ affectedRows: 0 } as any, []];
    }

    if (normalizedQuery.includes('update users')) {
      // For cleanup expired tokens: UPDATE users SET refresh_token = NULL, refresh_token_expires_at = NULL WHERE refresh_token_expires_at < NOW()
      if (normalizedQuery.includes('refresh_token_expires_at < now()')) {
        let affectedRows = 0;
        const now = new Date();
        this.users.forEach(user => {
          if (user.refresh_token_expires_at && new Date(user.refresh_token_expires_at) < now) {
            user.refresh_token = null;
            user.refresh_token_expires_at = null;
            user.updated_at = new Date();
            affectedRows++;
          }
        });
        return [{ affectedRows } as any, []];
      }

      const userId = params[params.length - 1];
      const userIndex = this.users.findIndex(user => user.id === userId && !user.deleted_at);
      
      if (userIndex >= 0) {
        // Soft delete
        if (normalizedQuery.includes('deleted_at = now()')) {
          this.users[userIndex].deleted_at = new Date();
        } else {
          // Parse SET clause to update fields dynamically
          const setMatch = query.match(/set\s+(.+?)\s+where/i);
          if (setMatch) {
            const setPairs = setMatch[1].split(',').map(p => p.trim());
            let paramIndex = 0;
            setPairs.forEach(pair => {
              const fieldMatch = pair.match(/^([\w]+)\s*=/i);
              const field = fieldMatch ? fieldMatch[1].trim() : '';
              if (!field || field.toLowerCase() === 'updated_at') return;

              if (pair.toLowerCase().includes('= null')) {
                (this.users[userIndex] as any)[field] = null;
              } else if (pair.toLowerCase().includes('= now()')) {
                (this.users[userIndex] as any)[field] = new Date();
              } else if (paramIndex < params.length - 1) {
                // Last param is the WHERE id, skip it
                (this.users[userIndex] as any)[field] = params[paramIndex];
                paramIndex++;
              }
            });
          }
        }
        this.users[userIndex].updated_at = new Date();
        return [{ affectedRows: 1 } as any, []];
      }
      return [{ affectedRows: 0 } as any, []];
    }

    if (normalizedQuery.includes('update jobs')) {
      const jobId = params[params.length - 1];
      const jobIndex = this.jobs.findIndex(job => job.id === jobId && !job.deleted_at);
      
      if (jobIndex >= 0) {
        // Soft delete
        if (normalizedQuery.includes('deleted_at = now()')) {
          this.jobs[jobIndex].deleted_at = new Date();
        } else {
          // Parse SET clause to update fields dynamically
          const setMatch = query.match(/set\s+(.+?)\s+where/i);
          if (setMatch) {
            const setPairs = setMatch[1].split(',').map(p => p.trim());
            let paramIndex = 0;
            setPairs.forEach(pair => {
              const fieldMatch = pair.match(/^([\w]+)\s*=/i);
              const field = fieldMatch ? fieldMatch[1].trim() : '';
              if (!field || field.toLowerCase() === 'updated_at') return;

              if (pair.toLowerCase().includes('= null')) {
                (this.jobs[jobIndex] as any)[field] = null;
              } else if (pair.toLowerCase().includes('= now()') || pair.toLowerCase().includes('= curdate()')) {
                (this.jobs[jobIndex] as any)[field] = new Date();
              } else if (field === 'views_count' && pair.includes('+ 1')) {
                this.jobs[jobIndex].views_count += 1;
              } else if (field === 'applications_count' && pair.includes('+ 1')) {
                this.jobs[jobIndex].applications_count += 1;
              } else if (paramIndex < params.length - 1) {
                // Last param is the WHERE id, skip it
                (this.jobs[jobIndex] as any)[field] = params[paramIndex];
                paramIndex++;
              }
            });
          }
        }
        this.jobs[jobIndex].updated_at = new Date();
        return [{ affectedRows: 1 } as any, []];
      }
      return [{ affectedRows: 0 } as any, []];
    }

    if (normalizedQuery.includes('update blocked_ips')) {
      // Handle the blockIp update-existing: SET reason = ?, expires_at = ?, is_permanent = ?, blocked_by = ?, blocked_at = NOW() WHERE ip = ?
      if (normalizedQuery.includes('where ip =') || normalizedQuery.includes('where ip=')) {
        const ip = params[params.length - 1];
        const ipIndex = this.blockedIps.findIndex(blockedIp => blockedIp.ip === ip);
        
        if (ipIndex >= 0) {
          // Parse SET clause and update fields
          const setMatch = query.match(/set\s+(.+?)\s+where/i);
          if (setMatch) {
            const setPairs = setMatch[1].split(',').map(p => p.trim());
            let paramIndex = 0;
            setPairs.forEach(pair => {
              const fieldMatch = pair.match(/^([\w]+)\s*=/i);
              const field = fieldMatch ? fieldMatch[1].trim() : '';
              if (!field) return;

              if (pair.toLowerCase().includes('= null') || pair.toLowerCase().includes('=null')) {
                (this.blockedIps[ipIndex] as any)[field] = null;
              } else if (pair.toLowerCase().includes('= now()') || pair.toLowerCase().includes('=now()')) {
                (this.blockedIps[ipIndex] as any)[field] = new Date();
              } else if (paramIndex < params.length - 1) {
                // Last param is WHERE ip value
                (this.blockedIps[ipIndex] as any)[field] = params[paramIndex];
                paramIndex++;
              }
            });
          }
          return [{ affectedRows: 1 } as any, []];
        }
        return [{ affectedRows: 0 } as any, []];
      }
      
      const ipId = params[params.length - 1];
      const ipIndex = this.blockedIps.findIndex(ip => ip.id === ipId && !ip.deleted_at);
      
      if (ipIndex >= 0) {
        // Soft delete
        if (normalizedQuery.includes('deleted_at = now()')) {
          this.blockedIps[ipIndex].deleted_at = new Date();
        }
        return [{ affectedRows: 1 } as any, []];
      }
      return [{ affectedRows: 0 } as any, []];
    }


    if (normalizedQuery.includes('update refresh_tokens')) {
      // Revoke token
      if (normalizedQuery.includes('revoked_at = now()')) {
        const userId = params[params.length - 1];
        let affectedRows = 0;
        this.refreshTokens.forEach(token => {
          if (token.user_id === userId && !token.revoked_at) {
            token.revoked_at = new Date();
            affectedRows++;
          }
        });
        return [{ affectedRows } as any, []];
      }
    }

    if (normalizedQuery.includes('update notifications')) {
      let affectedRows = 0;
      const now = new Date();
      
      if (normalizedQuery.includes('where id = ? and user_id = ?')) {
        const id = params[0];
        const userId = params[1];
        const n = this.notifications.find(n => n.id === id && n.user_id === userId);
        if (n) {
          n.is_read = true;
          n.read_at = now;
          n.updated_at = now;
          affectedRows = 1;
        }
      } else if (normalizedQuery.includes('where user_id = ? and is_read = false')) {
        const userId = params[0];
        this.notifications.forEach(n => {
          if (n.user_id === userId && !n.is_read) {
            n.is_read = true;
            n.read_at = now;
            n.updated_at = now;
            affectedRows++;
          }
        });
      }
      return [{ affectedRows } as any, []];
    }

    return [{ affectedRows: 1 } as any, []];
  }

  private async handleDelete(query: string, params: any[]): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();

    if (normalizedQuery.includes('from test_items')) {
      if (normalizedQuery.includes('where id')) {
        const itemId = params[0];
        const initialLength = this.testItems.length;
        this.testItems = this.testItems.filter(item => item.id !== itemId);
        const affectedRows = initialLength - this.testItems.length;
        return [{ affectedRows } as any, []];
      }
    }

    if (normalizedQuery.includes('from jobs')) {
      if (normalizedQuery.includes('where company_id')) {
        const companyId = params[0];
        const initialLength = this.jobs.length;
        this.jobs = this.jobs.filter(job => job.company_id !== companyId);
        const affectedRows = initialLength - this.jobs.length;
        return [{ affectedRows } as any, []];
      }
      const jobId = params[0];
      const initialLength = this.jobs.length;
      this.jobs = this.jobs.filter(job => job.id !== jobId);
      const affectedRows = initialLength - this.jobs.length;
      return [{ affectedRows } as any, []];
    }

    if (normalizedQuery.includes('from users')) {
      if (normalizedQuery.includes('where email like')) {
        const emailPattern = params[0] as string;
        // Convert SQL LIKE pattern to JS: 'test%@example.com' → starts with 'test' OR ends with '@example.com'
        const prefix = emailPattern.startsWith('%') ? '' : emailPattern.split('%')[0];
        const suffix = emailPattern.endsWith('%') ? '' : emailPattern.split('%').pop() || '';
        const middle = emailPattern.replace(/^%/, '').replace(/%$/, '').replace(/%/g, '');
        const initialLength = this.users.length;
        this.users = this.users.filter(user => {
          if (prefix && suffix) return !(user.email.startsWith(prefix) && user.email.endsWith(suffix));
          if (prefix) return !user.email.startsWith(prefix);
          if (suffix) return !user.email.endsWith(suffix);
          return !user.email.includes(middle);
        });
        const affectedRows = initialLength - this.users.length;
        return [{ affectedRows } as any, []];
      }
    }

    if (normalizedQuery.includes('from blocked_ips')) {
      // cleanupExpired: DELETE WHERE is_permanent = FALSE AND expires_at IS NOT NULL AND expires_at < NOW()
      if (normalizedQuery.includes('is_permanent') && normalizedQuery.includes('expires_at < now()')) {
        const now = new Date();
        const initialLength = this.blockedIps.length;
        this.blockedIps = this.blockedIps.filter(ip =>
          ip.is_permanent === true ||
          !ip.expires_at ||
          new Date(ip.expires_at) >= now
        );
        const affectedRows = initialLength - this.blockedIps.length;
        return [{ affectedRows } as any, []];
      }
      if (normalizedQuery.includes('where ip like')) {
        const ipPattern = (params[0] || '').replace(/%/g, '');
        const initialLength = this.blockedIps.length;
        this.blockedIps = this.blockedIps.filter(ip => !ip.ip.startsWith(ipPattern));
        const affectedRows = initialLength - this.blockedIps.length;
        return [{ affectedRows } as any, []];
      }
      if (normalizedQuery.includes('where ip =') || normalizedQuery.includes('where ip=')) {
        const ip = params[0];
        const initialLength = this.blockedIps.length;
        this.blockedIps = this.blockedIps.filter(blockedIp => blockedIp.ip !== ip);
        const affectedRows = initialLength - this.blockedIps.length;
        return [{ affectedRows } as any, []];
      }
      const blockedIpId = params[0];
      const initialLength = this.blockedIps.length;
      this.blockedIps = this.blockedIps.filter(ip => ip.id !== blockedIpId);
      const affectedRows = initialLength - this.blockedIps.length;
      return [{ affectedRows } as any, []];
    }

    if (normalizedQuery.includes('from refresh_tokens')) {
      if (normalizedQuery.includes('where expires_at')) {
        const now = new Date();
        const initialLength = this.refreshTokens.length;
        this.refreshTokens = this.refreshTokens.filter(token => token.expires_at > now);
        const affectedRows = initialLength - this.refreshTokens.length;
        return [{ affectedRows } as any, []];
      }
    }

    if (normalizedQuery.includes('from notifications')) {
      const initialLength = this.notifications.length;
      if (normalizedQuery.includes('where id = ? and user_id = ?')) {
        const id = params[0];
        const userId = params[1];
        this.notifications = this.notifications.filter(n => !(n.id === id && n.user_id === userId));
      } else if (
        normalizedQuery.includes('is_read = true') &&
        normalizedQuery.includes('read_at < date_sub(now(), interval ? day)')
      ) {
        const daysOld = params[0];
        const cutoff = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
        this.notifications = this.notifications.filter(n => {
          if (!n.is_read || !n.read_at) {
            return true;
          }

          if (daysOld === 0) {
            return false;
          }

          return n.read_at >= cutoff;
        });
      }
      return [{ affectedRows: initialLength - this.notifications.length } as any, []];
    }

    return [{ affectedRows: 0 } as any, []];
  }

  private async handleTruncate(query: string): Promise<[any[], any]> {
    const normalizedQuery = query.toLowerCase();

    if (normalizedQuery.includes('test_items')) {
      this.testItems = [];
      this.nextTestItemId = 1;
    }
    if (normalizedQuery.includes('users')) {
      this.users = [];
      this.nextUserId = 1;
    }
    if (normalizedQuery.includes('jobs')) {
      this.jobs = [];
      this.nextJobId = 1;
    }
    if (normalizedQuery.includes('blocked_ips')) {
      this.blockedIps = [];
      this.nextBlockedIpId = 1;
    }
    if (normalizedQuery.includes('refresh_tokens')) {
      this.refreshTokens = [];
      this.nextRefreshTokenId = 1;
    }
    if (normalizedQuery.includes('notifications')) {
      this.notifications = [];
      this.nextNotificationId = 1;
    }

    return [[], null];
  }

  async end(): Promise<void> {
    // Mock connection close
  }

  // Reset all data for testing
  reset(): void {
    this.users = [];
    this.jobs = [];
    this.blockedIps = [];
    this.refreshTokens = [];
    this.testItems = [];
    this.notifications = [];
    this.nextUserId = 1;
    this.nextJobId = 1;
    this.nextBlockedIpId = 1;
    this.nextRefreshTokenId = 1;
    this.nextTestItemId = 1;
    this.nextNotificationId = 1;
  }
}

let mockDb: MockDatabase | null = null;

export async function setupMockDb(): Promise<MockDatabase> {
  if (!mockDb) {
    mockDb = new MockDatabase();
  }
  return mockDb;
}

export async function cleanupMockDb(): Promise<void> {
  if (mockDb) {
    mockDb.reset();
  }
}

export async function closeMockDb(): Promise<void> {
  if (mockDb) {
    await mockDb.end();
    mockDb = null;
  }
}

export function getMockDb(): MockDatabase {
  if (!mockDb) {
    // Auto-initialize if not set up yet (handles module-level repository instantiation)
    mockDb = new MockDatabase();
  }
  return mockDb;
}
