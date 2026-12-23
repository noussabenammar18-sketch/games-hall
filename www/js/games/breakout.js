// كسّار الطوب - اكسر كل الطوب بالمضرب والكرة دون أن تسقط الكرة
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const W = 480;
const H = 560;
const COLS = 8;
const ROWS = 5;
const GAP = 6;
const MARGIN = 18;
const TOP = 52;
const BRICK_H = 22;
const PADDLE_W = 92;
const PADDLE_H = 12;
const PADDLE_Y = H - 34;
const BALL_R = 7;
const ROW_COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
const BEST_KEY = 'hub_breakout_best';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const breakout = {
  id: 'breakout',
  title: { ar: 'كسّار الطوب', en: 'Brick Breaker', fr: 'Casse-briques' },
  icon: '🧱',
  desc: {
    ar: 'حرّك المضرب واكسر كل الطوب بالكرة دون أن تسقط',
    en: 'Move the paddle and break every brick with the ball without losing it',
    fr: 'Déplace la raquette et casse toutes les briques sans perdre la balle',
  },
  c1: '#ec4899',
  c2: '#831843',
  mount(root) {
    root.innerHTML = `
      <div class="br-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="brScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="brBest">0</b></div>
          <div class="chip" id="brLives">❤️❤️❤️</div>
          <div class="chip">${T('br.level')}: <b id="brLevel">1</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="brRestart">${T('c.restart')}</button>
        </div>
        <div class="ttt-status" id="brStatus"></div>
        <div class="canvas-box br-box">
          <canvas id="brCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="brOverlay">
            <div class="overlay-card">
              <h3 id="brTitle"></h3>
              <p id="brMsg"></p>
              <button class="btn" id="brAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint">${T('br.hint')}</p>
      </div>`;

    const canvas = root.querySelector('#brCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = root.querySelector('#brScore');
    const bestEl = root.querySelector('#brBest');
    const livesEl = root.querySelector('#brLives');
    const levelEl = root.querySelector('#brLevel');
    const statusEl = root.querySelector('#brStatus');
    const overlay = root.querySelector('#brOverlay');
    const overTitle = root.querySelector('#brTitle');
    const overMsg = root.querySelector('#brMsg');

    const ball = { x: W / 2, y: 0, vx: 0, vy: 0 };
    let bricks = [];
    let paddleX = W / 2 - PADDLE_W / 2;
    let ballOnPaddle = true;
    let speed = 4.4;
    let lives = 3;
    let score = 0;
    let level = 1;
    let over = false;
    let raf = 0;
    let lastTs = 0;
    let destroyed = false;
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      best = 0;
    }
    const pressed = new Set();

    function updateHud() {
      scoreEl.textContent = String(score);
      bestEl.textContent = String(best);
      levelEl.textContent = String(level);
      livesEl.textContent = '❤️'.repeat(Math.max(0, lives));
      statusEl.textContent = ballOnPaddle && !over ? T('br.tapStart') : '';
    }

    function buildBricks() {
      const usable = W - MARGIN * 2 - GAP * (COLS - 1);
      const bw = usable / COLS;
      bricks = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          bricks.push({
            x: MARGIN + c * (bw + GAP),
            y: TOP + r * (BRICK_H + GAP),
            w: bw,
            h: BRICK_H,
            color: ROW_COLORS[r % ROW_COLORS.length],
            alive: true,
          });
        }
      }
    }

    function resetBall() {
      ballOnPaddle = true;
      ball.vx = 0;
      ball.vy = 0;
      ball.x = paddleX + PADDLE_W / 2;
      ball.y = PADDLE_Y - BALL_R - 1;
      updateHud();
    }

    function launch() {
      if (over || !ballOnPaddle) return;
      sfx.launch();
      ballOnPaddle = false;
      const ang = (Math.random() * 2 - 1) * 0.5;
      ball.vx = speed * Math.sin(ang);
      ball.vy = -speed * Math.cos(ang);
      statusEl.textContent = '';
    }

    function newGame() {
      score = 0;
      lives = 3;
      level = 1;
      speed = 4.4;
      over = false;
      paddleX = W / 2 - PADDLE_W / 2;
      overlay.classList.add('hidden');
      buildBricks();
      resetBall();
      updateHud();
    }

    function gameOver() {
      over = true;
      sfx.lose();
      if (score > best) {
        best = score;
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) {
          /* ignore */
        }
      }
      updateHud();
      overTitle.textContent = T('br.over');
      overMsg.textContent = T('br.overMsg', { score, level });
      overlay.classList.remove('hidden');
    }

    function update(f) {
      let dir = 0;
      if (pressed.has('ArrowLeft') || pressed.has('a')) dir -= 1;
      if (pressed.has('ArrowRight') || pressed.has('d')) dir += 1;
      if (dir) paddleX = clamp(paddleX + dir * 7 * f, 0, W - PADDLE_W);

      if (ballOnPaddle) {
        ball.x = paddleX + PADDLE_W / 2;
        ball.y = PADDLE_Y - BALL_R - 1;
        return;
      }

      const dx = ball.vx * f;
      const dy = ball.vy * f;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
      for (let s = 0; s < steps; s++) {
        const px = ball.x;
        const py = ball.y;
        ball.x += dx / steps;
        ball.y += dy / steps;

        if (ball.x - BALL_R < 0) {
          ball.x = BALL_R;
          ball.vx = Math.abs(ball.vx);
          sfx.bounce();
        } else if (ball.x + BALL_R > W) {
          ball.x = W - BALL_R;
          ball.vx = -Math.abs(ball.vx);
          sfx.bounce();
        }
        if (ball.y - BALL_R < 0) {
          ball.y = BALL_R;
          ball.vy = Math.abs(ball.vy);
          sfx.bounce();
        }

        // المضرب
        if (
          ball.vy > 0 &&
          ball.y + BALL_R >= PADDLE_Y &&
          ball.y - BALL_R <= PADDLE_Y + PADDLE_H &&
          ball.x >= paddleX - BALL_R &&
          ball.x <= paddleX + PADDLE_W + BALL_R
        ) {
          const rel = clamp((ball.x - (paddleX + PADDLE_W / 2)) / (PADDLE_W / 2), -1, 1);
          const ang = rel * 1.0;
          ball.vx = speed * Math.sin(ang);
          ball.vy = -speed * Math.cos(ang);
          ball.y = PADDLE_Y - BALL_R;
          sfx.hit();
        }

        // الطوب
        for (const b of bricks) {
          if (!b.alive) continue;
          const cx = clamp(ball.x, b.x, b.x + b.w);
          const cy = clamp(ball.y, b.y, b.y + b.h);
          const ddx = ball.x - cx;
          const ddy = ball.y - cy;
          if (ddx * ddx + ddy * ddy > BALL_R * BALL_R) continue;
          b.alive = false;
          sfx.brick();
          score += 10;
          scoreEl.textContent = String(score);
          if (score > best) {
            best = score;
            bestEl.textContent = String(best);
          }
          if (py <= b.y || py >= b.y + b.h) {
            ball.vy = -ball.vy;
            ball.y = py;
          } else {
            ball.vx = -ball.vx;
            ball.x = px;
          }
          break;
        }

        // سقوط الكرة
        if (ball.y - BALL_R > H) {
          lives--;
          if (lives <= 0) {
            gameOver();
            return;
          }
          sfx.fall();
          resetBall();
          return;
        }
      }

      // انتهاء المستوى
      if (bricks.every((b) => !b.alive)) {
        level++;
        sfx.level();
        speed = Math.min(8.4, speed + 0.5);
        buildBricks();
        resetBall();
        levelEl.textContent = String(level);
        updateHud();
      }
    }

    function draw() {
      ctx.fillStyle = '#071021';
      ctx.fillRect(0, 0, W, H);

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 5);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 14;
      const grad = ctx.createLinearGradient(paddleX, 0, paddleX + PADDLE_W, 0);
      grad.addColorStop(0, '#22d3ee');
      grad.addColorStop(1, '#818cf8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(paddleX, PADDLE_Y, PADDLE_W, PADDLE_H, 6);
      ctx.fill();

      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      const dt = Math.min(ts - lastTs, 40);
      lastTs = ts;
      const f = dt / 16.67;
      if (!over) update(f);
      draw();
    }

    const wanted = new Set(['ArrowLeft', 'ArrowRight', 'a', 'd', ' ']);
    function normKey(e) {
      return e.key.length === 1 ? e.key.toLowerCase() : e.key;
    }
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = normKey(e);
      if (!wanted.has(k)) return;
      e.preventDefault();
      if (k === ' ') {
        launch();
        return;
      }
      pressed.add(k);
    }
    function onKeyUp(e) {
      pressed.delete(normKey(e));
    }
    function onBlur() {
      pressed.clear();
    }

    function pointerX(e) {
      const rect = canvas.getBoundingClientRect();
      return clamp(((e.clientX - rect.left) / rect.width) * W, 0, W);
    }
    function movePaddleTo(x) {
      paddleX = clamp(x - PADDLE_W / 2, 0, W - PADDLE_W);
      if (ballOnPaddle) {
        ball.x = paddleX + PADDLE_W / 2;
        ball.y = PADDLE_Y - BALL_R - 1;
      }
    }

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      movePaddleTo(pointerX(e));
      launch();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && e.buttons === 0) return;
      movePaddleTo(pointerX(e));
    });

    root.querySelector('#brRestart').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#brAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    newGame();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  },
};
