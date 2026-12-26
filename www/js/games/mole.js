// اضرب الخلد — اضغط على الخلد حين يظهر قبل أن يختفي
import { T, getLang } from '../i18n.js';
import { sfx } from '../sfx.js';

const GAME_SEC = 30;
const BEST_KEY = 'hub_mole_best';
const LOCS = ['ar', 'en', 'fr'];
const TXT = {
  hint: ['اضغط على الخلد حين يظهر قبل أن يختفي • كل ضربة نقطة', 'Tap the mole when it appears before it hides • Each hit is one point', 'Touche la taupe quand elle sort avant qu’elle ne rentre • Chaque touche vaut un point'],
  over: ['⏰ انتهى الوقت!', '⏰ Time is up!', '⏰ Temps écoulé !'],
  overMsg: ['أصبت {score} خلداً في {sec} ثانية', 'You hit {score} moles in {sec} seconds', 'Tu as touché {score} taupes en {sec} secondes'],
  newBest: ['🎉 رقم قياسي جديد!', '🎉 New best score!', '🎉 Nouveau record !'],
};
function rc(key, vars) {
  const row = TXT[key];
  let s = row ? row[LOCS.indexOf(getLang())] || row[1] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s;
}

// تنسيقات اللعبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('moleStyles')) {
  const st = document.createElement('style');
  st.id = 'moleStyles';
  st.textContent =
    '.mole-wrap{display:flex;flex-direction:column;align-items:center;width:100%}' +
    '.mole-wrap .hud,.mole-wrap .hint{width:100%;max-width:420px}' +
    '.mole-board{position:relative;width:100%;max-width:420px;margin:0 auto;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px;border-radius:18px;background:radial-gradient(circle at 50% 15%, #3b2a1a, #1a120b);border:1px solid rgba(255,255,255,0.08);overflow:hidden}' +
    '.mole-hole{position:relative;aspect-ratio:1;border-radius:50%;border:none;padding:0;overflow:hidden;cursor:pointer;touch-action:manipulation;background:radial-gradient(ellipse at 50% 80%, rgba(0,0,0,0.7), rgba(0,0,0,0.25));box-shadow:inset 0 6px 14px rgba(0,0,0,0.6);transition:background 0.1s}' +
    '.mole-face{position:absolute;left:0;right:0;bottom:0;font-size:2.4rem;line-height:1;display:flex;justify-content:center;transform:translateY(115%);transition:transform 0.12s ease-out}' +
    '.mole-hole.up .mole-face{transform:translateY(4%)}' +
    '.mole-hole.hit{background:radial-gradient(ellipse at 50% 60%, rgba(250,204,21,0.5), rgba(0,0,0,0.4))}' +
    '.mole-hole.hit .mole-face{transform:translateY(6%) scale(0.85);filter:brightness(1.6)}';
  document.head.appendChild(st);
}

export const mole = {
  id: 'mole',
  multiplayer: false,
  title: { ar: 'اضرب الخلد', en: 'Whack-a-Mole', fr: 'Tape-taupe' },
  icon: '🔨',
  desc: {
    ar: 'اضغط على الخلد حين يظهر قبل أن يختفي — 30 ثانية من السرعة',
    en: 'Tap the mole when it pops up before it hides — 30 seconds of speed',
    fr: 'Touche la taupe quand elle sort avant qu’elle ne rentre — 30 secondes de vitesse',
  },
  c1: '#f97316',
  c2: '#7c2d12',
  mount(root) {
    let best = 0;
    try {
      best = Number(localStorage.getItem(BEST_KEY) || 0) || 0;
    } catch (e) {
      best = 0;
    }
    root.innerHTML = `
      <div class="mole-wrap">
        <div class="hud">
          <div class="chip">${T('c.score')}: <b id="moleScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="moleBest">${best}</b></div>
          <div class="chip">⏱ <b id="moleTime">${GAME_SEC}</b> ${T('mem.sec')}</div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="moleRestart">${T('c.restart')}</button>
        </div>
        <div class="mole-board">
          ${Array.from({ length: 9 }, (_, i) => `<button class="mole-hole" data-i="${i}" aria-label="hole ${i + 1}"><span class="mole-face">🐹</span></button>`).join('')}
          <div class="overlay hidden" id="moleOverlay">
            <div class="overlay-card">
              <h3 id="moleTitle"></h3>
              <p id="moleMsg"></p>
              <button class="btn" id="moleAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint">${rc('hint')}</p>
      </div>`;

    const scoreEl = root.querySelector('#moleScore');
    const bestEl = root.querySelector('#moleBest');
    const timeEl = root.querySelector('#moleTime');
    const overlay = root.querySelector('#moleOverlay');
    const overTitle = root.querySelector('#moleTitle');
    const overMsg = root.querySelector('#moleMsg');
    const holes = [...root.querySelectorAll('.mole-hole')].map((el) => ({ el, up: false, timer: 0 }));

    let score = 0;
    let timeLeft = GAME_SEC;
    let over = false;
    let destroyed = false;
    let spawnTimer = 0;
    let tickTimer = 0;

    function later(fn, ms) {
      const id = setTimeout(() => {
        if (!destroyed) fn();
      }, ms);
      return id;
    }

    function showMole(upMs) {
      const free = holes.filter((h) => !h.up);
      if (!free.length) return;
      const h = free[Math.floor(Math.random() * free.length)];
      h.up = true;
      h.el.classList.remove('hit');
      h.el.classList.add('up');
      h.timer = later(() => {
        if (h.up) {
          h.up = false;
          h.el.classList.remove('up');
        }
      }, upMs);
    }

    function spawnMole() {
      if (over) return;
      const elapsed = GAME_SEC - timeLeft;
      const upMs = Math.max(480, 1000 - elapsed * 17);
      showMole(upMs);
      if (elapsed > 12 && Math.random() < 0.4) showMole(upMs);
    }

    function scheduleSpawn() {
      if (over) return;
      const elapsed = GAME_SEC - timeLeft;
      const wait = Math.max(420, 900 - elapsed * 16) + Math.random() * 250;
      spawnTimer = later(() => {
        if (over || destroyed) return;
        spawnMole();
        scheduleSpawn();
      }, wait);
    }

    function finish() {
      over = true;
      clearTimeout(spawnTimer);
      clearInterval(tickTimer);
      holes.forEach((h) => {
        clearTimeout(h.timer);
        h.up = false;
        h.el.classList.remove('up');
      });
      const isBest = score > best;
      if (isBest) {
        best = score;
        bestEl.textContent = String(best);
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch (e) {
          /* ignore */
        }
        sfx.win();
      } else sfx.lose();
      overTitle.textContent = isBest ? rc('newBest') : rc('over');
      overMsg.textContent = rc('overMsg', { score, sec: GAME_SEC });
      overlay.classList.remove('hidden');
    }

    function newGame() {
      clearTimeout(spawnTimer);
      clearInterval(tickTimer);
      holes.forEach((h) => {
        clearTimeout(h.timer);
        h.up = false;
        h.el.classList.remove('up', 'hit');
      });
      score = 0;
      timeLeft = GAME_SEC;
      over = false;
      scoreEl.textContent = '0';
      timeEl.textContent = String(GAME_SEC);
      overlay.classList.add('hidden');
      tickTimer = setInterval(() => {
        if (destroyed || over) return;
        timeLeft = Math.max(0, timeLeft - 0.1);
        timeEl.textContent = String(Math.ceil(timeLeft));
        if (timeLeft <= 0) finish();
      }, 100);
      scheduleSpawn();
    }

    holes.forEach((h) => {
      h.el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (over || !h.up) return;
        h.up = false;
        clearTimeout(h.timer);
        h.el.classList.remove('up');
        h.el.classList.add('hit');
        later(() => h.el.classList.remove('hit'), 150);
        score++;
        scoreEl.textContent = String(score);
        sfx.pop();
      });
    });

    root.querySelector('#moleRestart').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#moleAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    newGame();

    return () => {
      destroyed = true;
      over = true;
      clearTimeout(spawnTimer);
      clearInterval(tickTimer);
      holes.forEach((h) => clearTimeout(h.timer));
    };
  },
};
