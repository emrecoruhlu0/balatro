import type { GameState } from '../core/gameState';
import { isSoundEnabled } from '../core/settings';
import { getAudioContext } from './sounds';
import {
  bgmContextFromState,
  darknessFromContext,
  type BgmRunContext,
} from './bgmProgress';
import {
  buildMenuTrack,
  buildRunTrack,
  LOOP_BEATS_COUNT,
  tierFromDarkness,
  type BgmNote,
  type BgmTrack,
} from './bgmTracks';

type BgmMode = 'menu' | 'run';

let mode: BgmMode = 'menu';
let currentTrack: BgmTrack = buildMenuTrack();
let beatSec = 60 / currentTrack.bpm;
let loopSec = LOOP_BEATS_COUNT * beatSec;

let masterGain: GainNode | null = null;
let lowpass: BiquadFilterNode | null = null;
let running = false;
let loopIndex = 0;
let schedulerTimer: ReturnType<typeof setTimeout> | null = null;
let anchorTime = 0;
let runContext: BgmRunContext = { progressIndex: 0, totalBlinds: 9, isBoss: false };

function ensureChain(ctx: AudioContext): BiquadFilterNode {
  if (!lowpass || !masterGain) {
    lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.Q.value = 0.7;
    masterGain = ctx.createGain();
    lowpass.connect(masterGain);
    masterGain.connect(ctx.destination);
  }
  const q = currentTrack.filterCutoff < 3000 ? 1.5 : currentTrack.filterCutoff < 6000 ? 1.0 : 0.7;
  lowpass.Q.setTargetAtTime(q, ctx.currentTime, 0.3);
  lowpass.frequency.setTargetAtTime(currentTrack.filterCutoff, ctx.currentTime, 0.35);
  masterGain.gain.setTargetAtTime(currentTrack.masterVol, ctx.currentTime, 0.25);
  return lowpass;
}

function applyTrack(track: BgmTrack): void {
  currentTrack = track;
  beatSec = 60 / track.bpm;
  loopSec = LOOP_BEATS_COUNT * beatSec;
  const ctx = getAudioContext();
  if (ctx) ensureChain(ctx);
}

function rebuildMenuTrack(): void {
  mode = 'menu';
  applyTrack(buildMenuTrack());
}

function rebuildRunTrack(): void {
  mode = 'run';
  const darkness = darknessFromContext(runContext);
  const tier = tierFromDarkness(darkness);
  applyTrack(buildRunTrack(tier, runContext.isBoss));
}

function scheduleNote(ctx: AudioContext, note: BgmNote, loopStart: number): void {
  const start = loopStart + note.beat * beatSec;
  const duration = note.dur * beatSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = note.wave;
  osc.frequency.value = note.freq;
  gain.gain.value = note.vol;
  osc.connect(gain);
  gain.connect(ensureChain(ctx));
  osc.start(start);
  gain.gain.setValueAtTime(note.vol, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  osc.stop(start + duration + 0.02);
}

function scheduleLoop(ctx: AudioContext, loopStart: number): void {
  for (const note of currentTrack.notes) {
    scheduleNote(ctx, note, loopStart);
  }
}

function schedulerTick(): void {
  if (!running) return;

  const ctx = getAudioContext();
  if (!ctx || !isSoundEnabled()) {
    BGM.stop();
    return;
  }

  ensureChain(ctx);

  const now = ctx.currentTime;
  const lookAhead = 0.15;
  const scheduleUntil = now + 2.5;

  if (anchorTime === 0) {
    anchorTime = now + 0.05;
  }

  while (anchorTime + loopIndex * loopSec < scheduleUntil) {
    const loopStart = anchorTime + loopIndex * loopSec;
    if (loopStart >= now - 0.05) {
      scheduleLoop(ctx, loopStart);
    }
    loopIndex++;
  }

  schedulerTimer = setTimeout(schedulerTick, (scheduleUntil - now - lookAhead) * 1000);
}

function restartScheduler(): void {
  if (!running) return;
  loopIndex = 0;
  anchorTime = 0;
  if (schedulerTimer !== null) {
    clearTimeout(schedulerTimer);
    schedulerTimer = null;
  }
  schedulerTick();
}

export const BGM = {
  start(): void {
    if (running) return;
    if (!isSoundEnabled()) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    running = true;
    loopIndex = 0;
    anchorTime = 0;
    schedulerTick();
  },

  stop(): void {
    running = false;
    if (schedulerTimer !== null) {
      clearTimeout(schedulerTimer);
      schedulerTimer = null;
    }
    loopIndex = 0;
    anchorTime = 0;
  },

  /** Ana menü / başarımlar — parlak tema */
  setMenu(): void {
    if (mode === 'menu') return;
    rebuildMenuTrack();
    restartScheduler();
  },

  /** Koşu ilerlemesine göre müzik katmanını güncelle */
  setRunContext(ctx: BgmRunContext): void {
    const prevTier = tierFromDarkness(darknessFromContext(runContext));
    const prevBoss = runContext.isBoss;
    runContext = ctx;
    const nextTier = tierFromDarkness(darknessFromContext(runContext));
    const tierChanged = prevTier !== nextTier;
    const bossChanged = prevBoss !== ctx.isBoss;

    if (mode !== 'run' || tierChanged || bossChanged) {
      rebuildRunTrack();
      restartScheduler();
    } else if (running) {
      const audio = getAudioContext();
      if (audio) ensureChain(audio);
    }
  },

  setRunFromState(state: GameState): void {
    BGM.setRunContext(bgmContextFromState(state));
  },

  syncEnabled(): void {
    if (isSoundEnabled()) {
      BGM.start();
    } else {
      BGM.stop();
    }
  },
};
