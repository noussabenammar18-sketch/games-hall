// أربعة على التوالي - لاعب ضد الكمبيوتر أو لاعبَين على نفس الجهاز
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const COLS = 7;
const ROWS = 6;

function newGrid() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function dropRow(grid, c) {
  for (let r = ROWS - 1; r >= 0; r--) if (!grid[r][c]) return r;
  return -1;
}

function winsAt(grid, r, c, p) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (const [dr, dc] of dirs) {
    const cells = [[r, c]];
    for (const s of [1, -1]) {
      let rr = r + dr * s;
      let cc = c + dc * s;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && grid[rr][cc] === p) {
        cells.push([rr, cc]);
        rr += dr * s;
        cc += dc * s;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

function cpuPick(grid, me, foe) {
  const valid = [];
  for (let c = 0; c < COLS; c++) if (dropRow(grid, c) >= 0) valid.push(c);
  const winsWith = (c, p) => {
    const r = dropRow(grid, c);
    if (r < 0) return false;
    grid[r][c] = p;
    const w = !!winsAt(grid, r, c, p);
    grid[r][c] = 0;
    return w;
  };
  // فوز فوري
  for (const c of valid) if (winsWith(c, me)) return c;
  // إيقاف فوز الخصم
  for (const c of valid) if (winsWith(c, foe)) return c;
  // الأقرب للوسط
  const order = [...valid].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3));
  return order[0];
}

export const connect4 = {
  id: 'connect4',
  multiplayer: true,
  title: { ar: 'أربعة على التوالي', en: 'Connect Four', fr: 'Puissance 4' },
  icon: '🔴',
  desc: {
    ar: 'أسقط قطعك وصفّ أربعاً على التوالي — ضد الكمبيوتر أو مع صديق',
    en: 'Drop your pieces and line up four — against the computer or a friend',
    fr: 'Lâche tes jetons et aligne-en quatre — contre l’ordinateur ou un ami',
  },
  c1: '#ef4444',
  c2: '#7f1d1d',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    root.innerHTML = `
      <div class="c4-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        <div class="ttt-status" id="c4Status"></div>
        <div class="c4-grid" id="c4Grid"></div>
        <button class="btn" id="c4New">${T('c.newGame')}</button>
        <p class="hint">${T('c4.hint')}</p>
      </div>`;

    const gridEl = root.querySelector('#c4Grid');
    const statusEl = root.querySelector('#c4Status');

    let grid = newGrid();
    let turn = 1;
    let over = false;
    let lock = false;
    let aiTimer = null;
    let destroyed = false;
    let winCells = [];

    function statusTurn() {
      statusEl.classList.remove('win');
      if (mode === 'cpu') statusEl.textContent = T('c4.yourTurn');
      else statusEl.textContent = turn === 1 ? T('c4.turn1') : T('c4.turn2');
    }

    function paint() {
      let html = '';
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = grid[r][c];
          const isWin = winCells.some(([wr, wc]) => wr === r && wc === c);
          html += `<button class="c4-cell ${v === 1 ? 'p1' : v === 2 ? 'p2' : ''} ${isWin ? 'win' : ''}" data-c="${c}" aria-label="${c + 1}"></button>`;
        }
      }
      gridEl.innerHTML = html;
    }

    function finish(winner) {
      over = true;
      lock = false;
      if (winner === 0) sfx.draw();
      else if (mode === 'cpu') {
        if (winner === 1) sfx.win();
        else sfx.lose();
      } else sfx.win();
      statusEl.classList.add('win');
      if (mode === 'cpu') {
        statusEl.textContent = winner === 1 ? T('c4.youWin') : winner === 2 ? T('c4.youLose') : T('c4.draw');
      } else {
        statusEl.textContent = winner === 1 ? T('c4.p1Win') : winner === 2 ? T('c4.p2Win') : T('c4.draw');
      }
    }

    function currentLocked() {
      return over || lock || (mode === 'cpu' && turn !== 1);
    }

    function play(c) {
      if (currentLocked()) return;
      const r = dropRow(grid, c);
      if (r < 0) return;
      grid[r][c] = turn;
      sfx.place();
      const wc = winsAt(grid, r, c, turn);
      if (wc) {
        winCells = wc;
        finish(turn);
        paint();
        return;
      }
      if (grid[0].every(Boolean)) {
        finish(0);
        paint();
        return;
      }
      turn = turn === 1 ? 2 : 1;
      statusTurn();
      paint();
      if (mode === 'cpu' && turn === 2 && !over) {
        lock = true;
        statusEl.textContent = T('c4.thinking');
        aiTimer = setTimeout(() => {
          if (destroyed || over) return;
          const cc = cpuPick(grid, 2, 1);
          const rr = dropRow(grid, cc);
          if (rr >= 0) {
            grid[rr][cc] = 2;
            sfx.place();
            lock = false;
            const w = winsAt(grid, rr, cc, 2);
            if (w) {
              winCells = w;
              finish(2);
              paint();
              return;
            }
            if (grid[0].every(Boolean)) {
              finish(0);
              paint();
              return;
            }
          }
          lock = false;
          turn = 1;
          statusTurn();
          paint();
        }, 380);
      }
    }

    gridEl.addEventListener('click', (e) => {
      const cell = e.target.closest('.c4-cell');
      if (!cell) return;
      play(Number(cell.dataset.c));
    });

    root.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        newGame();
      });
    });

    function newGame() {
      clearTimeout(aiTimer);
      aiTimer = null;
      grid = newGrid();
      turn = 1;
      over = false;
      lock = false;
      winCells = [];
      root.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      statusTurn();
      paint();
    }

    root.querySelector('#c4New').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    newGame();

    return () => {
      destroyed = true;
      clearTimeout(aiTimer);
    };
  },
};
