// لعبة الذاكرة - اقلب البطاقات واعثر على الأزواج
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const EMOJIS = ['🍎', '🚀', '🐱', '⚽', '🌟', '🎸', '🍩', '🦋'];

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const memory = {
  id: 'memory',
  multiplayer: true,
  title: { ar: 'لعبة الذاكرة', en: 'Memory', fr: 'Memory' },
  icon: '🧠',
  desc: {
    ar: 'اقلب البطاقات واعثر على كل الأزواج المتشابهة',
    en: 'Flip the cards and find all matching pairs',
    fr: 'Retourne les cartes et trouve toutes les paires',
  },
  c1: '#7c3aed',
  c2: '#2e1065',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'solo';
    root.innerHTML = `
      <div class="mem-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="solo">👤 ${T('bp.solo')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        <div class="hud" id="memHud"></div>
        <div class="mem-grid" id="memGrid"></div>
        <div class="ttt-status" id="memStatus" style="margin-top:14px"></div>
      </div>`;

    const grid = root.querySelector('#memGrid');
    const hud = root.querySelector('#memHud');
    const statusEl = root.querySelector('#memStatus');

    let cards = [];
    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let pairs = 0;
    let seconds = 0;
    let p1Score = 0;
    let p2Score = 0;
    let turn = 1;
    let lock = false;
    let started = false;
    let over = false;
    let timer = null;
    let flipTimer = null;
    let destroyed = false;

    function paintHud() {
      if (mode === 'solo') {
        hud.innerHTML = `
          <div class="chip">${T('mem.moves')}: <b id="memMoves">${moves}</b></div>
          <div class="chip">${T('mem.pairs')}: <b>${pairs}</b>/${EMOJIS.length}</div>
          <div class="chip">${T('mem.time')}: <b id="memTime">${seconds}</b> ${T('mem.sec')}</div>
          <div class="spacer"></div>
          <button class="btn small" id="memNew">${T('c.newGame')}</button>`;
      } else {
        hud.innerHTML = `
          <div class="chip ${turn === 1 && !over ? 'turn-on' : ''}">${T('mem.p1Score')}: <b id="memS1">${p1Score}</b></div>
          <div class="chip ${turn === 2 && !over ? 'turn-on' : ''}">${T('mem.p2Score')}: <b id="memS2">${p2Score}</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="memNew">${T('c.newGame')}</button>`;
      }
      hud.querySelector('#memNew').addEventListener('click', () => {
        sfx.click();
        newGame();
      });
    }

    function turnText() {
      return turn === 1 ? T('mem.turn1') : T('mem.turn2');
    }

    function newGame() {
      clearInterval(timer);
      clearTimeout(flipTimer);
      timer = null;
      flipTimer = null;
      cards = shuffle([...EMOJIS, ...EMOJIS]).map((emoji, i) => ({ emoji, key: i }));
      flipped = [];
      matched = new Set();
      moves = 0;
      pairs = 0;
      seconds = 0;
      p1Score = 0;
      p2Score = 0;
      turn = 1;
      lock = false;
      started = false;
      over = false;
      root.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      paintHud();
      statusEl.textContent = mode === 'solo' ? T('mem.find') : turnText();

      grid.innerHTML = cards
        .map(
          (c, i) => `
          <button class="mem-card" data-i="${i}" aria-label="${T('mem.card')}">
            <span class="mem-inner">
              <span class="mem-face front">؟</span>
              <span class="mem-face back-face">${c.emoji}</span>
            </span>
          </button>`
        )
        .join('');
    }

    function startTimer() {
      if (started) return;
      started = true;
      timer = setInterval(() => {
        if (destroyed || over) return;
        seconds++;
        const el = hud.querySelector('#memTime');
        if (el) el.textContent = seconds;
      }, 1000);
    }

    function endGame() {
      over = true;
      clearInterval(timer);
      if (mode === '2p' && p1Score === p2Score) sfx.draw();
      else sfx.win();
      if (mode === 'solo') {
        statusEl.textContent = T('mem.win', { moves, sec: seconds });
      } else {
        if (p1Score > p2Score) statusEl.textContent = T('mem.win1', { a: p1Score, b: p2Score });
        else if (p2Score > p1Score) statusEl.textContent = T('mem.win2', { a: p2Score, b: p1Score });
        else statusEl.textContent = T('mem.draw', { a: p1Score });
      }
    }

    function onCardClick(e) {
      const btn = e.target.closest('.mem-card');
      if (!btn || lock || over) return;
      const i = Number(btn.dataset.i);
      if (btn.classList.contains('flipped') || matched.has(i)) return;

      startTimer();
      btn.classList.add('flipped');
      sfx.flip();
      flipped.push(i);

      // أول بطاقة فقط
      if (flipped.length < 2) return;

      lock = true;
      moves++;
      if (mode === 'solo') {
        const el = hud.querySelector('#memMoves');
        if (el) el.textContent = moves;
      }
      const [a, b] = flipped;

      if (cards[a].emoji === cards[b].emoji) {
        matched.add(a);
        matched.add(b);
        pairs++;
        sfx.match();
        grid.querySelector(`[data-i="${a}"]`).classList.add('matched');
        grid.querySelector(`[data-i="${b}"]`).classList.add('matched');
        flipped = [];
        lock = false;
        if (mode === 'solo') {
          hud.querySelector('.chip') && paintHud();
          const mv = hud.querySelector('#memMoves');
          if (mv) mv.textContent = moves;
          if (pairs === EMOJIS.length) endGame();
          else statusEl.textContent = T('mem.good');
        } else {
          if (turn === 1) p1Score++;
          else p2Score++;
          paintHud();
          if (pairs === EMOJIS.length) endGame();
          else statusEl.textContent = turn === 1 ? T('mem.p1Good') : T('mem.p2Good');
        }
      } else {
        sfx.wrong();
        statusEl.textContent = T('mem.bad');
        flipTimer = setTimeout(() => {
          grid.querySelector(`[data-i="${a}"]`)?.classList.remove('flipped');
          grid.querySelector(`[data-i="${b}"]`)?.classList.remove('flipped');
          flipped = [];
          lock = false;
          if (mode === '2p' && !over) {
            turn = turn === 1 ? 2 : 1;
            paintHud();
            statusEl.textContent = turnText();
          }
        }, 800);
      }
    }

    grid.addEventListener('click', onCardClick);
    root.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        newGame();
      });
    });
    newGame();

    return () => {
      destroyed = true;
      clearInterval(timer);
      clearTimeout(flipTimer);
    };
  },
};
