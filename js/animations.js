'use strict';

/**
 * Animaciones: escalado de la mesa, cartas y fichas volando, avisos.
 */
const Anim = {
  scale: 1,

  /** Ajusta la mesa (diseñada a 1000x600) al ancho disponible. */
  watchScale() {
    const wrap = $('#wrap'), stage = $('#stage');
    const update = () => {
      const w = wrap.clientWidth;
      this.scale = w < 720 ? w / 860 : Math.min(1.15, w / CONFIG.stage.width);
      stage.style.setProperty('--s', this.scale);
      wrap.style.height = (CONFIG.stage.height * this.scale) + 'px';
    };
    this.observer = new ResizeObserver(update);
    this.observer.observe(wrap);
    update();
  },

  /** Hace volar una carta de un punto a otro, girándola si hace falta. */
  card(card, from, to, { rotFrom = -28, rotTo = 0, upFrom = false, upTo = true, dur = 560 } = {}) {
    const s = this.scale;
    const f = cardElement(card, false);
    f.classList.add('fl');
    f.style.fontSize = (16 * s) + 'px';
    f.style.left = (to.x - 37 * s) + 'px';
    f.style.top = (to.y - 52 * s) + 'px';
    $('#fly').appendChild(f);
    const dx = from.x - to.x, dy = from.y - to.y;
    const yF = upFrom ? 0 : 180, yT = upTo ? 0 : 180;
    return f.animate([
      { transform: `translate(${dx}px,${dy}px) rotate(${rotFrom}deg) rotateY(${yF}deg) scale(.9)` },
      { offset: .7, transform: `translate(${dx * .1}px,${dy * .1 - 16 * s}px) rotate(${rotTo}deg) rotateY(${yT}deg) scale(1.07)` },
      { transform: `translate(0px,0px) rotate(${rotTo}deg) rotateY(${yT}deg) scale(1)` }
    ], { duration: dur, easing: 'cubic-bezier(.25,.75,.25,1)', fill: 'forwards' }).finished.then(() => f.remove());
  },

  /** Hace volar un grupo de fichas que representan un importe. */
  async chips(amount, from, to, stagger = 70) {
    let list = Chips.decompose(amount);
    if (!list.length) list = [CONFIG.chips[0]];
    list = list.slice(0, 6);
    const fs = 11 * this.scale, size = 3.5 * fs;
    await Promise.all(list.map((v, k) => {
      const f = el('span', { class: `chip c${v} fl`, 'data-v': Chips.label(v) });
      f.style.fontSize = fs + 'px';
      f.style.left = (to.x - size / 2) + 'px';
      f.style.top = (to.y - size / 2 - k * 4 * this.scale) + 'px';
      $('#fly').appendChild(f);
      const dx = from.x - to.x, dy = from.y - to.y;
      return f.animate([
        { transform: `translate(${dx}px,${dy}px) scale(1.25)`, opacity: 0 },
        { offset: .1, opacity: 1 },
        { offset: .55, transform: `translate(${dx * .4}px,${dy * .4 - 60 * this.scale}px) scale(1.2)` },
        { transform: 'translate(0px,0px) scale(1)', opacity: 1 }
      ], { duration: 600, delay: k * stagger, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' }).finished.then(() => f.remove());
    }));
  },

  /** Aviso central sobre el tapete. */
  toast(title, sub = '') {
    const t = $('#toast');
    t.innerHTML = `<b></b>${sub ? '<span></span>' : ''}`;
    t.querySelector('b').textContent = title;
    if (sub) t.querySelector('span').textContent = sub;
    t.classList.remove('show');
    void t.offsetWidth;
    t.classList.add('show');
  }
};
