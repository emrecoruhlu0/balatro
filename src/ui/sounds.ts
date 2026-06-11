import { isSoundEnabled } from '../core/settings';

let audioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  freq: number,
  duration = 0.08,
  volume = 0.06,
  type: OscillatorType = 'triangle',
  delay = 0,
): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  osc.connect(gain);
  gain.connect(ctx.destination);
  const now = ctx.currentTime + delay;
  osc.start(now);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.stop(now + duration);
}

function playChord(freqs: number[], duration = 0.12, volume = 0.05): void {
  freqs.forEach((f, i) => playTone(f, duration, volume, 'triangle', i * 0.02));
}

export const Sounds = {
  cardSelect: () => playTone(520, 0.05, 0.05, 'sine'),

  playHand: () => {
    playTone(440, 0.06, 0.05, 'triangle');
    playTone(554, 0.08, 0.04, 'triangle', 0.05);
  },

  blindWin: () => {
    playChord([523, 659, 784], 0.14, 0.045);
    playTone(988, 0.16, 0.04, 'sine', 0.12);
  },

  defeat: () => {
    playTone(220, 0.2, 0.07, 'sawtooth');
    playTone(165, 0.25, 0.05, 'sawtooth', 0.1);
  },

  bigHand: () => {
    playTone(330, 0.08, 0.06, 'square');
    playTone(440, 0.1, 0.05, 'square', 0.06);
    playTone(554, 0.12, 0.045, 'triangle', 0.12);
  },

  achievement: () => {
    playTone(784, 0.1, 0.05, 'triangle');
    playTone(988, 0.12, 0.05, 'triangle', 0.08);
    playTone(1175, 0.14, 0.04, 'sine', 0.16);
  },

  /** Kart chip'i eklendiğinde — index ile pitch yükselir */
  scoreChip: (index = 0) => {
    playTone(360 + index * 40, 0.07, 0.042, 'sine');
  },

  /** El / joker chip bonusu */
  scoreBonus: () => {
    playTone(554, 0.08, 0.04, 'triangle');
    playTone(698, 0.09, 0.035, 'triangle', 0.05);
  },

  /** Çarpan vurusu */
  scoreMult: () => {
    playTone(294, 0.1, 0.05, 'square');
    playTone(392, 0.11, 0.04, 'triangle', 0.06);
  },

  /** xÇarpan */
  scoreXMult: () => {
    playTone(247, 0.11, 0.048, 'sawtooth');
    playTone(494, 0.13, 0.04, 'triangle', 0.07);
    playTone(622, 0.15, 0.032, 'sine', 0.12);
  },

  /** Kart animasyonunda = toplam */
  scoreConfirm: () => {
    playTone(740, 0.12, 0.045, 'triangle');
    playTone(880, 0.14, 0.038, 'sine', 0.08);
  },

  /** Skor kutusu sayım tik'i */
  scoreCountTick: () => playTone(520, 0.035, 0.022, 'sine'),

  /** Skor kutusu final toplam */
  scoreTotal: () => {
    playChord([523, 659, 784], 0.16, 0.048);
    playTone(988, 0.18, 0.038, 'sine', 0.1);
  },
};
