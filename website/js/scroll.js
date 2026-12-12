import { $, $$, clamp, easeOutExpo, prefersReducedMotion, ticker, watchVisibility } from './utils.js';

/* ==========================================================================
   Scroll-driven behaviour: reveals, navigation, progress, marquee, counters
   ========================================================================== */

export function initScroll() {
  initReveals();
  initNav();
  initProgress();
  $$('[data-marquee]').forEach(initMarquee);
  initCounters();
}

/* ------------------------------------------------------------------ Reveals */
function initReveals() {
  const targets = $$('[data-reveal], [data-reveal-lines]');
  if (prefersReducedMotion()) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      const entering = entries.filter((e) => e.isIntersecting).map((e) => e.target);
      // Stagger elements that enter together, in document order.
      entering
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach((el, i) => {
          el.style.setProperty('--delay', `${Math.min(i * 0.08, 0.4)}s`);
          el.classList.add('is-in');
          io.unobserve(el);
        });
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  targets.forEach((el) => io.observe(el));
}

/* ------------------------------------------------------------------ Navigation */
function initNav() {
  const nav = $('[data-nav]');
  const links = $$('[data-section-link]');
  const pill = $('.nav__pill');
  const container = $('.nav__links');
  if (!nav) return;

  // Hide on scroll down, reveal on scroll up.
  let lastY = scrollY;
  addEventListener(
    'scroll',
    () => {
      const y = scrollY;
      const delta = y - lastY;
      const locked = document.documentElement.classList.contains('menu-open');
      if (!locked && y > 160 && delta > 6) nav.classList.add('is-hidden');
      else if (delta < -6 || y < 160) nav.classList.remove('is-hidden');
      lastY = y;
    },
    { passive: true }
  );
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));

  // Active section → sliding pill.
  const movePill = (link) => {
    if (!pill || !container) return;
    if (!link) {
      pill.style.setProperty('--o', 0);
      return;
    }
    pill.style.setProperty('--x', `${link.offsetLeft}px`);
    pill.style.setProperty('--w', `${link.offsetWidth}px`);
    pill.style.setProperty('--o', 1);
  };

  let activeId = null;
  const setActive = (id) => {
    activeId = id;
    links.forEach((l) => {
      const on = l.dataset.sectionLink === id;
      l.classList.toggle('is-active', on);
      if (on) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
    movePill(links.find((l) => l.dataset.sectionLink === id));
  };

  const sections = links.map((l) => document.getElementById(l.dataset.sectionLink)).filter(Boolean);
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) setActive(e.target.id);
        else if (e.target.id === activeId && e.boundingClientRect.top > 0 && e.target === sections[0]) setActive(null);
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  sections.forEach((s) => io.observe(s));

  const remeasure = () => movePill(links.find((l) => l.dataset.sectionLink === activeId));
  addEventListener('resize', remeasure);
  document.fonts?.ready.then(remeasure);
}

/* ------------------------------------------------------------------ Progress ring */
function initProgress() {
  const ring = $('[data-progress]');
  if (!ring) return;
  let queued = false;
  const update = () => {
    queued = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? clamp(scrollY / max, 0, 1) : 0;
    ring.style.setProperty('--p', p.toFixed(4));
    ring.classList.toggle('is-visible', scrollY > innerHeight * 0.6);
  };
  addEventListener(
    'scroll',
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );
  update();

  // Tuck the ring away over the footer, which has its own "Back to top".
  const footerBottom = $('.footer__bottom');
  if (footerBottom) {
    watchVisibility(
      footerBottom,
      () => ring.classList.add('is-tucked'),
      () => ring.classList.remove('is-tucked'),
      { rootMargin: '0px 0px 80px 0px' }
    );
  }
}

/* ------------------------------------------------------------------ Marquee
   Infinite ticker whose speed and direction respond to scroll velocity. */
let scrollVelocity = 0;
let lastScrollY = scrollY;
addEventListener(
  'scroll',
  () => {
    const y = scrollY;
    scrollVelocity += (y - lastScrollY) * 0.4;
    lastScrollY = y;
  },
  { passive: true }
);

function initMarquee(row) {
  const track = $('.marquee__track', row);
  if (!track) return;
  const dir = Number(row.dataset.marquee) || 1;

  // Clone until the row is at least twice the viewport width.
  const fill = () => {
    $$('.marquee__track[data-clone]', row).forEach((n) => n.remove());
    const unit = track.offsetWidth || 1;
    const copies = Math.ceil((innerWidth * 2) / unit);
    for (let i = 0; i < copies; i++) {
      const clone = track.cloneNode(true);
      clone.dataset.clone = '';
      clone.setAttribute('aria-hidden', 'true');
      row.appendChild(clone);
    }
    return unit;
  };
  let unit = fill();
  document.fonts?.ready.then(() => (unit = fill()));
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => (unit = fill()), 200);
  });

  if (prefersReducedMotion()) return;

  let x = 0;
  let boost = 0;
  let stop = null;
  const base = 0.045; // px per ms

  const step = (dt) => {
    scrollVelocity *= 0.9;
    boost += (scrollVelocity * 0.02 - boost) * 0.1;
    const speed = (base + Math.abs(boost) * 0.02) * dt;
    const sign = boost < -0.2 ? -1 : 1;
    x -= speed * dir * sign;
    if (x <= -unit) x += unit;
    if (x > 0) x -= unit;
    const skew = clamp(boost * 0.6, -8, 8);
    row.style.transform = `translate3d(${x}px,0,0) skewX(${-skew * dir}deg)`;
  };

  watchVisibility(
    row.parentElement,
    () => {
      if (!stop) stop = ticker.add(step);
    },
    () => {
      stop?.();
      stop = null;
    }
  );
}

/* ------------------------------------------------------------------ Counters */
function initCounters() {
  $$('[data-counter]').forEach((el) => {
    const target = Number(el.dataset.counter) || 0;
    const fmt = (n) => String(n).padStart(2, '0');
    if (prefersReducedMotion()) {
      el.textContent = fmt(target);
      return;
    }
    el.textContent = fmt(0);
    const io = watchVisibility(
      el,
      () => {
        io.disconnect();
        const start = performance.now();
        const duration = 1600;
        const tick = (now) => {
          const p = clamp((now - start) / duration, 0, 1);
          el.textContent = fmt(Math.round(easeOutExpo(p) * target));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      null,
      { threshold: 0.6 }
    );
  });
}
