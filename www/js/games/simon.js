// سيمون — راقب الأضواء ثم أعد ترتيبها، والتسلسل يطول كل جولة
import { T, getLang } from '../i18n.js';
import { sfx } from '../sfx.js';

const BEST_KEY = 'hub_simon_best';
const LOCS = ['ar', 'en', 'fr'];
const TXT = {
  watch: ['👀 راقب', '👀 Watch', '👀 Regarde'],
  yourTurn: ['👆 دورك', '👆 Your turn', '👆 À toi'],
  over: ['انتهت اللعبة', 'Game over', 'Partie terminée'],
  overMsg: ['وصلت إلى الجولة {n}', 'You reached round {n}', 'Tu as atteint la manche {n}'],
  newBest: ['🎉 رقم قياسي جديد!', '🎉 New best!', '🎉 Nouveau record !'],
  round: ['الجولة', 'Round', 'Manche'],
  hint: ['راقب الأضواء ثم اضغط الأزرار بنفس الترتيب', 'Watch the lights, then tap the pads in the same order', 'Regarde les lumières, puis touche les cases dans le même ordre'],
};
function rc(key, vars) {
  const row = TXT[key];
  let s = row ? row[LOCS.indexOf(getLang())] || row[1] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s;
}

// تنسيقات اللعبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('simonStyles')) {
  const st = document.createElement('style');
  st.id = 'simonStyles';
  st.textContent =
    '.simon-wrap{display:flex;flex-direction:column;align-items:center;width:100%}' +
    '.simon-wrap .hud,.simon-wrap .hint{width:100%;max-width:360px}' +
    '.simon-status{color:#cbd5e1;font-size:16px;font-weight:700;min-height:24px;text-align:center}' +
    '.simon-board{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%;max-width:340px;margin:0 auto;padding:14px;border-radius:22px;background:#0a0f1c;border:1px solid rgba(255,255,255,0.08)}' +
    '.simon-pad{aspect-ratio:1;border-radius:18px;border:none;background:var(--pc);opacity:.5;cursor:pointer;touch-action:manipulation;transition:opacity .08s,transform .08s,box-shadow .08s}' +
    '.simon-pad.lit{opacity:1;transform:scale(.96);box-shadow:0 0 26px var(--pg),0 0 60px var(--pg)}';
  document.head.appendChild(st);
}

const PADS = [
  { color: '#22c55e', glow: '#86efac', play: () => sfx.pop() },
  { color: '#ef4444', glow: '#fca5a5', play: () => sfx.flip() },
  { color: '#eab308', glow: '#fde68a', play: () => sfx.select() },
  { color: '#3b82f6', glow: '#93c5fd', play: () => sfx.merge() },
];

export const simon = {
  id: 'simon',
  multiplayer: false,
  title: { ar: 'سيمون', en: 'Simon', fr: 'Simon' },
  icon: '🚦',
  desc: {
    ar: 'راقب الأضواء وكرّر التسلسل — كل جولة أطول من السابقة',
    en: 'Watch the lights and repeat the sequence — each round is longer',
    fr: 'Regarde les lumières et répète la séquence — chaque manche est plus longue',
  },
  c1: '#8b5cf6',
  c2: '#4c1d95',
  mount(root) {
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      best = 0;
    }
    root.innerHTML = `
      <div class="simon-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="simonRound">0</b></div>
          <div class="chip">${T('c.best')}: <b id="simonBest">${best}</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="simonRestart">${T('c.restart')}</button>
        </div>
        <div class="simon-board">
          ${PADS.map((p, i) => `<button class="simon-pad" data-i="${i}" style="--pc:${p.color};--pg:${p.glow}" aria-label="pad ${i + 1}"></button>`).join('')}
          <div class="overlay hidden" id="simonOverlay">
            <div class="overlay-card">
              <h3 id="simonTitle"></h3>
              <p id="simonMsg"></p>
              <button class="btn" id="simonAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <div class="simon-status" id="simonStatus"></div>
        <p class="hint">${rc('hint')}</p>
      </div>`;

    const roundEl = root.querySelector('#simonRound');
    const bestEl = root.querySelector('#simonBest');
    const statusEl = root.querySelector('#simonStatus');
    const overlay = root.querySelector('#simonOverlay');
    const overTitle = root.querySelector('#simonTitle');
    const overMsg = root.querySelector('#simonMsg');
    const pads = [...root.querySelectorAll('.simon-pad')];

    let seq = [];
    let idx = 0;
    let showing = false;
    let over = false;
    let destroyed = false;
    let timers = [];
    const lit = [false, false, false, false];

    function later(fn, ms) {
      const id = setTimeout(() => {
        if (!destroyed) fn();
      }, ms);
      timers.push(id);
      return id;
    }
    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }
    function setLit(i, on) {
      lit[i] = on;
      pads[i].classList.toggle('lit', on);
    }
    function flash(i, ms) {
      setLit(i, true);
      PADS[i].play();
      later(() => setLit(i, false), ms);
    }

    function playSeq() {
      clearTimers();
      showing = true;
      idx = 0;
      statusEl.textContent = rc('watch');
      seq.forEach((pad, i) => {
        later(() => flash(pad, 380), 450 + i * 620);
      });
      later(() => {
        showing = false;
        statusEl.textContent = rc('yourTurn');
      }, 450 + seq.length * 620 + 120);
    }

    function nextRound() {
      seq.push(Math.floor(Math.random() * PADS.length));
      roundEl.textContent = String(seq.length);
      playSeq();
    }

    function gameOver() {
      over = true;
      showing = true;
      clearTimers();
      for (let i = 0; i < PADS.length; i++) setLit(i, false);
      const reached = seq.length - 1;
      const isBest = reached > best;
      if (isBest) {
        best = reached;
        bestEl.textContent = String(best);
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) {
          /* ignore */
        }
        sfx.win();
      } else sfx.lose();
      sfx.wrong();
      statusEl.textContent = '';
      overTitle.textContent = isBest ? rc('newBest') : rc('over');
      overMsg.textContent = rc('overMsg', { n: reached });
      overlay.classList.remove('hidden');
    }

    function newGame() {
      clearTimers();
      seq = [];
      idx = 0;
      showing = false;
      over = false;
      statusEl.textContent = '';
      roundEl.textContent = '0';
      overlay.classList.add('hidden');
      for (let i = 0; i < PADS.length; i++) setLit(i, false);
      later(() => nextRound(), 500);
    }

    pads.forEach((el, i) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (over || showing || !seq.length) return;
        setLit(i, true);
        PADS[i].play();
        later(() => setLit(i, false), 160);
        if (seq[idx] === i) {
          idx++;
          if (idx === seq.length) {
            showing = true;
            sfx.match();
            statusEl.textContent = '';
            later(() => {
              if (over) return;
              nextRound();
            }, 650);
          }
        } else {
          gameOver();
        }
      });
    });

    root.querySelector('#simonRestart').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#simonAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    newGame();

    return () => {
      destroyed = true;
      over = true;
      clearTimers();
    };
  },
};
