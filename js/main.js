'use strict';

/**
 * Arranque: monta la mesa, conecta botones y teclado.
 */
(function init() {
  State.load();
  Anim.watchScale();
  Chips.buildTray();
  Chips.buildRack(State.selectedChip, v => { State.selectedChip = v; });
  buildSpots(i => Game.placeBet(i), i => Game.removeBet(i));
  Shoe.reset();

  $('#bDeal').onclick = () => Game.start();
  $('#bClear').onclick = () => Game.clearBets();
  $('#bRebet').onclick = () => Game.rebet();
  $('#bHit').onclick = () => Game.act('hit');
  $('#bStand').onclick = () => Game.act('stand');
  $('#bDouble').onclick = () => Game.act('double');
  $('#bSplit').onclick = () => Game.act('split');

  const keys = { h: 'hit', s: 'stand', d: 'double', p: 'split' };
  document.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase();
    if (State.phase === 'play' && keys[k]) Game.act(keys[k]);
    else if (State.phase === 'bet' && (k === 'enter' || k === ' ')) { e.preventDefault(); Game.start(); }
  });

  $('#bal').textContent = eur(State.balance);
  Game.ui();
  setTimeout(() => Anim.toast('Hagan sus apuestas', 'Sin límite de apuesta'), 500);
})();
