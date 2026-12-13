import { betterAuth } from 'better-auth'
import { MysqlDialect } from 'kysely'
import { pool } from '@/lib/db'

if (process.env.NODE_ENV === 'production' && (process.env.BETTER_AUTH_SECRET || '').length < 32) {
  throw new Error('BETTER_AUTH_SECRET must be set to a random value of at least 32 characters in production.')
}

export const auth = betterAuth({
  // Pass the dialect explicitly: handing Better Auth the raw mysql2 pool fails with "reading 'getConnection'".
  database: { dialect: new MysqlDialect({ pool }), type: 'mysql', transaction: true },
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` :
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : process.env.V0_RUNTIME_URL),
  emailAndPassword: { enabled: true, autoSignIn: true, minPasswordLength: 12, maxPasswordLength: 128 },
  trustedOrigins: [
    ...(process.env.BETTER_AUTH_URL ? [new URL(process.env.BETTER_AUTH_URL).origin] : []),
    ...(process.env.TRUSTED_ORIGINS ? process.env.TRUSTED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean) : []),
    ...(process.env.NODE_ENV === 'development' ? [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:3001',
      ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
      ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
      ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
      ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
    ] : []),
    ...(process.env.NODE_ENV === 'production' ? [
      ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`] : []),
    ] : []),
  ],
  session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 60 },
  ...(process.env.NODE_ENV === 'production' ? { advanced: { useSecureCookies: true } } : {}),
  ...(process.env.NODE_ENV === 'development' && process.env.V0_RUNTIME_URL ? {
    advanced: { defaultCookieAttributes: { sameSite: 'none' as const, secure: true } },
  } : {}),
})
