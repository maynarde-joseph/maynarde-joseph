import {
  $, $$, clamp, cssRGB, effectsEnabled, hasFinePointer, lerp, pointer,
  prefersReducedMotion, ticker, watchVisibility,
} from './utils.js';

/* ==========================================================================
   Hero: interactive dot field, proximity-weighted title, role rotator, clock
   ========================================================================== */

export function initHero() {
  const hero = $('.hero');
  if (!hero) return { intro() {} };

  const field = createDotField(hero, $('.hero__canvas', hero));
  const title = createTitleWeights(hero);
  initRotator($('[data-rotator]', hero));
  initClocks();

  $$('[data-hero-fade]', hero).forEach((el, i) => el.style.setProperty('--fi', i));

  return {
    intro() {
      hero.classList.add('is-in');
      field.start();
      // Measure title letters once they have settled into place.
      setTimeout(title.measure, 1700);
    },
    field,
  };
}

/* ------------------------------------------------------------------ Dot field
   A grid of points that springs away from the pointer, ripples on click and
   breathes with a slow ambient wave. Rendered on a 2D canvas. */
function createDotField(hero, canvas) {
  const ctx = canvas.getContext('2d', { alpha: true });
  let w = 0;
  let h = 0;
  let dpr = 1;
  let dots = [];
  let visible = true;
  let running = false;
  let stop = null;
  // Colours come from the active theme: resting dots use the ink colour,
  // energised dots blend toward the accent's readable tone.
  let ink = cssRGB('--ink-rgb', '18, 46, 56');
  let accent = cssRGB('--accent-text-rgb', '43, 115, 133');
  const baseAlpha = () => (document.documentElement.dataset.theme === 'dark' ? 0.13 : 0.16);
  let base = baseAlpha();
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
  const waves = [];

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const rect = hero.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gap = w < 700 ? 24 : 30;
    const cols = Math.ceil(w / gap) + 1;
    const rows = Math.ceil(h / gap) + 1;
    const ox = (w - (cols - 1) * gap) / 2;
    const oy = (h - (rows - 1) * gap) / 2;
    dots = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hx = ox + c * gap;
        const hy = oy + r * gap;
        dots.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
      }
    }
    if (!running) draw(performance.now(), true);
  }

  function step(dt, now) {
    if (!effectsEnabled()) {
      ctx.clearRect(0, 0, w, h);
      return;
    }
    // Smoothly follow the pointer (snap when entering from off-canvas).
    if (mouse.tx < -1000) {
      mouse.x = mouse.tx;
      mouse.y = mouse.ty;
    } else if (mouse.x < -1000) {
      mouse.x = mouse.tx;
      mouse.y = mouse.ty;
    } else {
      mouse.x = lerp(mouse.x, mouse.tx, 0.25);
      mouse.y = lerp(mouse.y, mouse.ty, 0.25);
    }

    for (let i = waves.length - 1; i >= 0; i--) {
      const wv = waves[i];
      wv.r += dt * 0.9;
      wv.s *= 0.965;
      if (wv.s < 0.05 || wv.r > Math.max(w, h)) waves.splice(i, 1);
    }

    draw(now, false);
  }

  function draw(now, staticFrame) {
    ctx.clearRect(0, 0, w, h);
    const R = 170;
    const R2 = R * R;
    const t = now * 0.001;
    const [ar, ag, ab] = accent;
    const [ir, ig, ib] = ink;

    // Base layer: one path for all resting dots (fast).
    ctx.fillStyle = `rgba(${ir},${ig},${ib},${base})`;
    ctx.beginPath();
    const hot = [];

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i];

      if (!staticFrame) {
        const dx = d.x - mouse.x;
        const dy = d.y - mouse.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < R2 && dist2 > 0.01) {
          const dist = Math.sqrt(dist2);
          const f = 1 - dist / R;
          const force = f * f * 2.4;
          d.vx += (dx / dist) * force;
          d.vy += (dy / dist) * force;
        }
        for (let k = 0; k < waves.length; k++) {
          const wv = waves[k];
          const wx = d.x - wv.x;
          const wy = d.y - wv.y;
          const wd = Math.sqrt(wx * wx + wy * wy) || 1;
          const band = Math.abs(wd - wv.r);
          if (band < 46) {
            const push = (1 - band / 46) * wv.s * 3.2;
            d.vx += (wx / wd) * push;
            d.vy += (wy / wd) * push;
          }
        }
        const ambient = Math.sin(d.hx * 0.011 + t * 1.1) * Math.cos(d.hy * 0.013 + t * 0.8) * 2.2;
        d.vx += (d.hx - d.x) * 0.05;
        d.vy += (d.hy + ambient - d.y) * 0.05;
        d.vx *= 0.85;
        d.vy *= 0.85;
        d.x += d.vx;
        d.y += d.vy;
      }

      const mx = d.x - mouse.x;
      const my = d.y - mouse.y;
      const md2 = mx * mx + my * my;
      const disp = Math.abs(d.x - d.hx) + Math.abs(d.y - d.hy);
      if (md2 < R2 * 2.6 || disp > 3) {
        hot.push(d, md2, disp);
      } else {
        ctx.rect(d.x - 0.75, d.y - 0.75, 1.5, 1.5);
      }
    }
    ctx.fill();

    // Highlight layer: dots near the pointer or displaced by a ripple glow in the accent colour.
    const span = R * 1.6;
    for (let i = 0; i < hot.length; i += 3) {
      const d = hot[i];
      const md = Math.sqrt(hot[i + 1]);
      const disp = hot[i + 2];
      const near = clamp(1 - md / span, 0, 1);
      const energy = clamp(Math.max(near, disp / 22), 0, 1);
      const size = 0.8 + energy * 1.6;
      const r = Math.round(lerp(ir, ar, energy));
      const g = Math.round(lerp(ig, ag, energy));
      const b = Math.round(lerp(ib, ab, energy));
      ctx.fillStyle = `rgba(${r},${g},${b},${base + energy * (0.95 - base)})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function start() {
    if (running || prefersReducedMotion()) return;
    running = true;
    stop = ticker.add(step);
  }
  function pause() {
    running = false;
    stop?.();
  }

  const onMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.tx = e.clientX - rect.left;
    mouse.ty = e.clientY - rect.top;
  };
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', () => {
    mouse.tx = -9999;
    mouse.ty = -9999;
  });
  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button')) return;
    const rect = canvas.getBoundingClientRect();
    waves.push({ x: e.clientX - rect.left, y: e.clientY - rect.top, r: 0, s: 1 });
  });

  let resizeTimer = 0;
  let lastWidth = innerWidth;
  addEventListener('resize', () => {
    // Ignore mobile URL-bar height jitter; rebuild on real width changes.
    if (Math.abs(innerWidth - lastWidth) < 2 && dots.length) return;
    lastWidth = innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 150);
  });

  watchVisibility(
    hero,
    () => {
      visible = true;
      if (document.documentElement.dataset.heroStarted) start();
    },
    () => {
      visible = false;
      pause();
    }
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (visible && document.documentElement.dataset.heroStarted) start();
  });
  const recolour = () => {
    ink = cssRGB('--ink-rgb', '18, 46, 56');
    accent = cssRGB('--accent-text-rgb', '43, 115, 133');
    base = baseAlpha();
    if (!running) draw(performance.now(), true);
  };
  document.addEventListener('accentchange', recolour);
  document.addEventListener('themechange', recolour);

  build();

  return {
    start() {
      document.documentElement.dataset.heroStarted = '1';
      if (visible) start();
    },
    rebuild: build,
  };
}

/* ------------------------------------------------------------------ Title weight
   Each letter's font weight swells as the pointer approaches (variable font). */
function createTitleWeights(hero) {
  const chars = $$('.hero__title .char', hero);
  if (!chars.length || !hasFinePointer() || prefersReducedMotion()) return { measure() {} };

  let centers = [];
  const state = chars.map(() => ({ cur: 500, target: 500 }));
  let measured = false;
  let active = false;

  function measure() {
    centers = chars.map((c) => {
      const r = c.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY };
    });
    measured = true;
  }

  function update() {
    if (!measured) return;
    const py = pointer.y + scrollY;
    for (let i = 0; i < chars.length; i++) {
      const c = centers[i];
      const d = Math.hypot(pointer.x - c.x, (py - c.y) * 1.3);
      const t = clamp(1 - d / 420, 0, 1);
      const eased = t * t * (3 - 2 * t);
      state[i].target = active ? 500 + eased * 380 - (1 - eased) * 120 : 500;
    }
  }

  ticker.add(() => {
    if (!measured) return;
    update();
    for (let i = 0; i < chars.length; i++) {
      const s = state[i];
      if (Math.abs(s.cur - s.target) < 0.5) continue;
      s.cur = lerp(s.cur, s.target, 0.12);
      chars[i].style.setProperty('--wght', s.cur.toFixed(1));
    }
  });

  const title = $('.hero__title', hero);
  hero.addEventListener('pointerenter', () => (active = true));
  hero.addEventListener('pointerleave', () => (active = false));
  title.addEventListener('pointerenter', measure);

  let t = 0;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(measure, 200);
  });

  return { measure };
}

/* ------------------------------------------------------------------ Role rotator */
function initRotator(el) {
  if (!el) return;
  let words = [];
  try {
    words = JSON.parse(el.dataset.rotator);
  } catch {
    return;
  }
  if (words.length < 2 || prefersReducedMotion()) return;

  let index = 0;
  let current = $('.rotator__word', el);

  setInterval(() => {
    if (document.hidden) return;
    index = (index + 1) % words.length;
    const next = document.createElement('span');
    next.className = 'rotator__word is-enter';
    next.textContent = words[index];
    el.appendChild(next);
    // Force layout so the enter state is committed before transitioning.
    void next.offsetWidth;
    next.classList.remove('is-enter');
    const old = current;
    old.classList.add('is-leave');
    setTimeout(() => old.remove(), 900);
    current = next;
  }, 2400);
}

/* ------------------------------------------------------------------ Sydney clocks */
function initClocks() {
  const clocks = $$('[data-clock]');
  const tz = $('[data-tz]');
  if (!clocks.length) return;

  const timeFmt = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const zoneFmt = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', timeZoneName: 'short' });

  const update = () => {
    const now = new Date();
    const text = timeFmt.format(now);
    clocks.forEach((c) => {
      c.textContent = text;
      c.setAttribute('datetime', now.toISOString());
    });
    if (tz) {
      const part = zoneFmt.formatToParts(now).find((p) => p.type === 'timeZoneName');
      if (part) tz.textContent = part.value;
    }
  };
  update();
  setInterval(update, 1000);
}
