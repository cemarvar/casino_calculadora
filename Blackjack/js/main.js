// Arranque: carga la partida guardada y conecta botones, casillas y teclado.

cargarPartida();
ajustarTamanoMesa();
sabot.rellenar();
pintarSelectorDeFichas(estado.fichaElegida, valor => estado.fichaElegida = valor);

// Casillas: clic para apostar, clic derecho para retirar
for (const casilla of casillas) {
  casilla.circulo.addEventListener('click', () => apostar(casilla.numero));
  casilla.circulo.addEventListener('contextmenu', evento => {
    evento.preventDefault();
    retirarApuesta(casilla.numero);
  });
}

// Botones
$('#bDeal').addEventListener('click', empezarRonda);
$('#bClear').addEventListener('click', retirarTodo);
$('#bRebet').addEventListener('click', repetirApuesta);
$('#bHit').addEventListener('click', () => jugar('pedir'));
$('#bStand').addEventListener('click', () => jugar('plantarse'));
$('#bDouble').addEventListener('click', () => jugar('doblar'));
$('#bSplit').addEventListener('click', () => jugar('dividir'));

// Teclado: H pedir · S plantarse · D doblar · P dividir · Enter/espacio repartir
const teclas = { h: 'pedir', s: 'plantarse', d: 'doblar', p: 'dividir' };

document.addEventListener('keydown', evento => {
  const tecla = evento.key.toLowerCase();

  if (estado.fase === 'jugar' && teclas[tecla]) {
    jugar(teclas[tecla]);
  } else if (estado.fase === 'apostar' && (tecla === 'enter' || tecla === ' ')) {
    evento.preventDefault();
    empezarRonda();
  }
});

$('#bal').textContent = euros(estado.saldo);
actualizarBotones();
setTimeout(() => aviso('Hagan sus apuestas', 'Sin límite de apuesta'), 500);
