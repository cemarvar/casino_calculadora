// Fichas: cómo se dibujan y cómo se reparte un importe en fichas.

// 500 -> "500"   5000 -> "5K"
const etiquetaFicha = valor => valor >= 1000 ? (valor / 1000) + 'K' : String(valor);

function htmlFicha(valor, altura = 0) {
  return `<span class="chip c${valor}" data-v="${etiquetaFicha(valor)}" style="--k:${altura}"></span>`;
}

// Convierte una cantidad en fichas, de la más grande a la más pequeña.
// Ejemplo: 635 -> [500, 100, 25, 5, 5]
function desglosarEnFichas(cantidad) {
  const resultado = [];
  const deMayorAMenor = [...CONFIG.fichas].reverse();
  for (const valor of deMayorAMenor) {
    while (cantidad >= valor) {
      resultado.push(valor);
      cantidad -= valor;
    }
  }
  return resultado;
}

// Dibuja la pila de fichas de una casilla (como mucho 10 fichas, para que no crezca sin fin).
function pintarPila(casilla, cantidad) {
  const fichas = desglosarEnFichas(cantidad).slice(0, 10);
  casilla.pila.innerHTML = fichas.map((valor, altura) => htmlFicha(valor, altura)).join('');
  casilla.importe.textContent = cantidad ? euros(cantidad) : '';
  casilla.circulo.classList.toggle('has', cantidad > 0);
}

// Pinta el selector de fichas de abajo. Al pulsar una, llama a alElegir(valor).
function pintarSelectorDeFichas(fichaElegida, alElegir) {
  const selector = $('#rack');
  selector.innerHTML = CONFIG.fichas.map(valor => `
    <button class="rk${valor === fichaElegida ? ' sel' : ''}" data-v="${valor}" aria-label="Ficha de ${valor} €">
      ${htmlFicha(valor)}
    </button>`).join('');

  selector.addEventListener('click', evento => {
    const boton = evento.target.closest('.rk');
    if (!boton) return;
    selector.querySelectorAll('.rk').forEach(b => b.classList.toggle('sel', b === boton));
    alElegir(Number(boton.dataset.v));
  });
}
