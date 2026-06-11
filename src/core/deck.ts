export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export type CardEnhancementKind = 'stone';

export interface CardEnhancement {
  bonusChips?: number;
  kind?: CardEnhancementKind;
}

export const STONE_CHIP_VALUE = 50;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  enhancement?: CardEnhancement;
}

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${rank}-${suit}`, suit, rank });
    }
  }
  return deck;
}

export function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export class Deck {
  /** Run-persistent deck; consumables modify this pool across blinds. */
  private runDeck: Card[];
  private drawPile: Card[];

  constructor(cards?: Card[]) {
    this.runDeck = cards ?? createDeck();
    this.drawPile = shuffle([...this.runDeck]);
  }

  get remaining(): number {
    return this.drawPile.length;
  }

  get size(): number {
    return this.runDeck.length;
  }

  draw(count = 1): Card[] {
    const drawn = this.drawPile.splice(0, count);
    return drawn;
  }

  reset(): void {
    this.drawPile = shuffle([...this.runDeck]);
  }

  findInRunDeck(cardId: string): Card | undefined {
    return this.runDeck.find((c) => c.id === cardId);
  }

  /** Remove a card from the run deck and draw pile permanently. */
  removeCardPermanently(cardId: string): boolean {
    const before = this.runDeck.length;
    this.runDeck = this.runDeck.filter((c) => c.id !== cardId);
    this.drawPile = this.drawPile.filter((c) => c.id !== cardId);
    return this.runDeck.length < before;
  }

  /** Update a card in the run deck and draw pile (same id, new suit/rank). */
  updateCard(cardId: string, updates: Partial<Pick<Card, 'suit' | 'rank'>>): Card | null {
    const runCard = this.runDeck.find((c) => c.id === cardId);
    if (!runCard) return null;

    if (updates.suit !== undefined) runCard.suit = updates.suit;
    if (updates.rank !== undefined) runCard.rank = updates.rank;

    const pileCard = this.drawPile.find((c) => c.id === cardId);
    if (pileCard) {
      if (updates.suit !== undefined) pileCard.suit = updates.suit;
      if (updates.rank !== undefined) pileCard.rank = updates.rank;
    }

    return { ...runCard };
  }

  /** Set or merge enhancement on a card in run deck and draw pile. */
  setCardEnhancement(cardId: string, enhancement: CardEnhancement): Card | null {
    const runCard = this.runDeck.find((c) => c.id === cardId);
    if (!runCard) return null;

    runCard.enhancement = { ...runCard.enhancement, ...enhancement };

    const pileCard = this.drawPile.find((c) => c.id === cardId);
    if (pileCard) {
      pileCard.enhancement = { ...pileCard.enhancement, ...enhancement };
    }

    return { ...runCard, enhancement: { ...runCard.enhancement } };
  }

  /** Add an unplayable stone card to the run deck. */
  addStoneCard(): Card {
    let id = 'stone-1';
    let suffix = 2;
    while (this.runDeck.some((c) => c.id === id)) {
      id = `stone-${suffix}`;
      suffix += 1;
    }
    const card: Card = {
      id,
      suit: 'spades',
      rank: 2,
      enhancement: { kind: 'stone' },
    };
    this.runDeck.push(card);
    this.drawPile.push(card);
    return { ...card, enhancement: { kind: 'stone' } };
  }

  /** Add a card permanently to the run deck (unique id if duplicate suit/rank). */
  addCardToRunDeck(suit: Suit, rank: Rank): Card {
    const baseId = `${rank}-${suit}`;
    let id = baseId;
    let suffix = 2;
    while (this.runDeck.some((c) => c.id === id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }

    const card: Card = { id, suit, rank };
    this.runDeck.push(card);
    this.drawPile.push(card);
    return { ...card };
  }

  getRunDeck(): readonly Card[] {
    return this.runDeck;
  }

  exportSnapshot(): { runDeck: Card[]; drawPileIds: string[] } {
    return {
      runDeck: this.runDeck.map((c) => ({ ...c, enhancement: c.enhancement ? { ...c.enhancement } : undefined })),
      drawPileIds: this.drawPile.map((c) => c.id),
    };
  }

  restoreDrawPile(drawPileIds: string[]): void {
    const byId = new Map(this.runDeck.map((c) => [c.id, c]));
    this.drawPile = drawPileIds
      .map((id) => byId.get(id))
      .filter((c): c is Card => !!c)
      .map((c) => ({ ...c, enhancement: c.enhancement ? { ...c.enhancement } : undefined }));
  }

  static fromSnapshot(snapshot: { runDeck: Card[]; drawPileIds: string[] }): Deck {
    const deck = new Deck(snapshot.runDeck.map((c) => ({ ...c })));
    deck.restoreDrawPile(snapshot.drawPileIds);
    return deck;
  }
}

export const RANK_LABELS: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
};

export function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function isBlackSuit(suit: Suit): boolean {
  return suit === 'clubs' || suit === 'spades';
}

export function isStoneCard(card: Card): boolean {
  return card.enhancement?.kind === 'stone';
}
