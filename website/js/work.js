import { $, $$, prefersReducedMotion, wait } from './utils.js';

/* ==========================================================================
   Project filters: sliding pill + FLIP layout animation
   ========================================================================== */

export function initWork() {
  const group = $('[data-filters]');
  const grid = $('[data-projects]');
  if (!group || !grid) return;

  const buttons = $$('button[data-filter]', group);
  const pill = $('.filters__pill', group);
  const items = $$('.project', grid);
  let busy = false;
  let pending = null;

  const movePill = (btn) => {
    pill.style.setProperty('--x', `${btn.offsetLeft}px`);
    pill.style.setProperty('--w', `${btn.offsetWidth}px`);
  };
  const activeBtn = () => buttons.find((b) => b.classList.contains('is-active'));
  movePill(activeBtn());
  document.fonts?.ready.then(() => movePill(activeBtn()));
  addEventListener('resize', () => movePill(activeBtn()));

  const matches = (item, filter) => filter === 'all' || item.dataset.category.split(/\s+/).includes(filter);

  async function apply(filter) {
    if (busy) {
      pending = filter;
      return;
    }
    busy = true;
    const reduce = prefersReducedMotion();
    const first = new Map(items.map((it) => [it, it.getBoundingClientRect()]));

    const leaving = items.filter((it) => !matches(it, filter) && !it.classList.contains('is-filtered-out'));
    if (leaving.length && !reduce) {
      leaving.forEach((it) => it.classList.add('is-fading'));
      await wait(240);
    }

    items.forEach((it) => {
      it.classList.toggle('is-filtered-out', !matches(it, filter));
      it.classList.remove('is-fading');
    });

    if (!reduce) {
      const easing = 'cubic-bezier(.16,1,.3,1)';
      items
        .filter((it) => matches(it, filter))
        .forEach((it, i) => {
          // Make sure newly shown cards are visible even if not yet scrolled into view.
          it.classList.add('is-in');
          const before = first.get(it);
          const after = it.getBoundingClientRect();
          if (!before || before.width === 0) {
            it.animate(
              [
                { opacity: 0, transform: 'translateY(28px) scale(.98)' },
                { opacity: 1, transform: 'none' },
              ],
              { duration: 700, delay: i * 50, easing, fill: 'backwards' }
            );
          } else {
            const dx = before.left - after.left;
            const dy = before.top - after.top;
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
              it.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 800, easing });
            }
          }
        });
    }
    busy = false;
    if (pending) {
      const next = pending;
      pending = null;
      apply(next);
    }
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.classList.contains('is-active')) return;
      buttons.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      movePill(btn);
      apply(btn.dataset.filter);
    });
  });
}
