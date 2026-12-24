// مستويات الصعوبة المشتركة بين الألعاب
import { T } from './i18n.js';

export const DIFFS = ['easy', 'medium', 'hard', 'impossible'];
const ICONS = { easy: '🙂', medium: '😐', hard: '😠', impossible: '👹' };
const KEY = 'hub_difficulty';

// تنسيقات شريط الصعوبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('diffStyles')) {
  const st = document.createElement('style');
  st.id = 'diffStyles';
  st.textContent =
    '.mode-bar[hidden]{display:none}' +
    '.diff-bar{margin-top:-6px;margin-bottom:14px}' +
    '.diff-bar .mode-btn{padding:5px 12px;font-size:13px}';
  document.head.appendChild(st);
}

let current = 'medium';
try {
  const saved = localStorage.getItem(KEY);
  if (saved && DIFFS.includes(saved)) current = saved;
} catch (e) { /* ignore */ }

export function getDifficulty() {
  return current;
}

export function setDifficulty(d) {
  if (!DIFFS.includes(d)) return;
  current = d;
  try { localStorage.setItem(KEY, d); } catch (e) { /* ignore */ }
}

export function diffLabel(d) {
  return `${ICONS[d]} ${T('diff.' + d)}`;
}

// شريط أزرار الصعوبة
export function diffBar(active) {
  return `<div class="mode-bar diff-bar">${DIFFS.map(
    (d) => `<button class="mode-btn ${d === active ? 'active' : ''}" data-diff="${d}">${diffLabel(d)}</button>`
  ).join('')}</div>`;
}

// تحديث حالة الأزرار بعد التغيير
export function syncDiffBar(root, active) {
  root.querySelectorAll('.diff-bar .mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.diff === active));
}
