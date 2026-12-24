// أربعة على التوالي - لاعب ضد الكمبيوتر أو لاعبَين على نفس الجهاز
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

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

function evalGrid(grid, me, foe) {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    if (grid[r][3] === me) score += 3;
    else if (grid[r][3] === foe) score -= 3;
  }
  const windows = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS - 3; c++) windows.push([[r, c], [r, c + 1], [r, c + 2], [r, c + 3]]);
  for (let r = 0; r < ROWS - 3; r++) for (let c = 0; c < COLS; c++) windows.push([[r, c], [r + 1, c], [r + 2, c], [r + 3, c]]);
  for (let r = 0; r < ROWS - 3; r++) {
    for (let c = 0; c < COLS - 3; c++) {
      windows.push([[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]]);
      windows.push([[r + 3, c], [r + 2, c + 1], [r + 1, c + 2], [r, c + 3]]);
    }
  }
  for (const w of windows) {
    let a = 0;
    let b = 0;
    for (const [r, c] of w) {
      if (grid[r][c] === me) a++;
      else if (grid[r][c] === foe) b++;
    }
    if (a && b) continue;
    if (a === 3) score += 50;
    else if (a === 2) score += 8;
    else if (a === 1) score += 1;
    else if (b === 3) score -= 60;
    else if (b === 2) score -= 9;
    else if (b === 1) score -= 1;
  }
  return score;
}

function minimax(grid, depth, maximizing, me, foe, alpha, beta) {
  const valid = [];
  for (let c = 0; c < COLS; c++) if (dropRow(grid, c) >= 0) valid.push(c);
  if (!valid.length) return 0;
  if (depth === 0) return evalGrid(grid, me, foe);
  if (maximizing) {
    let best = -Infinity;
    for (const c of valid) {
      const r = dropRow(grid, c);
      grid[r][c] = me;
      const sc = winsAt(grid, r, c, me) ? 100000 + depth : minimax(grid, depth - 1, false, me, foe, alpha, beta);
      grid[r][c] = 0;
      if (sc > best) best = sc;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const c of valid) {
    const r = dropRow(grid, c);
    grid[r][c] = foe;
    const sc = winsAt(grid, r, c, foe) ? -(100000 + depth) : minimax(grid, depth - 1, true, me, foe, alpha, beta);
    grid[r][c] = 0;
    if (sc < best) best = sc;
    if (best < beta) beta = best;
    if (alpha >= beta) break;
  }
  return best;
}

function cpuPick(grid, me, foe, diff = 'medium') {
  const valid = [];
  for (let c = 0; c < COLS; c++) if (dropRow(grid, c) >= 0) valid.push(c);
  if (!valid.length) return -1;
  if (diff === 'easy') return valid[Math.floor(Math.random() * valid.length)];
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
  if (diff === 'medium') return order[0];
  if (diff === 'hard') {
    // لا تعطِ الخصم فوزاً فورياً في الدور القادم
    for (const c of order) {
      const r = dropRow(grid, c);
      grid[r][c] = me;
      let foeWins = false;
      for (let cc = 0; cc < COLS; cc++) {
        const rr = dropRow(grid, cc);
        if (rr < 0) continue;
        grid[rr][cc] = foe;
        if (winsAt(grid, rr, cc, foe)) foeWins = true;
        grid[rr][cc] = 0;
        if (foeWins) break;
      }
      grid[r][c] = 0;
      if (!foeWins) return c;
    }
    return order[0];
  }
  // مستحيل: بحث أعمق بخمس نقلات
  let bestScore = -Infinity;
  let best = order[0];
  for (const c of order) {
    const r = dropRow(grid, c);
    grid[r][c] = me;
    const sc = winsAt(grid, r, c, me) ? 1000000 : minimax(grid, 4, false, me, foe, -Infinity, Infinity);
    grid[r][c] = 0;
    if (sc > bestScore) {
      bestScore = sc;
      best = c;
    }
  }
  return best;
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
    let diff = getDifficulty();
    root.innerHTML = `
      <div class="c4-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        ${diffBar(diff)}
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
          const cc = cpuPick(grid, 2, 1, diff);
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

    root.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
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

    function newGame() {
      clearTimeout(aiTimer);
      aiTimer = null;
      grid = newGrid();
      turn = 1;
      over = false;
      lock = false;
      winCells = [];
      root.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      root.querySelector('.diff-bar').hidden = mode !== 'cpu';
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
