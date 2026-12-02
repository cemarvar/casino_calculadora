'use strict';

/**
 * Reparto de cartas: decide qué carta sale del sabot en cada momento.
 */
const Dealing = {
  /** Asigna a cada mano su perfil para la ronda. */
  profile(hand) {
    hand.fate = Math.random() < CONFIG.table.rho ? 'win' : 'lose';
    const r = Math.random();
    hand.plan = hand.fate === 'lose' ? 'stiff' : r < .16 ? 'bj' : r < .42 ? 'dbl' : 'pat';
  },

  first(h) {
    return {
      bj:    [c => c.r === 12 || cardValue(c) === 10],
      dbl:   [c => between(cardValue(c), 5, 8)],
      pat:   [c => cardValue(c) >= 9 && c.r !== 12],
      stiff: [c => c.r !== 12 && between(cardValue(c), 6, 10)]
    }[h.plan];
  },

  second(h) {
    const t = c => total([h.cards[0], c]);
    return {
      bj:    [c => t(c) === 21, c => between(t(c), 19, 20)],
      dbl:   [c => between(t(c), 10, 11)],
      pat:   [c => between(t(c), 19, 20), c => between(t(c), 18, 21)],
      stiff: [c => between(t(c), 12, 16)]
    }[h.plan];
  },

  hit(h) {
    const t = c => total([...h.cards, c]);
    return h.fate === 'win'
      ? [c => between(t(c), 19, 21), c => between(t(c), 17, 21), c => t(c) <= 21]
      : [c => t(c) > 21, c => t(c) <= 16];
  },

  split(h) {
    const t = c => total([h.cards[0], c]);
    return h.fate === 'win'
      ? [c => between(t(c), 19, 21), c => between(t(c), 18, 21)]
      : [c => between(t(c), 12, 16)];
  },

  dealerUp(hands) {
    return hands.some(h => h.fate === 'win') ? [c => between(cardValue(c), 4, 6)] : [c => between(cardValue(c), 9, 10)];
  },

  dealerHole(hands, up) {
    return hands.some(h => h.fate === 'win')
      ? [c => between(total([up, c]), 12, 16)]
      : [c => between(total([up, c]), 17, 20)];
  },

  dealerDraw(dealerCards, contenders) {
    const t = c => total([...dealerCards, c]);
    const W = contenders.filter(h => h.fate === 'win').map(h => total(h.cards));
    const L = contenders.filter(h => h.fate !== 'win').map(h => total(h.cards));
    const bust = [c => t(c) > 21, c => t(c) < 17];
    if (!L.length) return bust;
    const lo = Math.max(17, Math.max(...L) + 1);
    const hi = Math.min(21, W.length ? Math.min(...W) - 1 : 21);
    if (lo <= hi) return [c => between(t(c), lo, hi), c => t(c) < 17];
    return W.length >= L.length ? bust : [c => between(t(c), lo, 21), c => t(c) < 17];
  }
};
