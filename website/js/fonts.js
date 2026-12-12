import { $, store, toast } from './utils.js';

/* ==========================================================================
   Font lab: typeface presets that restyle the whole site on demand.
   Only the chosen preset's fonts are downloaded.
   ========================================================================== */

const GF = 'https://fonts.googleapis.com/css2?display=swap&family=';
const stack = (name, fallback = 'ui-sans-serif, system-ui, sans-serif') => `"${name}", ${fallback}`;
const SERIF = '"Times New Roman", serif';
const MONO = 'ui-monospace, Menlo, Consolas, monospace';

export const DEFAULT_FONTS = 'bricolage';
export const FONTS = {
  bricolage: {
    label: 'Bricolage Grotesque',
    note: 'Characterful grotesk with ink traps',
    families: null, // loaded by index.html
    vars: {},
    track: 0.7,
  },
  geist: {
    label: 'Geist + Instrument Serif',
    note: 'Precise, modern, product-grade',
    families: ['Geist:wght@100..900', 'Geist+Mono:wght@400;500'],
    vars: { sans: stack('Geist'), mono: stack('Geist Mono', MONO) },
    track: 1,
  },
  instrument: {
    label: 'Instrument Sans + Serif',
    note: 'Sibling families, warm and cohesive',
    families: ['Instrument+Sans:wght@400..700', 'JetBrains+Mono:wght@400;500'],
    vars: { sans: stack('Instrument Sans'), mono: stack('JetBrains Mono', MONO) },
    track: 0.8,
  },
  fraunces: {
    label: 'Fraunces + Geist',
    note: 'Soft editorial serif headlines',
    families: ['Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900', 'Geist:wght@100..900', 'Geist+Mono:wght@400;500'],
    vars: { display: stack('Fraunces', SERIF), serif: stack('Fraunces', SERIF), sans: stack('Geist'), mono: stack('Geist Mono', MONO) },
    track: 0.45,
  },
  space: {
    label: 'Space Grotesk + Newsreader',
    note: 'Technical, engineered, a little quirky',
    families: ['Space+Grotesk:wght@300..700', 'Newsreader:ital,opsz,wght@1,6..72,400', 'Space+Mono:wght@400;700'],
    vars: { sans: stack('Space Grotesk'), serif: stack('Newsreader', SERIF), mono: stack('Space Mono', MONO) },
    track: 0.7,
  },
  syne: {
    label: 'Syne + Inter',
    note: 'Wide, art-directed display',
    families: ['Syne:wght@400..800', 'Inter:wght@300..700', 'IBM+Plex+Mono:wght@400;500'],
    vars: { display: stack('Syne'), sans: stack('Inter'), mono: stack('IBM Plex Mono', MONO) },
    track: 0.25,
  },
};

const PROPS = { sans: '--font-sans', display: '--font-display', serif: '--font-serif', mono: '--font-mono' };

/** Serialised so the inline script in <head> can restore it before first paint. */
function snapshot(key) {
  const f = FONTS[key];
  const href = f.families ? GF + f.families.join('&family=') : '';
  const css = { '--track': String(f.track) };
  for (const [k, prop] of Object.entries(PROPS)) if (f.vars[k]) css[prop] = f.vars[k];
  return { key, href, css };
}

export const currentFonts = () => store.get('mj:fonts', DEFAULT_FONTS);

export function applyFonts(key, { announce = false } = {}) {
  if (!FONTS[key]) key = DEFAULT_FONTS;
  const root = document.documentElement;
  const snap = snapshot(key);

  let link = $('#font-lab');
  if (snap.href) {
    if (!link) {
      link = document.createElement('link');
      link.id = 'font-lab';
      link.rel = 'stylesheet';
      document.head.append(link);
    }
    if (link.getAttribute('href') !== snap.href) link.href = snap.href;
  } else {
    link?.remove();
  }

  Object.values(PROPS).forEach((prop) => root.style.removeProperty(prop));
  for (const [prop, value] of Object.entries(snap.css)) root.style.setProperty(prop, value);

  store.set('mj:fonts', key);
  store.set('mj:fonts-css', key === DEFAULT_FONTS ? '' : JSON.stringify(snap));

  // Layout-dependent effects (title weights, footer fit, dot field) re-measure on resize.
  const relayout = () => dispatchEvent(new Event('resize'));
  requestAnimationFrame(relayout);
  const settle = () => document.fonts?.ready.then(() => setTimeout(relayout, 60));
  if (link && !link.sheet) link.addEventListener('load', settle, { once: true });
  else settle();
  setTimeout(relayout, 900);

  if (announce) toast(`Type set to ${FONTS[key].label}`);
}
