// EL TRUCO DE LA BANCA
//
// Las cartas no salen al azar. Al empezar la ronda, cada mano decide en secreto
// si va a ganar o a perder (solo gana un 1 %, CONFIG.probabilidadDeGanar).
// Después, cada vez que hace falta una carta, este archivo dice qué tipo de carta
// conviene, y sabot.sacar() busca en el sabot la primera que encaje.
//
// Cada función devuelve una lista de condiciones en orden de preferencia:
// si no hay ninguna carta que cumpla la primera, se prueba la segunda, etc.

const trampa = {

  // Decide el destino de una mano nueva.
  //   'blackjack' -> va a ganar con blackjack
  //   'buena'     -> va a ganar con 19 o 20
  //   'floja'     -> va a perder: empieza con 12-16, la peor mano posible
  decidirDestino(mano) {
    mano.ganara = Math.random() < CONFIG.probabilidadDeGanar;
    if (!mano.ganara) mano.plan = 'floja';
    else mano.plan = Math.random() < 0.2 ? 'blackjack' : 'buena';
  },

  primeraCarta(mano) {
    if (mano.plan === 'blackjack') return [c => esAs(c) || puntos(c) === 10];
    if (mano.plan === 'buena') return [c => puntos(c) >= 9 && !esAs(c)];
    return [c => !esAs(c) && entre(puntos(c), 6, 10)];
  },

  segundaCarta(mano) {
    const totalCon = c => totalMano([mano.cartas[0], c]);
    if (mano.plan === 'blackjack') return [c => totalCon(c) === 21, c => entre(totalCon(c), 19, 20)];
    if (mano.plan === 'buena') return [c => entre(totalCon(c), 19, 20), c => entre(totalCon(c), 18, 21)];
    return [c => entre(totalCon(c), 12, 16)];
  },

  // Cuando el jugador pide (o dobla): si debe perder, se pasa o se queda corto.
  cartaAlPedir(mano) {
    const totalCon = c => totalMano([...mano.cartas, c]);
    if (mano.ganara) {
      return [c => entre(totalCon(c), 19, 21), c => entre(totalCon(c), 17, 21), c => totalCon(c) <= 21];
    }
    return [c => totalCon(c) > 21, c => totalCon(c) <= 16];
  },

  // Segunda carta de cada mano después de dividir una pareja.
  cartaTrasDividir(mano) {
    const totalCon = c => totalMano([mano.cartas[0], c]);
    if (mano.ganara) return [c => entre(totalCon(c), 19, 21), c => entre(totalCon(c), 18, 21)];
    return [c => entre(totalCon(c), 12, 16)];
  },

  // Carta visible del crupier: baja (4-6) si alguien va a ganar, alta (9-10) si no.
  cartaVistaCrupier(manos) {
    if (manos.some(m => m.ganara)) return [c => entre(puntos(c), 4, 6)];
    return [c => entre(puntos(c), 9, 10)];
  },

  // Carta tapada del crupier: con 12-16 acabará pasándose; con 17-20 se planta ganando.
  cartaTapadaCrupier(manos, cartaVista) {
    const totalCon = c => totalMano([cartaVista, c]);
    if (manos.some(m => m.ganara)) return [c => entre(totalCon(c), 12, 16)];
    return [c => entre(totalCon(c), 17, 20)];
  },

  // Cada carta que pide el crupier en su turno. Intenta quedarse justo por encima
  // de las manos que deben perder y por debajo de las que deben ganar.
  cartaCrupier(cartasCrupier, manosEnJuego) {
    const totalCon = c => totalMano([...cartasCrupier, c]);
    const seguirPidiendo = c => totalCon(c) < 17;
    const pasarse = [c => totalCon(c) > 21, seguirPidiendo];

    const perdedoras = manosEnJuego.filter(m => !m.ganara).map(m => totalMano(m.cartas));
    const ganadoras = manosEnJuego.filter(m => m.ganara).map(m => totalMano(m.cartas));

    if (perdedoras.length === 0) return pasarse;

    const minimo = Math.max(17, Math.max(...perdedoras) + 1);
    const maximo = ganadoras.length ? Math.min(...ganadoras) - 1 : 21;

    if (minimo <= maximo) return [c => entre(totalCon(c), minimo, maximo), seguirPidiendo];

    // No se puede contentar a todas: decide la mayoría
    if (ganadoras.length >= perdedoras.length) return pasarse;
    return [c => entre(totalCon(c), minimo, 21), seguirPidiendo];
  }
};
