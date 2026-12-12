import { $$, clamp, escapeHTML, prefersReducedMotion, watchVisibility } from './utils.js';

/* ==========================================================================
   Typographic effects: rolling links, split letters/words, scramble, scrub
   ========================================================================== */

export function initText() {
  initRoll();
  splitHeroLetters();
  $$('[data-reveal-lines]').forEach(splitWords);
  $$('[data-scrub-words]').forEach(initScrub);
  $$('[data-scramble]').forEach(initScramble);
}

/* Rolling text: each letter rolls up to reveal a copy of itself on hover. */
function initRoll() {
  $$('.roll').forEach((el) => {
    const text = el.dataset.text || el.textContent.trim();
    const chars = [...text]
      .map((ch, i) => `<span class="roll__char" style="--i:${i}">${escapeHTML(ch)}</span>`)
      .join('');
    el.innerHTML = `<span class="sr-only">${escapeHTML(text)}</span><span class="roll__inner" aria-hidden="true">${chars}</span>`;
  });
}

/* Hero title: one span per letter, indexed across both lines for staggering. */
function splitHeroLetters() {
  let index = 0;
  $$('[data-split-letters]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-hidden', 'true');
    [...text].forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      span.style.setProperty('--ci', index++);
      el.appendChild(span);
    });
  });
}

/* Split a heading into masked words while preserving inline elements
   (e.g. <em class="serif">). Punctuation that directly follows an element is
   kept in the same mask so it can never wrap onto a new line by itself. */
function splitWords(el) {
  const frag = document.createDocumentFragment();
  let i = 0;
  let lastInner = null;

  const wrap = (node) => {
    const outer = document.createElement('span');
    outer.className = 'w';
    const inner = document.createElement('span');
    inner.style.setProperty('--wi', i++);
    inner.appendChild(node);
    outer.appendChild(inner);
    frag.appendChild(outer);
    lastInner = inner;
  };

  Array.from(el.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      // Split on ordinary whitespace only, so &nbsp; keeps words together.
      const parts = node.textContent.split(/([ \t\n\r\f]+)/);
      parts.forEach((part, idx) => {
        if (!part) return;
        if (/^[ \t\n\r\f]+$/.test(part)) {
          frag.appendChild(document.createTextNode(' '));
          lastInner = null;
        } else if (idx === 0 && lastInner) {
          lastInner.appendChild(document.createTextNode(part));
        } else {
          wrap(document.createTextNode(part));
        }
      });
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      wrap(node.cloneNode(true));
    }
  });

  el.textContent = '';
  el.appendChild(frag);
}

/* Words light up one by one as the paragraph scrolls through the viewport. */
function initScrub(el) {
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="sw">${escapeHTML(w)}</span>`).join(' ');
  const spans = $$('.sw', el);

  if (prefersReducedMotion()) {
    spans.forEach((s) => s.classList.add('is-lit'));
    return;
  }

  let active = false;
  let lastCount = -1;
  const update = () => {
    if (!active) return;
    const rect = el.getBoundingClientRect();
    const vh = innerHeight;
    const progress = clamp((vh * 0.88 - rect.top) / (vh * 0.5 + rect.height * 0.55), 0, 1);
    const count = Math.round(progress * spans.length);
    if (count === lastCount) return;
    spans.forEach((s, idx) => s.classList.toggle('is-lit', idx < count));
    lastCount = count;
  };

  watchVisibility(
    el,
    () => {
      active = true;
      update();
    },
    () => {
      update();
      active = false;
    },
    { rootMargin: '20% 0px 20% 0px' }
  );
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
}

/* Scramble: characters cycle through glyphs before resolving left → right. */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>*+#';
export function scramble(el, duration = 900) {
  const final = el.dataset.final || el.textContent;
  el.dataset.final = final;
  if (prefersReducedMotion()) {
    el.textContent = final;
    return;
  }
  const start = performance.now();
  const tick = (now) => {
    const p = clamp((now - start) / duration, 0, 1);
    const revealed = Math.floor(p * final.length);
    let out = '';
    for (let i = 0; i < final.length; i++) {
      const ch = final[i];
      if (i < revealed || ch === ' ' || ch === '—') out += ch;
      else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = final;
  };
  requestAnimationFrame(tick);
}

function initScramble(el) {
  let done = false;
  const io = watchVisibility(
    el,
    () => {
      if (done) return;
      done = true;
      scramble(el);
      io.disconnect();
    },
    null,
    { threshold: 1 }
  );
  el.addEventListener('pointerenter', () => scramble(el, 600));
}
