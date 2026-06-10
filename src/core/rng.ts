/** Mulberry32 — compact seeded PRNG (deterministic per seed string). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStringToSeed(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (Math.imul(31, hash) + str.charCodeAt(i)) >>> 0;
  }
  return hash || 1;
}

const SEED_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomSeed(length = 8): string {
  let seed = '';
  for (let i = 0; i < length; i += 1) {
    seed += SEED_CHARS[Math.floor(Math.random() * SEED_CHARS.length)];
  }
  return seed;
}

export class RunRng {
  readonly seed: string;
  private state: number;

  constructor(seed?: string, internalState?: number) {
    this.seed = seed?.trim() || generateRandomSeed();
    this.state = internalState ?? hashStringToSeed(this.seed);
  }

  getInternalState(): number {
    return this.state;
  }

  private next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Uniform float in [0, 1). */
  float(): number {
    return this.next();
  }

  /** Integer in [0, max). */
  int(max: number): number {
    if (max <= 0) return 0;
    return Math.floor(this.float() * max);
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('RunRng.pick: boş dizi');
    }
    return items[this.int(items.length)];
  }

  shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = this.int(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
}
