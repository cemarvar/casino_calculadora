// ---------- Datos ----------
const ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RED = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const TAU = 2 * Math.PI;
const ARC = TAU / ORDER.length;
const COLORS = { r: '#b3202a', b: '#15171a', g: '#0b7a43' };
const NAMES = { r: 'rojo', b: 'negro', g: 'verde' };
const colorOf = n => n === 0 ? 'g' : RED.includes(n) ? 'r' : 'b';

// Cada apuesta: [texto, ¿gana con el número x?, multiplicador de cobro, posición en el tapete, color]
const rules = { n0: ['0', x => x === 0, 36, '1 / 1 / 4 / 2', 'g'] };
for (let n = 1; n <= 36; n++) {
  rules['n' + n] = [String(n), x => x === n, 36, `${3 - (n - 1) % 3} / ${1 + Math.ceil(n / 3)}`, colorOf(n)];
}
Object.assign(rules, {
  c3:    ['2 a 1',     x => x > 0 && x % 3 === 0, 3, '1 / 14'],
  c2:    ['2 a 1',     x => x % 3 === 2,          3, '2 / 14'],
  c1:    ['2 a 1',     x => x % 3 === 1,          3, '3 / 14'],
  d1:    ['1.ª docena', x => x >= 1 && x <= 12,   3, '4 / 2 / 5 / 6'],
  d2:    ['2.ª docena', x => x >= 13 && x <= 24,  3, '4 / 6 / 5 / 10'],
  d3:    ['3.ª docena', x => x >= 25,             3, '4 / 10 / 5 / 14'],
  low:   ['1 a 18',    x => x >= 1 && x <= 18,    2, '5 / 2 / 6 / 4'],
  even:  ['Par',       x => x > 0 && x % 2 === 0, 2, '5 / 4 / 6 / 6'],
  red:   ['Rojo',      x => RED.includes(x),      2, '5 / 6 / 6 / 8', 'r'],
  black: ['Negro',     x => x > 0 && !RED.includes(x), 2, '5 / 8 / 6 / 10', 'b'],
  odd:   ['Impar',     x => x % 2 === 1,          2, '5 / 10 / 6 / 12'],
  high:  ['19 a 36',   x => x >= 19,              2, '5 / 12 / 6 / 14'],
});

// ---------- Estado ----------
let balance = 1000, chip = 5, bets = {}, stack = [], history = [];
let wheelAngle = 0, lastIdx = null, winIdx = null, spin = null, trail = [], sparks = [];
const DURATION = 7000;
const $ = id => document.getElementById(id);
const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
const chipColor = v => v < 25 ? '#b3202a' : v < 100 ? '#2f7d4f' : '#222';

// ---------- Canvas (nítido en pantallas retina) ----------
const SIZE = 640, C = SIZE / 2, R = 256;   // la rueda mide igual; el margen extra es para las chispas
const ctx = $('wheel').getContext('2d');
const DPR = window.devicePixelRatio || 1;
$('wheel').width = $('wheel').height = SIZE * DPR;
ctx.scale(DPR, DPR);

// ---------- Tapete ----------
const cells = {};
for (const key in rules) {
  const [text, , , area, color] = rules[key];
  const cell = document.createElement('button');
  cell.className = 'cell ' + (color || '') + (key[0] === 'n' ? '' : ' out');
  cell.style.gridArea = area;
  cell.innerHTML = text + '<span class="chip"></span>';
  cell.onclick = () => place(key);
  $('board').append(cell);
  cells[key] = cell;
}

document.querySelectorAll('.chip-btn').forEach(btn => {
  btn.onclick = () => {
    chip = +btn.dataset.value;
    document.querySelectorAll('.chip-btn').forEach(b => b.classList.toggle('on', b === btn));
  };
});

function render() {
  $('bal').textContent = balance;
  $('tot').textContent = total();
  for (const key in cells) {
    const el = cells[key].querySelector('.chip'), v = bets[key];
    el.textContent = v || '';
    if (v) el.style.setProperty('--c', chipColor(v));
  }
}

function clearWin() {
  winIdx = null;
  document.querySelectorAll('.win').forEach(c => c.classList.remove('win'));
}

function setBusy(on) {
  ['spin', 'undo', 'clear'].forEach(id => $(id).disabled = on);
}

function place(key) {
  if (spin) return;
  if (balance < chip) { $('msg').textContent = 'Saldo insuficiente.'; return; }
  clearWin();
  balance -= chip;
  bets[key] = (bets[key] || 0) + chip;
  stack.push([key, chip]);
  render();
}

$('undo').onclick = () => {
  if (spin || !stack.length) return;
  const [key, v] = stack.pop();
  bets[key] -= v;
  if (!bets[key]) delete bets[key];
  balance += v;
  render();
};

$('clear').onclick = () => {
  if (spin) return;
  balance += total();
  bets = {}; stack = [];
  render();
};

// ---------- Giro ----------
$('spin').onclick = () => {
  if (spin || !total()) return;
  clearWin();
  $('msg').className = 'card';
  $('msg').textContent = 'La suerte está echada';
  const idx = Math.floor(Math.random() * ORDER.length);   // casilla ganadora
  spin = { t0: performance.now(), start: wheelAngle, end: wheelAngle + 6 * Math.PI, idx, bet: total() };
  setBusy(true);
};

function finish(idx) {
  const n = ORDER[idx], bet = total();
  let payout = 0;
  for (const key in bets) {
    if (rules[key][1](n)) { payout += bets[key] * rules[key][2]; cells[key].classList.add('win'); }
  }
  cells['n' + n].classList.add('win');

  balance += payout;
  bets = {}; stack = [];
  lastIdx = winIdx = idx;
  history = [n, ...history].slice(0, 12);

  let text = `Ha salido el ${n} (${NAMES[colorOf(n)]}). ` + (payout ? `Cobras ${payout}.` : 'Sin premio.');
  if (balance < 1) { balance = 1000; text += ' Se reinicia tu saldo a 1000.'; }
  $('msg').className = 'card' + (payout > bet ? ' won' : '');
  $('msg').textContent = text;
  $('hist').innerHTML = history.map(h => `<span class="dot ${colorOf(h)}">${h}</span>`).join('');
  setBusy(false);
  render();
}

// ---------- Dibujo ----------
function circle(x, y, r, fill) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = fill; ctx.fill();
}
function radial(x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  return g;
}
function sector(a) {   // contorno de una casilla centrada en el ángulo a
  ctx.beginPath();
  ctx.arc(C, C, R * 0.8, a - ARC / 2, a + ARC / 2);
  ctx.arc(C, C, R * 0.6, a + ARC / 2, a - ARC / 2, true);
  ctx.closePath();
}

function draw(ballAngle, ballRadius) {
  ctx.clearRect(0, 0, SIZE, SIZE);

  // Cuenco de madera con aro dorado
  circle(C, C, R, radial(C, C, R * 0.7, R, [[0, '#6b4328'], [0.7, '#3a2314'], [1, '#1c0f07']]));
  const gold = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  gold.addColorStop(0, '#f6e3a1'); gold.addColorStop(0.5, '#b88a34'); gold.addColorStop(1, '#f6e3a1');
  ctx.strokeStyle = gold; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(C, C, R - 2, 0, TAU); ctx.stroke();

  // Pista metálica de la bola con rombos dorados
  circle(C, C, R * 0.93, radial(C, C, R * 0.8, R * 0.93, [[0, '#2a2f33'], [0.5, '#6a737a'], [1, '#1b1e21']]));
  for (let k = 0; k < 8; k++) {
    ctx.save();
    ctx.translate(C, C); ctx.rotate(k * Math.PI / 4 + Math.PI / 8); ctx.translate(R * 0.865, 0); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = gold; ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Casillas con número (giran con la rueda)
  ctx.font = '700 15px "Bodoni Moda", Georgia, serif';
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#d9b25f'; ctx.lineWidth = 1.5;
  ORDER.forEach((n, i) => {
    const a = wheelAngle + i * ARC - Math.PI / 2;
    sector(a);
    ctx.fillStyle = COLORS[colorOf(n)]; ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(C, C); ctx.rotate(a);
    ctx.fillStyle = '#fff'; ctx.fillText(n, R * 0.78, 0);
    ctx.restore();
  });

  // Sombreado para dar profundidad a las casillas
  ctx.beginPath(); ctx.arc(C, C, R * 0.8, 0, TAU); ctx.arc(C, C, R * 0.6, TAU, 0, true);
  ctx.fillStyle = radial(C, C, R * 0.6, R * 0.8, [[0, 'rgba(0,0,0,.4)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.3)']]);
  ctx.fill();

  // Casilla ganadora con brillo pulsante
  if (winIdx !== null && !spin) {
    sector(wheelAngle + winIdx * ARC - Math.PI / 2);
    ctx.save();
    ctx.shadowColor = '#ffe08a'; ctx.shadowBlur = 16 + 8 * Math.sin(Date.now() / 200);
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  // Cono central con anillos
  circle(C, C, R * 0.6, radial(C, C, 0, R * 0.6, [[0, '#e7c36f'], [0.25, '#9a6a2e'], [0.6, '#4d2f17'], [1, '#26150a']]));
  [0.5, 0.4, 0.3, 0.2].forEach(f => {
    ctx.beginPath(); ctx.arc(C, C, R * f, 0, TAU);
    ctx.strokeStyle = 'rgba(246,227,161,.25)'; ctx.lineWidth = 1.5; ctx.stroke();
  });

  // Aspas, adornos y pomo central (giran con la rueda)
  ctx.save();
  ctx.translate(C, C); ctx.rotate(wheelAngle);
  for (let k = 0; k < 12; k++) {
    circle(Math.cos(k * Math.PI / 6) * R * 0.33, Math.sin(k * Math.PI / 6) * R * 0.33, 3, '#f6e3a1');
  }
  const spoke = ctx.createLinearGradient(0, 0, R * 0.5, 0);
  spoke.addColorStop(0, '#f6e3a1'); spoke.addColorStop(1, '#a8782b');
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = spoke; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.44, 0); ctx.stroke();
    circle(R * 0.5, 0, 9, spoke);
  }
  circle(0, 0, R * 0.13, radial(-5, -5, 2, R * 0.13, [[0, '#fff6cf'], [0.5, '#d9b25f'], [1, '#7a5320']]));
  ctx.restore();

  // Reflejo de cristal
  ctx.save();
  ctx.beginPath(); ctx.arc(C, C, R * 0.93, 0, TAU); ctx.clip();
  const glass = ctx.createLinearGradient(0, 0, SIZE, SIZE);
  glass.addColorStop(0, 'rgba(255,255,255,.16)'); glass.addColorStop(0.45, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass; ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.restore();

  // Bola con estela y sombra
  if (ballAngle !== null) {
    trail.forEach(([a, r], i) => {
      if (i === 0) return;
      const k = 1 - i / trail.length;
      circle(C + Math.cos(a) * r * R, C + Math.sin(a) * r * R, 7 * k, `rgba(255,255,255,${0.22 * k})`);
    });
    const x = C + Math.cos(ballAngle) * ballRadius * R, y = C + Math.sin(ballAngle) * ballRadius * R;
    circle(x + 3, y + 4, 8, 'rgba(0,0,0,.45)');
    circle(x, y, 8, radial(x - 3, y - 3, 1, 9, [[0, '#ffffff'], [1, '#a9b0b6']]));
  }

  drawSparks();
}

// ---------- Chispas ----------
// Cuanto más se apuesta, más chispas (y algo más rápidas). Se apagan a medida que la rueda frena.
function emitSparks(p) {
  const bet = Math.min(spin.bet, 500);
  const rate = (0.4 + bet / 25) * (0.15 + 0.85 * (1 - p) ** 2);   // chispas por fotograma
  const n = Math.floor(rate + Math.random());
  for (let i = 0; i < n && sparks.length < 700; i++) {
    const a = Math.random() * TAU;                                  // punto del borde de la rueda
    const v = 1.5 + Math.random() * 2.5 + bet / 200;
    sparks.push({
      x: C + Math.cos(a) * R * 0.97, y: C + Math.sin(a) * R * 0.97,
      vx: -Math.sin(a) * v + Math.cos(a) * v * 0.5 + (Math.random() - 0.5),   // salen en tangente
      vy:  Math.cos(a) * v + Math.sin(a) * v * 0.5 + (Math.random() - 0.5),
      life: 1, decay: 0.015 + Math.random() * 0.025, hue: 30 + Math.random() * 25,
    });
  }
}
function updateSparks() {
  sparks.forEach(s => { s.x += s.vx; s.y += s.vy; s.vx *= 0.985; s.vy = s.vy * 0.985 + 0.08; s.life -= s.decay; });
  sparks = sparks.filter(s => s.life > 0);
}
function drawSparks() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  sparks.forEach(s => {
    ctx.strokeStyle = `hsla(${s.hue}, 100%, ${50 + 30 * s.life}%, ${s.life})`;
    ctx.lineWidth = 1 + 2 * s.life;
    ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 2.5, s.y - s.vy * 2.5); ctx.stroke();
  });
  ctx.restore();
}

// ---------- Bucle de animación ----------
function loop() {
  updateSparks();
  if (spin) {
    const p = Math.min((performance.now() - spin.t0) / DURATION, 1);
    const e = 1 - (1 - p) ** 3;                            // frena poco a poco
    wheelAngle = spin.start + (spin.end - spin.start) * e;
    // La bola gira en sentido contrario y acaba justo en la casilla ganadora
    const a = spin.end + spin.idx * ARC - Math.PI / 2 + 14 * Math.PI * (1 - e);
    let r = p < 0.6 ? 0.87 : 0.87 - 0.17 * Math.min((p - 0.6) / 0.3, 1);
    if (p > 0.6 && p < 0.9) r += Math.sin(p * 80) * (1 - p) * 0.012;   // pequeños rebotes
    trail = [[a, r], ...trail].slice(0, 10);
    emitSparks(p);
    draw(a, r);
    if (p >= 1) { const idx = spin.idx; spin = null; trail = []; finish(idx); }
  } else {
    wheelAngle += 0.003;                                    // giro lento en reposo
    draw(lastIdx === null ? null : wheelAngle + lastIdx * ARC - Math.PI / 2, 0.7);
  }
  requestAnimationFrame(loop);
}

render();
loop();