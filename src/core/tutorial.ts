const STORAGE_KEY = 'balatro_tutorial_seen';

export function isTutorialSeen(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen(): void {
  try {
    localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // ignore
  }
}

export const TUTORIAL_STEPS = [
  {
    title: 'Kart Seç',
    body: '1–5 kart seçerek elini oluştur.',
  },
  {
    title: 'Skor Kazan',
    body: 'Oyna ile skor kazan; hedef skora ulaşınca blind geçilir.',
  },
  {
    title: 'Kötü Kartları At',
    body: 'At ile istemediğin kartları değiştir (sınırlı atış hakkın var).',
  },
] as const;
