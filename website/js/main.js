import { $, $$ } from './utils.js';
import { initPreloader } from './preloader.js';
import { initCursor } from './cursor.js';
import { initHero } from './hero.js';
import { initText } from './text.js';
import { initScroll } from './scroll.js';
import { initInteractions } from './interactions.js';
import { initWork } from './work.js';
import { initSkills } from './skills.js';
import { initPalette } from './palette.js';
import { initFX } from './fx.js';
import { initTheme } from './theme.js';

/* ==========================================================================
   Entry point
   ========================================================================== */

function initMobileMenu() {
  const burger = $('[data-burger]');
  const menu = $('[data-mobile-menu]');
  if (!burger || !menu) return;
  const html = document.documentElement;

  $$('nav a', menu).forEach((a, i) => a.style.setProperty('--i', i));

  const setOpen = (open) => {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    html.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('nav a', menu)?.focus({ preventScroll: true });
  };

  burger.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      burger.focus();
    }
  });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => {
    if (e.matches) setOpen(false);
  });
}

function boot() {
  $$('[data-year]').forEach((el) => (el.textContent = String(new Date().getFullYear())));

  // Order matters: split text before observers measure or reveal it.
  initTheme();
  initText();
  initFX();
  initCursor();
  initPalette();
  initMobileMenu();
  initScroll();
  initInteractions();
  initWork();
  initSkills();
  const hero = initHero();

  initPreloader().then(() => hero.intro());

  // Friendly hello for fellow developers.
  console.log(
    '%cMaynarde Joseph%c\nHand-built with vanilla HTML, CSS & JavaScript.\nPress ⌘K / Ctrl K anywhere for shortcuts.',
    'font: 600 20px/1.4 Geist, system-ui; color: #2b7385',
    'font: 13px/1.6 Geist Mono, monospace; color: #5a7178'
  );
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
