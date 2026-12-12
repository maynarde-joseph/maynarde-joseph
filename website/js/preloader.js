import { $, prefersReducedMotion, wait } from './utils.js';

// Counts 0 → 100 while fonts and images load, then lifts like a curtain.
// The full sequence only plays on the first visit of a session.
export function initPreloader() {
  const el = $('.preloader');
  const html = document.documentElement;
  if (!el) return Promise.resolve();

  let seen = false;
  try {
    seen = sessionStorage.getItem('mj:visited') === '1';
    sessionStorage.setItem('mj:visited', '1');
  } catch {
    /* storage unavailable */
  }

  if (prefersReducedMotion() || seen) {
    el.remove();
    return Promise.resolve();
  }

  html.classList.add('is-loading');
  const countEl = $('[data-count]', el);
  const bar = $('.preloader__bar span', el);

  const pageLoaded = new Promise((resolve) => {
    if (document.readyState === 'complete') resolve();
    else addEventListener('load', resolve, { once: true });
  });
  const fontsLoaded = document.fonts ? document.fonts.ready : Promise.resolve();

  let target = 0.86;
  Promise.race([Promise.all([pageLoaded, fontsLoaded]), wait(3500)]).then(() => {
    target = 1;
  });

  return new Promise((resolve) => {
    const start = performance.now();
    const minDuration = 1300;
    let p = 0;

    const tick = (now) => {
      const timeCap = Math.min(1, (now - start) / minDuration);
      const goal = Math.min(target, timeCap);
      p += (goal - p) * 0.09;
      if (goal === 1 && p > 0.996) p = 1;

      countEl.textContent = String(Math.round(p * 100));
      bar.style.setProperty('--p', p.toFixed(4));

      if (p < 1) {
        requestAnimationFrame(tick);
        return;
      }

      setTimeout(() => {
        el.classList.add('is-done');
        html.classList.remove('is-loading');
        setTimeout(resolve, 280);
        setTimeout(() => el.remove(), 1300);
      }, 180);
    };

    requestAnimationFrame(tick);
  });
}
