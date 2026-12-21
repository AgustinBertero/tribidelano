import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type SeedFile = {
  edition: string;
  groupName: string;
  members: Array<{ id: string; name: string; phone: string; avatarFile: string | null }>;
  categories: Array<{ id: string; position: number; name: string; hint: string }>;
};

declare global {
  // eslint-disable-next-line no-var
  var __tribilinesDb: Database.Database | undefined;
}

export function dataDir(): string {
  return process.env.TRIBILINES_DATA_DIR || path.join(process.cwd(), 'data');
}

function createSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      avatar_file TEXT,
      position INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      position INTEGER NOT NULL,
      name TEXT NOT NULL,
      hint TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS ballots (
      member_id TEXT PRIMARY KEY REFERENCES members(id),
      submitted_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS votes (
      member_id TEXT NOT NULL REFERENCES members(id),
      category_id TEXT NOT NULL REFERENCES categories(id),
      voted_for TEXT NOT NULL REFERENCES members(id),
      updated_at TEXT NOT NULL,
      PRIMARY KEY (member_id, category_id)
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id TEXT NOT NULL REFERENCES members(id),
      code_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_otp_member ON otp_codes(member_id, created_at);
  `);
}

function seedIfNeeded(db: Database.Database) {
  const count = (db.prepare('SELECT COUNT(*) AS n FROM members').get() as { n: number }).n;
  if (count > 0) return;

  const seedPath = path.join(dataDir(), 'seed.json');
  if (!fs.existsSync(seedPath)) {
    throw new Error(`No hay integrantes cargados y falta ${seedPath}`);
  }
  const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8')) as SeedFile;

  const insertMember = db.prepare(
    'INSERT INTO members (id, name, phone, avatar_file, position) VALUES (@id, @name, @phone, @avatarFile, @position)',
  );
  const insertCategory = db.prepare(
    'INSERT INTO categories (id, position, name, hint) VALUES (@id, @position, @name, @hint)',
  );
  const setSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');

  const tx = db.transaction(() => {
    seed.members.forEach((m, i) => {
      insertMember.run({
        id: m.id,
        name: m.name,
        phone: m.phone.replace(/\D/g, ''),
        avatarFile: m.avatarFile ?? null,
        position: i,
      });
    });
    seed.categories.forEach((c, i) => {
      insertCategory.run({ id: c.id, position: c.position ?? i + 1, name: c.name, hint: c.hint ?? '' });
    });
    setSetting.run('edition', seed.edition ?? '2026');
    setSetting.run('group_name', seed.groupName ?? 'Tribilines');
    setSetting.run('voting_status', 'open');
    setSetting.run('results_revealed', '0');
  });
  tx();
}

export function getDb(): Database.Database {
  if (globalThis.__tribilinesDb) return globalThis.__tribilinesDb;
  const dir = dataDir();
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, 'tribilines.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  createSchema(db);
  seedIfNeeded(db);
  globalThis.__tribilinesDb = db;
  return db;
}
