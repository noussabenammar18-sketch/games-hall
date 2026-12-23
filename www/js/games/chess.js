// الشطرنج - لاعبين على نفس الجهاز (بدون تبييت أو أخذ بالجواز)
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
const GLYPH = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟',
};
const START = [
  'bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR',
  'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP',
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  null, null, null, null, null, null, null, null,
  'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP',
  'wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR',
];

const rc = (i) => [Math.floor(i / 8), i % 8];
const idx = (r, c) => r * 8 + c;
const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function genPseudo(board, from) {
  const p = board[from];
  if (!p) return [];
  const color = p[0];
  const type = p[1];
  const enemy = color === 'w' ? 'b' : 'w';
  const [r, c] = rc(from);
  const moves = [];

  const tryAdd = (rr, cc) => {
    if (!inside(rr, cc)) return false;
    const t = board[idx(rr, cc)];
    if (t && t[0] === color) return false;
    moves.push(idx(rr, cc));
    return !t;
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const lastRow = color === 'w' ? 0 : 7;
    const oneR = r + dir;
    if (inside(oneR, c) && !board[idx(oneR, c)]) {
      moves.push(idx(oneR, c));
      const twoR = r + dir * 2;
      if (r === startRow && !board[idx(twoR, c)]) moves.push(idx(twoR, c));
    }
    for (const dc of [-1, 1]) {
      const rr = r + dir, cc = c + dc;
      if (!inside(rr, cc)) continue;
      const t = board[idx(rr, cc)];
      if (t && t[0] === enemy) moves.push(idx(rr, cc));
    }
    return moves;
  }
  if (type === 'N') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) tryAdd(r + dr, c + dc);
    return moves;
  }
  if (type === 'K') {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (dr || dc) tryAdd(r + dr, c + dc);
    }
    return moves;
  }
  const dirs = [];
  if (type === 'B' || type === 'Q') dirs.push([-1,-1],[-1,1],[1,-1],[1,1]);
  if (type === 'R' || type === 'Q') dirs.push([-1,0],[1,0],[0,-1],[0,1]);
  for (const [dr, dc] of dirs) {
    let rr = r + dr, cc = c + dc;
    while (inside(rr, cc)) {
      const t = board[idx(rr, cc)];
      if (t) {
        if (t[0] === enemy) moves.push(idx(rr, cc));
        break;
      }
      moves.push(idx(rr, cc));
      rr += dr;
      cc += dc;
    }
  }
  return moves;
}

function isAttacked(board, r, c, by) {
  // بيادق
  const pdir = by === 'w' ? 1 : -1; // من أين يأتي البيدق المهاجم
  for (const dc of [-1, 1]) {
    const rr = r + pdir, cc = c + dc;
    if (inside(rr, cc) && board[idx(rr, cc)] === by + 'P') return true;
  }
  // خيول
  for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
    if (inside(r + dr, c + dc) && board[idx(r + dr, c + dc)] === by + 'N') return true;
  }
  // ملك
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if ((dr || dc) && inside(r + dr, c + dc) && board[idx(r + dr, c + dc)] === by + 'K') return true;
  }
  // رخ ووزير
  for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    let rr = r + dr, cc = c + dc;
    while (inside(rr, cc)) {
      const t = board[idx(rr, cc)];
      if (t) { if (t === by + 'R' || t === by + 'Q') return true; break; }
      rr += dr; cc += dc;
    }
  }
  // فيل ووزير
  for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) {
    let rr = r + dr, cc = c + dc;
    while (inside(rr, cc)) {
      const t = board[idx(rr, cc)];
      if (t) { if (t === by + 'B' || t === by + 'Q') return true; break; }
      rr += dr; cc += dc;
    }
  }
  return false;
}

function findKing(board, color) {
  const k = color + 'K';
  for (let i = 0; i < 64; i++) if (board[i] === k) return i;
  return -1;
}

function inCheck(board, color) {
  const k = findKing(board, color);
  if (k < 0) return false;
  const [r, c] = rc(k);
  return isAttacked(board, r, c, color === 'w' ? 'b' : 'w');
}

function applyMove(board, from, to) {
  const next = board.slice();
  const p = next[from];
  next[to] = p;
  next[from] = null;
  const [tr] = rc(to);
  if (p[1] === 'P' && (tr === 0 || tr === 7)) next[to] = p[0] + 'Q';
  return next;
}

function legalMoves(board, from) {
  const p = board[from];
  if (!p) return [];
  const color = p[0];
  return genPseudo(board, from).filter((to) => !inCheck(applyMove(board, from, to), color));
}

function allLegalMoves(board, color) {
  const out = [];
  for (let i = 0; i < 64; i++) {
    if (board[i] && board[i][0] === color) {
      for (const to of legalMoves(board, i)) out.push([i, to]);
    }
  }
  return out;
}

export const chess = {
  id: 'chess',
  multiplayer: true,
  title: { ar: 'الشطرنج', en: 'Chess', fr: 'Échecs' },
  icon: '♞',
  desc: {
    ar: 'شطرنج كلاسيكي للاعبَين على نفس الشاشة',
    en: 'Classic chess for two players on one screen',
    fr: 'Échecs classiques pour deux joueurs sur un écran',
  },
  c1: '#a16207',
  c2: '#422006',
  mount(root) {
    root.innerHTML = `
      <div class="chess-wrap">
        <div class="chess-bar">
          <div class="chess-status" id="chStatus">${T('ch.turn', { who: T('ch.white'), icon: '♙' })}</div>
          <div style="display:flex;gap:8px">
            <button class="btn small ghost" id="chUndo">${T('ch.undo')}</button>
            <button class="btn small" id="chNew">${T('c.newGame')}</button>
          </div>
        </div>
        <div class="chess-board" id="chBoard"></div>
        <p class="hint">${T('ch.hint')}</p>
      </div>`;

    const boardEl = root.querySelector('#chBoard');
    const statusEl = root.querySelector('#chStatus');
    const undoBtn = root.querySelector('#chUndo');

    let board, turn, selected, targets, lastMove, history, over, message;

    function newGame() {
      board = START.slice();
      turn = 'w';
      selected = null;
      targets = [];
      lastMove = null;
      history = [];
      over = false;
      message = '';
      render();
    }

    function checkGameState() {
      const moves = allLegalMoves(board, turn);
      const check = inCheck(board, turn);
      if (moves.length === 0) {
        over = true;
        if (check) message = T('ch.mate', { winner: turn === 'w' ? T('ch.black') : T('ch.white') });
        else message = T('ch.noMoves');
        return 'over';
      }
      if (check) return 'check';
      return 'ok';
    }

    function render() {
      const state = over ? 'over' : inCheck(board, turn) ? 'check' : 'ok';
      const kingIdx = inCheck(board, turn) ? findKing(board, turn) : -1;

      let html = '';
      for (let i = 0; i < 64; i++) {
        const r = Math.floor(i / 8);
        const c = i % 8;
        const light = (r + c) % 2 === 0;
        const cls = ['sq', light ? 'light' : 'dark'];
        if (selected === i) cls.push('sel');
        if (lastMove && (lastMove.from === i || lastMove.to === i)) cls.push('last');
        if (i === kingIdx) cls.push('check');
        const p = board[i];
        let inner = '';
        if (targets.includes(i)) {
          cls.push(p ? 'capture' : '');
          inner += '<span class="dot"></span>';
        }
        if (p) inner += `<span class="piece ${p[0]}">${GLYPH[p]}</span>`;
        html += `<div class="${cls.join(' ')}" data-i="${i}">${inner}</div>`;
      }
      boardEl.innerHTML = html;

      // رسالة الحالة
      statusEl.classList.remove('check', 'win');
      if (over) {
        statusEl.textContent = message;
        statusEl.classList.add('win');
      } else {
        const turnName = turn === 'w' ? T('ch.white') : T('ch.black');
        const icon = turn === 'w' ? '♙' : '♟';
        if (state === 'check') {
          statusEl.textContent = T('ch.check', { who: turnName, icon });
          statusEl.classList.add('check');
        } else {
          statusEl.textContent = T('ch.turn', { who: turnName, icon });
        }
      }
      undoBtn.disabled = history.length === 0;
    }

    function onClick(e) {
      const sq = e.target.closest('.sq');
      if (!sq || over) return;
      const i = Number(sq.dataset.i);

      if (selected !== null && targets.includes(i)) {
        // تنفيذ الحركة
        history.push({ board: board.slice(), turn, lastMove });
        const captured = board[i];
        board = applyMove(board, selected, i);
        lastMove = { from: selected, to: i };
        selected = null;
        targets = [];
        if (captured && captured[1] === 'K') {
          over = true;
          sfx.win();
          message = T('ch.kingWon', { winner: turn === 'w' ? T('ch.white') : T('ch.black') });
          render();
          return;
        }
        turn = turn === 'w' ? 'b' : 'w';
        const st = checkGameState();
        if (captured) sfx.hit();
        else sfx.move();
        if (st === 'over') sfx.win();
        else if (st === 'check') sfx.check();
        if (st !== 'over') render();
        else render();
        return;
      }

      // اختيار قطعة
      const p = board[i];
      if (p && p[0] === turn) {
        if (selected === i) {
          selected = null;
          targets = [];
        } else {
          selected = i;
          targets = legalMoves(board, i);
          sfx.select();
        }
        render();
      } else {
        selected = null;
        targets = [];
        render();
      }
    }

    function undo() {
      if (!history.length) return;
      sfx.click();
      const prev = history.pop();
      board = prev.board;
      turn = prev.turn;
      lastMove = prev.lastMove;
      selected = null;
      targets = [];
      over = false;
      message = '';
      render();
    }

    boardEl.addEventListener('click', onClick);
    root.querySelector('#chNew').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    undoBtn.addEventListener('click', undo);

    newGame();

    return () => {};
  },
};
