// Shared helpers: DOM, math, media queries, a single rAF ticker and pointer state.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const root = document.documentElement;

export const media = {
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)'),
  finePointer: matchMedia('(hover: hover) and (pointer: fine)'),
};

export const prefersReducedMotion = () =>
  media.reducedMotion.matches || root.classList.contains('reduce-motion');
export const hasFinePointer = () => media.finePointer.matches;
export const effectsEnabled = () => !root.classList.contains('no-effects');

/* ------------------------------------------------------------------ Ticker
   One requestAnimationFrame loop for the whole site. Subscribers receive
   (dt in ms, now). The loop stops itself when nobody is listening. */
const subscribers = new Set();
let rafId = 0;
let last = 0;

function frame(now) {
  const dt = Math.min(64, now - last || 16);
  last = now;
  subscribers.forEach((fn) => fn(dt, now));
  rafId = subscribers.size ? requestAnimationFrame(frame) : 0;
}

export const ticker = {
  add(fn) {
    subscribers.add(fn);
    if (!rafId) {
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    }
    return () => subscribers.delete(fn);
  },
  remove(fn) {
    subscribers.delete(fn);
  },
};

/* ------------------------------------------------------------------ Pointer */
export const pointer = { x: innerWidth / 2, y: innerHeight / 2, moved: false };
addEventListener(
  'pointermove',
  (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.moved = true;
  },
  { passive: true }
);

/* ------------------------------------------------------------------ Visibility
   Calls onEnter / onLeave as an element enters or leaves the viewport. */
export function watchVisibility(el, onEnter, onLeave, options = {}) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) onEnter?.(entry);
        else onLeave?.(entry);
      });
    },
    { threshold: 0, ...options }
  );
  io.observe(el);
  return io;
}

/* ------------------------------------------------------------------ Toast */
let toastTimer = 0;
export function toast(message, ms = 2600) {
  const el = $('[data-toast]');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), ms);
}

/* ------------------------------------------------------------------ Accent colour */
/** Read an "r, g, b" custom property from :root as a number triple. */
export function cssRGB(name, fallback = '146, 201, 213') {
  const raw = getComputedStyle(root).getPropertyValue(name).trim() || fallback;
  return raw.split(',').map((n) => parseInt(n, 10));
}

export const getAccentRGB = () => cssRGB('--accent-rgb');

export const escapeHTML = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ------------------------------------------------------------------ Storage (safe in private modes) */
export const store = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
};
