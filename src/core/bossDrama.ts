import type { BlindDefinition } from './blinds';
import type { JokerDefinition } from './jokers';

export interface BossDramaHints {
  threats: string[];
  opportunities: string[];
}

const JOKER_BOSS_THREATS: Record<string, Partial<Record<string, string>>> = {
  glass: {
    cift_ustasi: 'Çift Ustası: Cam Boss çift çarpanını yarıya indirir',
    cift_carpan: 'Çift Çarpan: Cam Boss xMult öncesi çarpanı düşürür',
  },
  flush: {
    flos_avcisi: 'Floş Avcısı: Floş Boss çarpanı zayıflatır',
    carpan_avcisi: 'Çarpan Avcısı: Floş skorları düşük kalabilir',
  },
  gold: {
    maca_gucu: 'Maça Gücü: Altın Boss siyah kart chip vermez',
    siyah_kart: 'Siyah Kart: Altın Boss ile çelişir',
  },
  ace: {
    as_gucu: 'As Gücü: As Boss As içeren elleri engeller',
  },
  steel: {
    uclu_gururu: 'Üçlü Gururu: En fazla 3 kart seçebilirsin',
    kent_ustasi: 'Kent Ustası: 5 kartlı kent zor',
  },
  speed: {
    ekstra_atis: 'Ekstra Atış: Hız Boss atış vermez',
    ekstra_el: 'Ekstra El: Yine de sadece 3 el',
  },
};

const JOKER_BOSS_OPPORTUNITIES: Record<string, Partial<Record<string, string>>> = {
  glass: {
    uclu_gururu: 'Üçlü Gururu: Cam Boss çifti hedeflemez',
    flos_avcisi: 'Floş Avcısı: Cam Boss floşa dokunmaz',
  },
  flush: {
    cift_ustasi: 'Çift Ustası: Floş yerine çift oyna',
    kent_ustasi: 'Kent Ustası: Kent build güvenli',
  },
  gold: {
    kupa_sevgisi: 'Kupa Sevgisi: Kırmızı kartlar chip verir',
    kirmizi_kart: 'Kırmızı Kart: Altın Boss ile uyumlu',
  },
  ace: {
    bos_ceb: 'Boş Cep: As olmadan Yüksek Kart oyna',
    madenci: 'Madenci: As şart değil, sabit chip',
  },
  steel: {
    cift_ustasi: 'Çift Ustası: 2 kartla güçlü çift',
    ilk_el: 'İlk El: Az kartla yüksek çarpan',
  },
  speed: {
    son_vurus: 'Son Vuruş: Son elde x2 patlama',
    ilk_el: 'İlk El: İlk elde agresif açılış',
  },
};

export function getBossDramaHints(
  blind: BlindDefinition,
  ownedJokers: readonly JokerDefinition[],
): BossDramaHints {
  const bossType = blind.bossEffect?.type;
  if (!bossType) {
    return { threats: [], opportunities: [] };
  }

  const threats: string[] = [];
  const opportunities: string[] = [];
  const threatMap = JOKER_BOSS_THREATS[bossType] ?? {};
  const oppMap = JOKER_BOSS_OPPORTUNITIES[bossType] ?? {};

  for (const joker of ownedJokers) {
    const threat = threatMap[joker.id];
    if (threat) threats.push(threat);
    const opp = oppMap[joker.id];
    if (opp) opportunities.push(opp);
  }

  if (threats.length === 0 && opportunities.length === 0) {
    opportunities.push('Jokerlerin bu boss ile nötr — el seviyesi ve consumable kullan');
  }

  return {
    threats: threats.slice(0, 2),
    opportunities: opportunities.slice(0, 2),
  };
}
