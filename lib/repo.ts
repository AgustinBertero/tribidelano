import { getDb } from './db';
import type { Category, DbMember, Member, Pick, VotingStatus } from './types';

function rowToDbMember(row: Record<string, unknown>): DbMember {
  return {
    id: String(row.id),
    name: String(row.name),
    phone: String(row.phone),
    avatarFile: row.avatar_file ? String(row.avatar_file) : null,
    position: Number(row.position ?? 0),
  };
}

export function publicMember(m: { id: string; name: string; avatarFile?: string | null }): Member {
  return {
    id: m.id,
    name: m.name,
    avatar: m.avatarFile ? `/api/avatar/${m.id}` : null,
  };
}

export function getSetting(key: string): string | null {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row ? String(row.value) : null;
}

export function setSetting(key: string, value: string): void {
  getDb()
    .prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

export function getEdition(): string {
  return getSetting('edition') ?? '2026';
}

export function getGroupName(): string {
  return getSetting('group_name') ?? 'Tribilines';
}

export function getVotingStatus(): VotingStatus {
  return getSetting('voting_status') === 'closed' ? 'closed' : 'open';
}

export function isRevealed(): boolean {
  return getSetting('results_revealed') === '1';
}

export function listMembersDb(): DbMember[] {
  const rows = getDb()
    .prepare('SELECT id, name, phone, avatar_file, position FROM members ORDER BY position, name')
    .all() as Array<Record<string, unknown>>;
  return rows.map(rowToDbMember);
}

export function listMembersPublic(): Member[] {
  return listMembersDb().map((m) => publicMember(m));
}

export function getMemberById(id: string): DbMember | null {
  const row = getDb()
    .prepare('SELECT id, name, phone, avatar_file, position FROM members WHERE id = ?')
    .get(id) as Record<string, unknown> | undefined;
  return row ? rowToDbMember(row) : null;
}

export function listCategories(): Category[] {
  const rows = getDb()
    .prepare('SELECT id, position, name, hint FROM categories ORDER BY position, name')
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    position: Number(r.position ?? 0),
    name: String(r.name),
    hint: String(r.hint ?? ''),
  }));
}

export function updateMemberName(id: string, name: string): boolean {
  const res = getDb().prepare('UPDATE members SET name = ? WHERE id = ?').run(name, id);
  return res.changes > 0;
}

export function getBallot(memberId: string): { picks: Record<string, string>; submittedAt: string } | null {
  const db = getDb();
  const ballot = db.prepare('SELECT submitted_at FROM ballots WHERE member_id = ?').get(memberId) as
    | { submitted_at: string }
    | undefined;
  if (!ballot) return null;
  const rows = db
    .prepare('SELECT category_id, voted_for FROM votes WHERE member_id = ?')
    .all(memberId) as Array<{ category_id: string; voted_for: string }>;
  const picks: Record<string, string> = {};
  for (const r of rows) picks[r.category_id] = r.voted_for;
  return { picks, submittedAt: ballot.submitted_at };
}

export function getSubmittedMemberIds(): string[] {
  const rows = getDb().prepare('SELECT member_id FROM ballots').all() as Array<{ member_id: string }>;
  return rows.map((r) => r.member_id);
}

export function saveBallot(memberId: string, picks: Pick[], now: string): void {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO ballots (member_id, submitted_at, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(member_id) DO UPDATE SET updated_at = excluded.updated_at`,
    ).run(memberId, now, now);
    db.prepare('DELETE FROM votes WHERE member_id = ?').run(memberId);
    const insert = db.prepare(
      'INSERT INTO votes (member_id, category_id, voted_for, updated_at) VALUES (?, ?, ?, ?)',
    );
    for (const p of picks) insert.run(memberId, p.categoryId, p.votedFor, now);
  });
  tx();
}

export function listAllVotes(): Array<{ categoryId: string; votedFor: string }> {
  const rows = getDb().prepare('SELECT category_id, voted_for FROM votes').all() as Array<{
    category_id: string;
    voted_for: string;
  }>;
  return rows.map((r) => ({ categoryId: r.category_id, votedFor: r.voted_for }));
}

export type OtpRow = {
  id: number;
  codeHash: string;
  expiresAt: number;
  attempts: number;
  createdAt: number;
};

export function getLatestOtp(memberId: string): OtpRow | null {
  const row = getDb()
    .prepare(
      'SELECT id, code_hash, expires_at, attempts, created_at FROM otp_codes WHERE member_id = ? ORDER BY id DESC LIMIT 1',
    )
    .get(memberId) as
    | { id: number; code_hash: string; expires_at: number; attempts: number; created_at: number }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    codeHash: row.code_hash,
    expiresAt: row.expires_at,
    attempts: row.attempts,
    createdAt: row.created_at,
  };
}

export function countOtpsSince(memberId: string, since: number): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS n FROM otp_codes WHERE member_id = ? AND created_at >= ?')
    .get(memberId, since) as { n: number };
  return Number(row.n);
}

export function createOtp(memberId: string, codeHash: string, now: number, expiresAt: number): void {
  getDb()
    .prepare('INSERT INTO otp_codes (member_id, code_hash, expires_at, attempts, created_at) VALUES (?, ?, ?, 0, ?)')
    .run(memberId, codeHash, expiresAt, now);
}

export function incrementOtpAttempts(id: number): void {
  getDb().prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(id);
}

export function deleteOtpsForMember(memberId: string): void {
  getDb().prepare('DELETE FROM otp_codes WHERE member_id = ?').run(memberId);
}

export function cleanupExpiredOtps(now: number): void {
  getDb().prepare('DELETE FROM otp_codes WHERE expires_at < ?').run(now);
}
