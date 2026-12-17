// لعبة الذاكرة - اقلب البطاقات واعثر على الأزواج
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
  title: 'لعبة الذاكرة',
  icon: '🧠',
  desc: 'اقلب البطاقات واعثر على كل الأزواج المتشابهة',
  c1: '#7c3aed',
  c2: '#2e1065',
  mount(root) {
    root.innerHTML = `
      <div class="mem-wrap">
        <div class="hud">
          <div class="chip">الحركات: <b id="memMoves">0</b></div>
          <div class="chip">الأزواج: <b id="memPairs">0</b>/8</div>
          <div class="chip">الوقت: <b id="memTime">0</b> ث</div>
          <div class="spacer"></div>
          <button class="btn small" id="memNew">لعبة جديدة</button>
        </div>
        <div class="mem-grid" id="memGrid"></div>
        <div class="ttt-status" id="memStatus" style="margin-top:14px">اعثر على كل الأزواج!</div>
      </div>`;

    const grid = root.querySelector('#memGrid');
    const movesEl = root.querySelector('#memMoves');
    const pairsEl = root.querySelector('#memPairs');
    const timeEl = root.querySelector('#memTime');
    const statusEl = root.querySelector('#memStatus');

    let cards = [];
    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let pairs = 0;
    let seconds = 0;
    let lock = false;
    let started = false;
    let over = false;
    let timer = null;
    let flipTimer = null;
    let destroyed = false;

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
      lock = false;
      started = false;
      over = false;
      movesEl.textContent = '0';
      pairsEl.textContent = '0';
      timeEl.textContent = '0';
      statusEl.textContent = 'اعثر على كل الأزواج!';

      grid.innerHTML = cards
        .map(
          (c, i) => `
          <button class="mem-card" data-i="${i}" aria-label="بطاقة">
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
        timeEl.textContent = seconds;
      }, 1000);
    }

    function onCardClick(e) {
      const btn = e.target.closest('.mem-card');
      if (!btn || lock || over) return;
      const i = Number(btn.dataset.i);
      if (btn.classList.contains('flipped') || matched.has(i)) return;

      startTimer();
      btn.classList.add('flipped');
      flipped.push(i);

      // أول بطاقة فقط
      if (flipped.length < 2) return;

      lock = true;
      moves++;
      movesEl.textContent = moves;
      const [a, b] = flipped;

      if (cards[a].emoji === cards[b].emoji) {
        matched.add(a);
        matched.add(b);
        pairs++;
        pairsEl.textContent = pairs;
        grid.querySelector(`[data-i="${a}"]`).classList.add('matched');
        grid.querySelector(`[data-i="${b}"]`).classList.add('matched');
        flipped = [];
        lock = false;
        if (pairs === EMOJIS.length) {
          over = true;
          clearInterval(timer);
          statusEl.textContent = `🎉 مبروك! أكملت اللعبة في ${moves} حركة و ${seconds} ثانية.`;
        } else {
          statusEl.textContent = 'زوج صحيح! أكمل...';
        }
      } else {
        statusEl.textContent = 'ليست متطابقتين، جرّب مجدداً.';
        flipTimer = setTimeout(() => {
          grid.querySelector(`[data-i="${a}"]`)?.classList.remove('flipped');
          grid.querySelector(`[data-i="${b}"]`)?.classList.remove('flipped');
          flipped = [];
          lock = false;
        }, 800);
      }
    }

    grid.addEventListener('click', onCardClick);
    root.querySelector('#memNew').addEventListener('click', newGame);

    newGame();

    return () => {
      destroyed = true;
      clearInterval(timer);
      clearTimeout(flipTimer);
    };
  },
};
