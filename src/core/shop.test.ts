import { describe, expect, it } from 'vitest';
import { Shop } from './shop';
import { JokerManager } from './jokers';
import { RunRng } from './rng';

const flags = { handSizeUpgraded: false, jokerSlotUpgraded: false };

describe('shop joker purchases', () => {
  it('generates three joker offers', () => {
    const jm = new JokerManager();
    const shop = Shop.generate(jm, flags, new RunRng('test', 1), 'normal');
    const jokers = shop.offers.filter((o) => o.kind === 'joker' && !o.isCurse);
    expect(jokers).toHaveLength(3);
    const curse = shop.offers.filter((o) => o.kind === 'joker' && o.isCurse);
    expect(curse.length).toBeLessThanOrEqual(1);
    const ids = jokers.map((o) => o.joker.id);
    expect(new Set(ids).size).toBe(3);
  });

  it('allows buying multiple jokers in one visit', () => {
    const jm = new JokerManager();
    const shop = Shop.generate(jm, flags, new RunRng('test', 12345), 'normal');
    let money = 100;
    const indices = shop.offers
      .map((o, i) => (o.kind === 'joker' && !o.isCurse ? i : -1))
      .filter((i) => i >= 0);

    for (const idx of indices) {
      expect(shop.canBuyJoker(idx, money, jm, 'normal')).toBe(true);
      const result = shop.buyJoker(idx, money, jm, 'normal');
      expect(result.success).toBe(true);
      money = result.money;
    }

    expect(jm.count).toBe(3);
  });

  it('blocks rebuying the same joker type', () => {
    const jm = new JokerManager();
    const shop = Shop.generate(jm, flags, new RunRng('test', 99), 'normal');
    const idx = shop.offers.findIndex((o) => o.kind === 'joker');
    const offer = shop.offers[idx] as Extract<(typeof shop.offers)[number], { kind: 'joker' }>;

    shop.buyJoker(idx, 100, jm, 'normal');
    offer.sold = false;
    expect(shop.canBuyJoker(idx, 100, jm, 'normal')).toBe(false);
  });
});
