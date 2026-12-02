'use strict';

/**
 * Construye toda la interfaz (cabecera, mesa y consola) desde JavaScript.
 */
const Layout = (() => {
  const T = CONFIG.texts;

  function header() {
    return el('header', { class: 'brand' }, `
      <div class="orn">♠ ♥ ♦ ♣</div>
      <h1>${T.title}</h1>
      <p>${T.subtitle}</p>`);
  }

  function feltPrint() {
    const { x, y } = CONFIG.spotCenter;
    const arc = (r, sweep) => `M${x - r},${y} A${r},${r} 0 0 ${sweep} ${x + r},${y}`;
    const ornament = (r, a0, a1) => {
      const p = a => [x + r * Math.cos(a * Math.PI / 180), y + r * Math.sin(a * Math.PI / 180)].map(n => n.toFixed(1));
      const [x0, y0] = p(a0), [x1, y1] = p(a1);
      return `M${x0},${y0} A${r},${r} 0 0 1 ${x1},${y1}`;
    };
    return `
      <svg class="print" viewBox="0 0 ${CONFIG.stage.width} ${CONFIG.stage.height}" aria-hidden="true">
        <defs>
          <path id="arcBig" d="${arc(232, 0)}"/>
          <path id="arcSmall" d="${arc(196, 0)}"/>
        </defs>
        <path class="line" d="${ornament(255, 35, 145)}"/>
        <text class="big"><textPath href="#arcBig" startOffset="50%" text-anchor="middle">${T.printBig}</textPath></text>
        <text class="small"><textPath href="#arcSmall" startOffset="50%" text-anchor="middle">${T.printSmall}</textPath></text>
      </svg>`;
  }

  function shoe() {
    return `<div class="shoe"><div class="body"></div><div class="deck"></div><div class="glass"></div><div class="top"></div><span id="shoeMouth"></span></div>`;
  }

  function table() {
    const wrap = el('div', { id: 'wrap' });
    const stage = el('div', { id: 'stage' }, `
      <div class="rail"><div class="stitch"></div></div>
      <div class="felt"></div>
      ${feltPrint()}
      <div class="tray" id="tray"></div>
      <div class="discard" id="discard"></div>
      <div class="placard">${T.placard}</div>
      ${shoe()}
      <div class="hand dealer" id="dealerHand"><span class="hval"></span><span class="hres"></span></div>
      <div class="toast" id="toast"></div>`);
    wrap.appendChild(stage);
    return wrap;
  }

  function stat(id, label, extra = '') {
    return `<div class="stat"><small>${label}</small><b id="${id}">–</b>${extra}</div>`;
  }

  function button(id, label, key, cls = 'lux') {
    return `<button class="${cls}" id="${id}">${label}${key ? `<kbd>${key}</kbd>` : ''}</button>`;
  }

  function consolePanel() {
    return el('section', { class: 'console' }, `
      <div class="hud">
        ${stat('bal', 'Saldo')}
        ${stat('inplay', 'En la mesa')}
        ${stat('net', 'Resultado de la sesión')}
        ${stat('wr', 'Manos ganadas', '<em id="wrsub">Aún no has jugado</em>')}
      </div>
      <div class="ctrl" id="betting">
        <div class="rack" id="rack"></div>
        <div class="btns">
          ${button('bClear', 'Retirar')}
          ${button('bRebet', 'Repetir')}
          ${button('bDeal', 'Repartir', '', 'lux gold')}
        </div>
        <p class="hint">1. Elige ficha · 2. Toca los círculos de la mesa (puedes apostar en varios, sin límite) · 3. Repartir. Si te quedas sin saldo, las fichas se reponen solas.</p>
      </div>
      <div class="ctrl" id="playing" hidden>
        <div class="btns">
          ${button('bHit', 'Pedir', 'H')}
          ${button('bStand', 'Plantarse', 'S')}
          ${button('bDouble', 'Doblar', 'D')}
          ${button('bSplit', 'Dividir', 'P')}
        </div>
      </div>
      <div class="ctrl" id="waiting" hidden><span id="waitTxt">El crupier reparte…</span></div>`);
  }

  function build(root) {
    root.append(header(), table(), consolePanel(), el('div', { id: 'fly' }));
  }

  return { build };
})();

Layout.build(document.getElementById('app'));
