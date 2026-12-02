# Maison Royale · Blackjack

Blackjack de casino hecho con JavaScript puro (sin librerías ni frameworks), con mesa semicircular, hasta 5 manos a la vez y animaciones de cartas y fichas.

## Cómo jugarlo

Abre `index.html` en el navegador. No hace falta instalar nada ni levantar servidor.

1. Elige una ficha en la bandeja de abajo.
2. Toca uno o varios círculos de la mesa para apostar (sin límite).
3. Pulsa **Repartir**.
4. Juega cada mano: **Pedir**, **Plantarse**, **Doblar** o **Dividir**.

Atajos de teclado: `H` pedir · `S` plantarse · `D` doblar · `P` dividir · `Enter` repartir.

## Reglas

- 6 barajas en el sabot.
- El blackjack paga 3 a 2; una mano ganada paga 1 a 1.
- El crupier pide hasta 16 y se planta en 17.
- Se puede doblar con las dos primeras cartas y dividir parejas una vez.
- Las fichas son ilimitadas: si te quedas sin saldo se reponen solas.
- El saldo y las estadísticas se guardan en el navegador (`localStorage`).

> **Ojo: la banca hace trampa.** Las cartas no salen al azar: al empezar la ronda cada mano decide en secreto si va a ganar (solo un 1 %) y el sabot elige las cartas para llegar a ese resultado. Todo el truco está en `js/trampa.js` y el porcentaje se cambia en `CONFIG.probabilidadDeGanar` (`js/config.js`).

## Estructura

```
index.html          La página: mesa, casillas y botones
css/styles.css      Estilos de la mesa, cartas, fichas y animaciones
js/config.js        Ajustes del juego (saldo, barajas, fichas...)
js/utilidades.js    Ayudas pequeñas (formato en euros, mezclar...)
js/cartas.js        Cartas, valor de una mano y el sabot
js/fichas.js        Dibujo de fichas y selector de fichas
js/trampa.js        Qué carta sale en cada momento (el truco de la banca)
js/animaciones.js   Tamaño de la mesa, cartas y fichas que vuelan, avisos
js/juego.js         La partida: apuestas, jugadas, crupier y pagos
js/main.js          Arranque: conecta botones, casillas y teclado
```

## Publicarlo con GitHub Pages

En el repositorio: **Settings → Pages → Branch: main / root → Save**. En un par de minutos estará disponible en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPO/`.
