import { $, hasFinePointer, lerp, pointer, prefersReducedMotion, store, ticker } from './utils.js';

// Custom cursor: a precise dot plus a trailing ring that morphs per context.
//   data-cursor="link"    → ring grows softly
//   data-cursor="view"    → solid accent disc with a label (data-cursor-label)
//   data-cursor="reveal"  → large outline lens with a caption
//   text inputs           → I-beam
const STATES = ['is-link', 'is-view', 'is-reveal', 'is-text'];

let enabled = false;
let rootEl = null;
let stopLoop = null;

export function initCursor() {
  rootEl = $('.cursor');
  if (!rootEl || !hasFinePointer()) return;
  if (store.get('mj:cursor') === 'off') return;
  enable();
}

export function toggleCursor() {
  if (!rootEl || !hasFinePointer()) return false;
  if (enabled) disable();
  else enable();
  store.set('mj:cursor', enabled ? 'on' : 'off');
  return enabled;
}

function enable() {
  enabled = true;
  const html = document.documentElement;
  const dot = $('.cursor__dot', rootEl);
  const ring = $('.cursor__ring', rootEl);
  const label = $('.cursor__label', rootEl);

  html.classList.add('has-cursor');

  let rx = pointer.x;
  let ry = pointer.y;

  stopLoop = ticker.add((dt) => {
    const ease = prefersReducedMotion() ? 1 : 1 - Math.pow(1 - 0.22, dt / 16.67);
    rx = lerp(rx, pointer.x, ease);
    ry = lerp(ry, pointer.y, ease);
    dot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
  });

  const resolveState = (target) => {
    if (!(target instanceof Element)) return { state: null };
    const explicit = target.closest('[data-cursor]');
    if (explicit) {
      const kind = explicit.getAttribute('data-cursor');
      return { state: `is-${kind}`, label: explicit.getAttribute('data-cursor-label') || '' };
    }
    if (target.closest('input[type="text"], input[type="search"], textarea')) return { state: 'is-text' };
    if (target.closest('a, button, label, select, input, [role="button"], [role="option"]')) return { state: 'is-link' };
    return { state: null };
  };

  let current = null;
  rootEl._onOver = (e) => {
    const { state, label: text } = resolveState(e.target);
    if (state === current && !text) return;
    STATES.forEach((s) => rootEl.classList.remove(s));
    if (state) rootEl.classList.add(state);
    if (text !== undefined) label.textContent = text;
    current = state;
  };
  rootEl._onDown = () => rootEl.classList.add('is-down');
  rootEl._onUp = () => rootEl.classList.remove('is-down');
  rootEl._onLeave = () => rootEl.classList.remove('is-visible');
  rootEl._onEnter = () => rootEl.classList.add('is-visible');
  rootEl._onMove = () => rootEl.classList.add('is-visible');

  document.addEventListener('pointerover', rootEl._onOver);
  document.addEventListener('pointerdown', rootEl._onDown);
  document.addEventListener('pointerup', rootEl._onUp);
  document.documentElement.addEventListener('mouseleave', rootEl._onLeave);
  document.documentElement.addEventListener('mouseenter', rootEl._onEnter);
  addEventListener('pointermove', rootEl._onMove, { passive: true, once: true });
  if (pointer.moved) rootEl.classList.add('is-visible');
}

function disable() {
  enabled = false;
  document.documentElement.classList.remove('has-cursor');
  rootEl.classList.remove('is-visible', ...STATES);
  stopLoop?.();
  document.removeEventListener('pointerover', rootEl._onOver);
  document.removeEventListener('pointerdown', rootEl._onDown);
  document.removeEventListener('pointerup', rootEl._onUp);
  document.documentElement.removeEventListener('mouseleave', rootEl._onLeave);
  document.documentElement.removeEventListener('mouseenter', rootEl._onEnter);
}
