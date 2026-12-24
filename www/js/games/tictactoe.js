// لعبة إكس أو - اللاعب X ضد الكمبيوتر O، أو لاعبان على نفس الجهاز
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function winnerOf(b) {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], line };
  }
  return null;
}

function minimax(b, turn, depth, alpha, beta) {
  const w = winnerOf(b);
  if (w) return w.winner === 'O' ? 10 - depth : depth - 10;
  if (b.every(Boolean)) return 0;
  if (turn === 'O') {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = 'O';
      best = Math.max(best, minimax(b, 'X', depth + 1, alpha, beta));
      b[i] = '';
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = 'X';
    best = Math.min(best, minimax(b, 'O', depth + 1, alpha, beta));
    b[i] = '';
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

function bestMove(b) {
  let best = -Infinity;
  let move = -1;
  for (let i = 0; i < 9; i++) {
    if (b[i]) continue;
    b[i] = 'O';
    const score = minimax(b, 'X', 0, -Infinity, Infinity);
    b[i] = '';
    if (score > best) {
      best = score;
      move = i;
    }
  }
  return move;
}

// اختيار حركة الكمبيوتر حسب مستوى الصعوبة
function pickMove(b, diff) {
  const empty = [];
  for (let i = 0; i < 9; i++) if (!b[i]) empty.push(i);
  if (!empty.length) return -1;
  if (diff === 'easy') return empty[Math.floor(Math.random() * empty.length)];
  const smart = diff === 'medium' ? 0.55 : diff === 'hard' ? 0.8 : 1;
  if (Math.random() > smart) return empty[Math.floor(Math.random() * empty.length)];
  return bestMove(b);
}

export const tictactoe = {
  id: 'tictactoe',
  multiplayer: true,
  title: { ar: 'إكس أو', en: 'Tic-Tac-Toe', fr: 'Morpion' },
  icon: '❌',
  desc: {
    ar: 'تحدَّ الكمبيوتر أو العب مع صديق على نفس الجهاز',
    en: 'Play against the computer or a friend on the same device',
    fr: 'Joue contre l’ordinateur ou un ami sur le même appareil',
  },
  c1: '#0ea5e9',
  c2: '#0c4a6e',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    let diff = getDifficulty();
    root.innerHTML = `
      <div class="ttt-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        ${diffBar(diff)}
        <div class="ttt-score" id="tttScore"></div>
        <div class="ttt-status" id="tttStatus"></div>
        <div class="ttt-grid" id="tttGrid"></div>
        <button class="btn small" id="tttNew">${T('c.newGame')}</button>
        <p class="hint" id="tttHint"></p>
      </div>`;

    const grid = root.querySelector('#tttGrid');
    const statusEl = root.querySelector('#tttStatus');
    const scoreEl = root.querySelector('#tttScore');
    const hintEl = root.querySelector('#tttHint');

    let board = Array(9).fill('');
    let active = true;
    let turn = 'X';
    let aiTimer = null;
    let destroyed = false;
    const scores = {
      cpu: { win: 0, draw: 0, lose: 0 },
      p2: { x: 0, draw: 0, o: 0 },
    };

    function paintScores() {
      if (mode === 'cpu') {
        const s = scores.cpu;
        scoreEl.innerHTML = `
          <div class="chip">${T('tt.wins')}: <b>${s.win}</b></div>
          <div class="chip">${T('tt.draws')}: <b>${s.draw}</b></div>
          <div class="chip">${T('tt.losses')}: <b>${s.lose}</b></div>`;
      } else {
        const s = scores.p2;
        scoreEl.innerHTML = `
          <div class="chip">${T('tt.p1Wins')}: <b>${s.x}</b></div>
          <div class="chip">${T('tt.draws')}: <b>${s.draw}</b></div>
          <div class="chip">${T('tt.p2Wins')}: <b>${s.o}</b></div>`;
      }
    }

    function setStatusTurn() {
      if (mode === 'cpu') statusEl.textContent = T('tt.yourTurn');
      else statusEl.textContent = turn === 'X' ? T('tt.turnP1') : T('tt.turnP2');
    }

    function newRound() {
      clearTimeout(aiTimer);
      board = Array(9).fill('');
      active = true;
      turn = 'X';
      root.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      root.querySelector('.diff-bar').hidden = mode !== 'cpu';
      hintEl.textContent = mode === 'cpu' ? T('tt.hintCpu') : T('tt.hint2p');
      paintScores();
      setStatusTurn();
      grid.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const b = document.createElement('button');
        b.className = 'ttt-cell';
        b.dataset.i = i;
        b.setAttribute('aria-label', T('tt.cell', { n: i + 1 }));
        grid.appendChild(b);
      }
    }

    function paint() {
      grid.querySelectorAll('.ttt-cell').forEach((cell, i) => {
        cell.textContent = board[i];
        cell.classList.toggle('x', board[i] === 'X');
        cell.classList.toggle('o', board[i] === 'O');
      });
    }

    function finish(w, line) {
      active = false;
      if (!w) sfx.draw();
      else if (mode === 'cpu') {
        if (w.winner === 'X') sfx.win();
        else sfx.lose();
      } else sfx.win();
      if (line) {
        for (const i of line) grid.querySelector(`[data-i="${i}"]`)?.classList.add('win');
      }
      if (mode === 'cpu') {
        if (!w) {
          scores.cpu.draw++;
          statusEl.textContent = T('tt.draw');
        } else if (w.winner === 'X') {
          scores.cpu.win++;
          statusEl.textContent = T('tt.youWin');
        } else {
          scores.cpu.lose++;
          statusEl.textContent = T('tt.youLose');
        }
      } else {
        if (!w) {
          scores.p2.draw++;
          statusEl.textContent = T('tt.draw');
        } else if (w.winner === 'X') {
          scores.p2.x++;
          statusEl.textContent = T('tt.p1Win');
        } else {
          scores.p2.o++;
          statusEl.textContent = T('tt.p2Win');
        }
      }
      paintScores();
    }

    function check() {
      const w = winnerOf(board);
      if (w) {
        finish(w, w.line);
        return true;
      }
      if (board.every(Boolean)) {
        finish(null, null);
        return true;
      }
      return false;
    }

    function onClick(e) {
      const cell = e.target.closest('.ttt-cell');
      if (!cell || !active) return;
      const i = Number(cell.dataset.i);
      if (board[i]) return;

      if (mode === '2p') {
        board[i] = turn;
        sfx.place();
        paint();
        if (check()) return;
        turn = turn === 'X' ? 'O' : 'X';
        setStatusTurn();
        return;
      }

      board[i] = 'X';
      sfx.place();
      paint();
      if (check()) return;
      active = false;
      statusEl.textContent = T('tt.cpuThinking');
      aiTimer = setTimeout(() => {
        if (destroyed) return;
        const move = pickMove(board, diff);
        if (move >= 0) {
          board[move] = 'O';
          sfx.select();
        }
        paint();
        if (check()) return;
        active = true;
        setStatusTurn();
      }, 350);
    }

    grid.addEventListener('click', onClick);
    root.querySelector('#tttNew').addEventListener('click', () => {
      sfx.click();
      newRound();
    });
    root.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        newRound();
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

    newRound();

    return () => {
      destroyed = true;
      clearTimeout(aiTimer);
    };
  },
};
