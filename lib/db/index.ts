import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const rawConnectionString = process.env.DATABASE_URL
if (!rawConnectionString) throw new Error('DATABASE_URL is required to connect to Neon.')
// Use verify-full explicitly to silence the pg-connection-string SSL-mode warning (same behavior as today).
const connectionString = rawConnectionString.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full')

export const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 20_000, connectionTimeoutMillis: 10_000 })
export const db = drizzle(pool, { schema })
