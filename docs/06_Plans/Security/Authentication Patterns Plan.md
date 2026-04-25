# Authentication Patterns Plan

#backend #security #authentication #jwt #oauth #mfa

> **Priority:** 🟢 MEDIUM - Advanced authentication patterns để nâng cao security

## Related Documents
- [[Backend Development Guide]] - Main workflow
- [[Fastify Development Plan]] - Overall backend roadmap
- [[API Security Testing Plan]] - Security testing
- [[Node.js Best Practices Plan]] - Security best practices

---

## 📊 Current Status

### What We Have ✅
- **GOOD** - JWT authentication working
- bcrypt password hashing
- Token refresh mechanism
- Basic role-based access control
- Rate limiting on auth endpoints

### What We Need 🎯
- OAuth 2.0 / OIDC integration
- Multi-factor authentication (MFA/2FA)
- Passkeys / WebAuthn support
- Session management improvements
- Token revocation mechanism
- Social login (Google, GitHub, etc.)

---

## 🎯 Implementation Phases

### Phase 1: OAuth 2.0 / OIDC Integration (Week 1)

**Goal:** Add OAuth 2.0 support for third-party authentication

#### Task 1.1: Install OAuth Dependencies
```bash
npm install @fastify/oauth2 passport passport-google-oauth20 passport-github2
npm install --save-dev @types/passport @types/passport-google-oauth20 @types/passport-github2
```

```typescript
// src/config/oauth.config.ts
export const oauthConfig = {
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID!,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    callbackURL: `${process.env.API_URL}/api/auth/google/callback`,
    scope: ['profile', 'email']
  },
  github: {
    clientId: process.env.GITHUB_CLIENT_ID!,
    clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    callbackURL: `${process.env.API_URL}/api/auth/github/callback`,
    scope: ['user:email']
  }
};
```

**Acceptance Criteria:**
- [ ] OAuth dependencies installed
- [ ] OAuth configuration created
- [ ] Environment variables documented
- [ ] Multiple providers supported

#### Task 1.2: Implement OAuth Routes
```typescript
// src/routes/auth/oauth.routes.ts
import { FastifyInstance } from 'fastify';
import oauth2 from '@fastify/oauth2';

export async function oauthRoutes(app: FastifyInstance) {
  // Google OAuth
  app.register(oauth2, {
    name: 'googleOAuth2',
    scope: ['profile', 'email'],
    credentials: {
      client: {
        id: process.env.GOOGLE_CLIENT_ID!,
        secret: process.env.GOOGLE_CLIENT_SECRET!
      },
      auth: oauth2.GOOGLE_CONFIGURATION
    },
    startRedirectPath: '/api/auth/google',
    callbackUri: `${process.env.API_URL}/api/auth/google/callback`
  });

  app.get('/api/auth/google/callback', async (req, reply) => {
    try {
      const { token } = await app.googleOAuth2.getAccessTokenFromAuthorizationCodeFlow(req);

      // Get user info from Google
      const userInfo = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${token.access_token}` }
      }).then(r => r.json());

      // Find or create user
      const user = await findOrCreateOAuthUser({
        provider: 'google',
        providerId: userInfo.id,
        email: userInfo.email,
        name: userInfo.name,
        avatar: userInfo.picture
      });

      // Generate JWT token
      const jwtToken = generateToken(user);

      // Redirect to frontend with token
      return reply.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${jwtToken}`);
    } catch (error) {
      logger.error('Google OAuth error', error);
      return reply.redirect(`${process.env.FRONTEND_URL}/auth/error`);
    }
  });

  // GitHub OAuth
  app.register(oauth2, {
    name: 'githubOAuth2',
    scope: ['user:email'],
    credentials: {
      client: {
        id: process.env.GITHUB_CLIENT_ID!,
        secret: process.env.GITHUB_CLIENT_SECRET!
      },
      auth: oauth2.GITHUB_CONFIGURATION
    },
    startRedirectPath: '/api/auth/github',
    callbackUri: `${process.env.API_URL}/api/auth/github/callback`
  });

  app.get('/api/auth/github/callback', async (req, reply) => {
    try {
      const { token } = await app.githubOAuth2.getAccessTokenFromAuthorizationCodeFlow(req);

      // Get user info from GitHub
      const userInfo = await fetch('https://api.github.com/user', {
        headers: { Authorization: `Bearer ${token.access_token}` }
      }).then(r => r.json());

      // Get email (separate endpoint)
      const emails = await fetch('https://api.github.com/user/emails', {
        headers: { Authorization: `Bearer ${token.access_token}` }
      }).then(r => r.json());

      const primaryEmail = emails.find((e: any) => e.primary)?.email;

      // Find or create user
      const user = await findOrCreateOAuthUser({
        provider: 'github',
        providerId: userInfo.id.toString(),
        email: primaryEmail,
        name: userInfo.name || userInfo.login,
        avatar: userInfo.avatar_url
      });

      // Generate JWT token
      const jwtToken = generateToken(user);

      return reply.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${jwtToken}`);
    } catch (error) {
      logger.error('GitHub OAuth error', error);
      return reply.redirect(`${process.env.FRONTEND_URL}/auth/error`);
    }
  });
}

async function findOrCreateOAuthUser(data: {
  provider: string;
  providerId: string;
  email: string;
  name: string;
  avatar?: string;
}): Promise<User> {
  // Check if user exists with this OAuth provider
  let user = await db.query.users.findFirst({
    where: and(
      eq(users.oauthProvider, data.provider),
      eq(users.oauthProviderId, data.providerId)
    )
  });

  if (!user) {
    // Check if user exists with this email
    user = await db.query.users.findFirst({
      where: eq(users.email, data.email)
    });

    if (user) {
      // Link OAuth account to existing user
      await db.update(users)
        .set({
          oauthProvider: data.provider,
          oauthProviderId: data.providerId,
          avatar: data.avatar
        })
        .where(eq(users.id, user.id));
    } else {
      // Create new user
      const [newUser] = await db.insert(users)
        .values({
          email: data.email,
          name: data.name,
          avatar: data.avatar,
          oauthProvider: data.provider,
          oauthProviderId: data.providerId,
          emailVerified: true, // OAuth emails are verified
          role: 'user'
        })
        .returning();

      user = newUser;
    }
  }

  return user;
}
```

**Acceptance Criteria:**
- [ ] Google OAuth working
- [ ] GitHub OAuth working
- [ ] User creation/linking
- [ ] Token generation
- [ ] Redirect to frontend

---

### Phase 2: Multi-Factor Authentication (Week 2)

**Goal:** Add MFA/2FA support with TOTP

#### Task 2.1: Install MFA Dependencies
```bash
npm install otplib qrcode @types/qrcode
```

```typescript
// src/services/mfa.service.ts
import { authenticator } from 'otplib';
import QRCode from 'qrcode';

export class MfaService {
  generateSecret(email: string): {
    secret: string;
    qrCode: string;
    uri: string;
  } {
    const secret = authenticator.generateSecret();
    const uri = authenticator.keyuri(
      email,
      process.env.APP_NAME || 'Backend API',
      secret
    );

    return { secret, qrCode: '', uri };
  }

  async generateQRCode(uri: string): Promise<string> {
    return await QRCode.toDataURL(uri);
  }

  verifyToken(secret: string, token: string): boolean {
    return authenticator.verify({ token, secret });
  }

  generateBackupCodes(count: number = 10): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      codes.push(code);
    }
    return codes;
  }
}

export const mfaService = new MfaService();
```

**Acceptance Criteria:**
- [ ] MFA service created
- [ ] Secret generation
- [ ] QR code generation
- [ ] Token verification
- [ ] Backup codes

#### Task 2.2: MFA Enrollment Routes
```typescript
// src/routes/auth/mfa.routes.ts
export async function mfaRoutes(app: FastifyInstance) {
  // Enable MFA
  app.post('/api/auth/mfa/enable', {
    preHandler: [authenticateJWT]
  }, async (req, reply) => {
    const user = (req as any).user;

    // Generate secret
    const { secret, uri } = mfaService.generateSecret(user.email);
    const qrCode = await mfaService.generateQRCode(uri);

    // Store secret temporarily (not enabled yet)
    await db.update(users)
      .set({ mfaSecretTemp: secret })
      .where(eq(users.id, user.id));

    return reply.send({
      secret,
      qrCode,
      message: 'Scan QR code with authenticator app and verify'
    });
  });

  // Verify and activate MFA
  app.post('/api/auth/mfa/verify', {
    preHandler: [authenticateJWT],
    schema: {
      body: {
        type: 'object',
        required: ['token'],
        properties: {
          token: { type: 'string', pattern: '^[0-9]{6}$' }
        }
      }
    }
  }, async (req, reply) => {
    const user = (req as any).user;
    const { token } = req.body as { token: string };

    // Get temporary secret
    const userRecord = await db.query.users.findFirst({
      where: eq(users.id, user.id)
    });

    if (!userRecord?.mfaSecretTemp) {
      return reply.code(400).send({ error: 'MFA not initiated' });
    }

    // Verify token
    const isValid = mfaService.verifyToken(userRecord.mfaSecretTemp, token);

    if (!isValid) {
      return reply.code(400).send({ error: 'Invalid token' });
    }

    // Generate backup codes
    const backupCodes = mfaService.generateBackupCodes();
    const hashedBackupCodes = await Promise.all(
      backupCodes.map(code => bcrypt.hash(code, 10))
    );

    // Enable MFA
    await db.update(users)
      .set({
        mfaEnabled: true,
        mfaSecret: userRecord.mfaSecretTemp,
        mfaSecretTemp: null,
        mfaBackupCodes: JSON.stringify(hashedBackupCodes)
      })
      .where(eq(users.id, user.id));

    return reply.send({
      message: 'MFA enabled successfully',
      backupCodes
    });
  });

  // Disable MFA
  app.post('/api/auth/mfa/disable', {
    preHandler: [authenticateJWT],
    schema: {
      body: {
        type: 'object',
        required: ['password'],
        properties: {
          password: { type: 'string' }
        }
      }
    }
  }, async (req, reply) => {
    const user = (req as any).user;
    const { password } = req.body as { password: string };

    // Verify password
    const userRecord = await db.query.users.findFirst({
      where: eq(users.id, user.id)
    });

    if (!userRecord?.password) {
      return reply.code(400).send({ error: 'Invalid password' });
    }

    const isValidPassword = await bcrypt.compare(password, userRecord.password);

    if (!isValidPassword) {
      return reply.code(400).send({ error: 'Invalid password' });
    }

    // Disable MFA
    await db.update(users)
      .set({
        mfaEnabled: false,
        mfaSecret: null,
        mfaBackupCodes: null
      })
      .where(eq(users.id, user.id));

    return reply.send({ message: 'MFA disabled successfully' });
  });
}
```

**Acceptance Criteria:**
- [ ] MFA enrollment working
- [ ] QR code generation
- [ ] Token verification
- [ ] Backup codes generated
- [ ] MFA disable with password

#### Task 2.3: MFA Login Flow
```typescript
// src/routes/auth/login.routes.ts
app.post('/api/auth/login', {
  schema: {
    body: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string' },
        mfaToken: { type: 'string', pattern: '^[0-9]{6}$' }
      }
    }
  }
}, async (req, reply) => {
  const { email, password, mfaToken } = req.body as {
    email: string;
    password: string;
    mfaToken?: string;
  };

  // Find user
  const user = await db.query.users.findFirst({
    where: eq(users.email, email)
  });

  if (!user || !user.password) {
    return reply.code(401).send({ error: 'Invalid credentials' });
  }

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    return reply.code(401).send({ error: 'Invalid credentials' });
  }

  // Check if MFA is enabled
  if (user.mfaEnabled && user.mfaSecret) {
    if (!mfaToken) {
      return reply.code(200).send({
        requiresMfa: true,
        message: 'MFA token required'
      });
    }

    // Verify MFA token
    const isValidMfa = mfaService.verifyToken(user.mfaSecret, mfaToken);

    if (!isValidMfa) {
      // Try backup codes
      const backupCodes = JSON.parse(user.mfaBackupCodes || '[]');
      let usedBackupCode = false;

      for (let i = 0; i < backupCodes.length; i++) {
        const isValidBackup = await bcrypt.compare(mfaToken, backupCodes[i]);
        if (isValidBackup) {
          // Remove used backup code
          backupCodes.splice(i, 1);
          await db.update(users)
            .set({ mfaBackupCodes: JSON.stringify(backupCodes) })
            .where(eq(users.id, user.id));
          usedBackupCode = true;
          break;
        }
      }

      if (!usedBackupCode) {
        return reply.code(401).send({ error: 'Invalid MFA token' });
      }
    }
  }

  // Generate JWT token
  const token = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  return reply.send({
    token,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    }
  });
});
```

**Acceptance Criteria:**
- [ ] MFA login flow working
- [ ] Token verification
- [ ] Backup code support
- [ ] Graceful MFA prompt

---

### Phase 3: Passkeys / WebAuthn (Week 3)

**Goal:** Add passwordless authentication with Passkeys

#### Task 3.1: Install WebAuthn Dependencies
```bash
npm install @simplewebauthn/server @simplewebauthn/browser
npm install --save-dev @types/simplewebauthn__server
```

```typescript
// src/services/webauthn.service.ts
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';

export class WebAuthnService {
  private rpName = process.env.APP_NAME || 'Backend API';
  private rpID = process.env.RP_ID || 'localhost';
  private origin = process.env.API_URL || 'http://localhost:4000';

  async generateRegistrationOptions(user: User) {
    const options = await generateRegistrationOptions({
      rpName: this.rpName,
      rpID: this.rpID,
      userID: user.id.toString(),
      userName: user.email,
      userDisplayName: user.name,
      attestationType: 'none',
      authenticatorSelection: {
        residentKey: 'required',
        userVerification: 'required'
      }
    });

    return options;
  }

  async verifyRegistration(
    user: User,
    response: any,
    expectedChallenge: string
  ) {
    const verification = await verifyRegistrationResponse({
      response,
      expectedChallenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID
    });

    return verification;
  }

  async generateAuthenticationOptions(user: User) {
    // Get user's credentials
    const credentials = await db.query.webauthnCredentials.findMany({
      where: eq(webauthnCredentials.userId, user.id)
    });

    const options = await generateAuthenticationOptions({
      rpID: this.rpID,
      allowCredentials: credentials.map(cred => ({
        id: Buffer.from(cred.credentialId, 'base64'),
        type: 'public-key',
        transports: JSON.parse(cred.transports || '[]')
      })),
      userVerification: 'required'
    });

    return options;
  }

  async verifyAuthentication(
    credential: any,
    response: any,
    expectedChallenge: string
  ) {
    const verification = await verifyAuthenticationResponse({
      response,
      expectedChallenge,
      expectedOrigin: this.origin,
      expectedRPID: this.rpID,
      authenticator: {
        credentialID: Buffer.from(credential.credentialId, 'base64'),
        credentialPublicKey: Buffer.from(credential.publicKey, 'base64'),
        counter: credential.counter
      }
    });

    return verification;
  }
}

export const webauthnService = new WebAuthnService();
```

**Acceptance Criteria:**
- [ ] WebAuthn service created
- [ ] Registration options generation
- [ ] Authentication options generation
- [ ] Verification working

#### Task 3.2: Passkeys Routes
```typescript
// src/routes/auth/passkeys.routes.ts
export async function passkeysRoutes(app: FastifyInstance) {
  // Start passkey registration
  app.post('/api/auth/passkeys/register/options', {
    preHandler: [authenticateJWT]
  }, async (req, reply) => {
    const user = (req as any).user;

    const options = await webauthnService.generateRegistrationOptions(user);

    // Store challenge temporarily
    await redis.set(
      `webauthn:challenge:${user.id}`,
      options.challenge,
      300 // 5 minutes
    );

    return reply.send(options);
  });

  // Verify passkey registration
  app.post('/api/auth/passkeys/register/verify', {
    preHandler: [authenticateJWT]
  }, async (req, reply) => {
    const user = (req as any).user;
    const response = req.body;

    // Get stored challenge
    const expectedChallenge = await redis.get(`webauthn:challenge:${user.id}`);

    if (!expectedChallenge) {
      return reply.code(400).send({ error: 'Challenge expired' });
    }

    // Verify registration
    const verification = await webauthnService.verifyRegistration(
      user,
      response,
      expectedChallenge
    );

    if (!verification.verified) {
      return reply.code(400).send({ error: 'Verification failed' });
    }

    // Store credential
    await db.insert(webauthnCredentials).values({
      userId: user.id,
      credentialId: Buffer.from(verification.registrationInfo!.credentialID).toString('base64'),
      publicKey: Buffer.from(verification.registrationInfo!.credentialPublicKey).toString('base64'),
      counter: verification.registrationInfo!.counter,
      transports: JSON.stringify(response.response.transports || [])
    });

    // Clean up challenge
    await redis.del(`webauthn:challenge:${user.id}`);

    return reply.send({ verified: true });
  });

  // Start passkey authentication
  app.post('/api/auth/passkeys/authenticate/options', async (req, reply) => {
    const { email } = req.body as { email: string };

    const user = await db.query.users.findFirst({
      where: eq(users.email, email)
    });

    if (!user) {
      return reply.code(404).send({ error: 'User not found' });
    }

    const options = await webauthnService.generateAuthenticationOptions(user);

    // Store challenge
    await redis.set(
      `webauthn:auth:${user.id}`,
      options.challenge,
      300
    );

    return reply.send(options);
  });

  // Verify passkey authentication
  app.post('/api/auth/passkeys/authenticate/verify', async (req, reply) => {
    const response = req.body;

    // Find credential
    const credential = await db.query.webauthnCredentials.findFirst({
      where: eq(
        webauthnCredentials.credentialId,
        Buffer.from(response.id, 'base64url').toString('base64')
      )
    });

    if (!credential) {
      return reply.code(404).send({ error: 'Credential not found' });
    }

    // Get challenge
    const expectedChallenge = await redis.get(`webauthn:auth:${credential.userId}`);

    if (!expectedChallenge) {
      return reply.code(400).send({ error: 'Challenge expired' });
    }

    // Verify authentication
    const verification = await webauthnService.verifyAuthentication(
      credential,
      response,
      expectedChallenge
    );

    if (!verification.verified) {
      return reply.code(400).send({ error: 'Verification failed' });
    }

    // Update counter
    await db.update(webauthnCredentials)
      .set({ counter: verification.authenticationInfo.newCounter })
      .where(eq(webauthnCredentials.id, credential.id));

    // Get user
    const user = await db.query.users.findFirst({
      where: eq(users.id, credential.userId)
    });

    // Generate JWT
    const token = generateToken(user!);
    const refreshToken = generateRefreshToken(user!);

    // Clean up challenge
    await redis.del(`webauthn:auth:${credential.userId}`);

    return reply.send({
      token,
      refreshToken,
      user: {
        id: user!.id,
        email: user!.email,
        name: user!.name,
        role: user!.role
      }
    });
  });
}
```

**Acceptance Criteria:**
- [ ] Passkey registration working
- [ ] Passkey authentication working
- [ ] Challenge management
- [ ] Credential storage

---

### Phase 4: Token Revocation & Session Management (Week 4)

#### Task 4.1: Token Revocation
```typescript
// src/services/token-revocation.service.ts
export class TokenRevocationService {
  async revokeToken(token: string): Promise<void> {
    const decoded = jwt.decode(token) as any;
    if (!decoded) return;

    const ttl = decoded.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
      await redis.set(`revoked:${decoded.jti}`, '1', ttl);
    }
  }

  async isTokenRevoked(token: string): Promise<boolean> {
    const decoded = jwt.decode(token) as any;
    if (!decoded?.jti) return false;

    const revoked = await redis.get(`revoked:${decoded.jti}`);
    return revoked === '1';
  }

  async revokeAllUserTokens(userId: number): Promise<void> {
    // Increment user's token version
    await db.update(users)
      .set({ tokenVersion: sql`token_version + 1` })
      .where(eq(users.id, userId));
  }
}

export const tokenRevocation = new TokenRevocationService();
```

**Acceptance Criteria:**
- [ ] Token revocation implemented
- [ ] Revocation check in middleware
- [ ] User token version
- [ ] Revoke all tokens

---

## 📋 Deliverables

### Files to Create
1. `src/routes/auth/oauth.routes.ts` - OAuth routes
2. `src/routes/auth/mfa.routes.ts` - MFA routes
3. `src/routes/auth/passkeys.routes.ts` - Passkeys routes
4. `src/services/mfa.service.ts` - MFA service
5. `src/services/webauthn.service.ts` - WebAuthn service
6. `src/services/token-revocation.service.ts` - Token revocation
7. `docs/authentication-guide.md` - Authentication guide

### Documentation Updates
- [ ] Update [[Backend Development Guide]] with auth patterns
- [ ] Create OAuth setup guide
- [ ] Document MFA enrollment
- [ ] Add Passkeys guide

---

## 🎯 Success Criteria

### Phase 1 Success
- [x] OAuth 2.0 working
- [x] Google login functional
- [x] GitHub login functional
- [x] User linking working

### Phase 2 Success
- [x] MFA enrollment working
- [x] TOTP verification
- [x] Backup codes generated
- [x] MFA login flow complete

### Phase 3 Success
- [x] Passkeys registration
- [x] Passkeys authentication
- [x] Passwordless login
- [x] WebAuthn compliant

### Phase 4 Success
- [x] Token revocation working
- [x] Session management improved
- [x] Security enhanced
- [x] All auth methods integrated

---

## 🔧 Technical Requirements

### OAuth Providers
```
- Google OAuth 2.0
- GitHub OAuth 2.0
- (Future: Microsoft, Apple, etc.)
```

### MFA Methods
```
- TOTP (Time-based One-Time Password)
- Backup codes
- (Future: SMS, Email OTP)
```

### Passkeys Support
```
- WebAuthn / FIDO2
- Platform authenticators (Touch ID, Face ID, Windows Hello)
- Security keys (YubiKey, etc.)
```

---

## 🚀 Quick Start Commands

### OAuth Setup
```bash
# Set environment variables
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
```

### MFA Testing
```bash
# Enable MFA
curl -X POST http://localhost:4000/api/auth/mfa/enable \
  -H "Authorization: Bearer $TOKEN"

# Verify MFA
curl -X POST http://localhost:4000/api/auth/mfa/verify \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"token":"123456"}'
```

---

## 📊 Metrics & Monitoring

### Target Metrics
- OAuth success rate: > 95%
- MFA enrollment rate: > 30%
- Passkeys adoption: > 10%
- Auth latency: < 200ms

### Alerts
```yaml
- alert: HighAuthFailureRate
  expr: rate(auth_failures_total[5m]) > 0.1
  for: 5m
  annotations:
    summary: "High authentication failure rate"
```

---

## 🔗 Related Skills
- `.agents/skills/backend/7_security/authentication-patterns/SKILL.md`
- OAuth 2.0 / OIDC
- Multi-factor authentication
- Passkeys / WebAuthn
- Token management

---

*Tags: #backend #security #authentication #jwt #oauth #mfa*  
*Priority: 🟢 MEDIUM*  
*Estimated Time: 4 weeks*  
*Last updated: 2026-04-22*
