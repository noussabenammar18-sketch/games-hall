// لعبة الثعبان
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
const COLS = 22;
const ROWS = 22;
const CELL = 20; // 440px
const SIZE = COLS * CELL;

export const snake = {
  id: 'snake',
  title: { ar: 'الثعبان', en: 'Snake', fr: 'Serpent' },
  icon: '🐍',
  desc: {
    ar: 'اجمع التفاح وانمُ، ولا تصطدم بالحواف أو بنفسك',
    en: 'Eat apples and grow. Do not hit the walls or yourself',
    fr: 'Mange des pommes et grandis. Ne touche ni les murs ni ton corps',
  },
  c1: '#16a34a',
  c2: '#065f46',
  mount(root) {
    root.innerHTML = `
      <div class="snake-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="snScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="snBest">0</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="snPause">${T('c.pause')}</button>
          <button class="btn small" id="snRestartTop">${T('c.restart')}</button>
        </div>
        <div class="canvas-box">
          <canvas id="snCanvas" width="${SIZE}" height="${SIZE}"></canvas>
          <div class="overlay hidden" id="snOverlay">
            <div class="overlay-card">
              <h3 id="snTitle"></h3>
              <p id="snMsg"></p>
              <button class="btn" id="snRestart">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint">${T('sn.hint')}</p>
        <div class="dpad">
          <div class="row"><button data-dir="up" aria-label="أعلى">▲</button></div>
          <div class="row">
            <button data-dir="left" aria-label="يسار">◀</button>
            <button data-dir="down" aria-label="أسفل">▼</button>
            <button data-dir="right" aria-label="يمين">▶</button>
          </div>
        </div>
      </div>`;

    const canvas = root.querySelector('#snCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = root.querySelector('#snScore');
    const bestEl = root.querySelector('#snBest');
    const overlay = root.querySelector('#snOverlay');
    const titleEl = root.querySelector('#snTitle');
    const msgEl = root.querySelector('#snMsg');
    const pauseBtn = root.querySelector('#snPause');

    let best = Number(localStorage.getItem('hub_snake_best') || 0);
    bestEl.textContent = best;

    let body, dir, nextDirs, food, score, alive, paused, stepMs, acc, last, raf, tickTimer;

    function reset() {
      const mid = Math.floor(ROWS / 2);
      body = [
        { x: 6, y: mid },
        { x: 5, y: mid },
        { x: 4, y: mid },
      ];
      dir = { x: 1, y: 0 };
      nextDirs = [];
      score = 0;
      alive = true;
      paused = false;
      stepMs = 135;
      acc = 0;
      last = 0;
      scoreEl.textContent = 0;
      pauseBtn.textContent = T('c.pause');
      overlay.classList.add('hidden');
      spawnFood();
      draw();
    }

    function spawnFood() {
      let ok = false;
      while (!ok) {
        food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) };
        ok = !body.some((s) => s.x === food.x && s.y === food.y);
      }
    }

    function queueDir(nx, ny) {
      if (!alive || paused) return;
      const lastDir = nextDirs.length ? nextDirs[nextDirs.length - 1] : dir;
      if (lastDir.x === -nx && lastDir.y === -ny) return; // لا يمكن الرجوع للخلف
      if (lastDir.x === nx && lastDir.y === ny) return;
      if (nextDirs.length < 2) nextDirs.push({ x: nx, y: ny });
    }

    const dirMap = {
      up: [0, -1],
      down: [0, 1],
      left: [-1, 0],
      right: [1, 0],
      w: [0, -1],
      s: [0, 1],
      a: [-1, 0],
      d: [1, 0],
    };

    function onKey(e) {
      const k = e.key.toLowerCase();
      if (k === ' ') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (!(k in dirMap)) return;
      e.preventDefault();
      queueDir(...dirMap[k]);
    }

    function togglePause() {
      if (!alive) return;
      sfx.click();
      paused = !paused;
      pauseBtn.textContent = paused ? T('c.resume') : T('c.pause');
      if (paused) {
        overlay.classList.remove('hidden');
        titleEl.textContent = T('sn.pausedTitle');
        msgEl.textContent = T('c.pauseHint');
        root.querySelector('#snRestart').classList.remove('hidden');
      } else {
        overlay.classList.add('hidden');
      }
    }

    function gameOver(reason) {
      alive = false;
      sfx.lose();
      if (score > best) {
        best = score;
        localStorage.setItem('hub_snake_best', String(best));
        bestEl.textContent = best;
      }
      titleEl.textContent = T('sn.over');
      const record = score >= best && score > 0 ? T('sn.record') : '';
      msgEl.textContent = T('sn.msg', { reason, score, record });
      overlay.classList.remove('hidden');
    }

    function step() {
      if (nextDirs.length) dir = nextDirs.shift();
      const head = { x: body[0].x + dir.x, y: body[0].y + dir.y };
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
        gameOver(T('sn.wall'));
        return;
      }
      const eating = head.x === food.x && head.y === food.y;
      // اصطدام بالجسم (الذيل يتحرك إلا عند الأكل)
      const limit = eating ? body.length : body.length - 1;
      for (let i = 0; i < limit; i++) {
        if (body[i].x === head.x && body[i].y === head.y) {
          gameOver(T('sn.self'));
          return;
        }
      }
      body.unshift(head);
      if (eating) {
        sfx.eat();
        score += 10;
        scoreEl.textContent = score;
        if (score > best) bestEl.textContent = score;
        if (stepMs > 70) stepMs -= 4;
        spawnFood();
      } else {
        body.pop();
      }
    }

    function draw() {
      // الخلفية
      ctx.fillStyle = '#0a1220';
      ctx.fillRect(0, 0, SIZE, SIZE);
      // شبكة خفيفة
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let i = 1; i < COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(SIZE, i * CELL);
        ctx.stroke();
      }
      // التفاح
      const fx = food.x * CELL + CELL / 2;
      const fy = food.y * CELL + CELL / 2;
      ctx.beginPath();
      ctx.arc(fx, fy, CELL * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = 'rgba(239,68,68,0.7)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(fx - 3, fy - 3, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();
      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx + 1, fy - CELL * 0.34);
      ctx.lineTo(fx + 5, fy - CELL * 0.52);
      ctx.stroke();

      // الثعبان
      for (let i = body.length - 1; i >= 0; i--) {
        const s = body[i];
        const t = i / Math.max(1, body.length - 1);
        const pad = 1.5;
        const x = s.x * CELL + pad;
        const y = s.y * CELL + pad;
        const w = CELL - pad * 2;
        ctx.fillStyle = i === 0 ? '#4ade80' : `rgb(${Math.round(34 + 40 * t)}, ${Math.round(197 - 70 * t)}, ${Math.round(94 - 20 * t)})`;
        ctx.beginPath();
        ctx.roundRect(x, y, w, w, i === 0 ? 7 : 5);
        ctx.fill();
        if (i === 0) {
          // عيون
          const cx = x + w / 2;
          const cy = y + w / 2;
          const ex = dir.x * 3;
          const ey = dir.y * 3;
          const ox = dir.x === 0 ? 3.5 : 0;
          const oy = dir.y === 0 ? 3.5 : 0;
          ctx.fillStyle = '#0a1220';
          for (const sgn of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(cx + ex + ox * sgn, cy + ey + oy * sgn, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      let dt = ts - last;
      last = ts;
      if (dt > 100) dt = 100;
      if (alive && !paused) {
        acc += dt;
        while (acc >= stepMs) {
          acc -= stepMs;
          step();
          if (!alive) break;
        }
      }
      if (alive) draw();
    }

    // أحداث
    document.addEventListener('keydown', onKey);
    const onDpad = (e) => {
      const b = e.target.closest('button[data-dir]');
      if (!b) return;
      queueDir(...dirMap[b.dataset.dir]);
    };
    root.querySelector('.dpad').addEventListener('click', onDpad);
    const onRestart = () => {
      sfx.click();
      reset();
    };
    root.querySelector('#snRestart').addEventListener('click', onRestart);
    root.querySelector('#snRestartTop').addEventListener('click', onRestart);
    pauseBtn.addEventListener('click', togglePause);

    // سحب بالإصبع
    let touchStart = null;
    canvas.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    canvas.addEventListener('touchend', (e) => {
      if (!touchStart) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      touchStart = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
      else queueDir(0, dy > 0 ? 1 : -1);
    }, { passive: true });

    reset();
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      if (tickTimer) clearInterval(tickTimer);
      document.removeEventListener('keydown', onKey);
    };
  },
};
