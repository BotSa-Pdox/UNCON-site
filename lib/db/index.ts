import dns from 'node:dns'
import net from 'node:net'
import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const rawConnectionString = process.env.DATABASE_URL
if (!rawConnectionString) throw new Error('DATABASE_URL is required to connect to Neon.')
// Use verify-full explicitly to silence the pg-connection-string SSL-mode warning (same behavior as today).
const connectionString = rawConnectionString.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full')

// Node 20+ gives each address of a host only 250 ms to answer. On slower links (for example Nepal to a Neon server
// overseas) every attempt times out and pg fails with "AggregateError". Allow a realistic amount of time instead.
// Many home/ISP networks have no IPv6 route (the ENETUNREACH lines), so try IPv4 addresses first.
dns.setDefaultResultOrder('ipv4first')
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === 'function') net.setDefaultAutoSelectFamilyAttemptTimeout(5_000)

export const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 20_000, connectionTimeoutMillis: 20_000, keepAlive: true })
// Neon closes idle connections; without this handler such a drop could crash the server.
pool.on('error', (error) => console.error('Database connection error:', error.message))
export const db = drizzle(pool, { schema })
