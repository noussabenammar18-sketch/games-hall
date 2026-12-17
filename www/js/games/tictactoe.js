// إكس أو - اللاعب X ضد الكمبيوتر O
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

export const tictactoe = {
  id: 'tictactoe',
  title: 'إكس أو',
  icon: '❌',
  desc: 'تحدَّ الكمبيوتر في لعبة ثلاثية الأبعاد... بل ثلاثية المربعات',
  c1: '#0ea5e9',
  c2: '#0c4a6e',
  mount(root) {
    root.innerHTML = `
      <div class="ttt-wrap">
        <div class="ttt-score">
          <div class="chip">فوزك: <b id="tttW">0</b></div>
          <div class="chip">تعادل: <b id="tttD">0</b></div>
          <div class="chip">خسارتك: <b id="tttL">0</b></div>
        </div>
        <div class="ttt-status" id="tttStatus">دورك — أنت ❌</div>
        <div class="ttt-grid" id="tttGrid"></div>
        <button class="btn small" id="tttNew">لعبة جديدة</button>
        <p class="hint">أنت تلعب بـ ❌ والكمبيوتر بـ ⭕</p>
      </div>`;

    const grid = root.querySelector('#tttGrid');
    const statusEl = root.querySelector('#tttStatus');
    const wEl = root.querySelector('#tttW');
    const dEl = root.querySelector('#tttD');
    const lEl = root.querySelector('#tttL');

    let board, active, wins = 0, draws = 0, losses = 0, aiTimer = null, destroyed = false;

    function newRound() {
      clearTimeout(aiTimer);
      board = Array(9).fill('');
      active = true;
      statusEl.textContent = 'دورك — أنت ❌';
      grid.innerHTML = '';
      for (let i = 0; i < 9; i++) {
        const b = document.createElement('button');
        b.className = 'ttt-cell';
        b.dataset.i = i;
        b.setAttribute('aria-label', 'مربع ' + (i + 1));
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

    function finish(result, line) {
      active = false;
      if (line) {
        for (const i of line) grid.querySelector(`[data-i="${i}"]`)?.classList.add('win');
      }
      if (result === 'win') {
        wins++;
        wEl.textContent = wins;
        statusEl.textContent = '🎉 فزت! أحسنت.';
      } else if (result === 'lose') {
        losses++;
        lEl.textContent = losses;
        statusEl.textContent = '😅 الخصم فاز هذه المرة. حاول مجدداً.';
      } else {
        draws++;
        dEl.textContent = draws;
        statusEl.textContent = '🤝 تعادل!';
      }
    }

    function check() {
      const w = winnerOf(board);
      if (w) {
        finish(w.winner === 'X' ? 'win' : 'lose', w.line);
        return true;
      }
      if (board.every(Boolean)) {
        finish('draw', null);
        return true;
      }
      return false;
    }

    function onClick(e) {
      const cell = e.target.closest('.ttt-cell');
      if (!cell || !active) return;
      const i = Number(cell.dataset.i);
      if (board[i]) return;
      board[i] = 'X';
      paint();
      if (check()) return;
      active = false;
      statusEl.textContent = 'الخصم يفكر...';
      aiTimer = setTimeout(() => {
        if (destroyed) return;
        const move = bestMove(board);
        if (move >= 0) board[move] = 'O';
        paint();
        if (check()) return;
        active = true;
        statusEl.textContent = 'دورك — أنت ❌';
      }, 350);
    }

    grid.addEventListener('click', onClick);
    root.querySelector('#tttNew').addEventListener('click', newRound);

    newRound();

    return () => {
      destroyed = true;
      clearTimeout(aiTimer);
    };
  },
};
