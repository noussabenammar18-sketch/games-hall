// كاسحة الألغام - اكشف كل المربعات الآمنة دون أن تنفجر
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const DIFFS = {
  easy: { cols: 8, rows: 8, mines: 8 },
  medium: { cols: 10, rows: 10, mines: 16 },
  hard: { cols: 12, rows: 12, mines: 24 },
  impossible: { cols: 14, rows: 14, mines: 36 },
};
const BEST_PREFIX = 'hub_ms_best_';

function neighbors(idx, cols, rows) {
  const r = Math.floor(idx / cols);
  const c = idx % cols;
  const out = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) out.push(rr * cols + cc);
    }
  }
  return out;
}

function getBest(diff) {
  try {
    return Number(localStorage.getItem(BEST_PREFIX + diff) || 0) || 0;
  } catch (e) {
    return 0;
  }
}

export const minesweeper = {
  id: 'minesweeper',
  title: { ar: 'كاسحة الألغام', en: 'Minesweeper', fr: 'Démineur' },
  icon: '💣',
  desc: {
    ar: 'اكشف المربعات الآمنة واستعن بالأرقام، ولا تفتح مربعاً ملغوماً',
    en: 'Reveal the safe squares using the numbers, and never open a mine',
    fr: 'Révèle les cases sûres grâce aux nombres, sans jamais ouvrir une mine',
  },
  c1: '#64748b',
  c2: '#1e293b',
  mount(root) {
    root.innerHTML = `
      <div class="ms-wrap">
        <div class="mode-bar" id="msDiff">
          <button class="mode-btn" data-diff="easy">${T('diff.easy')}</button>
          <button class="mode-btn" data-diff="medium">${T('diff.medium')}</button>
          <button class="mode-btn" data-diff="hard">${T('diff.hard')}</button>
          <button class="mode-btn" data-diff="impossible">${T('diff.impossible')}</button>
        </div>
        <div class="hud">
          <div class="chip">💣 <b id="msMinesEl">0</b></div>
          <div class="chip">⏱ <b id="msTimeEl">0</b> ${T('mem.sec')}</div>
          <div class="chip">${T('ms.best')}: <b id="msBestEl">—</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="msFlagBtn">🚩 ${T('ms.flag')}</button>
        </div>
        <div class="ttt-status" id="msStatus"></div>
        <div class="ms-grid" id="msGrid"></div>
        <div class="ms-actions"><button class="btn" id="msNew">${T('c.newGame')}</button></div>
        <p class="hint">${T('ms.hint')}</p>
      </div>`;

    const gridEl = root.querySelector('#msGrid');
    const minesEl = root.querySelector('#msMinesEl');
    const timeEl = root.querySelector('#msTimeEl');
    const bestEl = root.querySelector('#msBestEl');
    const statusEl = root.querySelector('#msStatus');
    const flagBtn = root.querySelector('#msFlagBtn');

    let diff = 'easy';
    let cols = 8;
    let rows = 8;
    let mineCount = 8;
    let cells = [];
    let cellEls = [];
    let started = false;
    let over = false;
    let flags = 0;
    let revealed = 0;
    let seconds = 0;
    let timer = null;
    let flagMode = false;
    let pressTimer = null;
    let suppressClick = false;
    let clearSuppress = null;
    let destroyed = false;

    function updateBest() {
      const b = getBest(diff);
      bestEl.textContent = b ? `${b} ${T('mem.sec')}` : '—';
    }

    function paint() {
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const el = cellEls[i];
        el.className = 'ms-cell';
        el.textContent = '';
        if (c.rev) {
          el.classList.add('rev');
          if (c.mine) {
            el.classList.add('mine');
            if (c.boom) el.classList.add('boom');
            el.textContent = '💣';
          } else if (c.adj) {
            el.classList.add('n' + c.adj);
            el.textContent = String(c.adj);
          }
        } else if (c.flag) {
          el.classList.add('flagged');
          el.textContent = '🚩';
        }
      }
      minesEl.textContent = String(Math.max(0, mineCount - flags));
      timeEl.textContent = String(seconds);
    }

    function startTimer() {
      if (timer) return;
      timer = setInterval(() => {
        if (destroyed || over) return;
        seconds++;
        timeEl.textContent = String(seconds);
      }, 1000);
    }

    function placeMines(safeIdx) {
      const safe = new Set([safeIdx]);
      for (const n of neighbors(safeIdx, cols, rows)) safe.add(n);
      let pool = [];
      for (let i = 0; i < cells.length; i++) if (!safe.has(i)) pool.push(i);
      if (pool.length < mineCount) {
        pool = [];
        for (let i = 0; i < cells.length; i++) if (i !== safeIdx) pool.push(i);
      }
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      for (let k = 0; k < mineCount; k++) cells[pool[k]].mine = true;
      for (let i = 0; i < cells.length; i++) {
        if (cells[i].mine) continue;
        cells[i].adj = neighbors(i, cols, rows).filter((n) => cells[n].mine).length;
      }
    }

    function lose() {
      over = true;
      sfx.boom();
      clearInterval(timer);
      timer = null;
      for (const c of cells) if (c.mine) c.rev = true;
      statusEl.textContent = T('ms.lose');
      paint();
    }

    function winGame() {
      over = true;
      sfx.win();
      clearInterval(timer);
      timer = null;
      for (const c of cells) {
        if (c.mine && !c.flag) {
          c.flag = true;
          flags++;
        }
      }
      const prev = getBest(diff);
      if (!prev || seconds < prev) {
        try {
          localStorage.setItem(BEST_PREFIX + diff, String(seconds));
        } catch (e) {
          /* ignore */
        }
      }
      updateBest();
      statusEl.textContent = T('ms.win', { sec: seconds });
      paint();
    }

    function openCell(idx) {
      const c = cells[idx];
      if (c.rev || c.flag) return;
      c.rev = true;
      revealed++;
      if (c.mine) {
        c.boom = true;
        lose();
        return;
      }
      if (c.adj === 0) {
        for (const n of neighbors(idx, cols, rows)) {
          if (!cells[n].rev && !cells[n].flag) openCell(n);
        }
      }
    }

    function reveal(idx) {
      if (over || destroyed) return;
      const c = cells[idx];
      if (c.flag || c.rev) return;
      if (!started) {
        started = true;
        placeMines(idx);
        startTimer();
      }
      openCell(idx);
      if (over) return;
      sfx.open();
      if (revealed === cells.length - mineCount) {
        winGame();
        return;
      }
      paint();
    }

    function toggleFlag(idx) {
      if (over || destroyed) return;
      const c = cells[idx];
      if (c.rev) return;
      c.flag = !c.flag;
      flags += c.flag ? 1 : -1;
      sfx.flag();
      paint();
    }

    function restart() {
      clearInterval(timer);
      timer = null;
      clearTimeout(pressTimer);
      pressTimer = null;
      clearTimeout(clearSuppress);
      suppressClick = false;
      const d = DIFFS[diff];
      cols = d.cols;
      rows = d.rows;
      mineCount = d.mines;
      cells = Array.from({ length: cols * rows }, () => ({
        mine: false,
        adj: 0,
        rev: false,
        flag: false,
        boom: false,
      }));
      started = false;
      over = false;
      flags = 0;
      revealed = 0;
      seconds = 0;
      flagMode = false;
      flagBtn.classList.remove('active');
      flagBtn.textContent = '🚩 ' + T('ms.flag');
      statusEl.textContent = '';
      root.querySelectorAll('#msDiff .mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.diff === diff));
      gridEl.style.setProperty('--cols', cols);
      gridEl.innerHTML = cells
        .map((_, i) => `<button class="ms-cell" data-i="${i}" aria-label="${i + 1}"></button>`)
        .join('');
      cellEls = Array.from(gridEl.querySelectorAll('.ms-cell'));
      updateBest();
      paint();
    }

    gridEl.addEventListener('click', (e) => {
      const b = e.target.closest('.ms-cell');
      if (!b || over) return;
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      const i = Number(b.dataset.i);
      if (flagMode) toggleFlag(i);
      else reveal(i);
    });

    gridEl.addEventListener('contextmenu', (e) => {
      const b = e.target.closest('.ms-cell');
      if (!b) return;
      e.preventDefault();
      if (!over) toggleFlag(Number(b.dataset.i));
    });

    gridEl.addEventListener('pointerdown', (e) => {
      if (over || e.pointerType === 'mouse') return;
      const b = e.target.closest('.ms-cell');
      if (!b) return;
      clearTimeout(clearSuppress);
      suppressClick = false;
      const i = Number(b.dataset.i);
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        pressTimer = null;
        if (!over) {
          toggleFlag(i);
          suppressClick = true;
        }
      }, 450);
    });

    const cancelPress = () => {
      clearTimeout(pressTimer);
      pressTimer = null;
      if (suppressClick) {
        clearTimeout(clearSuppress);
        clearSuppress = setTimeout(() => {
          suppressClick = false;
        }, 200);
      }
    };
    gridEl.addEventListener('pointerup', cancelPress);
    gridEl.addEventListener('pointercancel', cancelPress);
    gridEl.addEventListener('pointerleave', cancelPress);

    flagBtn.addEventListener('click', () => {
      sfx.click();
      flagMode = !flagMode;
      flagBtn.classList.toggle('active', flagMode);
      flagBtn.textContent = flagMode ? '🚩 ' + T('ms.flag') + ' ✓' : '🚩 ' + T('ms.flag');
    });

    root.querySelectorAll('#msDiff .mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (diff === btn.dataset.diff) return;
        sfx.click();
        diff = btn.dataset.diff;
        restart();
      });
    });

    root.querySelector('#msNew').addEventListener('click', () => {
      sfx.click();
      restart();
    });

    restart();

    return () => {
      destroyed = true;
      clearInterval(timer);
      clearTimeout(pressTimer);
      clearTimeout(clearSuppress);
    };
  },
};
