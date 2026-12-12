import { $, $$, prefersReducedMotion, wait, watchVisibility } from './utils.js';

/* ==========================================================================
   Capability tiles: live mini-demos that only run while on screen
   ========================================================================== */

export function initSkills() {
  initPlayground();
  initLog();
  initPipeline();
  initTerminal();
}

/* ------------------------------------------------------------------ Frontend playground */
function initPlayground() {
  const pg = $('[data-playground]');
  if (!pg) return;
  const radius = $('[data-pg-radius]', pg);
  const hue = $('[data-pg-hue]', pg);
  const theme = $('[data-pg-theme]', pg);

  const paintFill = (input) => {
    const pct = ((input.value - input.min) / (input.max - input.min)) * 100;
    input.style.setProperty('--fill', `${pct}%`);
  };
  const sync = () => {
    pg.style.setProperty('--rad', `${radius.value}px`);
    pg.style.setProperty('--h', hue.value);
    pg.classList.toggle('is-light', !theme.checked);
    paintFill(radius);
    paintFill(hue);
  };
  [radius, hue].forEach((i) => i.addEventListener('input', sync));
  theme.addEventListener('change', sync);
  sync();
}

/* ------------------------------------------------------------------ Backend request log */
const REQUESTS = [
  ['GET', '/api/v1/projects', 200],
  ['POST', '/api/v1/sessions', 201],
  ['GET', '/api/v1/quotes?symbol=AAPL', 200],
  ['PUT', '/api/v1/users/me', 200],
  ['GET', '/health', 200],
  ['POST', '/api/v1/orders', 201],
  ['GET', '/api/v1/watchlist', 304],
  ['DELETE', '/api/v1/cache/feed', 204],
];

function initLog() {
  const log = $('[data-log]');
  if (!log) return;
  let i = 0;
  let timer = 0;

  const push = () => {
    const [method, path, status] = REQUESTS[i++ % REQUESTS.length];
    const ms = 8 + Math.round(Math.random() * 60);
    const line = document.createElement('div');
    line.className = 'log__line';
    line.innerHTML = `<span class="log__method"></span><span class="log__path"></span><span class="log__status"></span><span class="log__ms"></span>`;
    line.children[0].textContent = method;
    line.children[1].textContent = path;
    line.children[2].textContent = status;
    line.children[3].textContent = `${ms}ms`;
    if (status >= 300) line.children[2].classList.add('is-warn');
    log.appendChild(line);
    while (log.children.length > 7) log.firstElementChild.remove();
  };

  for (let k = 0; k < 5; k++) push();
  if (prefersReducedMotion()) return;

  watchVisibility(
    log,
    () => {
      clearInterval(timer);
      timer = setInterval(push, 1100);
    },
    () => clearInterval(timer)
  );
}

/* ------------------------------------------------------------------ DevOps pipeline */
function initPipeline() {
  const root = $('[data-pipeline]');
  const status = $('[data-pipeline-status]');
  if (!root || !status) return;
  const stages = $$('.pipeline__stage', root);
  const track = $('.pipeline__track', root);
  const labels = ['Commit received', 'Building…', 'Running tests…', 'Deploying…'];

  const setProgress = (idx) => track.style.setProperty('--progress', `${(idx / (stages.length - 1)) * 100}%`);

  if (prefersReducedMotion()) {
    stages.forEach((s) => s.classList.add('is-done'));
    setProgress(stages.length - 1);
    status.textContent = 'Deployed — all checks passed';
    return;
  }

  let visible = false;
  let looping = false;

  async function run() {
    if (looping) return;
    looping = true;
    while (visible) {
      stages.forEach((s) => s.classList.remove('is-done', 'is-running'));
      setProgress(0);
      status.textContent = 'Waiting for push';
      await wait(900);
      for (let i = 0; i < stages.length && visible; i++) {
        stages[i].classList.add('is-running');
        status.textContent = labels[i];
        setProgress(i);
        await wait(i === 0 ? 600 : 1100);
        stages[i].classList.remove('is-running');
        stages[i].classList.add('is-done');
      }
      if (!visible) break;
      status.textContent = 'Deployed — all checks passed';
      await wait(2600);
    }
    looping = false;
  }

  watchVisibility(
    root,
    () => {
      visible = true;
      run();
    },
    () => (visible = false)
  );
}

/* ------------------------------------------------------------------ Testing terminal */
const SCRIPT = [
  { type: 'cmd', text: 'run-tests --all' },
  { type: 'out', html: '<span class="t-dim">  collecting suites…</span>' },
  { type: 'out', html: '  <span class="t-pass">✓</span> unit         <span class="t-dim">components · utils · hooks</span>' },
  { type: 'out', html: '  <span class="t-pass">✓</span> integration  <span class="t-dim">api ↔ database</span>' },
  { type: 'out', html: '  <span class="t-pass">✓</span> end-to-end   <span class="t-dim">critical user flows</span>' },
  { type: 'out', html: '' },
  { type: 'out', html: '  <span class="t-ok">All suites passed</span> <span class="t-dim">· ready to ship</span>' },
];

function initTerminal() {
  const body = $('[data-terminal-body]');
  if (!body) return;

  const renderStatic = () => {
    body.innerHTML = SCRIPT.map((l) =>
      l.type === 'cmd' ? `<span class="t-prompt">❯</span> <span class="t-cmd">${l.text}</span>` : l.html
    ).join('\n');
  };

  if (prefersReducedMotion()) {
    renderStatic();
    return;
  }

  let visible = false;
  let running = false;

  async function play() {
    if (running) return;
    running = true;
    while (visible) {
      body.innerHTML = '';
      const caret = document.createElement('span');
      caret.className = 'terminal__caret';

      for (const line of SCRIPT) {
        if (!visible) break;
        if (line.type === 'cmd') {
          const prompt = document.createElement('span');
          prompt.className = 't-prompt';
          prompt.textContent = '❯ ';
          const cmd = document.createElement('span');
          cmd.className = 't-cmd';
          body.append(prompt, cmd, caret);
          await wait(500);
          for (const ch of line.text) {
            cmd.textContent += ch;
            await wait(40 + Math.random() * 50);
          }
          await wait(350);
        } else {
          caret.remove();
          body.insertAdjacentHTML('beforeend', `\n${line.html}`);
          body.appendChild(caret);
          await wait(line.html.includes('✓') ? 520 : 300);
        }
      }
      await wait(3200);
    }
    running = false;
  }

  renderStatic();
  watchVisibility(
    body,
    () => {
      visible = true;
      play();
    },
    () => (visible = false)
  );
}
