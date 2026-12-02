// Pequeñas ayudas que se usan en todo el juego.

const $ = selector => document.querySelector(selector);
const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));
const sumar = numeros => numeros.reduce((total, n) => total + n, 0);
const entre = (n, minimo, maximo) => n >= minimo && n <= maximo;

// 12500 -> "12.500 €"    37.5 -> "37,50 €"
function euros(cantidad) {
  const signo = cantidad < 0 ? '-' : '';
  let [enteros, decimales] = Math.abs(cantidad).toFixed(2).split('.');
  enteros = enteros.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return signo + enteros + (decimales === '00' ? '' : ',' + decimales) + ' €';
}

// Centro de un elemento en la pantalla, medido desde la esquina de #app.
// Lo usan las animaciones para saber de dónde a dónde vuela algo.
function centroDe(elemento) {
  const caja = elemento.getBoundingClientRect();
  const app = $('#app').getBoundingClientRect();
  return {
    x: caja.left - app.left + caja.width / 2,
    y: caja.top - app.top + caja.height / 2
  };
}

// Mezcla una lista (algoritmo de Fisher-Yates).
function barajar(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}
