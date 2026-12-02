// Cartas, valor de una mano y el sabot.
// Una carta es un objeto así: { rango: 'K', palo: '♥' }

const PALOS = ['♠', '♥', '♦', '♣'];
const RANGOS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

const esAs = carta => carta.rango === 'A';
const esFigura = carta => ['J', 'Q', 'K'].includes(carta.rango);

// Puntos de una carta suelta. El As vale 11 (valorMano lo baja a 1 si te pasas).
function puntos(carta) {
  if (esAs(carta)) return 11;
  if (esFigura(carta)) return 10;
  return Number(carta.rango);
}

// Total de una mano. "blanda" significa que hay un As contando como 11.
function valorMano(cartas) {
  let total = 0;
  let asesComoOnce = 0;

  for (const carta of cartas) {
    total += puntos(carta);
    if (esAs(carta)) asesComoOnce++;
  }
  // Si nos pasamos de 21, cada As puede pasar a valer 1
  while (total > 21 && asesComoOnce > 0) {
    total -= 10;
    asesComoOnce--;
  }
  return { total, blanda: asesComoOnce > 0 };
}

const totalMano = cartas => valorMano(cartas).total;


// El sabot: 6 barajas mezcladas de las que sale cada carta.
const sabot = {
  cartas: [],
  descartadas: 0,

  rellenar() {
    this.cartas = [];
    for (let b = 0; b < CONFIG.barajas; b++) {
      for (const palo of PALOS) {
        for (const rango of RANGOS) this.cartas.push({ rango, palo });
      }
    }
    barajar(this.cartas);
    this.descartadas = 0;
    $('#discard').style.setProperty('--o', 0);
  },

  // Saca una carta. "condiciones" es una lista de reglas en orden de preferencia
  // (las prepara trampa.js): sale la primera carta del sabot que cumpla una de ellas.
  // Si ninguna se cumple, sale la carta de arriba.
  sacar(condiciones = []) {
    if (this.cartas.length < CONFIG.rebarajarCuandoQuedan) this.rellenar();

    for (const cumple of condiciones) {
      const posicion = this.cartas.findIndex(cumple);
      if (posicion !== -1) return this.cartas.splice(posicion, 1)[0];
    }
    return this.cartas.pop();
  }
};


// Crea el elemento HTML de una carta (con su cara y su dorso).
function crearCarta(carta, bocaAbajo = false) {
  const nodo = document.createElement('div');
  nodo.className = bocaAbajo ? 'card down' : 'card';
  nodo.carta = carta;

  const { rango, palo } = carta;
  const clases = ['face', 'front'];
  if (palo === '♥' || palo === '♦') clases.push('red');
  if (esFigura(carta)) clases.push('court');
  if (esAs(carta)) clases.push('ace');

  const centro = esFigura(carta) ? `<span>${rango}</span><i>${palo}</i>` : palo;

  nodo.innerHTML = `
    <div class="${clases.join(' ')}">
      <div class="ix"><b>${rango}</b><i>${palo}</i></div>
      <div class="pip">${centro}</div>
      <div class="ix br"><b>${rango}</b><i>${palo}</i></div>
    </div>
    <div class="face back"></div>`;
  return nodo;
}
