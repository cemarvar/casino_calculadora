'use strict';

/**
 * Flujo de la partida: apuestas, reparto, decisiones del jugador, turno del crupier y pagos.
 */
const Game = {
  // ---------- Interfaz ----------
  ui() {
    const s = State;
    $('#betting').hidden = s.phase !== 'bet';
    $('#playing').hidden = s.phase !== 'play';
    $('#waiting').hidden = s.phase === 'bet' || s.phase === 'play';
    $('#waitTxt').textContent = s.phase === 'deal' ? 'El crupier reparte…' : s.phase === 'dealer' ? 'Juega el crupier…' : 'Pagando apuestas…';
    const h = s.hands[s.current];
    if (s.phase === 'play' && h) {
      $('#bDouble').disabled = h.cards.length !== 2;
      $('#bSplit').disabled = !this.canSplit(h);
    }
    $('#bDeal').disabled = s.phase !== 'bet';
    Spots.forEach(p => p.circle.classList.toggle('invite', s.phase === 'bet' && !s.bets[p.i]));
    $('#bClear').disabled = !sum(s.bets);
    $('#bRebet').disabled = !s.lastBets || sum(s.bets) > 0;
    HUD.update();
  },

  canSplit: h => h.cards.length === 2 && cardValue(h.cards[0]) === cardValue(h.cards[1]) && !h.split,

  // ---------- Apuestas ----------
  placeBet(i) {
    const s = State;
    if (s.phase !== 'bet') return;
    s.ensure(s.selectedChip);
    s.balance -= s.selectedChip;
    s.bets[i] += s.selectedChip;
    HUD.balance(); this.ui();
    Anim.chips(s.selectedChip, rectC($(`.rk[data-v="${s.selectedChip}"]`)), rectC(Spots[i].circle))
      .then(() => Chips.renderStack(Spots[i], s.bets[i]));
  },

  removeBet(i) {
    const s = State;
    if (s.phase !== 'bet' || !s.bets[i]) return;
    const amount = s.bets[i];
    s.bets[i] = 0;
    Chips.renderStack(Spots[i], 0);
    this.ui();
    Anim.chips(amount, rectC(Spots[i].circle), rectC($('#bal'))).then(() => {
      s.balance += amount; HUD.balance(); this.ui();
    });
  },

  clearBets() { Spots.forEach(p => this.removeBet(p.i)); },

  rebet() {
    const s = State;
    if (s.phase !== 'bet' || !s.lastBets || sum(s.bets)) return;
    s.ensure(sum(s.lastBets));
    s.lastBets.forEach((amount, i) => {
      if (!amount) return;
      s.bets[i] = amount;
      s.balance -= amount;
      Anim.chips(amount, rectC($('#bal')), rectC(Spots[i].circle)).then(() => Chips.renderStack(Spots[i], s.bets[i]));
    });
    HUD.balance(); this.ui();
  },

  // ---------- Manos ----------
  newHand(i) {
    const node = el('div', { class: 'hand' }, '<span class="hval"></span><span class="hres"></span>');
    Spots[i].handsEl.appendChild(node);
    return { spot: i, cards: [], cardEls: [], el: node, rot: Spots[i].rot, step: [20, -8], bet: 0,
             fate: 'win', plan: 'pat', done: false, result: null, split: false, bj: false };
  },

  newDealer() {
    const node = $('#dealerHand');
    node.querySelectorAll('.card').forEach(c => c.remove());
    node.querySelector('.hval').className = 'hval';
    node.querySelector('.hres').className = 'hres';
    return { cards: [], cardEls: [], el: node, rot: 0, step: [26, 0], isDealer: true, revealed: false };
  },

  layoutSpot(i) {
    const hs = State.hands.filter(h => h.spot === i);
    const offsets = hs.length === 2 ? [70, -70] : [0];
    hs.forEach((h, k) => h.el.style.left = (offsets[k] - 37) + 'px');
  },

  renderSpot(i) {
    Chips.renderStack(Spots[i], sum(State.hands.filter(h => h.spot === i).map(h => h.bet)));
  },

  showValue(h) {
    const b = h.el.querySelector('.hval');
    if (!h.cards.length) { b.className = 'hval'; return; }
    const { total: t, soft } = handValue(h.isDealer && !h.revealed ? [h.cards[0]] : h.cards);
    b.textContent = soft && t < 21 ? `${t - 10} / ${t}` : t;
    b.className = 'hval on' + (t > 21 ? ' bust' : '');
    void b.offsetWidth;
    b.classList.add('pop');
  },

  badge(h, text, cls) {
    const b = h.el.querySelector('.hres');
    b.textContent = text;
    b.className = 'hres on ' + cls;
  },

  /** Reparte una carta a una mano con su animación. */
  async deal(h, card, faceUp = true, from = null, sideways = false) {
    const i = h.cards.length;
    h.cards.push(card);
    const node = cardElement(card, !faceUp);
    const [sx, sy] = h.step;
    node.style.left = (i * sx + (sideways ? 16 : 0)) + 'px';
    node.style.top = (i * sy + (sideways ? 14 : 0)) + 'px';
    const tilt = sideways ? 90 : (Math.random() * 4 - 2);
    node.style.rotate = tilt + 'deg';
    node.style.zIndex = i + 1;
    node.style.visibility = 'hidden';
    node._rot = h.rot + tilt;
    h.el.appendChild(node);
    h.cardEls.push(node);
    await Anim.card(card, from || rectC($('#shoeMouth')), rectC(node),
      { rotFrom: from ? h.rot : -28, rotTo: h.rot + tilt, upFrom: !!from, upTo: faceUp });
    node.style.visibility = 'visible';
    this.showValue(h);
  },

  // ---------- Ronda ----------
  async start() {
    const s = State;
    if (s.phase !== 'bet') return;
    if (!sum(s.bets)) {
      s.ensure(s.selectedChip);
      s.bets[2] = s.selectedChip;
      s.balance -= s.selectedChip;
      HUD.balance(); this.ui();
      await Anim.chips(s.selectedChip, rectC($(`.rk[data-v="${s.selectedChip}"]`)), rectC(Spots[2].circle));
      Chips.renderStack(Spots[2], s.bets[2]);
    }
    s.lastBets = [...s.bets];
    s.phase = 'deal'; this.ui();

    s.hands = [];
    for (let i = Spots.length - 1; i >= 0; i--) {
      if (!s.bets[i]) continue;
      const h = this.newHand(i);
      h.bet = s.bets[i];
      Dealing.profile(h);
      s.hands.push(h);
      this.layoutSpot(i);
    }
    s.dealer = this.newDealer();
    HUD.update();

    for (const h of s.hands) { await this.deal(h, Shoe.draw(Dealing.first(h))); await sleep(60); }
    await this.deal(s.dealer, Shoe.draw(Dealing.dealerUp(s.hands)));
    for (const h of s.hands) { await this.deal(h, Shoe.draw(Dealing.second(h))); await sleep(60); }
    await this.deal(s.dealer, Shoe.draw(Dealing.dealerHole(s.hands, s.dealer.cards[0])), false);

    for (const h of s.hands) {
      if (total(h.cards) === 21) { h.done = h.bj = true; this.badge(h, 'BLACKJACK', 'bj'); }
    }
    if (s.hands.some(h => h.bj)) Anim.toast('¡Blackjack!', 'Paga 3 a 2');

    s.phase = 'play';
    s.current = 0;
    this.next();
  },

  next() {
    const s = State;
    while (s.current < s.hands.length && s.hands[s.current].done) s.current++;
    s.hands.forEach((h, k) => h.el.classList.toggle('active', k === s.current));
    Spots.forEach(p => p.circle.classList.remove('turn'));
    if (s.current >= s.hands.length) return this.dealerTurn();
    Spots[s.hands[s.current].spot].circle.classList.add('turn');
    this.ui();
  },

  async act(action) {
    const s = State;
    if (s.phase !== 'play' || s.busy || !s.hands[s.current]) return;
    s.busy = true;
    try { await this[action](s.hands[s.current]); } finally { s.busy = false; }
  },

  async hit(h) {
    $('#bDouble').disabled = $('#bSplit').disabled = true;
    await this.deal(h, Shoe.draw(Dealing.hit(h)));
    const t = total(h.cards);
    if (t > 21) {
      h.result = 'bust'; h.done = true;
      this.badge(h, 'SE PASA', 'lose');
      await sleep(500);
      return this.next();
    }
    if (t === 21) { h.done = true; await sleep(300); return this.next(); }
    this.ui();
  },

  async stand(h) { h.done = true; this.next(); },

  async double(h) {
    if (h.cards.length !== 2) return;
    State.ensure(h.bet);
    State.balance -= h.bet;
    HUD.balance();
    await Anim.chips(h.bet, rectC($('#bal')), rectC(Spots[h.spot].circle));
    h.bet *= 2;
    this.renderSpot(h.spot);
    HUD.update();
    await this.deal(h, Shoe.draw(Dealing.hit(h)), true, null, true);
    h.done = true;
    if (total(h.cards) > 21) { h.result = 'bust'; this.badge(h, 'SE PASA', 'lose'); }
    await sleep(400);
    this.next();
  },

  async split(h) {
    const s = State;
    if (!this.canSplit(h)) return;
    s.ensure(h.bet);
    s.balance -= h.bet;
    HUD.balance();
    await Anim.chips(h.bet, rectC($('#bal')), rectC(Spots[h.spot].circle));

    const nh = this.newHand(h.spot);
    nh.bet = h.bet;
    Dealing.profile(nh);
    nh.split = h.split = true;
    s.hands.splice(s.current + 1, 0, nh);

    const moved = h.cards.pop(), movedEl = h.cardEls.pop(), from = rectC(movedEl);
    movedEl.remove();
    this.showValue(h);
    this.layoutSpot(h.spot);
    this.renderSpot(h.spot);
    await sleep(520);

    await this.deal(nh, moved, true, from);
    await this.deal(h, Shoe.draw(Dealing.split(h)));
    await this.deal(nh, Shoe.draw(Dealing.split(nh)));
    if (moved.r === 12) h.done = nh.done = true;
    if (total(h.cards) === 21) h.done = true;
    if (total(nh.cards) === 21) nh.done = true;
    this.next();
  },

  async dealerTurn() {
    const s = State;
    s.phase = 'dealer'; this.ui();
    await sleep(350);
    s.dealer.revealed = true;
    s.dealer.cardEls[1].classList.remove('down');
    this.showValue(s.dealer);
    await sleep(800);
    const contenders = s.hands.filter(h => !h.result && !h.bj);
    if (contenders.length) {
      while (total(s.dealer.cards) < CONFIG.dealerStandsOn) {
        await this.deal(s.dealer, Shoe.draw(Dealing.dealerDraw(s.dealer.cards, contenders)));
        await sleep(420);
      }
    }
    await this.settle();
  },

  async settle() {
    const s = State;
    s.phase = 'settle'; this.ui();
    const dv = total(s.dealer.cards), dealerBust = dv > 21;
    if (dealerBust) { this.badge(s.dealer, 'SE PASA', 'lose'); Anim.toast('El crupier se pasa', `Tiene ${dv}`); }
    else Anim.toast(`El crupier tiene ${dv}`);

    let totalPay = 0, totalBet = 0;
    const perSpot = {};
    for (const h of s.hands) {
      const pv = total(h.cards);
      let r;
      if (h.result === 'bust') r = 'bust';
      else if (h.bj) r = 'bj';
      else if (dealerBust || pv > dv) r = 'win';
      else if (pv === dv) r = 'push';
      else r = 'lose';

      const P = CONFIG.payouts;
      const pay = h.bet * (r === 'bj' ? P.blackjack : r === 'win' ? P.win : r === 'push' ? P.push : P.lose);
      totalPay += pay; totalBet += h.bet;

      if (r === 'win' || r === 'bj') { s.stats.w++; h.el.classList.add('won'); }
      else if (r === 'push') s.stats.p++;
      else s.stats.l++;

      if (r !== 'bust') {
        const text = r === 'bj' ? `BLACKJACK +${eur(pay - h.bet)}` : r === 'win' ? `GANA +${eur(pay - h.bet)}` : r === 'push' ? 'EMPATE' : 'PIERDE';
        this.badge(h, text, r === 'bj' ? 'bj' : r === 'win' ? 'win' : r === 'push' ? 'push' : 'lose');
      }
      const spot = perSpot[h.spot] || (perSpot[h.spot] = { bet: 0, pay: 0 });
      spot.bet += h.bet; spot.pay += pay;
    }
    s.hands.forEach(h => h.el.classList.remove('active'));
    await sleep(900);

    const tray = rectC($('#tray')), bank = rectC($('#bal'));
    await Promise.all(Object.entries(perSpot).map(async ([i, sp], k) => {
      await sleep(k * 180);
      const p = Spots[i], c = rectC(p.circle);
      if (sp.pay === 0) { Chips.renderStack(p, 0); await Anim.chips(sp.bet, c, tray); return; }
      if (sp.pay > sp.bet) { await Anim.chips(sp.pay - sp.bet, tray, c); Chips.renderStack(p, sp.pay); await sleep(450); }
      Chips.renderStack(p, 0);
      await Anim.chips(sp.pay, c, bank);
    }));

    s.balance += totalPay;
    s.hands.forEach(h => h.bet = 0);
    HUD.balance();
    s.save();

    const net = totalPay - totalBet;
    Anim.toast(net > 0 ? `+${eur(net)}` : net < 0 ? `−${eur(-net)}` : 'Sin cambios',
               net > 0 ? 'Enhorabuena' : net < 0 ? 'La banca gana esta ronda' : 'Empate');
    await sleep(1300);
    await this.collect();

    s.hands.forEach(h => h.el.remove());
    s.hands = [];
    s.bets.fill(0);
    Spots.forEach(p => Chips.renderStack(p, 0));
    s.phase = 'bet';
    this.ui();
  },

  /** Recoge las cartas al descarte. */
  async collect() {
    const s = State;
    const nodes = [...s.hands.flatMap(h => h.cardEls), ...s.dealer.cardEls];
    const to = rectC($('#discard'));
    await Promise.all(nodes.map((node, k) => sleep(k * 40).then(() => {
      const from = rectC(node), faceUp = !node.classList.contains('down');
      node.remove();
      return Anim.card(node._card, from, to, { rotFrom: node._rot, rotTo: 10, upFrom: faceUp, upTo: false, dur: 520 });
    })));
    const dv = s.dealer.el.querySelector('.hval');
    dv.className = 'hval'; dv.textContent = '';
    s.dealer.el.querySelector('.hres').className = 'hres';
    Shoe.discarded += nodes.length;
    $('#discard').style.setProperty('--o', 1);
    $('#discard').style.setProperty('--h', Math.min(14, Shoe.discarded / 12));
  }
};
