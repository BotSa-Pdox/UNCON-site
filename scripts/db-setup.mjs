import { readFileSync, existsSync } from 'node:fs'
import mysql from 'mysql2/promise'

for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
// --soft: never block `npm run dev` / `npm run build` if the database is unreachable; just warn.
const soft = process.argv.includes('--soft')
const bail = (message) => { console.error(message); process.exit(soft ? 0 : 1) }
const url = process.env.DATABASE_URL
if (!url) bail('DATABASE_URL is missing (.env.local); skipping database setup.')
let connection
try {
  connection = await mysql.createConnection({ uri: url, charset: 'utf8mb4', multipleStatements: true })
  await connection.query(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'))
  console.log('Database tables are ready.')
} catch (error) { bail(`Database setup skipped: ${error.message}`) } finally { await connection?.end().catch(() => {}) }
