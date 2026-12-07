import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'

export const DATA_DIR = path.resolve(process.env.DATA_DIR ?? './data')
const MIGRATIONS_DIR = path.resolve(process.env.MIGRATIONS_DIR ?? './migrations')
const BACKUP_DIR = path.join(DATA_DIR, 'backups')
const KEEP_BACKUPS = 14

fs.mkdirSync(DATA_DIR, { recursive: true })

export const db = new Database(path.join(DATA_DIR, 'commissions.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.pragma('busy_timeout = 5000')

function migrate() {
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)')

  const done = new Set(
    db
      .prepare('SELECT name FROM _migrations')
      .all()
      .map((r) => (r as { name: string }).name),
  )

  const files = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  for (const file of files) {
    if (done.has(file)) continue
    const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
    db.transaction(() => {
      db.exec(sql)
      db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)').run(file, new Date().toISOString())
    })()

    console.log(`[db] applied migration ${file}`)
  }
}

migrate()

/** Writes a consistent snapshot to data/backups once a day and keeps the newest few. */
async function backup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true })
    const target = path.join(BACKUP_DIR, `commissions-${new Date().toISOString().slice(0, 10)}.db`)
    if (fs.existsSync(target)) return
    await db.backup(target)

    const old = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.endsWith('.db'))
      .sort()
      .reverse()
      .slice(KEEP_BACKUPS)

    for (const f of old) fs.unlinkSync(path.join(BACKUP_DIR, f))
    console.log(`[db] backup written: ${target}`)
  } catch (err) {
    console.error('[db] backup failed', err)
  }
}

export function startBackups() {
  void backup()
  setInterval(() => void backup(), 6 * 60 * 60 * 1000).unref()
}
