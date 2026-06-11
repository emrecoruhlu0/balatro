import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { closeDb, fetchLeaderboard, insertScore } from './db.js';
import { isInitialsAllowed, normalizeInitials } from './nameBlacklist.js';

const PORT = Number(process.env.PORT || 3001);
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS ||
  'http://localhost:5173,http://127.0.0.1:5173').split(',');

const BOARD_KEY_RE = /^[a-z0-9:_-]{3,64}$/i;

const app = express();
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '2kb' }));
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('CORS blocked'));
    },
  }),
);

const postLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_POST || 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Çok fazla skor gönderimi. Lütfen sonra tekrar dene.' },
});

const getLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.RATE_LIMIT_GET || 120),
  standardHeaders: true,
  legacyHeaders: false,
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/leaderboard', getLimiter, (req, res) => {
  const boardKey = String(req.query.board || 'standard:normal:1:1:1');
  if (!BOARD_KEY_RE.test(boardKey)) {
    res.status(400).json({ error: 'Geçersiz board parametresi' });
    return;
  }
  const rows = fetchLeaderboard(boardKey, 50).map((row, index) => ({
    rank: index + 1,
    initials: row.initials,
    score: row.score,
    boardKey: row.board_key,
    at: row.created_at,
  }));
  res.json({ boardKey, entries: rows });
});

app.post('/api/scores', postLimiter, (req, res) => {
  const initials = normalizeInitials(req.body?.initials);
  const score = Number(req.body?.score);
  const boardKey = String(req.body?.boardKey || 'standard:normal:1:1:1');

  const nameCheck = isInitialsAllowed(initials);
  if (!nameCheck.ok) {
    res.status(400).json({ error: nameCheck.reason });
    return;
  }
  if (!Number.isFinite(score) || !Number.isInteger(score) || score < 0) {
    res.status(400).json({ error: 'Geçersiz skor' });
    return;
  }
  if (!BOARD_KEY_RE.test(boardKey)) {
    res.status(400).json({ error: 'Geçersiz boardKey' });
    return;
  }

  try {
    insertScore(initials, score, boardKey);
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.message === 'INVALID_SCORE') {
      res.status(400).json({ error: 'Skor sınırı aşıldı' });
      return;
    }
    console.error('insertScore failed', err);
    res.status(500).json({ error: 'Kayıt başarısız' });
  }
});

app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

const server = app.listen(PORT, () => {
  console.log(`balatro-api listening on :${PORT}`);
});

process.on('SIGTERM', () => {
  server.close(() => {
    closeDb();
    process.exit(0);
  });
});
