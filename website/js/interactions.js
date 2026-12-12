import { $, $$, clamp, hasFinePointer, lerp, prefersReducedMotion, ticker } from './utils.js';

/* ==========================================================================
   Pointer interactions: magnetic buttons, 3D tilt, spotlights, portrait lens
   ========================================================================== */

export function initInteractions() {
  initSpotlights();
  initFooterWord();
  if (!hasFinePointer()) return;
  initMagnetic();
  initTilt();
  initPortrait();
}

/* ------------------------------------------------------------------ Magnetic
   Elements drift toward the pointer while hovered and spring back on leave. */
function initMagnetic() {
  if (prefersReducedMotion()) return;
  const items = $$('[data-magnetic]').map((el) => ({
    el,
    inner: el.querySelector('.roll, .nav__logo-mark'),
    x: 0, y: 0, tx: 0, ty: 0,
    strength: el.classList.contains('nav__logo') ? 0.25 : 0.32,
  }));
  if (!items.length) return;

  items.forEach((item) => {
    item.el.addEventListener('pointermove', (e) => {
      const r = item.el.getBoundingClientRect();
      item.tx = (e.clientX - (r.left + r.width / 2)) * item.strength;
      item.ty = (e.clientY - (r.top + r.height / 2)) * item.strength;
    });
    item.el.addEventListener('pointerleave', () => {
      item.tx = 0;
      item.ty = 0;
    });
  });

  ticker.add(() => {
    for (const item of items) {
      if (item.x === 0 && item.y === 0 && item.tx === 0 && item.ty === 0) continue;
      item.x = lerp(item.x, item.tx, 0.16);
      item.y = lerp(item.y, item.ty, 0.16);
      if (item.tx === 0 && item.ty === 0 && Math.abs(item.x) < 0.05 && Math.abs(item.y) < 0.05) {
        item.x = 0;
        item.y = 0;
      }
      item.el.style.transform = item.x || item.y ? `translate3d(${item.x}px, ${item.y}px, 0)` : '';
      if (item.inner) item.inner.style.transform = item.x || item.y ? `translate3d(${item.x * 0.35}px, ${item.y * 0.35}px, 0)` : '';
    }
  });
}

/* ------------------------------------------------------------------ Tilt
   Perspective tilt with a moving glare for cards and the portrait. */
function initTilt() {
  if (prefersReducedMotion()) return;
  $$('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 6;
    const glare = el.querySelector('.project__glare');
    let frame = 0;

    el.addEventListener('pointerenter', () => {
      el.style.transition = 'transform .25s cubic-bezier(.16,1,.3,1), border-color .4s ease';
    });
    el.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width, 0, 1);
        const py = clamp((e.clientY - r.top) / r.height, 0, 1);
        const ry = (px - 0.5) * max * 2;
        const rx = -(py - 0.5) * max * 2;
        el.style.transform = `perspective(1400px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        if (glare) {
          glare.style.setProperty('--gx', `${px * 100}%`);
          glare.style.setProperty('--gy', `${py * 100}%`);
        }
      });
    });
    el.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      el.style.transition = '';
      el.style.transform = '';
    });
  });
}

/* ------------------------------------------------------------------ Spotlights
   Cards: a soft light + glowing border that follows the pointer.
   Bento: one pointer drives every tile so the glow bleeds across edges. */
function initSpotlights() {
  $$('[data-spotlight]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  const bento = $('[data-bento]');
  if (bento) {
    const tiles = $$('.tile', bento);
    bento.addEventListener('pointermove', (e) => {
      tiles.forEach((tile) => {
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
        tile.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }
}

/* ------------------------------------------------------------------ Portrait lens
   Greyscale portrait; a circular lens reveals full colour under the cursor. */
function initPortrait() {
  const fig = $('[data-portrait]');
  if (!fig) return;
  const frame = $('.portrait__frame', fig);
  const reveal = $('.portrait__reveal', fig);
  let r = 0;
  let tr = 0;
  let running = false;

  const loop = () => {
    r = lerp(r, tr, 0.14);
    if (Math.abs(r - tr) < 0.3) r = tr;
    reveal.style.setProperty('--r', `${r.toFixed(1)}px`);
    if (r === tr) {
      running = false;
      ticker.remove(loop);
    }
  };
  const kick = () => {
    if (!running) {
      running = true;
      ticker.add(loop);
    }
  };

  frame.addEventListener('pointermove', (e) => {
    const rect = frame.getBoundingClientRect();
    reveal.style.setProperty('--x', `${e.clientX - rect.left}px`);
    reveal.style.setProperty('--y', `${e.clientY - rect.top}px`);
  });
  frame.addEventListener('pointerenter', () => {
    tr = prefersReducedMotion() ? 0 : 76;
    kick();
  });
  frame.addEventListener('pointerleave', () => {
    tr = 0;
    kick();
  });
}

/* ------------------------------------------------------------------ Footer word
   Outlined wordmark that fills with accent light around the pointer. */
function initFooterWord() {
  const footer = $('[data-footer]');
  const box = $('[data-footer-word]');
  const word = $('[data-footer-word] span');
  if (!footer || !box || !word) return;

  // Fit the wordmark exactly to the container width.
  const fit = () => {
    word.style.fontSize = '';
    const size = parseFloat(getComputedStyle(box).fontSize);
    const available = box.clientWidth;
    const natural = word.getBoundingClientRect().width;
    if (natural > 0) box.style.fontSize = `${(size * available) / natural}px`;
  };
  const refit = () => {
    box.style.fontSize = '';
    fit();
  };
  refit();
  document.fonts?.ready.then(refit);
  let t = 0;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(refit, 150);
  });
  footer.addEventListener('pointermove', (e) => {
    const r = word.getBoundingClientRect();
    word.style.setProperty('--mx', `${e.clientX - r.left}px`);
    word.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  footer.addEventListener('pointerleave', () => {
    word.style.setProperty('--mx', '-999px');
    word.style.setProperty('--my', '-999px');
  });
}
