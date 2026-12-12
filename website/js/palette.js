import { $, $$, escapeHTML, store, toast } from './utils.js';
import { toggleCursor } from './cursor.js';
import { confetti } from './fx.js';
import { THEMES, currentTheme, setTheme } from './theme.js';
import { FONTS, currentFonts, applyFonts } from './fonts.js';

/* ==========================================================================
   Command palette (⌘K / Ctrl K), themes, accents, preferences, Konami code
   ========================================================================== */

const LINKS = {
  linkedin: 'https://www.linkedin.com/in/maynarde-joseph-1a38782a1/',
  github: 'https://github.com/maynarde-joseph',
  resume: 'https://drive.google.com/file/d/1C76jLSKs9I9jFQUmLN4Y-GKgnsuE2Itx/view?usp=sharing',
};

// `hex` is the bright tone (fills, glows); `deep` is the accessible text tone on light backgrounds.
// Keep in sync with the inline pre-paint script in index.html.
export const DEFAULT_ACCENT = 'heavenly';
export const ACCENTS = {
  heavenly: { label: 'Heavenly', hex: '#92c9d5', rgb: '146, 201, 213', deep: '#2b7385', deepRgb: '43, 115, 133' },
  lagoon: { label: 'Lagoon', hex: '#5fb8c9', rgb: '95, 184, 201', deep: '#1d6878', deepRgb: '29, 104, 120' },
  blush: { label: 'Blush', hex: '#f2a68c', rgb: '242, 166, 140', deep: '#b0482a', deepRgb: '176, 72, 42' },
  iris: { label: 'Iris', hex: '#a9a2f2', rgb: '169, 162, 242', deep: '#5b47c9', deepRgb: '91, 71, 201' },
  sage: { label: 'Sage', hex: '#9fd3b0', rgb: '159, 211, 176', deep: '#2c7a4b', deepRgb: '44, 122, 75' },
  ember: { label: 'Ember', hex: '#ff5c28', rgb: '255, 92, 40', deep: '#c2410c', deepRgb: '194, 65, 12' },
};

export function applyAccent(key, { announce = false } = {}) {
  if (!ACCENTS[key]) key = DEFAULT_ACCENT;
  const accent = ACCENTS[key];
  const root = document.documentElement;
  root.style.setProperty('--accent', accent.hex);
  root.style.setProperty('--accent-rgb', accent.rgb);
  root.style.setProperty('--accent-deep', accent.deep);
  root.style.setProperty('--accent-deep-rgb', accent.deepRgb);
  store.set('mj:accent', key);
  document.dispatchEvent(new CustomEvent('accentchange', { detail: key }));
  if (announce) toast(`Accent set to ${accent.label}`);
}

const goTo = (id) => () => {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
const open = (url) => () => window.open(url, '_blank', 'noopener');

function buildCommands() {
  const root = document.documentElement;
  return [
    { group: 'Navigate', label: 'Home', icon: '⌂', hint: 'Top', run: goTo('home') },
    { group: 'Navigate', label: 'About', icon: '01', hint: 'Section', run: goTo('about') },
    { group: 'Navigate', label: 'Selected work', icon: '02', hint: 'Section', run: goTo('work') },
    { group: 'Navigate', label: 'Capabilities', icon: '03', hint: 'Section', run: goTo('skills') },
    { group: 'Navigate', label: 'Résumé', icon: '04', hint: 'Section', run: goTo('resume') },
    { group: 'Navigate', label: 'Contact', icon: '05', hint: 'Section', run: goTo('contact') },

    { group: 'Projects', label: 'Stock Simulator — live site', icon: '↗', keywords: 'stock trading finance ai', run: open('https://stockgame-josephs-projects-d5a2dc89.vercel.app/') },
    { group: 'Projects', label: 'Stock Simulator — demo video', icon: '▶', keywords: 'stock youtube', run: open('https://youtu.be/40f_JnAWPRc') },
    { group: 'Projects', label: 'Multithreaded Spreadsheet — repository', icon: '↗', keywords: 'rust concurrency', run: open('https://github.com/maynarde-joseph/spreadsheet') },
    { group: 'Projects', label: 'Pixel Art Editor — try it', icon: '↗', keywords: 'draw png', run: open('https://pixel-me-josephs-projects-d5a2dc89.vercel.app/') },
    { group: 'Projects', label: 'Pixelate — repository', icon: '↗', keywords: 'c++ opencv image', run: open('https://github.com/maynarde-joseph/pixelize') },
    { group: 'Projects', label: '2048 — play', icon: '▶', keywords: 'game puzzle javascript', run: open('https://maynarde-joseph.github.io/x2048/') },
    { group: 'Projects', label: 'Educational Keylogger — demo video', icon: '▶', keywords: 'python macos security', run: open('https://www.youtube.com/watch?v=PESo1phQQJE') },

    { group: 'Connect', label: 'LinkedIn', icon: 'in', hint: 'Profile', run: open(LINKS.linkedin) },
    { group: 'Connect', label: 'GitHub', icon: 'gh', hint: '@maynarde-joseph', run: open(LINKS.github) },
    { group: 'Connect', label: 'View résumé', icon: 'cv', hint: 'PDF', keywords: 'resume cv', run: open(LINKS.resume) },
    {
      group: 'Connect', label: 'Copy link to this site', icon: '⧉', keywords: 'share url',
      run: async () => {
        try {
          await navigator.clipboard.writeText(location.href.split('#')[0]);
          toast('Link copied to clipboard');
        } catch {
          toast(location.href.split('#')[0], 4000);
        }
      },
    },

    ...Object.entries(THEMES).map(([key, t]) => ({
      group: 'Appearance', label: `Theme: ${t.label}`, swatch: t.swatch, keywords: `mode ${t.keywords}`,
      hint: currentTheme() === key ? 'Current' : '',
      run: () => setTheme(key, { announce: true }),
    })),
    ...Object.entries(ACCENTS).map(([key, a]) => ({
      group: 'Appearance', label: `Accent: ${a.label}`, swatch: a.hex, keywords: 'colour color palette',
      hint: store.get('mj:accent', DEFAULT_ACCENT) === key ? 'Current' : '',
      run: () => applyAccent(key, { announce: true }),
    })),
    ...Object.entries(FONTS).map(([key, f]) => ({
      group: 'Typography', label: `Font: ${f.label}`, icon: 'Aa', keywords: 'typeface type',
      hint: currentFonts() === key ? 'Current' : f.note,
      run: () => applyFonts(key, { announce: true }),
    })),
    {
      group: 'Appearance', label: 'Toggle custom cursor', icon: '◎', keywords: 'pointer mouse',
      run: () => {
        const on = toggleCursor();
        toast(on ? 'Custom cursor on' : 'Custom cursor off');
      },
    },
    {
      group: 'Appearance', label: 'Toggle visual effects', icon: '✦', keywords: 'grain particles performance',
      run: () => {
        const off = root.classList.toggle('no-effects');
        store.set('mj:effects', off ? 'off' : 'on');
        toast(off ? 'Visual effects off' : 'Visual effects on');
      },
    },
    {
      group: 'Appearance', label: 'Pause all motion', icon: '❚❚', keywords: 'reduce animation a11y',
      run: () => {
        const off = root.classList.toggle('reduce-motion');
        store.set('mj:motion', off ? 'reduced' : 'full');
        toast(off ? 'Motion paused — reload to fully apply' : 'Motion resumed — reload to fully apply');
      },
    },
    { group: 'Fun', label: 'Celebrate', icon: '✺', keywords: 'confetti party', run: () => confetti() },
  ];
}

export function initPalette() {
  const palette = $('[data-palette]');
  const input = $('[data-palette-input]');
  const list = $('[data-palette-list]');
  if (!palette || !input || !list) return;

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$('[data-mod-key]').forEach((k) => (k.textContent = isMac ? '⌘' : 'Ctrl'));

  let commands = [];
  let filtered = [];
  let active = 0;
  let lastFocus = null;

  const score = (cmd, q) => {
    if (!q) return 1;
    const hay = `${cmd.label} ${cmd.group} ${cmd.keywords || ''}`.toLowerCase();
    if (cmd.label.toLowerCase().startsWith(q)) return 3;
    if (hay.includes(q)) return 2;
    // Loose subsequence match on the label only ("lnkd" → LinkedIn)
    let i = 0;
    for (const ch of cmd.label.toLowerCase()) if (ch === q[i]) i++;
    return i === q.length ? 1 : 0;
  };

  const render = () => {
    const q = input.value.trim().toLowerCase();
    filtered = commands
      .map((c) => ({ c, s: score(c, q) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => (q ? b.s - a.s : 0))
      .map((x) => x.c);
    active = Math.min(active, Math.max(0, filtered.length - 1));

    if (!filtered.length) {
      list.innerHTML = `<li class="palette__empty">No results for “${escapeHTML(input.value)}”</li>`;
      input.removeAttribute('aria-activedescendant');
      return;
    }

    let html = '';
    let group = '';
    filtered.forEach((c, i) => {
      if (!q && c.group !== group) {
        group = c.group;
        html += `<li class="palette__group" role="presentation">${escapeHTML(group)}</li>`;
      }
      const icon = c.swatch
        ? `<span class="palette__icon"><span class="palette__swatch" style="background:${c.swatch}"></span></span>`
        : `<span class="palette__icon">${escapeHTML(c.icon || '•')}</span>`;
      html += `<li class="palette__item${i === active ? ' is-active' : ''}" role="option" id="cmd-${i}" data-index="${i}" aria-selected="${i === active}">
        ${icon}<span>${escapeHTML(c.label)}</span>${c.hint ? `<span class="palette__hint">${escapeHTML(c.hint)}</span>` : ''}
      </li>`;
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', `cmd-${active}`);
  };

  const setActive = (i) => {
    if (!filtered.length) return;
    active = (i + filtered.length) % filtered.length;
    $$('.palette__item', list).forEach((el) => {
      const on = Number(el.dataset.index) === active;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) el.scrollIntoView({ block: 'nearest' });
    });
    input.setAttribute('aria-activedescendant', `cmd-${active}`);
  };

  const openPalette = () => {
    if (!palette.hidden) return;
    lastFocus = document.activeElement;
    commands = buildCommands();
    input.value = '';
    active = 0;
    render();
    palette.hidden = false;
    document.documentElement.classList.add('menu-open');
    requestAnimationFrame(() => input.focus());
  };
  const closePalette = () => {
    if (palette.hidden) return;
    palette.hidden = true;
    document.documentElement.classList.remove('menu-open');
    lastFocus?.focus?.({ preventScroll: true });
  };
  const runActive = (i = active) => {
    const cmd = filtered[i];
    if (!cmd) return;
    closePalette();
    setTimeout(() => cmd.run(), 60);
  };

  input.addEventListener('input', () => {
    active = 0;
    render();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(active + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(active - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runActive();
    } else if (e.key === 'Tab') {
      e.preventDefault(); // keep focus inside the dialog
      setActive(active + (e.shiftKey ? -1 : 1));
    }
  });
  list.addEventListener('click', (e) => {
    const item = e.target.closest('.palette__item');
    if (item) runActive(Number(item.dataset.index));
  });
  list.addEventListener('pointermove', (e) => {
    const item = e.target.closest('.palette__item');
    if (item && Number(item.dataset.index) !== active) setActive(Number(item.dataset.index));
  });
  $$('[data-close-palette]', palette).forEach((el) => el.addEventListener('click', closePalette));
  $$('[data-open-palette]').forEach((el) => el.addEventListener('click', openPalette));

  // Global shortcuts
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konami = 0;

  document.addEventListener('keydown', (e) => {
    const typing = e.target.closest?.('input, textarea, [contenteditable="true"]');

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palette.hidden) openPalette();
      else closePalette();
      return;
    }
    if (e.key === 'Escape' && !palette.hidden) {
      e.preventDefault();
      closePalette();
      return;
    }
    if (e.key === '/' && !typing && palette.hidden) {
      e.preventDefault();
      openPalette();
      return;
    }

    if (!typing) {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      konami = key === KONAMI[konami] ? konami + 1 : key === KONAMI[0] ? 1 : 0;
      if (konami === KONAMI.length) {
        konami = 0;
        unlockSecret();
      }
    }
  });
}

function unlockSecret() {
  const keys = Object.keys(ACCENTS);
  const original = store.get('mj:accent', DEFAULT_ACCENT);
  confetti();
  toast('Secret unlocked — nice moves.', 3200);
  let i = 0;
  const id = setInterval(() => {
    applyAccent(keys[i++ % keys.length]);
    if (i > keys.length * 2) {
      clearInterval(id);
      applyAccent(original);
    }
  }, 180);
}
