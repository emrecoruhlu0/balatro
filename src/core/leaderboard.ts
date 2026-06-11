import { buildBoardKey, type DifficultyAxes } from './difficultyAxes';
import type { Difficulty } from './difficulty';
import type { GameMode } from './gameMode';

const INITIALS_KEY = 'balatro_initials_v1';
const API_BASE = import.meta.env.VITE_API_BASE ?? '/api';

export interface LeaderboardEntry {
  rank: number;
  initials: string;
  score: number;
  boardKey: string;
  at: string;
}

export function getSavedInitials(): string {
  try {
    return localStorage.getItem(INITIALS_KEY)?.toUpperCase() ?? '';
  } catch {
    return '';
  }
}

export function saveInitials(initials: string): void {
  try {
    localStorage.setItem(INITIALS_KEY, initials.toUpperCase());
  } catch {
    // ignore
  }
}

export function validateInitialsClient(initials: string): string | null {
  const normalized = initials.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{3}$/.test(normalized)) {
    return 'Tam 3 harf veya rakam gir (A-Z, 0-9)';
  }
  return null;
}

export function makeBoardKey(
  gameMode: GameMode,
  difficulty: Difficulty,
  axes: DifficultyAxes,
): string {
  return buildBoardKey(gameMode, difficulty, axes);
}

export async function fetchLeaderboard(boardKey: string): Promise<LeaderboardEntry[]> {
  const res = await fetch(
    `${API_BASE}/leaderboard?board=${encodeURIComponent(boardKey)}`,
  );
  if (!res.ok) {
    throw new Error('Skor tablosu yüklenemedi');
  }
  const data = (await res.json()) as { entries: LeaderboardEntry[] };
  return data.entries ?? [];
}

export async function submitScore(
  initials: string,
  score: number,
  boardKey: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/scores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ initials, score, boardKey }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? 'Skor gönderilemedi');
  }
}
