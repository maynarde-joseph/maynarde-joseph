import { $, $$, store, toast, prefersReducedMotion } from './utils.js';

/* ==========================================================================
   Light / dark themes with a circular reveal (View Transitions API)
   ========================================================================== */

export const THEMES = {
  light: {
    label: 'Heavenly (light)',
    keywords: 'light day heavenly',
    meta: '#fbfff4',
    swatch: 'linear-gradient(135deg, #fbfff4 50%, #92c9d5 50%)',
  },
  dark: {
    label: 'Midnight (dark)',
    keywords: 'dark night midnight',
    meta: '#0a0a0b',
    swatch: 'linear-gradient(135deg, #0a0a0b 50%, #92c9d5 50%)',
  },
};

const root = document.documentElement;

export const currentTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

function paint(key) {
  root.dataset.theme = key;
  $('meta[name="theme-color"]')?.setAttribute('content', THEMES[key].meta);
  $$('[data-theme-toggle]').forEach((btn) => {
    const next = key === 'dark' ? 'light' : 'dark';
    btn.setAttribute('aria-label', `Switch to ${THEMES[next].label.split(' ')[0]} theme`);
    btn.setAttribute('aria-pressed', String(key === 'dark'));
  });
  document.dispatchEvent(new CustomEvent('themechange', { detail: key }));
}

/**
 * Switch theme. With an origin point (e.g. the click position) the new theme
 * is revealed as an expanding circle where the browser supports it.
 */
export function setTheme(key, { origin, announce = false } = {}) {
  if (!THEMES[key] || key === currentTheme()) return;
  store.set('mj:theme', key);

  const canAnimate = typeof document.startViewTransition === 'function' && !prefersReducedMotion();
  if (!canAnimate) {
    paint(key);
  } else {
    const x = origin?.x ?? innerWidth - 40;
    const y = origin?.y ?? 40;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add('is-theming');
    const vt = document.startViewTransition(() => paint(key));
    vt.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 720, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    vt.finished.finally(() => root.classList.remove('is-theming'));
  }

  if (announce) toast(`Theme set to ${THEMES[key].label}`);
}

export function toggleTheme(opts) {
  setTheme(currentTheme() === 'dark' ? 'light' : 'dark', opts);
}

export function initTheme() {
  paint(currentTheme());

  $$('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const rect = btn.getBoundingClientRect();
      // Keyboard activation reports (0, 0): fall back to the button centre.
      const fromPointer = e.clientX || e.clientY;
      const origin = fromPointer
        ? { x: e.clientX, y: e.clientY }
        : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      toggleTheme({ origin });
    });
  });
}
