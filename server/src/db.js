import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'leaderboard.db');
const MAX_SCORE = Number(process.env.MAX_SCORE || 50_000_000);

let db;

export function getDb() {
  if (!db) {
    const dir = path.dirname(DB_PATH);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.exec(`
      CREATE TABLE IF NOT EXISTS scores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        initials TEXT NOT NULL CHECK(length(initials) = 3),
        score INTEGER NOT NULL CHECK(score >= 0 AND score <= ${MAX_SCORE}),
        board_key TEXT NOT NULL CHECK(length(board_key) <= 64),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_scores_board ON scores(board_key, score DESC, created_at ASC);
    `);
  }
  return db;
}

export function insertScore(initials, score, boardKey) {
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
    throw new Error('INVALID_SCORE');
  }
  const stmt = getDb().prepare(
    `INSERT INTO scores (initials, score, board_key) VALUES (?, ?, ?)`,
  );
  return stmt.run(initials, score, boardKey);
}

export function fetchLeaderboard(boardKey, limit = 50) {
  const safeLimit = Math.min(Math.max(1, limit), 100);
  const stmt = getDb().prepare(`
    SELECT initials, score, board_key, created_at
    FROM scores
    WHERE board_key = ?
    ORDER BY score DESC, created_at ASC
    LIMIT ?
  `);
  return stmt.all(boardKey, safeLimit);
}

export function closeDb() {
  if (db) {
    db.close();
    db = undefined;
  }
}
