// Ajustes del juego. Cambia aquí los números y no hace falta tocar nada más.

const CONFIG = {
  saldoInicial: 5000,
  recarga: 10000,                 // lo que se añade cuando te quedas sin saldo
  claveGuardado: 'maisonRoyaleBJ.v2',

  barajas: 6,
  rebarajarCuandoQuedan: 80,      // cartas en el sabot

  fichas: [5, 25, 100, 500, 1000, 5000, 10000],
  fichaInicial: 25,

  crupierSePlantaEn: 17,

  // Probabilidad de que una mano gane. El reparto está trucado: ver trampa.js
  probabilidadDeGanar: 0.01
};
