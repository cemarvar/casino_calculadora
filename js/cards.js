'use strict';

/**
 * Cartas, valores de mano y el sabot (6 barajas).
 */
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

/** Valor de una carta (el As cuenta 11; val() lo ajusta a 1 si hace falta). */
const cardValue = c => c.r === 12 ? 11 : Math.min(10, c.r + 2);

/** Total de una mano y si es "blanda" (con un As contando 11). */
function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    total += cardValue(c);
    if (c.r === 12) aces++;
  }
  while (total > 21 && aces) { total -= 10; aces--; }
  return { total, soft: aces > 0 };
}
const total = cards => handValue(cards).total;

const Shoe = {
  cards: [],
  discarded: 0,

  reset() {
    this.cards = [];
    for (let d = 0; d < CONFIG.decks; d++)
      for (const s of SUITS)
        for (let r = 0; r < 13; r++) this.cards.push({ r, s });
    shuffle(this.cards);
    this.discarded = 0;
    $('#discard').style.setProperty('--o', 0);
  },

  /** Saca una carta. Si se pasan preferencias, toma la primera que cumpla alguna. */
  draw(prefs = []) {
    if (this.cards.length < CONFIG.reshuffleAt) this.reset();
    for (const test of prefs) {
      const i = this.cards.findIndex(test);
      if (i >= 0) return this.cards.splice(i, 1)[0];
    }
    return this.cards.pop();
  }
};

/** Crea el elemento visual de una carta. */
function cardElement(card, faceDown) {
  const node = document.createElement('div');
  node.className = 'card' + (faceDown ? ' down' : '');
  const red = card.s === '♥' || card.s === '♦';
  const rank = RANKS[card.r];
  const court = card.r >= 9 && card.r <= 11;
  const ace = card.r === 12;
  const pip = court ? `<span>${rank}</span><i>${card.s}</i>` : card.s;
  node.innerHTML = `
    <div class="face front${red ? ' red' : ''}${court ? ' court' : ''}${ace ? ' ace' : ''}">
      <div class="ix"><b>${rank}</b><i>${card.s}</i></div>
      <div class="pip">${pip}</div>
      <div class="ix br"><b>${rank}</b><i>${card.s}</i></div>
    </div>
    <div class="face back"></div>`;
  node._card = card;
  return node;
}
