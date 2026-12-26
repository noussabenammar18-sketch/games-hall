// تتريس — رتّب المكعبات المتساقطة وأكمل الصفوف دون أن تصل إلى الأعلى
import { T, getLang } from '../i18n.js';
import { sfx } from '../sfx.js';

const COLS = 10;
const ROWS = 20;
const CELL = 30;
const W = COLS * CELL;
const H = ROWS * CELL;
const BEST_KEY = 'hub_tetris_best';
const LOCS = ['ar', 'en', 'fr'];
const TXT = {
  level: ['المستوى', 'Level', 'Niveau'],
  lines: ['الصفوف', 'Lines', 'Lignes'],
  over: ['انتهت اللعبة', 'Game over', 'Partie terminée'],
  overMsg: ['{score} نقطة • {lines} صفاً', '{score} points • {lines} lines', '{score} points • {lines} lignes'],
  newBest: ['🎉 رقم قياسي جديد!', '🎉 New best score!', '🎉 Nouveau record !'],
  hint: ['أكمل الصفوف: ← → للتحرك، ↑ للتدوير، ↓ للإنزال، مسافة للإنزال السريع', 'Complete rows: ← → to move, ↑ to rotate, ↓ to drop, Space to hard drop', 'Complète les lignes : ← → pour bouger, ↑ pour tourner, ↓ pour descendre, Espace pour lâcher'],
};
function rc(key, vars) {
  const row = TXT[key];
  let s = row ? row[LOCS.indexOf(getLang())] || row[1] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s;
}

// تنسيقات اللعبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('tetrisStyles')) {
  const st = document.createElement('style');
  st.id = 'tetrisStyles';
  st.textContent =
    '.tet-wrap{display:flex;flex-direction:column;align-items:center;width:100%}' +
    '.tet-wrap .hud,.tet-wrap .hint{width:100%;max-width:360px}' +
    '.tet-box{max-width:300px;aspect-ratio:1/2;margin:0 auto}' +
    '.tet-pad{display:flex;justify-content:center;gap:10px;direction:ltr;margin-top:12px}' +
    '.tet-pad button{min-width:56px;height:52px;font-size:20px;touch-action:none;user-select:none;-webkit-user-select:none}';
  document.head.appendChild(st);
}

// أشكال المكعبات: لكل شكل حالات الدوران
const SHAPES = {
  I: [[[1, 1, 1, 1]], [[1], [1], [1], [1]]],
  J: [[[1, 0, 0], [1, 1, 1]], [[0, 1], [0, 1], [1, 1]], [[1, 1, 1], [0, 0, 1]], [[1, 1], [1, 0], [1, 0]]],
  L: [[[0, 0, 1], [1, 1, 1]], [[1, 0], [1, 0], [1, 1]], [[1, 1, 1], [1, 0, 0]], [[1, 1], [0, 1], [0, 1]]],
  O: [[[1, 1], [1, 1]]],
  S: [[[0, 1, 1], [1, 1, 0]], [[1, 0], [1, 1], [0, 1]]],
  T: [[[0, 1, 0], [1, 1, 1]], [[1, 0], [1, 1], [1, 0]], [[1, 1, 1], [0, 1, 0]], [[0, 1], [1, 1], [0, 1]]],
  Z: [[[1, 1, 0], [0, 1, 1]], [[0, 1], [1, 1], [1, 0]]],
};
const COLORS = { I: '#22d3ee', J: '#3b82f6', L: '#f59e0b', O: '#facc15', S: '#4ade80', T: '#a855f7', Z: '#ef4444' };
const TYPES = Object.keys(SHAPES);
const LINE_SCORE = [0, 100, 300, 500, 800];

export const tetris = {
  id: 'tetris',
  multiplayer: false,
  title: { ar: 'المكعبات المتساقطة', en: 'Falling Blocks', fr: 'Blocs tombants' },
  icon: '🧩',
  desc: {
    ar: 'رتّب المكعبات المتساقطة وأكمل الصفوف قبل أن تصل إلى الأعلى',
    en: 'Arrange the falling blocks and complete rows before they reach the top',
    fr: 'Range les blocs qui tombent et complète les lignes avant le haut',
  },
  c1: '#0ea5e9',
  c2: '#0c4a6e',
  mount(root) {
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      best = 0;
    }
    root.innerHTML = `
      <div class="tet-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="tetScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="tetBest">${best}</b></div>
          <div class="chip">${rc('lines')}: <b id="tetLines">0</b></div>
          <div class="chip">${rc('level')}: <b id="tetLevel">1</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="tetNew">${T('c.restart')}</button>
        </div>
        <div class="canvas-box tet-box">
          <canvas id="tetCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="tetOverlay">
            <div class="overlay-card">
              <h3 id="tetTitle"></h3>
              <p id="tetMsg"></p>
              <button class="btn" id="tetAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <div class="tet-pad">
          <button class="btn ghost" data-act="left" aria-label="${T('dr.left')}">◀</button>
          <button class="btn ghost" data-act="rotate" aria-label="rotate">🔄</button>
          <button class="btn ghost" data-act="right" aria-label="${T('dr.right')}">▶</button>
          <button class="btn ghost" data-act="down" aria-label="down">▼</button>
        </div>
        <p class="hint">${rc('hint')}</p>
      </div>`;

    const canvas = root.querySelector('#tetCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = root.querySelector('#tetScore');
    const bestEl = root.querySelector('#tetBest');
    const linesEl = root.querySelector('#tetLines');
    const levelEl = root.querySelector('#tetLevel');
    const overlay = root.querySelector('#tetOverlay');
    const overTitle = root.querySelector('#tetTitle');
    const overMsg = root.querySelector('#tetMsg');

    let board = [];
    let piece = null;
    let score = 0;
    let lines = 0;
    let level = 1;
    let dropInterval = 0.8;
    let dropAcc = 0;
    let over = false;
    let destroyed = false;
    let raf = 0;
    let lastTs = 0;
    let bag = [];

    function nextType() {
      if (!bag.length) {
        bag = TYPES.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop();
    }

    function matrixOf(type, r) {
      const states = SHAPES[type];
      return states[r % states.length];
    }

    function fits(type, r, px, py) {
      const m = matrixOf(type, r);
      for (let y = 0; y < m.length; y++) {
        for (let x = 0; x < m[y].length; x++) {
          if (!m[y][x]) continue;
          const bx = px + x;
          const by = py + y;
          if (bx < 0 || bx >= COLS || by >= ROWS) return false;
          if (by >= 0 && board[by][bx]) return false;
        }
      }
      return true;
    }

    function updateHud() {
      scoreEl.textContent = String(score);
      linesEl.textContent = String(lines);
      levelEl.textContent = String(level);
    }

    function spawn() {
      const type = nextType();
      const m = matrixOf(type, 0);
      piece = { type, r: 0, x: Math.floor((COLS - m[0].length) / 2), y: 0 };
      if (!fits(piece.type, piece.r, piece.x, piece.y)) gameOver();
    }

    function lockPiece() {
      const m = matrixOf(piece.type, piece.r);
      for (let y = 0; y < m.length; y++) {
        for (let x = 0; x < m[y].length; x++) {
          if (!m[y][x]) continue;
          const by = piece.y + y;
          const bx = piece.x + x;
          if (by >= 0) board[by][bx] = COLORS[piece.type];
        }
      }
      let cleared = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(Boolean)) {
          board.splice(y, 1);
          board.unshift(new Array(COLS).fill(null));
          cleared++;
          y++;
        }
      }
      if (cleared) {
        lines += cleared;
        score += LINE_SCORE[cleared] * level;
        level = 1 + Math.floor(lines / 10);
        dropInterval = Math.max(0.1, 0.8 - (level - 1) * 0.07);
        if (cleared === 4) sfx.level();
        else sfx.brick();
      } else sfx.place();
      updateHud();
      spawn();
    }

    function step() {
      if (!piece || over) return;
      if (fits(piece.type, piece.r, piece.x, piece.y + 1)) piece.y++;
      else lockPiece();
    }

    function move(dx) {
      if (!piece || over) return;
      if (fits(piece.type, piece.r, piece.x + dx, piece.y)) {
        piece.x += dx;
        sfx.move();
      }
    }

    function rotate() {
      if (!piece || over) return;
      const nr = (piece.r + 1) % SHAPES[piece.type].length;
      for (const off of [0, -1, 1, -2, 2]) {
        if (fits(piece.type, nr, piece.x + off, piece.y)) {
          piece.r = nr;
          piece.x += off;
          sfx.select();
          return;
        }
      }
    }

    function softDrop() {
      if (!piece || over) return;
      if (fits(piece.type, piece.r, piece.x, piece.y + 1)) {
        piece.y++;
        score++;
        updateHud();
      } else lockPiece();
    }

    function hardDrop() {
      if (!piece || over) return;
      let n = 0;
      while (fits(piece.type, piece.r, piece.x, piece.y + 1)) {
        piece.y++;
        n++;
      }
      if (n) {
        score += n;
        updateHud();
      }
      lockPiece();
    }

    function gameOver() {
      over = true;
      piece = null;
      const isBest = score > best;
      if (isBest) {
        best = score;
        bestEl.textContent = String(best);
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) {
          /* ignore */
        }
        sfx.win();
      } else sfx.lose();
      overTitle.textContent = isBest ? rc('newBest') : rc('over');
      overMsg.textContent = rc('overMsg', { score, lines });
      overlay.classList.remove('hidden');
    }

    function newGame() {
      board = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
      score = 0;
      lines = 0;
      level = 1;
      dropInterval = 0.8;
      dropAcc = 0;
      over = false;
      bag = [];
      piece = null;
      overlay.classList.add('hidden');
      updateHud();
      spawn();
    }

    function drawCell(bx, by, color) {
      if (by < 0) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(bx * CELL + 1.5, by * CELL + 1.5, CELL - 3, CELL - 3, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(bx * CELL + 5, by * CELL + 5, CELL - 10, 4);
    }

    function draw() {
      ctx.fillStyle = '#071021';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(148,163,184,0.08)';
      ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, H);
        ctx.stroke();
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(W, y * CELL);
        ctx.stroke();
      }
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (board[y] && board[y][x]) drawCell(x, y, board[y][x]);
        }
      }
      if (piece && !over) {
        const m = matrixOf(piece.type, piece.r);
        for (let y = 0; y < m.length; y++) {
          for (let x = 0; x < m[y].length; x++) {
            if (m[y][x]) drawCell(piece.x + x, piece.y + y, COLORS[piece.type]);
          }
        }
      }
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      if (!over && piece) {
        dropAcc += dt;
        while (dropAcc >= dropInterval) {
          dropAcc -= dropInterval;
          step();
          if (over) break;
        }
      }
      draw();
    }

    const ACTIONS = { left: () => move(-1), right: () => move(1), rotate, down: softDrop, drop: hardDrop };
    const keyMap = {
      ArrowLeft: 'left',
      a: 'left',
      ArrowRight: 'right',
      d: 'right',
      ArrowUp: 'rotate',
      w: 'rotate',
      ArrowDown: 'down',
      s: 'down',
      ' ': 'drop',
    };
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const act = keyMap[k];
      if (!act) return;
      e.preventDefault();
      if (over) return;
      ACTIONS[act]();
    }

    root.querySelectorAll('.tet-pad button').forEach((btn) => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (over) return;
        ACTIONS[btn.dataset.act]();
      });
    });
    root.querySelector('#tetNew').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#tetAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    document.addEventListener('keydown', onKeyDown);

    newGame();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
    };
  },
};
