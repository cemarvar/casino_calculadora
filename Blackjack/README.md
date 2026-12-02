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

## Estructura

```
index.html        Punto de entrada (solo carga estilos y scripts)
css/styles.css    Estilos de la mesa, cartas, fichas y animaciones
js/config.js      Configuración general
js/utils.js       Utilidades compartidas
js/layout.js      Construye la interfaz desde JavaScript
js/cards.js       Cartas, valores de mano y sabot
js/chips.js       Fichas, bandeja y casillas de apuesta
js/animations.js  Escalado de la mesa y animaciones
js/state.js       Estado de la partida y marcador
js/dealing.js     Reparto de cartas
js/game.js        Flujo de la partida
js/main.js        Arranque y controles
```

## Publicarlo con GitHub Pages

En el repositorio: **Settings → Pages → Branch: main / root → Save**. En un par de minutos estará disponible en `https://TU_USUARIO.github.io/NOMBRE_DEL_REPO/`.
