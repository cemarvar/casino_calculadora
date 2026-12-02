'use strict';

/**
 * Configuración general de la mesa.
 */
const CONFIG = Object.freeze({
  startBalance: 5000,
  refillAmount: 10000,
  storageKey: 'maisonRoyaleBJ.v2',

  stage: { width: 1000, height: 600 },

  decks: 6,
  reshuffleAt: 80,

  spotAngles: [155, 122.5, 90, 57.5, 25],
  spotRadius: 400,
  spotCenter: { x: 500, y: 40 },

  chips: [5, 25, 100, 500, 1000, 5000, 10000],
  defaultChip: 25,
  trayChips: [1000, 500, 500, 100, 100, 100, 25, 25, 25, 5, 5, 5],
  chipColors: { 5: '#b3132b', 25: '#11704a', 100: '#1c1c22', 500: '#5b2a86', 1000: '#c9a227', 5000: '#d2551e', 10000: '#1f5fbf' },

  payouts: { blackjack: 2.5, win: 2, push: 1, lose: 0 },
  dealerStandsOn: 17,

  table: { rho: 0.01 },

  texts: {
    title: 'Maison Royale',
    subtitle: 'Salon privé · Blackjack',
    placard: 'SIN LÍMITE DE APUESTA',
    printBig: 'BLACKJACK PAGA 3 A 2',
    printSmall: 'EL CRUPIER PIDE HASTA 16 Y SE PLANTA EN 17'
  }
});
