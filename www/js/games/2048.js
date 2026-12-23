// 2048 - حرّك المربعات وادمج المتشابه منها للوصول إلى 2048
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const N = 4;
const BEST_KEY = 'hub_2048_best';

function slideLine(line) {
  const nums = line.filter(Boolean);
  const out = [];
  let gain = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === nums[i + 1]) {
      out.push(nums[i] * 2);
      gain += nums[i] * 2;
      i++;
    } else {
      out.push(nums[i]);
    }
  }
  while (out.length < N) out.push(0);
  return { line: out, gain };
}

function colorClass(v) {
  return v <= 2048 ? `v${v}` : 'vbig';
}

export const game2048 = {
  id: '2048',
  title: { ar: '2048', en: '2048', fr: '2048' },
  icon: '🔢',
  desc: {
    ar: 'حرّك المربعات وادمج المتشابه منها للوصول إلى 2048',
    en: 'Slide the tiles and merge matching numbers to reach 2048',
    fr: 'Glisse les tuiles et fusionne les nombres pour atteindre 2048',
  },
  c1: '#f59e0b',
  c2: '#78350f',
  mount(root) {
    root.innerHTML = `
      <div class="g2048-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="tScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="tBest">0</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="tNew">${T('c.newGame')}</button>
        </div>
        <div class="ttt-status" id="tStatus"></div>
        <div class="g2048-board-wrap">
          <div class="g2048-board" id="tBoard"></div>
          <div class="overlay hidden" id="tOverlay">
            <div class="overlay-card">
              <h3 id="tOverTitle"></h3>
              <p id="tOverMsg"></p>
              <button class="btn" id="tAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint">${T('t2048.hint')}</p>
        <div class="dpad">
          <div class="row"><button data-dir="up">▲</button></div>
          <div class="row">
            <button data-dir="left">◀</button>
            <button data-dir="down">▼</button>
            <button data-dir="right">▶</button>
          </div>
        </div>
      </div>`;

    const boardEl = root.querySelector('#tBoard');
    const scoreEl = root.querySelector('#tScore');
    const bestEl = root.querySelector('#tBest');
    const statusEl = root.querySelector('#tStatus');
    const overlay = root.querySelector('#tOverlay');
    const overTitle = root.querySelector('#tOverTitle');
    const overMsg = root.querySelector('#tOverMsg');

    let board = Array(N * N).fill(0);
    let score = 0;
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      best = 0;
    }
    let won = false;
    let over = false;
    let destroyed = false;

    function canMove() {
      for (let i = 0; i < board.length; i++) {
        if (!board[i]) return true;
        const r = Math.floor(i / N);
        const c = i % N;
        if (c < N - 1 && board[i] === board[i + 1]) return true;
        if (r < N - 1 && board[i] === board[i + N]) return true;
      }
      return false;
    }

    function spawn() {
      const empty = [];
      for (let i = 0; i < board.length; i++) if (!board[i]) empty.push(i);
      if (!empty.length) return;
      const i = empty[Math.floor(Math.random() * empty.length)];
      board[i] = Math.random() < 0.9 ? 2 : 4;
    }

    function paint() {
      boardEl.innerHTML = board
        .map((v) => `<div class="g2048-cell">${v ? `<div class="g2048-tile ${colorClass(v)}">${v}</div>` : ''}</div>`)
        .join('');
    }

    function move(dir) {
      if (over || destroyed) return;
      const before = board.join(',');
      let gain = 0;
      if (dir === 'left' || dir === 'right') {
        for (let r = 0; r < N; r++) {
          let line = board.slice(r * N, r * N + N);
          if (dir === 'right') line.reverse();
          const res = slideLine(line);
          gain += res.gain;
          if (dir === 'right') res.line.reverse();
          for (let c = 0; c < N; c++) board[r * N + c] = res.line[c];
        }
      } else {
        for (let c = 0; c < N; c++) {
          let line = [board[c], board[N + c], board[2 * N + c], board[3 * N + c]];
          if (dir === 'down') line.reverse();
          const res = slideLine(line);
          gain += res.gain;
          if (dir === 'down') res.line.reverse();
          for (let r = 0; r < N; r++) board[r * N + c] = res.line[r];
        }
      }
      if (board.join(',') === before) return;
      if (gain > 0) sfx.merge();
      else sfx.move();
      score += gain;
      if (score > best) {
        best = score;
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) {
          /* ignore */
        }
      }
      scoreEl.textContent = String(score);
      bestEl.textContent = String(best);
      spawn();
      paint();
      if (!won && board.some((v) => v >= 2048)) {
        won = true;
        statusEl.textContent = T('t2048.win');
        sfx.win();
      }
      if (!canMove()) {
        over = true;
        sfx.lose();
        overTitle.textContent = T('t2048.over');
        overMsg.textContent = T('t2048.overMsg', { score });
        overlay.classList.remove('hidden');
      }
    }

    const keyMap = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
      a: 'left',
      d: 'right',
      w: 'up',
      s: 'down',
    };
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const d = keyMap[k];
      if (!d) return;
      e.preventDefault();
      move(d);
    }

    let touchStart = null;
    boardEl.addEventListener(
      'touchstart',
      (e) => {
        const t = e.touches[0];
        if (t) touchStart = { x: t.clientX, y: t.clientY };
      },
      { passive: true }
    );
    boardEl.addEventListener(
      'touchend',
      (e) => {
        if (!touchStart) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
      },
      { passive: true }
    );

    root.querySelector('.dpad').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-dir]');
      if (b) move(b.dataset.dir);
    });

    function newGame() {
      board = Array(N * N).fill(0);
      score = 0;
      won = false;
      over = false;
      scoreEl.textContent = '0';
      bestEl.textContent = String(best);
      statusEl.textContent = '';
      overlay.classList.add('hidden');
      spawn();
      spawn();
      paint();
    }

    document.addEventListener('keydown', onKey);
    root.querySelector('#tNew').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#tAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    newGame();

    return () => {
      destroyed = true;
      document.removeEventListener('keydown', onKey);
    };
  },
};
