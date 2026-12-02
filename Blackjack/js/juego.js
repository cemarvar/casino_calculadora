// La partida: apuestas, reparto, decisiones del jugador, turno del crupier y pagos.

// ───────────────────────── Casillas de la mesa ─────────────────────────

// Las 5 casillas ya están en el HTML; aquí guardamos sus partes para usarlas.
const casillas = [...document.querySelectorAll('.spot')].map((nodo, numero) => ({
  numero,
  giro: Number(nodo.dataset.giro),       // inclinación de las cartas en esa casilla
  zonaManos: nodo.querySelector('.hands'),
  circulo: nodo.querySelector('.circle'),
  pila: nodo.querySelector('.stack'),
  importe: nodo.querySelector('.amt')
}));


// ───────────────────────── Estado ─────────────────────────

const estado = {
  fase: 'apostar',                 // apostar | repartir | jugar | crupier | pagar
  saldo: CONFIG.saldoInicial,
  ingresado: CONFIG.saldoInicial,  // todo lo que ha entrado (inicial + recargas)
  saldoEnPantalla: CONFIG.saldoInicial,
  fichaElegida: CONFIG.fichaInicial,
  apuestas: casillas.map(() => 0), // lo apostado en cada casilla
  ultimasApuestas: null,           // para el botón "Repetir"
  manos: [],
  crupier: null,
  turno: 0,                        // índice de la mano que está jugando
  ocupado: false,                  // evita pulsar dos botones a la vez
  ganadas: 0,
  perdidas: 0,
  empates: 0
};

function cargarPartida() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CONFIG.claveGuardado));
    if (!guardada) return;
    estado.saldo = estado.saldoEnPantalla = guardada.balance;
    estado.ingresado = guardada.deposited;
    estado.ganadas = guardada.stats.w;
    estado.perdidas = guardada.stats.l;
    estado.empates = guardada.stats.p;
  } catch {
    // Sin localStorage (o datos raros): se empieza de cero
  }
}

function guardarPartida() {
  const datos = {
    balance: estado.saldo,
    deposited: estado.ingresado,
    stats: { w: estado.ganadas, l: estado.perdidas, p: estado.empates }
  };
  try {
    localStorage.setItem(CONFIG.claveGuardado, JSON.stringify(datos));
  } catch {
    // No se puede guardar; no pasa nada
  }
}

function dineroEnMesa() {
  if (estado.fase === 'apostar') return sumar(estado.apuestas);
  return sumar(estado.manos.map(mano => mano.apuesta));
}

// Fichas ilimitadas: si no hay saldo para apostar "cantidad", se recarga solo.
function recargarSiHaceFalta(cantidad) {
  if (estado.saldo >= cantidad) return;
  const recargas = Math.max(1, Math.ceil((cantidad - estado.saldo) / CONFIG.recarga));
  const anadido = recargas * CONFIG.recarga;
  estado.saldo += anadido;
  estado.ingresado += anadido;
  aviso('Fichas repuestas', '+' + euros(anadido) + ' al saldo');
}

// Quita dinero del saldo para ponerlo en la mesa.
function cobrar(cantidad) {
  recargarSiHaceFalta(cantidad);
  estado.saldo -= cantidad;
  animarSaldo();
}


// ───────────────────────── Marcador de abajo ─────────────────────────

let animacionSaldo = 0;

// El saldo "cuenta" hasta su nuevo valor en vez de cambiar de golpe.
function animarSaldo() {
  const inicio = estado.saldoEnPantalla;
  const fin = estado.saldo;
  const momentoInicial = performance.now();

  cancelAnimationFrame(animacionSaldo);
  const paso = ahora => {
    const progreso = Math.min(1, (ahora - momentoInicial) / 700);
    const suavizado = 1 - Math.pow(1 - progreso, 3);
    estado.saldoEnPantalla = inicio + (fin - inicio) * suavizado;
    $('#bal').textContent = euros(progreso < 1 ? Math.round(estado.saldoEnPantalla) : fin);
    if (progreso < 1) animacionSaldo = requestAnimationFrame(paso);
  };
  animacionSaldo = requestAnimationFrame(paso);
  actualizarMarcador();
}

function actualizarMarcador() {
  $('#inplay').textContent = euros(dineroEnMesa());

  const resultado = estado.saldo + dineroEnMesa() - estado.ingresado;
  const casillaResultado = $('#net');
  casillaResultado.textContent = (resultado > 0 ? '+' : '') + euros(resultado);
  casillaResultado.className = resultado > 0 ? 'pos' : resultado < 0 ? 'neg' : '';

  const { ganadas, perdidas, empates } = estado;
  const jugadas = ganadas + perdidas;
  $('#wr').textContent = jugadas ? Math.round(ganadas / jugadas * 100) + ' %' : '–';
  $('#wrsub').textContent = jugadas || empates
    ? `${ganadas} ganadas · ${perdidas} perdidas · ${empates} empates`
    : 'Aún no has jugado';
}

// Enseña los botones de la fase actual y activa o desactiva cada uno.
function actualizarBotones() {
  const fase = estado.fase;
  $('#betting').hidden = fase !== 'apostar';
  $('#playing').hidden = fase !== 'jugar';
  $('#waiting').hidden = fase === 'apostar' || fase === 'jugar';

  if (fase === 'repartir') $('#waitTxt').textContent = 'El crupier reparte…';
  if (fase === 'crupier') $('#waitTxt').textContent = 'Juega el crupier…';
  if (fase === 'pagar') $('#waitTxt').textContent = 'Pagando apuestas…';

  const mano = estado.manos[estado.turno];
  if (fase === 'jugar' && mano) {
    $('#bDouble').disabled = mano.cartas.length !== 2;
    $('#bSplit').disabled = !sePuedeDividir(mano);
  }

  const hayApuestas = sumar(estado.apuestas) > 0;
  $('#bDeal').disabled = fase !== 'apostar';
  $('#bClear').disabled = !hayApuestas;
  $('#bRebet').disabled = !estado.ultimasApuestas || hayApuestas;

  // Las casillas vacías parpadean invitando a apostar
  for (const casilla of casillas) {
    const vacia = !estado.apuestas[casilla.numero];
    casilla.circulo.classList.toggle('invite', fase === 'apostar' && vacia);
  }
  actualizarMarcador();
}


// ───────────────────────── Apuestas ─────────────────────────

const centroFichaElegida = () => centroDe($(`.rk[data-v="${estado.fichaElegida}"]`));

async function apostar(numeroCasilla) {
  if (estado.fase !== 'apostar') return;
  const ficha = estado.fichaElegida;
  const casilla = casillas[numeroCasilla];

  cobrar(ficha);
  estado.apuestas[numeroCasilla] += ficha;
  actualizarBotones();

  await volarFichas(ficha, centroFichaElegida(), centroDe(casilla.circulo));
  pintarPila(casilla, estado.apuestas[numeroCasilla]);
}

async function retirarApuesta(numeroCasilla) {
  const cantidad = estado.apuestas[numeroCasilla];
  if (estado.fase !== 'apostar' || !cantidad) return;
  const casilla = casillas[numeroCasilla];

  estado.apuestas[numeroCasilla] = 0;
  pintarPila(casilla, 0);
  actualizarBotones();

  await volarFichas(cantidad, centroDe(casilla.circulo), centroDe($('#bal')));
  estado.saldo += cantidad;
  animarSaldo();
  actualizarBotones();
}

function retirarTodo() {
  casillas.forEach(casilla => retirarApuesta(casilla.numero));
}

// Vuelve a poner las mismas apuestas que en la ronda anterior.
function repetirApuesta() {
  const anteriores = estado.ultimasApuestas;
  if (estado.fase !== 'apostar' || !anteriores || sumar(estado.apuestas) > 0) return;

  cobrar(sumar(anteriores));
  anteriores.forEach((cantidad, numero) => {
    if (!cantidad) return;
    estado.apuestas[numero] = cantidad;
    const casilla = casillas[numero];
    volarFichas(cantidad, centroDe($('#bal')), centroDe(casilla.circulo))
      .then(() => pintarPila(casilla, cantidad));
  });
  actualizarBotones();
}


// ───────────────────────── Manos ─────────────────────────

function nuevaMano(numeroCasilla) {
  const nodo = document.createElement('div');
  nodo.className = 'hand';
  nodo.innerHTML = '<span class="hval"></span><span class="hres"></span>';
  casillas[numeroCasilla].zonaManos.appendChild(nodo);

  return {
    casilla: numeroCasilla,
    nodo,
    cartas: [],
    nodosCartas: [],
    giro: casillas[numeroCasilla].giro,
    separacion: [20, -8],      // cuánto se desplaza cada carta respecto a la anterior
    apuesta: 0,
    terminada: false,
    sePaso: false,
    blackjack: false,
    dividida: false
  };
}

function prepararCrupier() {
  const nodo = $('#dealerHand');
  nodo.querySelectorAll('.card').forEach(carta => carta.remove());
  nodo.querySelector('.hval').className = 'hval';
  nodo.querySelector('.hres').className = 'hres';

  return { nodo, cartas: [], nodosCartas: [], giro: 0, separacion: [26, 0], esCrupier: true, destapada: false };
}

// Si una casilla tiene dos manos (tras dividir), las separa a izquierda y derecha.
function colocarManos(numeroCasilla) {
  const manos = estado.manos.filter(mano => mano.casilla === numeroCasilla);
  const posiciones = manos.length === 2 ? [70, -70] : [0];
  manos.forEach((mano, i) => mano.nodo.style.left = (posiciones[i] - 37) + 'px');
}

function pintarApuestaDeCasilla(numeroCasilla) {
  const manos = estado.manos.filter(mano => mano.casilla === numeroCasilla);
  pintarPila(casillas[numeroCasilla], sumar(manos.map(mano => mano.apuesta)));
}

const sePuedeDividir = mano =>
  mano.cartas.length === 2 && !mano.dividida && puntos(mano.cartas[0]) === puntos(mano.cartas[1]);

// Muestra el número de la mano. Con un As que vale 11 enseña las dos opciones: "7 / 17".
function mostrarValor(mano) {
  const marcador = mano.nodo.querySelector('.hval');
  if (mano.cartas.length === 0) {
    marcador.className = 'hval';
    return;
  }
  // Del crupier solo se ve la primera carta hasta que destapa
  const visibles = mano.esCrupier && !mano.destapada ? [mano.cartas[0]] : mano.cartas;
  const { total, blanda } = valorMano(visibles);

  marcador.textContent = blanda && total < 21 ? `${total - 10} / ${total}` : total;
  marcador.className = 'hval on' + (total > 21 ? ' bust' : '');
  void marcador.offsetWidth;
  marcador.classList.add('pop');
}

// Etiqueta sobre la mano: "BLACKJACK", "GANA +50 €", "SE PASA"...
function ponerEtiqueta(mano, texto, tipo) {
  const etiqueta = mano.nodo.querySelector('.hres');
  etiqueta.textContent = texto;
  etiqueta.className = 'hres on ' + tipo;
}

// Pone una carta en una mano, con la animación desde el sabot
// (o desde "desde", cuando se mueve una carta al dividir).
async function darCarta(mano, carta, { bocaAbajo = false, desde = null, deLado = false } = {}) {
  const posicion = mano.cartas.length;
  mano.cartas.push(carta);

  const nodo = crearCarta(carta, bocaAbajo);
  const [dx, dy] = mano.separacion;
  const inclinacion = deLado ? 90 : Math.random() * 4 - 2;   // al doblar, la carta va de lado
  nodo.style.left = (posicion * dx + (deLado ? 16 : 0)) + 'px';
  nodo.style.top = (posicion * dy + (deLado ? 14 : 0)) + 'px';
  nodo.style.rotate = inclinacion + 'deg';
  nodo.style.zIndex = posicion + 1;
  nodo.style.visibility = 'hidden';      // se ve cuando termine de volar
  nodo.giroTotal = mano.giro + inclinacion;
  mano.nodo.appendChild(nodo);
  mano.nodosCartas.push(nodo);

  await volarCarta(carta, desde || centroDe($('#shoeMouth')), centroDe(nodo), {
    giroInicial: desde ? mano.giro : -28,
    giroFinal: nodo.giroTotal,
    bocaArribaAlSalir: Boolean(desde),
    bocaArribaAlLlegar: !bocaAbajo
  });

  nodo.style.visibility = 'visible';
  mostrarValor(mano);
}


// ───────────────────────── La ronda ─────────────────────────

async function empezarRonda() {
  if (estado.fase !== 'apostar') return;

  // Si no hay nada apostado, se pone la ficha elegida en la casilla del centro
  if (sumar(estado.apuestas) === 0) {
    const ficha = estado.fichaElegida;
    cobrar(ficha);
    estado.apuestas[2] = ficha;
    actualizarBotones();
    await volarFichas(ficha, centroFichaElegida(), centroDe(casillas[2].circulo));
    pintarPila(casillas[2], ficha);
  }

  estado.ultimasApuestas = [...estado.apuestas];
  estado.fase = 'repartir';
  actualizarBotones();

  // Una mano por casilla con apuesta, de derecha a izquierda (como en el casino)
  estado.manos = [];
  for (let numero = casillas.length - 1; numero >= 0; numero--) {
    if (!estado.apuestas[numero]) continue;
    const mano = nuevaMano(numero);
    mano.apuesta = estado.apuestas[numero];
    trampa.decidirDestino(mano);
    estado.manos.push(mano);
    colocarManos(numero);
  }
  estado.crupier = prepararCrupier();
  const { manos, crupier } = estado;

  // Primera vuelta: una carta a cada mano y una al crupier
  for (const mano of manos) {
    await darCarta(mano, sabot.sacar(trampa.primeraCarta(mano)));
    await esperar(60);
  }
  await darCarta(crupier, sabot.sacar(trampa.cartaVistaCrupier(manos)));

  // Segunda vuelta: otra a cada mano y la del crupier boca abajo
  for (const mano of manos) {
    await darCarta(mano, sabot.sacar(trampa.segundaCarta(mano)));
    await esperar(60);
  }
  await darCarta(crupier, sabot.sacar(trampa.cartaTapadaCrupier(manos, crupier.cartas[0])), { bocaAbajo: true });

  for (const mano of manos) {
    if (totalMano(mano.cartas) === 21) {
      mano.blackjack = true;
      mano.terminada = true;
      ponerEtiqueta(mano, 'BLACKJACK', 'bj');
    }
  }
  if (manos.some(mano => mano.blackjack)) aviso('¡Blackjack!', 'Paga 3 a 2');

  estado.fase = 'jugar';
  estado.turno = 0;
  pasarALaSiguienteMano();
}

// Busca la siguiente mano que todavía tenga que jugar. Si no queda ninguna, juega el crupier.
function pasarALaSiguienteMano() {
  while (estado.turno < estado.manos.length && estado.manos[estado.turno].terminada) {
    estado.turno++;
  }

  estado.manos.forEach((mano, i) => mano.nodo.classList.toggle('active', i === estado.turno));
  casillas.forEach(casilla => casilla.circulo.classList.remove('turn'));

  if (estado.turno >= estado.manos.length) {
    turnoDelCrupier();
    return;
  }
  casillas[estado.manos[estado.turno].casilla].circulo.classList.add('turn');
  actualizarBotones();
}


// ───────────────────────── Decisiones del jugador ─────────────────────────

const acciones = { pedir, plantarse, doblar, dividir };

async function jugar(accion) {
  const mano = estado.manos[estado.turno];
  if (estado.fase !== 'jugar' || estado.ocupado || !mano) return;

  estado.ocupado = true;
  try {
    await acciones[accion](mano);
  } finally {
    estado.ocupado = false;
  }
}

function marcarQueSePasa(mano) {
  mano.sePaso = true;
  mano.terminada = true;
  ponerEtiqueta(mano, 'SE PASA', 'lose');
}

async function pedir(mano) {
  // Después de pedir ya no se puede doblar ni dividir
  $('#bDouble').disabled = true;
  $('#bSplit').disabled = true;

  await darCarta(mano, sabot.sacar(trampa.cartaAlPedir(mano)));
  const total = totalMano(mano.cartas);

  if (total > 21) {
    marcarQueSePasa(mano);
    await esperar(500);
    pasarALaSiguienteMano();
  } else if (total === 21) {
    mano.terminada = true;
    await esperar(300);
    pasarALaSiguienteMano();
  } else {
    actualizarBotones();
  }
}

async function plantarse(mano) {
  mano.terminada = true;
  pasarALaSiguienteMano();
}

// Doblar: se duplica la apuesta, se recibe UNA carta más y la mano termina.
async function doblar(mano) {
  if (mano.cartas.length !== 2) return;

  cobrar(mano.apuesta);
  await volarFichas(mano.apuesta, centroDe($('#bal')), centroDe(casillas[mano.casilla].circulo));
  mano.apuesta *= 2;
  pintarApuestaDeCasilla(mano.casilla);
  actualizarMarcador();

  await darCarta(mano, sabot.sacar(trampa.cartaAlPedir(mano)), { deLado: true });
  mano.terminada = true;
  if (totalMano(mano.cartas) > 21) marcarQueSePasa(mano);

  await esperar(400);
  pasarALaSiguienteMano();
}

// Dividir: una pareja se separa en dos manos, cada una con la misma apuesta.
async function dividir(mano) {
  if (!sePuedeDividir(mano)) return;

  cobrar(mano.apuesta);
  await volarFichas(mano.apuesta, centroDe($('#bal')), centroDe(casillas[mano.casilla].circulo));

  const otraMano = nuevaMano(mano.casilla);
  otraMano.apuesta = mano.apuesta;
  trampa.decidirDestino(otraMano);
  mano.dividida = true;
  otraMano.dividida = true;
  estado.manos.splice(estado.turno + 1, 0, otraMano);   // juega justo después

  // La segunda carta se mueve a la mano nueva
  const cartaMovida = mano.cartas.pop();
  const nodoMovido = mano.nodosCartas.pop();
  const desde = centroDe(nodoMovido);
  nodoMovido.remove();
  mostrarValor(mano);
  colocarManos(mano.casilla);
  pintarApuestaDeCasilla(mano.casilla);
  await esperar(520);

  await darCarta(otraMano, cartaMovida, { desde });
  await darCarta(mano, sabot.sacar(trampa.cartaTrasDividir(mano)));
  await darCarta(otraMano, sabot.sacar(trampa.cartaTrasDividir(otraMano)));

  // Con ases divididos solo se recibe una carta por mano
  if (esAs(cartaMovida)) {
    mano.terminada = true;
    otraMano.terminada = true;
  }
  if (totalMano(mano.cartas) === 21) mano.terminada = true;
  if (totalMano(otraMano.cartas) === 21) otraMano.terminada = true;

  pasarALaSiguienteMano();
}


// ───────────────────────── Turno del crupier y pagos ─────────────────────────

async function turnoDelCrupier() {
  const crupier = estado.crupier;
  estado.fase = 'crupier';
  actualizarBotones();
  await esperar(350);

  // Destapa su segunda carta
  crupier.destapada = true;
  crupier.nodosCartas[1].classList.remove('down');
  mostrarValor(crupier);
  await esperar(800);

  // Solo pide cartas si queda alguna mano que no se haya pasado ni tenga blackjack
  const manosEnJuego = estado.manos.filter(mano => !mano.sePaso && !mano.blackjack);
  if (manosEnJuego.length > 0) {
    while (totalMano(crupier.cartas) < CONFIG.crupierSePlantaEn) {
      await darCarta(crupier, sabot.sacar(trampa.cartaCrupier(crupier.cartas, manosEnJuego)));
      await esperar(420);
    }
  }
  await pagar();
}

// Decide si una mano gana, empata o pierde contra el crupier.
function resultadoDe(mano, totalCrupier) {
  const total = totalMano(mano.cartas);
  if (mano.sePaso) return 'sePasa';
  if (mano.blackjack) return 'blackjack';
  if (totalCrupier > 21 || total > totalCrupier) return 'gana';
  if (total === totalCrupier) return 'empate';
  return 'pierde';
}

// Lo que se devuelve por cada euro apostado (incluye la apuesta).
const PAGOS = { blackjack: 2.5, gana: 2, empate: 1, pierde: 0, sePasa: 0 };

async function pagar() {
  estado.fase = 'pagar';
  actualizarBotones();

  const totalCrupier = totalMano(estado.crupier.cartas);
  if (totalCrupier > 21) {
    ponerEtiqueta(estado.crupier, 'SE PASA', 'lose');
    aviso('El crupier se pasa', `Tiene ${totalCrupier}`);
  } else {
    aviso(`El crupier tiene ${totalCrupier}`);
  }

  let totalPagado = 0;
  let totalApostado = 0;
  const porCasilla = {};   // { numeroCasilla: { apostado, pagado } }

  for (const mano of estado.manos) {
    const resultado = resultadoDe(mano, totalCrupier);
    const pago = mano.apuesta * PAGOS[resultado];
    const beneficio = euros(pago - mano.apuesta);
    totalPagado += pago;
    totalApostado += mano.apuesta;

    if (resultado === 'gana' || resultado === 'blackjack') {
      estado.ganadas++;
      mano.nodo.classList.add('won');
    } else if (resultado === 'empate') {
      estado.empates++;
    } else {
      estado.perdidas++;
    }

    if (resultado === 'blackjack') ponerEtiqueta(mano, `BLACKJACK +${beneficio}`, 'bj');
    if (resultado === 'gana') ponerEtiqueta(mano, `GANA +${beneficio}`, 'win');
    if (resultado === 'empate') ponerEtiqueta(mano, 'EMPATE', 'push');
    if (resultado === 'pierde') ponerEtiqueta(mano, 'PIERDE', 'lose');
    // 'sePasa' ya tiene su etiqueta

    porCasilla[mano.casilla] ??= { apostado: 0, pagado: 0 };
    porCasilla[mano.casilla].apostado += mano.apuesta;
    porCasilla[mano.casilla].pagado += pago;
  }
  estado.manos.forEach(mano => mano.nodo.classList.remove('active'));
  await esperar(900);

  await moverFichasDelPago(porCasilla);

  estado.saldo += totalPagado;
  estado.manos.forEach(mano => mano.apuesta = 0);
  animarSaldo();
  guardarPartida();

  const neto = totalPagado - totalApostado;
  if (neto > 0) aviso(`+${euros(neto)}`, 'Enhorabuena');
  else if (neto < 0) aviso(`−${euros(-neto)}`, 'La banca gana esta ronda');
  else aviso('Sin cambios', 'Empate');
  await esperar(1300);

  await recogerCartas();

  // Mesa limpia para la siguiente ronda
  estado.manos.forEach(mano => mano.nodo.remove());
  estado.manos = [];
  estado.apuestas.fill(0);
  casillas.forEach(casilla => pintarPila(casilla, 0));
  estado.fase = 'apostar';
  actualizarBotones();
}

// Animación del pago en cada casilla:
//   - si se pierde, las fichas van a la bandeja del crupier
//   - si se gana, el crupier añade el premio y luego todo va al saldo
async function moverFichasDelPago(porCasilla) {
  const bandeja = centroDe($('#tray'));
  const saldo = centroDe($('#bal'));

  const animaciones = Object.entries(porCasilla).map(async ([numero, { apostado, pagado }], orden) => {
    await esperar(orden * 180);
    const casilla = casillas[numero];
    const circulo = centroDe(casilla.circulo);

    if (pagado === 0) {
      pintarPila(casilla, 0);
      await volarFichas(apostado, circulo, bandeja);
      return;
    }
    if (pagado > apostado) {
      await volarFichas(pagado - apostado, bandeja, circulo);
      pintarPila(casilla, pagado);
      await esperar(450);
    }
    pintarPila(casilla, 0);
    await volarFichas(pagado, circulo, saldo);
  });

  await Promise.all(animaciones);
}

// Todas las cartas de la mesa vuelan al montón de descartes.
async function recogerCartas() {
  const crupier = estado.crupier;
  const nodos = [...estado.manos.flatMap(mano => mano.nodosCartas), ...crupier.nodosCartas];
  const descarte = centroDe($('#discard'));

  const vuelos = nodos.map(async (nodo, i) => {
    await esperar(i * 40);
    const desde = centroDe(nodo);
    const bocaArriba = !nodo.classList.contains('down');
    nodo.remove();
    await volarCarta(nodo.carta, desde, descarte, {
      giroInicial: nodo.giroTotal,
      giroFinal: 10,
      bocaArribaAlSalir: bocaArriba,
      bocaArribaAlLlegar: false,
      duracion: 520
    });
  });
  await Promise.all(vuelos);

  const valorCrupier = crupier.nodo.querySelector('.hval');
  valorCrupier.className = 'hval';
  valorCrupier.textContent = '';
  crupier.nodo.querySelector('.hres').className = 'hres';

  // El montón de descartes crece según las cartas usadas
  sabot.descartadas += nodos.length;
  $('#discard').style.setProperty('--o', 1);
  $('#discard').style.setProperty('--h', Math.min(14, sabot.descartadas / 12));
}
