'use strict';

/**
 * Fichas: descomposición de importes, pilas en las casillas y bandeja del crupier.
 */
const Chips = {
  label: v => v >= 1000 ? (v / 1000) + 'K' : String(v),

  /** Convierte un importe en fichas (de mayor a menor). */
  decompose(amount) {
    const out = [];
    const values = [...CONFIG.chips].sort((a, b) => b - a);
    for (const v of values) while (amount >= v) { out.push(v); amount -= v; }
    return out;
  },

  html(value, k = 0) {
    return `<span class="chip c${value}" data-v="${this.label(value)}" style="--k:${k}"></span>`;
  },

  /** Dibuja la pila de fichas de una casilla. */
  renderStack(spot, amount) {
    spot.stack.innerHTML = this.decompose(amount).slice(0, 10).map((v, k) => this.html(v, k)).join('');
    spot.amt.textContent = amount ? eur(amount) : '';
    spot.circle.classList.toggle('has', amount > 0);
  },

  buildTray() {
    $('#tray').innerHTML = CONFIG.trayChips.map(v => `<div class="tube" style="--c:${CONFIG.chipColors[v]}"></div>`).join('');
  },

  buildRack(selected, onSelect) {
    const rack = $('#rack');
    rack.innerHTML = CONFIG.chips.map(v =>
      `<button class="rk${v === selected ? ' sel' : ''}" data-v="${v}" aria-label="Ficha de ${v} €">${this.html(v)}</button>`
    ).join('');
    rack.onclick = e => {
      const b = e.target.closest('.rk');
      if (!b) return;
      $$('.rk').forEach(x => x.classList.toggle('sel', x === b));
      onSelect(+b.dataset.v);
    };
  }
};

/** Casillas de apuesta colocadas sobre el arco de la mesa. */
const Spots = CONFIG.spotAngles.map((deg, i) => {
  const rad = deg * Math.PI / 180;
  return {
    i,
    x: CONFIG.spotCenter.x + CONFIG.spotRadius * Math.cos(rad),
    y: CONFIG.spotCenter.y + CONFIG.spotRadius * Math.sin(rad),
    rot: (deg - 90) * 0.55
  };
});

function buildSpots(onBet, onRemove) {
  const stage = $('#stage');
  for (const p of Spots) {
    const node = el('div', { class: 'spot', style: `left:${p.x}px;top:${p.y}px;--r:${p.rot}deg` },
      `<div class="hands"></div><button class="circle" aria-label="Casilla ${p.i + 1}"><div class="stack"></div></button><span class="amt"></span>`);
    p.handsEl = node.querySelector('.hands');
    p.circle = node.querySelector('.circle');
    p.stack = node.querySelector('.stack');
    p.amt = node.querySelector('.amt');
    p.circle.onclick = () => onBet(p.i);
    p.circle.oncontextmenu = e => { e.preventDefault(); onRemove(p.i); };
    stage.appendChild(node);
  }
}
