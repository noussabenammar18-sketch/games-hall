// بونغ - مضربان وكرة، ضد الكمبيوتر أو لاعبَين
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

const W = 480;
const H = 320;
const PW = 12;
const PH = 74;
const PM = 18;
const BR = 8;
const WIN_SCORE = 7;
const MAX_SPEED = 9.5;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// سرعة الكمبيوتر حسب مستوى الصعوبة
const AI = {
  easy: { speed: 1.9, extra: 0.8, idle: 1.4 },
  medium: { speed: 3.3, extra: 1.3, idle: 2.2 },
  hard: { speed: 4.7, extra: 1.8, idle: 3.0 },
  impossible: { speed: 6.2, extra: 2.2, idle: 3.6 },
};

export const pong = {
  id: 'pong',
  multiplayer: true,
  title: { ar: 'بونغ', en: 'Pong', fr: 'Pong' },
  icon: '🏓',
  desc: {
    ar: 'مضربان وكرة سريعة — ضد الكمبيوتر أو لاعبَين على نفس الجهاز',
    en: 'Two paddles and a fast ball — against the computer or two players on one device',
    fr: 'Deux raquettes et une balle rapide — contre l’ordinateur ou deux joueurs',
  },
  c1: '#22d3ee',
  c2: '#0e7490',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    let diff = getDifficulty();
    root.innerHTML = `
      <div class="pong-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        ${diffBar(diff)}
        <div class="hud">
          <div class="chip gh-chip p1"><span id="pongName1">${T('pg.you')}</span>: <b id="pongS1">0</b></div>
          <div class="chip gh-chip p2"><span id="pongName2">${T('pg.cpu')}</span>: <b id="pongS2">0</b></div>
          <div class="chip">${T('pg.firstTo', { n: WIN_SCORE })}</div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="pongNew">${T('c.restart')}</button>
        </div>
        <div class="canvas-box pong-box">
          <canvas id="pongCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="pongOverlay">
            <div class="overlay-card">
              <h3 id="pongTitle"></h3>
              <button class="btn" id="pongAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint" id="pongHint"></p>
      </div>`;

    const canvas = root.querySelector('#pongCanvas');
    const ctx = canvas.getContext('2d');
    const s1El = root.querySelector('#pongS1');
    const s2El = root.querySelector('#pongS2');
    const name1El = root.querySelector('#pongName1');
    const name2El = root.querySelector('#pongName2');
    const overlay = root.querySelector('#pongOverlay');
    const titleEl = root.querySelector('#pongTitle');
    const hintEl = root.querySelector('#pongHint');

    const left = { y: H / 2 - PH / 2 };
    const right = { y: H / 2 - PH / 2 };
    const ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, speed: 5 };
    let score1 = 0;
    let score2 = 0;
    let running = false;
    let over = false;
    let raf = 0;
    let lastTs = 0;
    let serveTimer = null;
    let destroyed = false;
    const pressed = new Set();
    const pointers = new Map();

    function updateNames() {
      name1El.textContent = mode === 'cpu' ? T('pg.you') : T('c.player1');
      name2El.textContent = mode === 'cpu' ? T('pg.cpu') : T('pg.p2');
      hintEl.textContent = mode === 'cpu' ? T('pg.hintCpu') : T('pg.hint2p');
      root.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      root.querySelector('.diff-bar').hidden = mode !== 'cpu';
    }

    function updateScores() {
      s1El.textContent = String(score1);
      s2El.textContent = String(score2);
    }

    function serve(dir) {
      ball.x = W / 2;
      ball.y = H / 2;
      ball.speed = 5;
      const ang = (Math.random() * 2 - 1) * 0.55;
      ball.vx = dir * ball.speed * Math.cos(ang);
      ball.vy = ball.speed * Math.sin(ang);
    }

    function newGame() {
      clearTimeout(serveTimer);
      serveTimer = null;
      score1 = 0;
      score2 = 0;
      over = false;
      left.y = H / 2 - PH / 2;
      right.y = H / 2 - PH / 2;
      overlay.classList.add('hidden');
      updateScores();
      serve(Math.random() < 0.5 ? -1 : 1);
      running = true;
    }

    function finish(winner) {
      over = true;
      running = false;
      if (mode === 'cpu') {
        if (winner === 1) sfx.win();
        else sfx.lose();
      } else sfx.win();
      if (mode === 'cpu') titleEl.textContent = winner === 1 ? T('pg.winYou') : T('pg.winCpu');
      else titleEl.textContent = winner === 1 ? T('pg.winP1') : T('pg.winP2');
      overlay.classList.remove('hidden');
    }

    function goal(scorer) {
      sfx.goal();
      if (scorer === 1) score1++;
      else score2++;
      updateScores();
      running = false;
      ball.x = W / 2;
      ball.y = H / 2;
      ball.vx = 0;
      ball.vy = 0;
      if (score1 >= WIN_SCORE || score2 >= WIN_SCORE) {
        finish(scorer);
        return;
      }
      const dir = scorer === 1 ? 1 : -1;
      serveTimer = setTimeout(() => {
        if (destroyed || over) return;
        serve(dir);
        running = true;
      }, 750);
    }

    function update(f) {
      const k = (name) => pressed.has(name);
      let d1 = 0;
      if (k('w') || (mode === 'cpu' && k('ArrowUp'))) d1 -= 1;
      if (k('s') || (mode === 'cpu' && k('ArrowDown'))) d1 += 1;
      if (d1) left.y = clamp(left.y + d1 * 5.4 * f, 0, H - PH);

      if (mode === '2p') {
        let d2 = 0;
        if (k('ArrowUp')) d2 -= 1;
        if (k('ArrowDown')) d2 += 1;
        if (d2) right.y = clamp(right.y + d2 * 5.4 * f, 0, H - PH);
      } else {
        const cfg = AI[diff] || AI.medium;
        const center = right.y + PH / 2;
        const aiSpeed = cfg.speed + Math.min(cfg.extra, (ball.speed - 5) * 0.45);
        if (ball.vx > 0) {
          const gap = ball.y - center;
          if (Math.abs(gap) > 5) {
            right.y = clamp(right.y + Math.sign(gap) * Math.min(Math.abs(gap), aiSpeed * f), 0, H - PH);
          }
        } else {
          const home = H / 2 - PH / 2;
          const gap = home - right.y;
          if (Math.abs(gap) > 3) {
            right.y = clamp(right.y + Math.sign(gap) * Math.min(Math.abs(gap), cfg.idle * f), 0, H - PH);
          }
        }
      }

      const dx = ball.vx * f;
      const dy = ball.vy * f;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
      const rx = W - PM - PW;
      for (let s = 0; s < steps; s++) {
        ball.x += dx / steps;
        ball.y += dy / steps;

        if (ball.y - BR < 0) {
          ball.y = BR;
          ball.vy = Math.abs(ball.vy);
          sfx.bounce();
        } else if (ball.y + BR > H) {
          ball.y = H - BR;
          ball.vy = -Math.abs(ball.vy);
          sfx.bounce();
        }

        if (ball.vx < 0 && ball.x - BR <= PM + PW && ball.x - BR >= PM - 8) {
          const cy = left.y + PH / 2;
          if (ball.y >= left.y - BR && ball.y <= left.y + PH + BR) {
            ball.x = PM + PW + BR;
            const rel = clamp((ball.y - cy) / (PH / 2), -1, 1);
            ball.speed = Math.min(MAX_SPEED, ball.speed * 1.045);
            const ang = rel * 0.95;
            ball.vx = ball.speed * Math.cos(ang);
            ball.vy = ball.speed * Math.sin(ang);
            sfx.hit();
          }
        }

        if (ball.vx > 0 && ball.x + BR >= rx && ball.x + BR <= rx + PW + 8) {
          const cy = right.y + PH / 2;
          if (ball.y >= right.y - BR && ball.y <= right.y + PH + BR) {
            ball.x = rx - BR;
            const rel = clamp((ball.y - cy) / (PH / 2), -1, 1);
            ball.speed = Math.min(MAX_SPEED, ball.speed * 1.045);
            const ang = rel * 0.95;
            ball.vx = -ball.speed * Math.cos(ang);
            ball.vy = ball.speed * Math.sin(ang);
            sfx.hit();
          }
        }

        if (ball.x < -BR - 4) {
          goal(2);
          return;
        }
        if (ball.x > W + BR + 4) {
          goal(1);
          return;
        }
      }
    }

    function draw() {
      ctx.fillStyle = '#06121f';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(148,163,184,0.3)';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 12]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 8);
      ctx.lineTo(W / 2, H - 8);
      ctx.stroke();
      ctx.setLineDash([]);

      const drawPaddle = (x, y, color) => {
        ctx.shadowColor = color;
        ctx.shadowBlur = 16;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, PW, PH, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
      };
      drawPaddle(PM, left.y, '#38bdf8');
      drawPaddle(W - PM - PW, right.y, '#f472b6');

      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      const dt = Math.min(ts - lastTs, 40);
      lastTs = ts;
      const f = dt / 16.67;
      if (running && !over) update(f);
      draw();
    }

    const wanted = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 'a', 's', 'd']);
    function normKey(e) {
      return e.key.length === 1 ? e.key.toLowerCase() : e.key;
    }
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = normKey(e);
      if (!wanted.has(k)) return;
      e.preventDefault();
      pressed.add(k);
    }
    function onKeyUp(e) {
      pressed.delete(normKey(e));
    }
    function onBlur() {
      pressed.clear();
    }

    function moveWithPointer(e, side) {
      const rect = canvas.getBoundingClientRect();
      const y = ((e.clientY - rect.top) / rect.height) * H;
      const p = side === 'left' ? left : right;
      p.y = clamp(y - PH / 2, 0, H - PH);
    }
    function pointerSide(e) {
      if (mode === 'cpu') return 'left';
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * W;
      return x < W / 2 ? 'left' : 'right';
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const side = pointerSide(e);
      pointers.set(e.pointerId, side);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      moveWithPointer(e, side);
    });
    canvas.addEventListener('pointermove', (e) => {
      const side = pointers.get(e.pointerId);
      if (side) {
        moveWithPointer(e, side);
        return;
      }
      if (mode === 'cpu' && e.pointerType === 'mouse' && !pointers.size) moveWithPointer(e, 'left');
    });
    const endPointer = (e) => {
      pointers.delete(e.pointerId);
    };
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    root.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        pointers.clear();
        updateNames();
        newGame();
      });
    });
    root.querySelectorAll('.diff-bar .mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (diff === btn.dataset.diff) return;
        sfx.click();
        diff = btn.dataset.diff;
        setDifficulty(diff);
        syncDiffBar(root, diff);
      });
    });
    root.querySelector('#pongAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#pongNew').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    updateNames();
    newGame();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      clearTimeout(serveTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  },
};
