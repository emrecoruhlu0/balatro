import type { BlindDefinition } from './blinds';
import { CONSUMABLE_CATALOG } from './consumables';
import { getHandTypeName, HAND_TYPES } from './handLevels';
import { JOKER_CATALOG, type JokerDefinition } from './jokers';
import type { GameState } from './gameState';
import type { RunRng } from './rng';

export type TagType = 'money' | 'free_joker' | 'free_consumable' | 'hand_level';

export interface TagDefinition {
  id: TagType;
  name: string;
  shortLabel: string;
  description: string;
}

const TAG_CATALOG: TagDefinition[] = [
  {
    id: 'money',
    name: 'Ek Para',
    shortLabel: 'Ek Para ($5)',
    description: 'Anında +$5 kazan',
  },
  {
    id: 'free_joker',
    name: 'Ücretsiz Joker',
    shortLabel: 'Ücretsiz Joker',
    description: 'Rastgele sıradan joker',
  },
  {
    id: 'free_consumable',
    name: 'Ücretsiz Tarot',
    shortLabel: 'Ücretsiz Tarot',
    description: 'Rastgele consumable kart',
  },
  {
    id: 'hand_level',
    name: 'El Seviyesi',
    shortLabel: 'El Seviyesi +1',
    description: 'Rastgele el tipi +1 seviye',
  },
];

const COMMON_JOKER_MAX_PRICE = 5;

export function getTagDefinition(id: TagType): TagDefinition {
  const tag = TAG_CATALOG.find((t) => t.id === id);
  if (!tag) throw new Error(`Bilinmeyen tag: ${id}`);
  return tag;
}

export function pickRandomTag(rng: RunRng): TagDefinition {
  return rng.pick(TAG_CATALOG);
}

function pickRandomCommonJoker(
  ownedIds: Set<string>,
  rng: RunRng,
): JokerDefinition | undefined {
  const pool = JOKER_CATALOG.filter(
    (j) => j.price <= COMMON_JOKER_MAX_PRICE && !ownedIds.has(j.id),
  );
  if (pool.length === 0) {
    return JOKER_CATALOG.find((j) => !ownedIds.has(j.id));
  }
  return rng.pick(pool);
}

function pickRandomConsumable(ownedIds: Set<string>, rng: RunRng): string | undefined {
  const pool = CONSUMABLE_CATALOG.filter((c) => !ownedIds.has(c.id));
  if (pool.length === 0) return CONSUMABLE_CATALOG[0]?.id;
  return rng.pick(pool).id;
}

function pickRandomHandType(rng: RunRng): (typeof HAND_TYPES)[number] {
  return rng.pick(HAND_TYPES);
}

export function applyRiskyContractReward(state: GameState): string {
  if (state.rng.float() < 0.5) {
    const bonus = 8;
    state.money += bonus;
    state.stats.moneyEarned += bonus;
    return `Riskli sözleşme: +$${bonus}`;
  }
  const handType = pickRandomHandType(state.rng);
  state.upgradeHandLevel(handType);
  state.upgradeHandLevel(handType);
  return `Riskli sözleşme: ${getHandTypeName(handType)} +2 seviye`;
}

/** Blind intro — under the Oyna button when skip is available. */
export function getPlayBlindPreview(blind: BlindDefinition): string {
  return `Hedefe ulaş\nÖdül: $${blind.rewardMoney}\nSonra mağaza açılır`;
}

/** Blind intro — under the Atla button; states trade-off clearly. */
export function getSkipBlindPreview(blind: BlindDefinition, tag: TagDefinition): string {
  return `Hemen: ${tag.description}\nKayıp: $${blind.rewardMoney} blind ödülü\nMağaza turu atlanır`;
}

export function applyTagReward(tag: TagDefinition, state: GameState): string {
  switch (tag.id) {
    case 'money': {
      const bonus = 5;
      state.money += bonus;
      state.stats.moneyEarned += bonus;
      return `Tag: +$${bonus}`;
    }
    case 'free_joker': {
      const ownedIds = new Set(state.jokerManager.owned.map((j) => j.id));
      const joker = pickRandomCommonJoker(ownedIds, state.rng);
      if (!joker) return 'Tag: Joker slotu dolu veya katalog boş';
      if (!state.jokerManager.add(joker)) {
        return 'Tag: Joker eklenemedi (slot dolu)';
      }
      state.syncJokerStats();
      return `Tag: ${joker.name} kazanıldı`;
    }
    case 'free_consumable': {
      const ownedIds = new Set(
        state.consumableInventory.ownedDefinitions().map((c) => c.id),
      );
      const consumableId = pickRandomConsumable(ownedIds, state.rng);
      if (!consumableId) return 'Tag: Consumable eklenemedi';
      const def = CONSUMABLE_CATALOG.find((c) => c.id === consumableId);
      if (!state.addConsumable(consumableId)) {
        return 'Tag: Tarot envanteri dolu';
      }
      return `Tag: ${def?.name ?? 'Tarot'} kazanıldı`;
    }
    case 'hand_level': {
      const handType = pickRandomHandType(state.rng);
      state.upgradeHandLevel(handType);
      return `Tag: ${getHandTypeName(handType)} +1 seviye`;
    }
    default:
      return 'Tag uygulanamadı';
  }
}
