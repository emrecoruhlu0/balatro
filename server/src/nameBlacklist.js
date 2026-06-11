/** Küfür ve uygunsuz 3-harf kombinasyonları — sunucu tarafı zorunlu filtre. */
const EXACT_BLOCK = new Set([
  'SEX',
  'S3X',
  'FCK',
  'FUK',
  'FKU',
  'ASS',
  'A55',
  'CNT',
  'KCK',
  'KKK',
  'NIG',
  'N1G',
  'FGG',
  'FAG',
  'GAY',
  'DMN',
  'STD',
  'XXX',
  'PNS',
  'VGN',
  'CUM',
  'JIZ',
  'TIT',
  'T1T',
  'BOB',
  'DIK',
  'D1K',
  'KKK',
  'NAZ',
  'ISI',
  'TER',
  'PKK',
  'APT',
  'SAL',
  'ORO',
  'PIC',
  'P1C',
]);

const SUBSTRING_BLOCK = ['FUCK', 'SHIT', 'CUNT', 'NIGA', 'NAZI'];

export function normalizeInitials(raw) {
  return String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function isInitialsAllowed(initials) {
  if (!/^[A-Z0-9]{3}$/.test(initials)) {
    return { ok: false, reason: 'İsim tam 3 harf/rakam olmalı (A-Z, 0-9)' };
  }
  if (EXACT_BLOCK.has(initials)) {
    return { ok: false, reason: 'Bu isim kullanılamaz' };
  }
  for (const bad of SUBSTRING_BLOCK) {
    if (initials.includes(bad)) {
      return { ok: false, reason: 'Bu isim kullanılamaz' };
    }
  }
  return { ok: true };
}
