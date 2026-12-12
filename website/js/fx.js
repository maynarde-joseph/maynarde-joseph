import { $, cssRGB, effectsEnabled, getAccentRGB, hasFinePointer, prefersReducedMotion, ticker } from './utils.js';

/* ==========================================================================
   Particle layer: click sparks and confetti on a single fixed canvas
   ========================================================================== */

let canvas;
let ctx;
let w = 0;
let h = 0;
let dpr = 1;
const particles = [];
let running = false;

function resize() {
  dpr = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function step(dt) {
  ctx.clearRect(0, 0, w, h);
  const k = dt / 16.67;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0 || p.y > h + 40) {
      particles.splice(i, 1);
      continue;
    }
    p.vx *= Math.pow(p.drag, k);
    p.vy = p.vy * Math.pow(p.drag, k) + p.gravity * k;
    p.x += p.vx * k;
    p.y += p.vy * k;
    p.rot += p.vr * k;
    const alpha = Math.min(1, p.life / p.fade);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    if (p.kind === 'spark') {
      const angle = Math.atan2(p.vy, p.vx);
      const len = Math.hypot(p.vx, p.vy) * 2.2 + 2;
      ctx.rotate(angle);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(0, 0);
      ctx.stroke();
    } else {
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.rot * 1.7));
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    }
    ctx.restore();
  }
  if (!particles.length) {
    ctx.clearRect(0, 0, w, h);
    running = false;
    ticker.remove(step);
  }
}

function kick() {
  if (!running) {
    running = true;
    ticker.add(step);
  }
}

export function sparks(x, y) {
  if (!canvas || prefersReducedMotion() || !effectsEnabled()) return;
  const [r, g, b] = cssRGB('--accent-text-rgb');
  const count = 10;
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 3.2 + Math.random() * 2.6;
    particles.push({
      kind: 'spark', x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      drag: 0.86, gravity: 0, rot: 0, vr: 0,
      life: 420, fade: 300,
      color: `rgb(${r},${g},${b})`,
    });
  }
  kick();
}

export function confetti() {
  if (!canvas || prefersReducedMotion()) return;
  const [r, g, b] = getAccentRGB();
  const [dr, dg, db] = cssRGB('--accent-text-rgb');
  const [ir, ig, ib] = cssRGB('--ink-rgb');
  // Heavenly Hues + the current accent, with a touch of ink for contrast.
  const colors = [
    `rgb(${r},${g},${b})`, `rgb(${dr},${dg},${db})`, `rgba(${ir},${ig},${ib},0.75)`,
    '#9ddae3', '#b6e2e4', '#f6c9b8',
  ];
  const bursts = [
    { x: w * 0.15, y: h * 0.95, dir: -1.1 },
    { x: w * 0.85, y: h * 0.95, dir: -2.04 },
  ];
  bursts.forEach(({ x, y, dir }) => {
    for (let i = 0; i < 90; i++) {
      const a = dir + (Math.random() - 0.5) * 0.9;
      const speed = 14 + Math.random() * 14;
      particles.push({
        kind: 'confetti', x, y,
        vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
        drag: 0.965, gravity: 0.34,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.35,
        size: 7 + Math.random() * 7,
        life: 3200 + Math.random() * 1200, fade: 800,
        color: colors[(Math.random() * colors.length) | 0],
      });
    }
  });
  kick();
}

export function initFX() {
  canvas = $('.fx');
  if (!canvas) return;
  ctx = canvas.getContext('2d');
  resize();
  addEventListener('resize', resize);

  if (hasFinePointer()) {
    addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      if (e.target.closest('input, textarea, select, .palette, [data-playground]')) return;
      sparks(e.clientX, e.clientY);
    });
  }
}
