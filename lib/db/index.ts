import mysql from 'mysql2'
import { drizzle } from 'drizzle-orm/mysql2'
import * as schema from './schema'

const uri = process.env.DATABASE_URL
if (!uri) throw new Error('DATABASE_URL is required, e.g. mysql://user:password@127.0.0.1:3306/database')

// Callback-style pool: Better Auth needs this form, Drizzle accepts it too.
export const pool = mysql.createPool({ uri, charset: 'utf8mb4', timezone: 'Z', connectionLimit: 5, maxIdle: 2, idleTimeout: 20_000, connectTimeout: 20_000, enableKeepAlive: true })
// Store and compare every time in UTC, whatever the server's local time zone is.
pool.on('connection', (connection) => { connection.query("SET time_zone = '+00:00'") })

export const db = drizzle(pool, { schema, mode: 'default' })
