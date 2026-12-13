// One-time copy of all data from Neon (Postgres) to MariaDB. Safe to run again: rows are overwritten, not duplicated.
// Usage: set NEON_DATABASE_URL and DATABASE_URL (mysql://...), then: npm run db:setup && npm run db:migrate-from-neon
import { readFileSync, existsSync } from 'node:fs'
import pg from 'pg'
import mysql from 'mysql2/promise'

for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
const { NEON_DATABASE_URL: from, DATABASE_URL: to } = process.env
if (!from || !to?.startsWith('mysql://')) { console.error('Set NEON_DATABASE_URL (postgresql://) and DATABASE_URL (mysql://).'); process.exit(1) }

// Parents before children (foreign keys).
const tables = ['user', 'session', 'account', 'verification', 'projects', 'communities', 'gallery_images', 'team_members', 'site_content',
  'contact_submissions', 'knowledge_entries', 'chat_settings', 'chat_conversations', 'chat_messages', 'posts', 'media', 'project_proposals', 'ai_recommendations']

// Keep JSON and times as text. 1082/1114/1184 = date/timestamp/timestamptz, 114/3802 = json/jsonb.
for (const type of [114, 3802, 1082, 1114, 1184]) pg.types.setTypeParser(type, (value) => value)
const source = new pg.Client({ connectionString: from.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full') })
const target = await mysql.createConnection({ uri: to, charset: 'utf8mb4', timezone: 'Z' })
await source.connect()
await source.query("SET timezone = 'UTC'")
await target.query("SET time_zone = '+00:00'")
try {
  for (const table of tables) {
    const exists = await source.query('SELECT to_regclass($1) AS name', [`public."${table}"`])
    if (!exists.rows[0].name) { console.log(`${table}: not in Neon, skipped`); continue }
    const ids = (await source.query(`SELECT id FROM "${table}"`)).rows
    for (const { id } of ids) { // one row at a time: images can be large
      const { rows: [row], fields } = await source.query(`SELECT * FROM "${table}" WHERE id = $1`, [id])
      const columns = fields.map((field) => field.name)
      const values = fields.map((field) => {
        const value = row[field.name]
        return value !== null && (field.dataTypeID === 1114 || field.dataTypeID === 1184) ? value.replace(/\+00(:00)?$/, '') : value
      })
      const names = columns.map((c) => mysql.escapeId(c))
      await target.query(`INSERT INTO ${mysql.escapeId(table)} (${names}) VALUES (?) ON DUPLICATE KEY UPDATE ${names.map((n) => `${n} = VALUES(${n})`)}`, [values])
    }
    console.log(`${table}: ${ids.length} row(s) copied`)
  }
} finally { await source.end(); await target.end() }
