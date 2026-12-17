import { snake } from './games/snake.js';
import { pool } from './games/pool.js';
import { chess } from './games/chess.js';
import { dominoes } from './games/dominoes.js';
import { memory } from './games/memory.js';
import { tictactoe } from './games/tictactoe.js';
import { drive } from './games/drive.js';

const GAMES = [snake, pool, chess, dominoes, memory, tictactoe, drive];
const app = document.getElementById('app');
let cleanup = null;

function showLauncher() {
  if (cleanup) {
    try { cleanup(); } catch (e) { /* ignore */ }
    cleanup = null;
  }
  window.scrollTo(0, 0);
  app.innerHTML = `
    <header class="hero">
      <div class="hero-badge">🎮 ٧ ألعاب في مكان واحد</div>
      <h1>صالة الألعاب</h1>
      <p>اختر لعبة وابدأ اللعب</p>
    </header>
    <main class="grid">
      ${GAMES.map(
        (g) => `
        <button class="game-card" data-id="${g.id}" style="--c1:${g.c1};--c2:${g.c2}">
          <span class="icon">${g.icon}</span>
          <span class="title">${g.title}</span>
          <span class="desc">${g.desc}</span>
          <span class="play-tag">العب ←</span>
        </button>`
      ).join('')}
    </main>
    <footer class="foot">أفضل النتائج تُحفظ تلقائياً في متصفحك${window.APP_VERSION ? ` · الإصدار ${window.APP_VERSION}` : ''}</footer>
  `;
  app.querySelectorAll('.game-card').forEach((btn) => {
    btn.addEventListener('click', () => showGame(btn.dataset.id));
  });
}

function showGame(id) {
  const game = GAMES.find((g) => g.id === id);
  if (!game) return;
  if (cleanup) {
    try { cleanup(); } catch (e) { /* ignore */ }
    cleanup = null;
  }
  window.scrollTo(0, 0);
  app.innerHTML = `
    <div class="game-view" style="--c1:${game.c1};--c2:${game.c2}">
      <div class="game-top">
        <button class="back-btn" id="backBtn">→ رجوع</button>
        <h2>${game.icon} ${game.title}</h2>
      </div>
      <div class="game-root" id="gameRoot"></div>
    </div>`;
  document.getElementById('backBtn').addEventListener('click', showLauncher);
  const root = document.getElementById('gameRoot');
  cleanup = game.mount(root) || null;
}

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
