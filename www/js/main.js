import { T, loc, LANGS, getLang, setLang, isRTL } from './i18n.js';
import { getCarSettings, saveCarSettings, CAR_DEFAULTS } from './settings.js';
import { sfx } from './sfx.js';
import { snake } from './games/snake.js';
import { pool } from './games/pool.js';
import { chess } from './games/chess.js';
import { dominoes } from './games/dominoes.js';
import { memory } from './games/memory.js';
import { mrwhite } from './games/mrwhite.js';
import { tictactoe } from './games/tictactoe.js';
import { drive } from './games/drive.js';
import { race } from './games/race.js';
import { glowhockey } from './games/glowhockey.js';
import { ballpool } from './games/ballpool.js';
import { ludo } from './games/ludo.js';
import { game2048 } from './games/2048.js';
import { connect4 } from './games/connect4.js';
import { minesweeper } from './games/minesweeper.js';
import { pong } from './games/pong.js';
import { breakout } from './games/breakout.js';
import { mole } from './games/mole.js';
import { simon } from './games/simon.js';
import { tetris } from './games/tetris.js';

const GAMES = [
  drive,
  race,
  glowhockey,
  ballpool,
  pool,
  ludo,
  snake,
  chess,
  dominoes,
  tictactoe,
  memory,
  mrwhite,
  game2048,
  connect4,
  minesweeper,
  pong,
  breakout,
  mole,
  simon,
  tetris,
];
const app = document.getElementById('app');
let cleanup = null;
let settingsReturn = null; // 'launcher' أو معرّف لعبة نعود إليها بعد الإعدادات
let currentGameId = null;

const backIcon = () => (isRTL() ? '→' : '←');
const backLabel = () => `${backIcon()} ${T('app.back')}`;
const soundLabel = () => `${sfx.muted ? '🔇' : '🔊'} ${T('nav.sound')}`;

function bindSoundBtn() {
  const btn = document.getElementById('sfxBtn');
  if (btn) btn.addEventListener('click', () => {
    sfx.toggle();
    btn.textContent = soundLabel();
  });
}

function runCleanup() {
  if (cleanup) {
    try { cleanup(); } catch (e) { /* ignore */ }
    cleanup = null;
  }
}

function gameCardHTML(g, opts = {}) {
  return `
    <button class="game-card" data-id="${g.id}" data-mp="${opts.multiplayer ? '1' : ''}" style="--c1:${g.c1};--c2:${g.c2}">
      <span class="icon">${g.icon}</span>
      <span class="title">${loc(g.title)}</span>
      <span class="desc">${loc(g.desc)}</span>
      ${opts.multiplayer ? `<span class="mp-badge">👥 ${g.mpBadge ? loc(g.mpBadge) : T('friends.badge')}</span>` : ''}
      <span class="play-tag">${T('app.play')}</span>
    </button>`;
}

function showLauncher() {
  runCleanup();
  settingsReturn = null;
  window.scrollTo(0, 0);
  const mpGames = GAMES.filter((g) => g.multiplayer);
  app.innerHTML = `
    <header class="hero">
      <div class="top-actions">
        <button class="pill" id="langBtn">🌐 ${T('nav.language')}</button>
        <button class="pill" id="setBtn">⚙️ ${T('nav.settings')}</button>
        <button class="pill" id="sfxBtn">${soundLabel()}</button>
      </div>
      <div class="hero-badge">🎮 ${T('app.badge', { n: GAMES.length })}</div>
      <h1>${T('app.title')}</h1>
      <p>${T('app.subtitle')}</p>
    </header>
    <main class="grid">
      ${GAMES.map((g) => gameCardHTML(g)).join('')}
    </main>
    <section class="friends">
      <h2>${T('friends.title')}</h2>
      <p>${T('friends.desc')}</p>
      <div class="grid">
        ${mpGames.map((g) => gameCardHTML(g, { multiplayer: true })).join('')}
      </div>
    </section>
    <footer class="foot">${T('app.footer')}${window.APP_VERSION ? ` · ${T('app.version', { v: window.APP_VERSION })}` : ''}</footer>
  `;
  document.title = T('app.title');
  app.querySelectorAll('.game-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      showGame(btn.dataset.id, { multiplayer: btn.dataset.mp === '1' });
    });
  });
  document.getElementById('langBtn').addEventListener('click', () => showLanguage());
  document.getElementById('setBtn').addEventListener('click', () => showSettings('launcher'));
  bindSoundBtn();
}

function showLanguage() {
  runCleanup();
  window.scrollTo(0, 0);
  app.innerHTML = `
    <div class="sub-view">
      <div class="game-top">
        <button class="back-btn" id="backBtn">${backLabel()}</button>
        <h2>🌐 ${T('lang.title')}</h2>
      </div>
      <div class="game-root">
        <p class="sub-lead">${T('lang.subtitle')}</p>
        <div class="lang-grid">
          ${LANGS.map(
            (l) => `
            <button class="lang-card ${l.id === getLang() ? 'active' : ''}" data-lang="${l.id}">
              <span class="lang-flag">${l.flag}</span>
              <span class="lang-name">${l.name}</span>
              ${l.id === getLang() ? '<span class="lang-check">✓</span>' : ''}
            </button>`
          ).join('')}
        </div>
      </div>
    </div>`;
  document.getElementById('backBtn').addEventListener('click', showLauncher);
  app.querySelectorAll('.lang-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      setLang(btn.dataset.lang);
      showLanguage();
    });
  });
}

function showSettings(returnTo) {
  runCleanup();
  settingsReturn = returnTo || 'launcher';
  window.scrollTo(0, 0);
  const s = getCarSettings();

  const optBtn = (group, value, label) =>
    `<button class="opt ${s[group] === value ? 'active' : ''}" data-group="${group}" data-value="${value}">${label}</button>`;

  app.innerHTML = `
    <div class="sub-view">
      <div class="game-top">
        <button class="back-btn" id="backBtn">${backLabel()}</button>
        <h2>⚙️ ${T('set.title')}</h2>
      </div>
      <div class="game-root settings-root">
        <section class="set-section">
          <h3>🚗 ${T('set.car')}</h3>

          <div class="set-row">
            <div class="set-label">${T('set.style')}</div>
            <div class="opt-group">
              ${optBtn('scheme', 'buttons', `🎮 ${T('set.buttons')}`)}
              ${optBtn('scheme', 'wheel', `🛞 ${T('set.wheel')}`)}
              ${optBtn('scheme', 'drag', `👆 ${T('set.drag')}`)}
            </div>
            <p class="set-desc">${T('set.' + s.scheme + 'Desc')}</p>
          </div>

          <div class="set-row">
            <div class="set-label">${T('set.size')}</div>
            <div class="opt-group">
              ${optBtn('size', 's', T('set.small'))}
              ${optBtn('size', 'm', T('set.medium'))}
              ${optBtn('size', 'l', T('set.large'))}
            </div>
          </div>

          <div class="set-row">
            <div class="set-label">${T('set.sens')}</div>
            <div class="opt-group">
              ${optBtn('sensitivity', 1, T('set.low'))}
              ${optBtn('sensitivity', 2, T('set.normal'))}
              ${optBtn('sensitivity', 3, T('set.high'))}
            </div>
          </div>

          <div class="set-row set-toggle-row">
            <div>
              <div class="set-label">${T('set.swap')}</div>
              <p class="set-desc">${T('set.swapDesc')}</p>
            </div>
            <button class="toggle ${s.swap ? 'on' : ''}" id="swapToggle" role="switch" aria-checked="${s.swap}">${s.swap ? '✓' : ''}</button>
          </div>
        </section>

        <div class="set-actions">
          <button class="btn ghost" id="resetBtn">${T('set.reset')}</button>
          <button class="btn" id="doneBtn">${T('set.done')}</button>
        </div>
        <p class="hint">${T('set.note')}</p>
      </div>
    </div>`;

  const apply = (patch) => {
    const cur = getCarSettings();
    saveCarSettings({ ...cur, ...patch });
    showSettings(settingsReturn);
  };

  document.getElementById('backBtn').addEventListener('click', () => goBackFromSettings());
  document.getElementById('doneBtn').addEventListener('click', () => goBackFromSettings());
  document.getElementById('resetBtn').addEventListener('click', () => {
    saveCarSettings({ ...CAR_DEFAULTS });
    showSettings(settingsReturn);
  });
  document.getElementById('swapToggle').addEventListener('click', () => {
    apply({ swap: !getCarSettings().swap });
  });
  app.querySelectorAll('.opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = btn.dataset.group;
      const val = g === 'sensitivity' ? Number(btn.dataset.value) : btn.dataset.value;
      apply({ [g]: val });
    });
  });
}

function goBackFromSettings() {
  const back = settingsReturn;
  settingsReturn = null;
  if (back && back !== 'launcher') showGame(back);
  else showLauncher();
}

function showGame(id, opts = {}) {
  const game = GAMES.find((g) => g.id === id);
  if (!game) return;
  runCleanup();
  settingsReturn = null;
  currentGameId = id;
  window.scrollTo(0, 0);
  app.innerHTML = `
    <div class="game-view" style="--c1:${game.c1};--c2:${game.c2}">
      <div class="game-top">
        <button class="back-btn" id="backBtn">${backLabel()}</button>
        <h2>${game.icon} ${loc(game.title)}</h2>
        <button class="back-btn sound-btn" id="sfxBtn" aria-label="${T('nav.sound')}" title="${T('nav.sound')}">${sfx.muted ? '🔇' : '🔊'}</button>
      </div>
      <div class="game-root" id="gameRoot"></div>
    </div>`;
  document.getElementById('backBtn').addEventListener('click', showLauncher);
  bindSoundBtn();
  const root = document.getElementById('gameRoot');
  cleanup = game.mount(root, { multiplayer: !!opts.multiplayer }) || null;
}

window.addEventListener('open-car-settings', () => {
  if (currentGameId) showSettings(currentGameId);
});

showLauncher();

// عامل الخدمة مخصص للمتصفح فقط. التطبيق المثبت يعمل دون إنترنت أصلاً،
// ووجوده داخل التطبيق قد يسبب عرض نسخة قديمة بعد التحديث.
const isNativeApp = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
if (isNativeApp) {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
  }
  if ('caches' in window) {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
  }
} else if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
