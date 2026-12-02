'use strict';

/**
 * Estado de la partida, saldo, estadísticas y marcador (HUD).
 */
const State = {
  phase: 'bet',            // bet | deal | play | dealer | settle
  balance: CONFIG.startBalance,
  deposited: CONFIG.startBalance,
  shownBalance: CONFIG.startBalance,
  selectedChip: CONFIG.defaultChip,
  bets: Spots.map(() => 0),
  lastBets: null,
  hands: [],
  dealer: null,
  current: 0,
  busy: false,
  stats: { w: 0, l: 0, p: 0 },

  load() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONFIG.storageKey));
      if (saved) {
        this.balance = this.shownBalance = saved.balance;
        this.deposited = saved.deposited;
        Object.assign(this.stats, saved.stats);
      }
    } catch (e) { /* almacenamiento no disponible */ }
  },

  save() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify({ balance: this.balance, deposited: this.deposited, stats: this.stats }));
    } catch (e) { /* almacenamiento no disponible */ }
  },

  onTable() {
    return this.phase === 'bet' ? sum(this.bets) : sum(this.hands.map(h => h.bet));
  },

  /** Fichas ilimitadas: si no llega el saldo, se repone automáticamente. */
  ensure(amount) {
    if (this.balance >= amount) return;
    const add = Math.max(CONFIG.refillAmount, Math.ceil((amount - this.balance) / CONFIG.refillAmount) * CONFIG.refillAmount);
    this.balance += add;
    this.deposited += add;
    Anim.toast('Fichas repuestas', '+' + eur(add) + ' al saldo');
  }
};

const HUD = {
  raf: 0,

  /** Anima el saldo hasta su nuevo valor. */
  balance() {
    const from = State.shownBalance, to = State.balance, t0 = performance.now();
    cancelAnimationFrame(this.raf);
    const step = now => {
      const k = Math.min(1, (now - t0) / 700);
      State.shownBalance = from + (to - from) * (1 - Math.pow(1 - k, 3));
      $('#bal').textContent = eur(k < 1 ? Math.round(State.shownBalance) : to);
      if (k < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
    this.update();
  },

  update() {
    $('#inplay').textContent = eur(State.onTable());
    const net = State.balance + State.onTable() - State.deposited;
    const n = $('#net');
    n.textContent = (net > 0 ? '+' : '') + eur(net);
    n.className = net > 0 ? 'pos' : net < 0 ? 'neg' : '';
    const { w, l, p } = State.stats, played = w + l;
    $('#wr').textContent = played ? Math.round(w / played * 100) + ' %' : '–';
    $('#wrsub').textContent = played || p ? `${w} ganadas · ${l} perdidas · ${p} empates` : 'Aún no has jugado';
  }
};
