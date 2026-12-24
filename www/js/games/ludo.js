// اللودو - ضد الكمبيوتر أو مع الأصدقاء: منفرد، لاعبان، 3 لاعبين، 4 لاعبين
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

const COLORS = ['red', 'green', 'yellow', 'blue'];
const HEX = { red: '#ef4444', green: '#22c55e', yellow: '#eab308', blue: '#3b82f6' };
const START = { red: 0, green: 13, yellow: 26, blue: 39 };
const SAFE = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const GOAL = 56; // 0..50 مسار الملعب، 51..55 طريق البيت، 56 البيت

// مسار الملعب: 52 خانة باتجاه عقارب الساعة
const PATH = [
  [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7], [0, 6],
];

// طريق البيت: 5 خانات لكل لون
const HOME = {
  red: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  green: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  yellow: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
  blue: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
};

// زاوية قاعدة كل لون
const BASE_RECT = { red: [0, 0], green: [9, 0], yellow: [9, 9], blue: [0, 9] };

// أماكن القطع الأربع داخل القاعدة
const BASE_SPOT = {
  red: [[1.8, 1.8], [4.2, 1.8], [1.8, 4.2], [4.2, 4.2]],
  green: [[10.8, 1.8], [13.2, 1.8], [10.8, 4.2], [13.2, 4.2]],
  yellow: [[10.8, 10.8], [13.2, 10.8], [10.8, 13.2], [13.2, 13.2]],
  blue: [[1.8, 10.8], [4.2, 10.8], [1.8, 13.2], [4.2, 13.2]],
};

// مكان القطع في البيت (وسط اللوحة)
const GOAL_SPOT = { red: [6.85, 7.5], green: [7.5, 6.85], yellow: [8.15, 7.5], blue: [7.5, 8.15] };

// أوضاع اللعب: من يلعب بشراً ومن يلعب بالكمبيوتر
const MODES = {
  cpu: { colors: ['red', 'yellow'], cpu: ['yellow'] },
  solo: { colors: ['red', 'green', 'yellow', 'blue'], cpu: ['green', 'yellow', 'blue'] },
  '2p': { colors: ['red', 'yellow'], cpu: [] },
  '3p': { colors: ['red', 'green', 'yellow'], cpu: [] },
  '4p': { colors: ['red', 'green', 'yellow', 'blue'], cpu: [] },
};

function boardSvg() {
  let s = `<rect x="0" y="0" width="15" height="15" rx="0.7" fill="#0b1220"/>`;
  for (const c of COLORS) {
    const [bx, by] = BASE_RECT[c];
    s += `<rect x="${bx}" y="${by}" width="6" height="6" rx="0.8" fill="${HEX[c]}" opacity="0.9"/>`;
    s += `<rect x="${bx + 0.85}" y="${by + 0.85}" width="4.3" height="4.3" rx="0.7" fill="#0f172a"/>`;
  }
  const startIdx = {};
  for (const c of COLORS) startIdx[START[c]] = c;
  PATH.forEach((p, i) => {
    const c = startIdx[i];
    const fill = c ? HEX[c] : SAFE.has(i) ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.09)';
    s += `<rect x="${p[0] + 0.07}" y="${p[1] + 0.07}" width="0.86" height="0.86" rx="0.18" fill="${fill}" stroke="rgba(255,255,255,.08)" stroke-width="0.04"/>`;
    if (SAFE.has(i) && !c) {
      s += `<text x="${p[0] + 0.5}" y="${p[1] + 0.68}" font-size="0.62" text-anchor="middle" fill="#fbbf24">★</text>`;
    }
  });
  for (const c of COLORS) {
    for (const p of HOME[c]) {
      s += `<rect x="${p[0] + 0.06}" y="${p[1] + 0.06}" width="0.88" height="0.88" rx="0.2" fill="${HEX[c]}" opacity="0.92"/>`;
    }
  }
  s += `<rect x="6" y="6" width="3" height="3" fill="#0f172a"/>`;
  s += `<polygon points="6,6 6,9 7.5,7.5" fill="${HEX.red}"/>`;
  s += `<polygon points="6,6 9,6 7.5,7.5" fill="${HEX.green}"/>`;
  s += `<polygon points="9,6 9,9 7.5,7.5" fill="${HEX.yellow}"/>`;
  s += `<polygon points="6,9 9,9 7.5,7.5" fill="${HEX.blue}"/>`;
  s += `<rect x="0.05" y="0.05" width="14.9" height="14.9" rx="0.7" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="0.1"/>`;
  return s;
}

export const ludo = {
  id: 'ludo',
  multiplayer: true,
  title: { ar: 'اللودو', en: 'Ludo', fr: 'Ludo' },
  icon: '🎲',
  desc: {
    ar: 'لودو كلاسيكي — ضد الكمبيوتر، منفرد، أو مع الأصدقاء: لاعبان أو 3 أو 4 لاعبين',
    en: 'Classic Ludo — vs computer, solo, or with friends: 2, 3 or 4 players',
    fr: 'Ludo classique — contre l’ordinateur, solo ou entre amis : 2, 3 ou 4 joueurs',
  },
  c1: '#f43f5e',
  c2: '#7f1d1d',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    let diff = getDifficulty();
    const wrap = document.createElement('div');
    wrap.className = 'lu-wrap';
    root.appendChild(wrap);

    let players = [];
    let turn = 0;
    let die = null;
    let phase = 'roll'; // 'roll' | 'move' | 'wait' | 'done'
    let over = false;
    let busy = false;
    let status = '';
    let destroyed = false;
    const timers = new Set();

    function later(fn, ms) {
      const id = setTimeout(() => {
        timers.delete(id);
        if (!destroyed) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function clearTimers() {
      for (const id of timers) clearTimeout(id);
      timers.clear();
    }

    const humans = () => players.filter((p) => !p.cpu);

    function nameOf(pl) {
      if (pl.cpu) {
        const cpus = players.filter((p) => p.cpu);
        return cpus.length === 1 ? T('lu.cpu') : `${T('lu.cpu')} ${cpus.indexOf(pl) + 1}`;
      }
      const hs = humans();
      return hs.length === 1 ? T('lu.you') : T('lu.pn', { n: hs.indexOf(pl) + 1 });
    }

    function legalMoves(pl, d) {
      const moves = [];
      if (!d) return moves;
      pl.tokens.forEach((pos, ti) => {
        if (pos < 0) {
          if (d === 6) moves.push({ ti, from: pos, to: 0 });
          return;
        }
        const to = pos + d;
        if (to > GOAL) return;
        moves.push({ ti, from: pos, to });
      });
      for (const mv of moves) {
        mv.capture = false;
        let danger = false;
        if (mv.to <= 50) {
          const idx = (START[pl.color] + mv.to) % 52;
          if (!SAFE.has(idx)) {
            for (const o of players) {
              if (o === pl) continue;
              for (const p of o.tokens) {
                if (p < 0 || p > 50) continue;
                if ((START[o.color] + p) % 52 === idx) mv.capture = true;
                const dist = (idx - (START[o.color] + p) + 52) % 52;
                if (dist >= 1 && dist <= 6) danger = true;
              }
            }
          }
        }
        mv.danger = danger;
        mv.finish = mv.to === GOAL;
      }
      return moves;
    }

    const AI_WEIGHTS = {
      medium: { prog: 0.6, fin: 120, cap: 100, out: 25, safe: 18, danger: 18 },
      hard: { prog: 0.8, fin: 140, cap: 130, out: 30, safe: 28, danger: 34 },
      impossible: { prog: 1.0, fin: 170, cap: 160, out: 34, safe: 36, danger: 55 },
    };

    function pickAiMove(pl, moves) {
      if (diff === 'easy') return moves[Math.floor(Math.random() * moves.length)];
      const w = AI_WEIGHTS[diff] || AI_WEIGHTS.medium;
      let best = moves[0];
      let bestScore = -1e9;
      const inBase = pl.tokens.filter((p) => p < 0).length;
      for (const mv of moves) {
        let sc = mv.to * w.prog;
        if (mv.finish) sc += w.fin;
        if (mv.capture) sc += w.cap;
        if (mv.to > 50) sc += 35;
        if (mv.to === 0) sc += w.out + (inBase > 1 ? 20 : 0);
        if (mv.to <= 50 && SAFE.has((START[pl.color] + mv.to) % 52)) sc += w.safe;
        if (mv.danger) sc -= w.danger;
        if (sc > bestScore) {
          bestScore = sc;
          best = mv;
        }
      }
      return best;
    }

    function newGame() {
      clearTimers();
      const conf = MODES[mode];
      players = conf.colors.map((color) => ({
        color,
        cpu: conf.cpu.includes(color),
        tokens: [-1, -1, -1, -1],
      }));
      turn = 0;
      die = null;
      phase = 'roll';
      over = false;
      busy = false;
      status = '';
      render();
      scheduleTurn();
    }

    function scheduleTurn() {
      if (destroyed || over) return;
      const pl = players[turn];
      if (!pl.cpu) return;
      if (phase === 'roll') {
        later(() => {
          if (!destroyed && !over && phase === 'roll' && !busy) roll();
        }, 650);
      }
    }

    function roll() {
      if (destroyed || over || busy || phase !== 'roll') return;
      busy = true;
      const pl = players[turn];
      let ticks = 0;
      const spin = () => {
        if (destroyed) return;
        die = 1 + Math.floor(Math.random() * 6);
        sfx.dice();
        render();
        ticks++;
        if (ticks < 6) {
          later(spin, 70);
          return;
        }
        busy = false;
        const moves = legalMoves(pl, die);
        const n = die;
        if (moves.length === 0) {
          phase = 'wait';
          status = pl.cpu ? T('lu.cpuNoMoves', { name: nameOf(pl), n }) : T('lu.noMoves', { name: nameOf(pl), n });
          render();
          later(() => {
            if (destroyed || over) return;
            turn = (turn + 1) % players.length;
            phase = 'roll';
            render();
            scheduleTurn();
          }, 900);
          return;
        }
        phase = 'move';
        if (pl.cpu) {
          status = T('lu.cpuTurn', { name: nameOf(pl) });
          render();
          later(() => {
            if (destroyed || over || phase !== 'move') return;
            if (players[turn] !== pl) return;
            const best = pickAiMove(pl, moves);
            doMove(pl, best.ti, n);
          }, 600);
        } else if (moves.length === 1) {
          status = T('lu.movePrompt', { n });
          render();
          later(() => {
            if (destroyed || over || phase !== 'move') return;
            if (players[turn] !== pl) return;
            doMove(pl, moves[0].ti, n);
          }, 420);
        } else {
          status = T('lu.movePrompt', { n });
          render();
        }
      };
      spin();
    }

    function doMove(pl, ti, d) {
      if (destroyed || over || phase !== 'move' || players[turn] !== pl) return;
      const from = pl.tokens[ti];
      const to = from < 0 ? 0 : from + d;
      pl.tokens[ti] = to;

      let captured = false;
      if (to <= 50) {
        const idx = (START[pl.color] + to) % 52;
        if (!SAFE.has(idx)) {
          for (const other of players) {
            if (other === pl) continue;
            other.tokens = other.tokens.map((p) => {
              if (p >= 0 && p <= 50 && (START[other.color] + p) % 52 === idx) {
                captured = true;
                return -1;
              }
              return p;
            });
          }
        }
      }
      const finished = to === GOAL;

      if (pl.tokens.every((p) => p === GOAL)) {
        over = true;
        phase = 'done';
        clearTimers();
        sfx.win();
        status = !pl.cpu && humans().length === 1 ? T('lu.winYou') : T('lu.win', { name: nameOf(pl) });
        render();
        return;
      }
      if (captured) sfx.hit();
      else if (finished) sfx.match();
      else if (to === 0) sfx.pop();
      else sfx.place();

      phase = 'roll';
      if (captured) status = T('lu.capture', { name: nameOf(pl) });
      else if (finished) status = T('lu.home', { name: nameOf(pl) });
      else if (to === 0) status = T('lu.enter', { name: nameOf(pl) });
      else if (d === 6) status = T('lu.six', { name: nameOf(pl) });
      else status = T('lu.turnNext', { name: nameOf(players[(turn + 1) % players.length]) });

      const extra = d === 6 || captured || finished || to === 0;
      if (!extra) turn = (turn + 1) % players.length;
      render();
      scheduleTurn();
    }

    function tokensSvg(movable, active) {
      const items = [];
      players.forEach((pl, pid) => {
        pl.tokens.forEach((pos, ti) => {
          let x;
          let y;
          let group = null;
          if (pos < 0) {
            [x, y] = BASE_SPOT[pl.color][ti];
          } else if (pos === GOAL) {
            [x, y] = GOAL_SPOT[pl.color];
            group = 'g' + pl.color;
          } else if (pos <= 50) {
            const idx = (START[pl.color] + pos) % 52;
            x = PATH[idx][0] + 0.5;
            y = PATH[idx][1] + 0.5;
            group = 't' + idx;
          } else {
            const c = HOME[pl.color][pos - 51];
            x = c[0] + 0.5;
            y = c[1] + 0.5;
            group = 'h' + pl.color + pos;
          }
          items.push({ pl, pid, ti, x, y, group, mv: pl === active && movable.has(ti) });
        });
      });
      const groups = {};
      for (const it of items) if (it.group) (groups[it.group] = groups[it.group] || []).push(it);
      for (const key of Object.keys(groups)) {
        const g = groups[key];
        if (g.length < 2) continue;
        const rad = g.some((it) => it.mv) ? 0.2 : 0.19;
        g.forEach((it, i) => {
          const a = (Math.PI * 2 * i) / g.length - Math.PI / 2;
          it.x += Math.cos(a) * rad;
          it.y += Math.sin(a) * rad;
        });
      }
      items.sort((a, b) => (a.mv ? 1 : 0) - (b.mv ? 1 : 0));
      let s = '';
      for (const it of items) {
        const n = it.group ? groups[it.group].length : 1;
        const r = n > 1 ? 0.28 : 0.36;
        const col = HEX[it.pl.color];
        s += `<g class="ludo-tok ${it.mv ? 'mv' : ''}" data-pid="${it.pid}" data-ti="${it.ti}">`;
        s += `<circle cx="${it.x}" cy="${it.y}" r="${r}" fill="${col}" stroke="#fff" stroke-width="0.09"/>`;
        s += `<circle cx="${it.x}" cy="${it.y}" r="${r * 0.4}" fill="rgba(255,255,255,.6)"/>`;
        s += `</g>`;
        if (it.mv) {
          s += `<circle cx="${it.x}" cy="${it.y}" r="0.62" fill="transparent" class="ludo-hit" data-pid="${it.pid}" data-ti="${it.ti}"/>`;
        }
      }
      return s;
    }

    function render() {
      if (destroyed) return;
      const active = players[turn];
      const humanTurn = !over && !active.cpu;
      const movable = new Set(
        humanTurn && phase === 'move' && die ? legalMoves(active, die).map((m) => m.ti) : []
      );
      const canRoll = humanTurn && phase === 'roll' && !busy;
      const dieFace = die ? String(die) : '🎲';

      const chips = players
        .map((pl, i) => {
          const home = pl.tokens.filter((p) => p === GOAL).length;
          return `<span class="lu-chip ${i === turn && !over ? 'active' : ''}"><span class="dot" style="background:${HEX[pl.color]}"></span>${nameOf(pl)} · ${home}/4 🏠</span>`;
        })
        .join('');

      const modeBtn = (m, label) =>
        `<button class="mode-btn ${mode === m ? 'active' : ''}" data-mode="${m}">${label}</button>`;

      wrap.innerHTML = `
        <div class="mode-bar">
          ${modeBtn('cpu', `🤖 ${T('c.vsCpu')}`)}
          ${modeBtn('solo', `👤 ${T('lu.solo')}`)}
          ${modeBtn('2p', `👥 ${T('c.twoPlayers')}`)}
          ${modeBtn('3p', `👥 ${T('lu.m3')}`)}
          ${modeBtn('4p', `👥 ${T('lu.m4')}`)}
        </div>
        ${diffBar(diff)}
        <div class="hud">
          <div class="chip">${T('lu.turn')}: <b>${over ? '—' : nameOf(active)}</b></div>
          <div class="spacer"></div>
          <button class="btn small" id="luNew">${T('c.newGame')}</button>
        </div>
        <div class="ludo-players">${chips}</div>
        <div class="ludo-board">
          <svg viewBox="0 0 15 15" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${T('lu.boardAria')}">
            ${boardSvg()}
            ${tokensSvg(movable, active)}
          </svg>
        </div>
        <div class="ttt-status">${status || (humanTurn && phase === 'roll' ? T('lu.rollPrompt') : '')}</div>
        <div class="ludo-actions">
          <button class="ludo-die ${canRoll ? 'roll-me' : ''}" id="luDie" ${canRoll ? '' : 'disabled'} aria-label="${T('lu.rollAria')}">${dieFace}</button>
        </div>
        <p class="hint">${T('lu.hint')}</p>`;
      const diffEl = wrap.querySelector('.diff-bar');
      if (diffEl) diffEl.hidden = MODES[mode].cpu.length === 0;
    }

    function onClick(e) {
      const diffBtn = e.target.closest('.diff-bar .mode-btn');
      if (diffBtn) {
        const d = diffBtn.dataset.diff;
        if (d && d !== diff) {
          sfx.click();
          diff = d;
          setDifficulty(d);
          syncDiffBar(wrap, diff);
        }
        return;
      }
      const modeBtn = e.target.closest('.mode-btn[data-mode]');
      if (modeBtn) {
        const m = modeBtn.dataset.mode;
        if (MODES[m] && m !== mode) {
          sfx.click();
          mode = m;
          newGame();
        }
        return;
      }
      if (e.target.closest('#luNew')) {
        sfx.click();
        newGame();
        return;
      }
      if (e.target.closest('#luDie')) {
        roll();
        return;
      }
      const tok = e.target.closest('.ludo-tok.mv, .ludo-hit');
      if (tok && !over && phase === 'move' && die) {
        const pid = Number(tok.getAttribute('data-pid'));
        const ti = Number(tok.getAttribute('data-ti'));
        const pl = players[turn];
        if (!pl || pl.cpu || players[pid] !== pl) return;
        const mv = legalMoves(pl, die).find((m) => m.ti === ti);
        if (mv) doMove(pl, ti, die);
      }
    }

    wrap.addEventListener('click', onClick);
    newGame();

    return () => {
      destroyed = true;
      clearTimers();
    };
  },
};
