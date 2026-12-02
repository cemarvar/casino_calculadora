// Animaciones: tamaño de la mesa, cartas y fichas que vuelan, y avisos en el tapete.

let escala = 1;

// La mesa está diseñada a 1000 x 600 px. Esto la agranda o encoge según la pantalla.
function ajustarTamanoMesa() {
  const contenedor = $('#wrap');
  const mesa = $('#stage');

  const ajustar = () => {
    const ancho = contenedor.clientWidth;
    escala = ancho < 720 ? ancho / 860 : Math.min(1.15, ancho / 1000);
    mesa.style.setProperty('--s', escala);
    contenedor.style.height = (600 * escala) + 'px';
  };

  new ResizeObserver(ajustar).observe(contenedor);
  ajustar();
}

// Hace volar una carta desde "desde" hasta "hasta" (puntos {x, y}), dándole la vuelta si hace falta.
// Devuelve una promesa que termina cuando la carta llega.
function volarCarta(carta, desde, hasta, opciones = {}) {
  const {
    giroInicial = -28,
    giroFinal = 0,
    bocaArribaAlSalir = false,
    bocaArribaAlLlegar = true,
    duracion = 560
  } = opciones;

  const nodo = crearCarta(carta);
  nodo.classList.add('fl');
  nodo.style.fontSize = (16 * escala) + 'px';
  nodo.style.left = (hasta.x - 37 * escala) + 'px';
  nodo.style.top = (hasta.y - 52 * escala) + 'px';
  $('#fly').appendChild(nodo);

  const dx = desde.x - hasta.x;
  const dy = desde.y - hasta.y;
  const vueltaInicial = bocaArribaAlSalir ? 0 : 180;
  const vueltaFinal = bocaArribaAlLlegar ? 0 : 180;

  const animacion = nodo.animate([
    { transform: `translate(${dx}px, ${dy}px) rotate(${giroInicial}deg) rotateY(${vueltaInicial}deg) scale(.9)` },
    { offset: .7, transform: `translate(${dx * .1}px, ${dy * .1 - 16 * escala}px) rotate(${giroFinal}deg) rotateY(${vueltaFinal}deg) scale(1.07)` },
    { transform: `translate(0, 0) rotate(${giroFinal}deg) rotateY(${vueltaFinal}deg) scale(1)` }
  ], { duration: duracion, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'forwards' });

  return animacion.finished.then(() => nodo.remove());
}

// Hace volar unas cuantas fichas (como mucho 6) que representan una cantidad.
async function volarFichas(cantidad, desde, hasta) {
  let fichas = desglosarEnFichas(cantidad).slice(0, 6);
  if (fichas.length === 0) fichas = [CONFIG.fichas[0]];

  const tamanoLetra = 11 * escala;
  const tamanoFicha = 3.5 * tamanoLetra;
  const dx = desde.x - hasta.x;
  const dy = desde.y - hasta.y;

  const vuelos = fichas.map((valor, i) => {
    const ficha = document.createElement('span');
    ficha.className = `chip c${valor} fl`;
    ficha.dataset.v = etiquetaFicha(valor);
    ficha.style.fontSize = tamanoLetra + 'px';
    ficha.style.left = (hasta.x - tamanoFicha / 2) + 'px';
    ficha.style.top = (hasta.y - tamanoFicha / 2 - i * 4 * escala) + 'px';   // apiladas
    $('#fly').appendChild(ficha);

    const animacion = ficha.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(1.25)`, opacity: 0 },
      { offset: .1, opacity: 1 },
      { offset: .55, transform: `translate(${dx * .4}px, ${dy * .4 - 60 * escala}px) scale(1.2)` },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 }
    ], { duration: 600, delay: i * 70, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' });

    return animacion.finished.then(() => ficha.remove());
  });

  await Promise.all(vuelos);
}

// Muestra un aviso grande en el centro de la mesa durante unos segundos.
function aviso(titulo, subtitulo = '') {
  const caja = $('#toast');
  caja.innerHTML = '';

  const negrita = document.createElement('b');
  negrita.textContent = titulo;
  caja.appendChild(negrita);

  if (subtitulo) {
    const texto = document.createElement('span');
    texto.textContent = subtitulo;
    caja.appendChild(texto);
  }

  // Quitar y volver a poner la clase reinicia la animación
  caja.classList.remove('show');
  void caja.offsetWidth;
  caja.classList.add('show');
}
