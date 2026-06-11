export type Wave = OscillatorType;

export interface BgmNote {
  beat: number;
  dur: number;
  freq: number;
  wave: Wave;
  vol: number;
}

export function midi(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

export const N = {
  A1: midi(33),
  A2: midi(45),
  B2: midi(47),
  C3: midi(48),
  D3: midi(50),
  E3: midi(52),
  F3: midi(53),
  G3: midi(55),
  A3: midi(57),
  B3: midi(59),
  C4: midi(60),
  D4: midi(62),
  E4: midi(64),
  F4: midi(65),
  G4: midi(67),
  A4: midi(69),
  B4: midi(71),
  C5: midi(72),
  D5: midi(74),
  E5: midi(76),
  G5: midi(79),
  A5: midi(81),
  C6: midi(84),
};

const LOOP_BEATS = 16;

function buildArp(beats: number, freqs: number[], step = 0.125, vol = 0.014): BgmNote[] {
  const notes: BgmNote[] = [];
  for (let b = 0; b < beats; b += step) {
    const fi = Math.floor(b / step) % freqs.length;
    notes.push({
      beat: b,
      dur: step * 0.7,
      freq: freqs[fi],
      wave: 'triangle',
      vol,
    });
  }
  return notes;
}

function buildDrums(intensity: number, dark: boolean): BgmNote[] {
  const kickVol = 0.04 + intensity * 0.018;
  const hatVol = 0.01 + intensity * 0.006;
  const snareVol = 0.016 + intensity * 0.012;
  const kickFreq = dark ? N.A1 : midi(36);
  const hatFreq = dark ? midi(84) : midi(90);
  const snareFreq = dark ? midi(55) : midi(62);
  const kickWave: Wave = dark ? 'square' : 'sine';
  const hatWave: Wave = dark ? 'sawtooth' : 'square';

  const drums: BgmNote[] = [];
  for (let half = 0; half < LOOP_BEATS * 2; half++) {
    const b = half / 2;
    if (half % 2 === 0) {
      drums.push({ beat: b, dur: 0.09, freq: kickFreq, wave: kickWave, vol: kickVol });
    } else {
      drums.push({ beat: b, dur: 0.035, freq: hatFreq, wave: hatWave, vol: hatVol });
    }
  }
  for (const b of [2, 6, 10, 14]) {
    drums.push({ beat: b, dur: 0.07, freq: snareFreq, wave: 'sawtooth', vol: snareVol });
  }
  return drums;
}

/** Ante 1 — parlak, hızlı arcade */
const MELODY_BRIGHT: BgmNote[] = [
  { beat: 0, dur: 0.18, freq: N.E5, wave: 'square', vol: 0.028 },
  { beat: 0.25, dur: 0.18, freq: N.G5, wave: 'square', vol: 0.026 },
  { beat: 0.5, dur: 0.18, freq: N.A5, wave: 'square', vol: 0.028 },
  { beat: 0.75, dur: 0.18, freq: N.G5, wave: 'square', vol: 0.026 },
  { beat: 1, dur: 0.18, freq: N.E5, wave: 'square', vol: 0.028 },
  { beat: 1.25, dur: 0.18, freq: N.C5, wave: 'square', vol: 0.026 },
  { beat: 1.5, dur: 0.18, freq: N.D5, wave: 'square', vol: 0.028 },
  { beat: 1.75, dur: 0.18, freq: N.E5, wave: 'square', vol: 0.026 },
  { beat: 2, dur: 0.35, freq: N.G5, wave: 'square', vol: 0.03 },
  { beat: 2.75, dur: 0.18, freq: N.C6, wave: 'square', vol: 0.03 },
  { beat: 4, dur: 0.18, freq: N.G5, wave: 'square', vol: 0.028 },
  { beat: 5, dur: 0.35, freq: N.A4, wave: 'square', vol: 0.028 },
  { beat: 6, dur: 0.35, freq: N.G5, wave: 'square', vol: 0.03 },
  { beat: 8, dur: 0.18, freq: N.A5, wave: 'square', vol: 0.028 },
  { beat: 10, dur: 0.35, freq: N.C6, wave: 'square', vol: 0.032 },
  { beat: 12, dur: 0.18, freq: N.C5, wave: 'square', vol: 0.028 },
  { beat: 14, dur: 0.35, freq: N.A4, wave: 'square', vol: 0.028 },
  { beat: 15, dur: 0.45, freq: N.A5, wave: 'square', vol: 0.03 },
];

const BASS_BRIGHT: BgmNote[] = [
  { beat: 0, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 1, dur: 0.42, freq: N.E3, wave: 'square', vol: 0.04 },
  { beat: 2, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 3, dur: 0.42, freq: N.G3, wave: 'square', vol: 0.04 },
  { beat: 4, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 5, dur: 0.42, freq: N.C3, wave: 'square', vol: 0.04 },
  { beat: 6, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 7, dur: 0.42, freq: N.E3, wave: 'square', vol: 0.04 },
  { beat: 8, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 9, dur: 0.42, freq: N.D3, wave: 'square', vol: 0.04 },
  { beat: 10, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 11, dur: 0.42, freq: N.E3, wave: 'square', vol: 0.04 },
  { beat: 12, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 13, dur: 0.42, freq: N.G3, wave: 'square', vol: 0.04 },
  { beat: 14, dur: 0.42, freq: N.A2, wave: 'square', vol: 0.042 },
  { beat: 15, dur: 0.42, freq: N.E3, wave: 'square', vol: 0.04 },
];

/** Ante 2 — E minor, daha gergin */
const MELODY_MID: BgmNote[] = [
  { beat: 0, dur: 0.2, freq: N.E4, wave: 'square', vol: 0.026 },
  { beat: 0.5, dur: 0.2, freq: N.G4, wave: 'square', vol: 0.024 },
  { beat: 1, dur: 0.2, freq: N.B4, wave: 'square', vol: 0.026 },
  { beat: 1.5, dur: 0.2, freq: N.A4, wave: 'square', vol: 0.024 },
  { beat: 2, dur: 0.4, freq: N.G4, wave: 'sawtooth', vol: 0.028 },
  { beat: 3, dur: 0.2, freq: N.E4, wave: 'square', vol: 0.024 },
  { beat: 3.5, dur: 0.2, freq: N.D4, wave: 'square', vol: 0.026 },
  { beat: 4, dur: 0.4, freq: N.C4, wave: 'sawtooth', vol: 0.028 },
  { beat: 5, dur: 0.2, freq: N.D4, wave: 'square', vol: 0.024 },
  { beat: 5.5, dur: 0.2, freq: N.E4, wave: 'square', vol: 0.026 },
  { beat: 6, dur: 0.4, freq: N.G4, wave: 'sawtooth', vol: 0.028 },
  { beat: 7, dur: 0.2, freq: N.B4, wave: 'square', vol: 0.026 },
  { beat: 8, dur: 0.2, freq: N.A4, wave: 'square', vol: 0.024 },
  { beat: 8.5, dur: 0.2, freq: N.G4, wave: 'square', vol: 0.026 },
  { beat: 9, dur: 0.4, freq: N.E4, wave: 'sawtooth', vol: 0.028 },
  { beat: 10, dur: 0.2, freq: N.D4, wave: 'square', vol: 0.024 },
  { beat: 10.5, dur: 0.2, freq: N.E4, wave: 'square', vol: 0.026 },
  { beat: 11, dur: 0.4, freq: N.G5, wave: 'sawtooth', vol: 0.03 },
  { beat: 12, dur: 0.2, freq: N.E4, wave: 'square', vol: 0.024 },
  { beat: 13, dur: 0.2, freq: N.G4, wave: 'square', vol: 0.026 },
  { beat: 14, dur: 0.4, freq: N.B4, wave: 'sawtooth', vol: 0.028 },
  { beat: 15, dur: 0.5, freq: N.E4, wave: 'square', vol: 0.026 },
];

const BASS_MID: BgmNote[] = [
  { beat: 0, dur: 0.85, freq: N.E3, wave: 'sawtooth', vol: 0.038 },
  { beat: 2, dur: 0.85, freq: N.G3, wave: 'sawtooth', vol: 0.036 },
  { beat: 4, dur: 0.85, freq: N.A2, wave: 'sawtooth', vol: 0.038 },
  { beat: 6, dur: 0.85, freq: N.B2, wave: 'sawtooth', vol: 0.036 },
  { beat: 8, dur: 0.85, freq: N.E3, wave: 'sawtooth', vol: 0.038 },
  { beat: 10, dur: 0.85, freq: N.D3, wave: 'sawtooth', vol: 0.036 },
  { beat: 12, dur: 0.85, freq: N.C3, wave: 'sawtooth', vol: 0.038 },
  { beat: 14, dur: 0.85, freq: N.E3, wave: 'sawtooth', vol: 0.036 },
];

/** Ante 3 — karanlık, düşük register */
const MELODY_DARK: BgmNote[] = [
  { beat: 0, dur: 0.35, freq: N.A3, wave: 'sawtooth', vol: 0.022 },
  { beat: 1, dur: 0.25, freq: N.C4, wave: 'sawtooth', vol: 0.02 },
  { beat: 2, dur: 0.5, freq: N.E4, wave: 'sawtooth', vol: 0.024 },
  { beat: 3.5, dur: 0.25, freq: N.D4, wave: 'square', vol: 0.02 },
  { beat: 4, dur: 0.5, freq: N.C4, wave: 'sawtooth', vol: 0.022 },
  { beat: 6, dur: 0.35, freq: N.A3, wave: 'sawtooth', vol: 0.02 },
  { beat: 7, dur: 0.35, freq: N.B3, wave: 'sawtooth', vol: 0.022 },
  { beat: 8, dur: 0.6, freq: N.E4, wave: 'sawtooth', vol: 0.024 },
  { beat: 10, dur: 0.25, freq: N.D4, wave: 'square', vol: 0.02 },
  { beat: 11, dur: 0.5, freq: N.C4, wave: 'sawtooth', vol: 0.022 },
  { beat: 13, dur: 0.35, freq: N.A3, wave: 'sawtooth', vol: 0.02 },
  { beat: 14, dur: 0.6, freq: N.E4, wave: 'sawtooth', vol: 0.024 },
];

const BASS_DARK: BgmNote[] = [
  { beat: 0, dur: 1.6, freq: N.A2, wave: 'square', vol: 0.048 },
  { beat: 2, dur: 1.6, freq: N.E3, wave: 'square', vol: 0.045 },
  { beat: 4, dur: 1.6, freq: N.A1, wave: 'square', vol: 0.05 },
  { beat: 6, dur: 1.6, freq: N.D3, wave: 'square', vol: 0.045 },
  { beat: 8, dur: 1.6, freq: N.A2, wave: 'square', vol: 0.048 },
  { beat: 10, dur: 1.6, freq: N.C3, wave: 'square', vol: 0.045 },
  { beat: 12, dur: 1.6, freq: N.E3, wave: 'square', vol: 0.048 },
  { beat: 14, dur: 1.6, freq: N.A1, wave: 'square', vol: 0.05 },
];

const DARK_PAD: BgmNote[] = [
  { beat: 0, dur: 7.5, freq: N.A2, wave: 'sawtooth', vol: 0.012 },
  { beat: 8, dur: 7.5, freq: N.E3, wave: 'sawtooth', vol: 0.011 },
];

const BOSS_STAB: BgmNote[] = [
  { beat: 0, dur: 0.15, freq: N.A1, wave: 'square', vol: 0.035 },
  { beat: 4, dur: 0.15, freq: N.A1, wave: 'square', vol: 0.035 },
  { beat: 8, dur: 0.15, freq: N.A1, wave: 'square', vol: 0.035 },
  { beat: 12, dur: 0.15, freq: N.A1, wave: 'square', vol: 0.035 },
];

export const LOOP_BEATS_COUNT = LOOP_BEATS;

export interface BgmTrack {
  notes: BgmNote[];
  bpm: number;
  filterCutoff: number;
  masterVol: number;
}

export function buildMenuTrack(): BgmTrack {
  return {
    notes: [
      ...MELODY_BRIGHT,
      ...BASS_BRIGHT,
      ...buildArp(LOOP_BEATS, [N.A3, N.C4, N.E4, N.A4, N.G4, N.E4, N.C4, N.A3], 0.125, 0.012),
      ...buildDrums(0.6, false),
    ],
    bpm: 152,
    filterCutoff: 9000,
    masterVol: 0.82,
  };
}

export function buildRunTrack(tier: 0 | 1 | 2, isBoss: boolean): BgmTrack {
  const melodies = [MELODY_BRIGHT, MELODY_MID, MELODY_DARK];
  const basses = [BASS_BRIGHT, BASS_MID, BASS_DARK];
  const bpms = [156, 148, 136];
  const cutoffs = [8200, 5200, 2400];
  const arpSets = [
    [N.A3, N.C4, N.E4, N.A4, N.G4, N.E4, N.C4, N.A3],
    [N.E3, N.G3, N.B3, N.E4, N.D4, N.B3, N.G3, N.E3],
    [N.A2, N.C3, N.E3, N.A3, N.G3, N.E3, N.C3, N.A2],
  ];
  const drumIntensity = [0.85, 1, 1.15][tier];
  const darkDrums = tier >= 1;

  const notes: BgmNote[] = [
    ...melodies[tier],
    ...basses[tier],
    ...buildArp(LOOP_BEATS, arpSets[tier], tier === 2 ? 0.25 : 0.125, tier === 2 ? 0.01 : 0.014),
    ...buildDrums(drumIntensity, darkDrums),
  ];

  if (tier >= 2) {
    notes.push(...DARK_PAD);
  }
  if (isBoss) {
    notes.push(...BOSS_STAB);
  }

  return {
    notes,
    bpm: bpms[tier] + (isBoss ? 4 : 0),
    filterCutoff: cutoffs[tier] - (isBoss ? 400 : 0),
    masterVol: 0.8 - tier * 0.04,
  };
}

export function tierFromDarkness(darkness: number): 0 | 1 | 2 {
  if (darkness < 0.34) return 0;
  if (darkness < 0.67) return 1;
  return 2;
}
