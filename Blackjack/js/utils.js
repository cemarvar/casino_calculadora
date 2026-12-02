'use strict';

/** Atajos y utilidades compartidas. */
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const sum = arr => arr.reduce((a, b) => a + b, 0);
const between = (v, a, b) => v >= a && v <= b;

/** Formatea una cantidad en euros: 12.500 €, 37,50 € */
function eur(n) {
  const v = Math.round(n * 100) / 100;
  const [int, dec] = Math.abs(v).toFixed(2).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (v < 0 ? '-' : '') + grouped + (dec !== '00' ? ',' + dec : '') + ' €';
}

/** Centro de un elemento en coordenadas relativas a #app (para las animaciones). */
function rectC(el) {
  const r = el.getBoundingClientRect();
  const o = document.getElementById('app').getBoundingClientRect();
  return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 };
}

/** Mezcla Fisher-Yates. */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.random() * (i + 1) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Crea un elemento con clases y atributos. */
function el(tag, attrs = {}, html = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'style') node.style.cssText = v;
    else node.setAttribute(k, v);
  }
  if (html) node.innerHTML = html;
  return node;
}
