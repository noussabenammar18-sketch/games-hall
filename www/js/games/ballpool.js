// Ball Pool - بلياردو الكور: صوّب واضرب الكور في الثقوب (تدريب أو لاعبان)
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const W = 420;
const H = 660;
const RAIL = 22;
const L = RAIL;
const R = W - RAIL;
const TOP = RAIL;
const BOT = H - RAIL;
const R2 = 10.5; // نصف قطر الكرة
const POCKETS = [
  { x: L, y: TOP }, { x: W / 2, y: TOP }, { x: R, y: TOP },
  { x: L, y: BOT }, { x: W / 2, y: BOT }, { x: R, y: BOT },
];
const POCKET_R = 17;
const CAPTURE_R = 18;
const BALL_COLORS = [
  null,
  '#facc15', '#2563eb', '#dc2626', '#7c3aed', '#f97316', '#059669', '#991b1b',
  '#111827',
  '#fde047', '#3b82f6', '#ef4444', '#a855f7', '#fb923c', '#10b981', '#b91c1c',
];

export const ballpool = {
  id: 'ballpool',
  multiplayer: true,
  title: { ar: 'Ball Pool', en: 'Ball Pool', fr: 'Ball Pool' },
  icon: '🎱',
  desc: {
    ar: 'بلياردو الكور — صوّب واضرب الكور في الثقوب: تدريب أو لاعبَين',
    en: 'Billiards — aim and shoot balls into the pockets: practice or two players',
    fr: 'Billard — vise et rentre les billes dans les trous : entraînement ou deux joueurs',
  },
  c1: '#10b981',
  c2: '#064e3b',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'solo';

    root.innerHTML = `
      <div class="bp-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="solo">👤 ${T('bp.solo')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        <div class="hud" id="bpHud"></div>
        <div class="canvas-box bp-box">
          <canvas id="bpCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="bpOverlay">
            <div class="overlay-card">
              <h3 id="bpTitle"></h3>
              <p id="bpMsg"></p>
              <button class="btn" id="bpAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <div class="ttt-status" id="bpStatus"></div>
        <p class="hint" id="bpHint"></p>
      </div>`;

    const canvas = root.querySelector('#bpCanvas');
    const ctx = canvas.getContext('2d');
    const hud = root.querySelector('#bpHud');
    const statusEl = root.querySelector('#bpStatus');
    const hintEl = root.querySelector('#bpHint');
    const overlay = root.querySelector('#bpOverlay');
    const titleEl = root.querySelector('#bpTitle');
    const msgEl = root.querySelector('#bpMsg');

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    let balls = []; // الكور الملوّنة
    let cue = null; // الكرة البيضاء
    let scores = { p1: 0, p2: 0 };
    let turn = 'p1';
    let shots = 0;
    let over = false;
    let moving = false; // هل هناك تسديدة جارية
    let pulse = null; // {x, y, t}
    let aim = null;
    let raf = 0;
    let destroyed = false;

    const CUE_START = { x: W / 2, y: BOT - 120 };

    function statusText() {
      if (mode === 'solo') return T('bp.yourShot');
      return turn === 'p1' ? T('bp.yourShot') : T('bp.turn2');
    }

    function paintHud() {
      const chips = [
        `<div class="chip">${T('bp.balls')}: <b>${balls.length}</b></div>`,
        `<div class="chip">${T('bp.shots')}: <b>${shots}</b></div>`,
      ];
      if (mode === '2p') {
        chips.unshift(
          `<div class="chip ${turn === 'p1' && !over ? 'turn-on' : ''}">${T('c.player1')}: <b>${scores.p1}</b></div>`,
          `<div class="chip ${turn === 'p2' && !over ? 'turn-on' : ''}">${T('c.player2')}: <b>${scores.p2}</b></div>`
        );
      }
      hud.innerHTML = `${chips.join('')}<div class="spacer"></div><button class="btn small" id="bpNew">${T('c.newGame')}</button>`;
      hud.querySelector('#bpNew').addEventListener('click', () => {
        sfx.click();
        newGame();
      });
    }

    function rack() {
      balls = [];
      const gap = 0.6;
      const dx = R2 * 2 + gap;
      const dy = dx * 0.866;
      const apex = { x: W / 2, y: TOP + 130 };
      let num = 1;
      // ترتيب عشوائي مع إبقاء الكرة السوداء (8) في المنتصف
      const order = [1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      const nums = [];
      let oi = 0;
      for (let row = 0; row < 5; row++) {
        for (let j = 0; j <= row; j++) {
          if (row === 2 && j === 1) nums.push(8);
          else nums.push(order[oi++]);
        }
      }
      num = 0;
      for (let row = 0; row < 5; row++) {
        for (let j = 0; j <= row; j++) {
          const n = nums[num++];
          balls.push({
            x: apex.x + (j - row / 2) * dx,
            y: apex.y + row * dy,
            vx: 0,
            vy: 0,
            r: R2,
            num: n,
            color: BALL_COLORS[n],
            cue: false,
          });
        }
      }
      cue = { x: CUE_START.x, y: CUE_START.y, vx: 0, vy: 0, r: R2, num: 0, color: '#f8fafc', cue: true };
    }

    function newGame() {
      rack();
      scores = { p1: 0, p2: 0 };
      turn = 'p1';
      shots = 0;
      over = false;
      moving = false;
      aim = null;
      pulse = null;
      shotPocketed = 0;
      cueFouled = false;
      overlay.classList.add('hidden');
      root.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      hintEl.textContent = mode === 'solo' ? T('bp.hintSolo') : T('bp.hint2p');
      paintHud();
      statusEl.textContent = statusText();
    }

    function allStopped() {
      for (const b of balls) if (b.vx !== 0 || b.vy !== 0) return false;
      return cue.vx === 0 && cue.vy === 0;
    }

    function pocketBall(b, isCue) {
      if (isCue) {
        // خطأ: الكرة البيضاء في الثقب
        sfx.wrong();
        cue.x = CUE_START.x;
        cue.y = CUE_START.y;
        cue.vx = 0;
        cue.vy = 0;
        if (mode === '2p') {
          cueFouled = true;
        }
        return;
      }
      balls = balls.filter((o) => o !== b);
      shotPocketed++;
      sfx.pocket();
      pulse = { x: b.x, y: b.y, t: 1 };
    }

    let shotPocketed = 0;
    let cueFouled = false;

    function physicsStep() {
      const all = cue ? [cue, ...balls] : balls;
      const SUB = 4;

      // الاحتكاك
      for (const b of all) {
        b.vx *= 0.9795;
        b.vy *= 0.9795;
        if (Math.hypot(b.vx, b.vy) < 0.1) {
          b.vx = 0;
          b.vy = 0;
        }
      }

      for (let s = 0; s < SUB; s++) {
        for (const b of all) {
          if (b.vx === 0 && b.vy === 0) continue;
          b.x += b.vx / SUB;
          b.y += b.vy / SUB;

          // الثقوب
          let pocketed = false;
          for (const p of POCKETS) {
            if (Math.hypot(b.x - p.x, b.y - p.y) < CAPTURE_R) {
              pocketBall(b, b.cue);
              pocketed = true;
              break;
            }
          }
          if (pocketed) continue;

          // الحواف
          if (b.x - b.r < L) {
            b.x = L + b.r;
            if (b.vx < 0) {
              b.vx = -b.vx * 0.86;
              if (-b.vx > 1.2) sfx.bounce();
            }
          }
          if (b.x + b.r > R) {
            b.x = R - b.r;
            if (b.vx > 0) {
              b.vx = -b.vx * 0.86;
              if (-b.vx > 1.2) sfx.bounce();
            }
          }
          if (b.y - b.r < TOP) {
            b.y = TOP + b.r;
            if (b.vy < 0) {
              b.vy = -b.vy * 0.86;
              if (-b.vy > 1.2) sfx.bounce();
            }
          }
          if (b.y + b.r > BOT) {
            b.y = BOT - b.r;
            if (b.vy > 0) {
              b.vy = -b.vy * 0.86;
              if (-b.vy > 1.2) sfx.bounce();
            }
          }
        }

        // تصادم الكور مع بعضها
        const list = cue ? [cue, ...balls] : balls;
        for (let i = 0; i < list.length; i++) {
          for (let j = i + 1; j < list.length; j++) {
            const a = list[i];
            const b = list[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            let dist = Math.hypot(dx, dy);
            const min = a.r + b.r;
            if (dist >= min) continue;
            if (dist < 0.0001) {
              dist = 0.0001;
            }
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = min - dist;
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn > 0) continue;
            if (-vn > 0.6) sfx.clack();
            const jimp = (-(1 + 0.95) * vn) / 2;
            a.vx -= jimp * nx;
            a.vy -= jimp * ny;
            b.vx += jimp * nx;
            b.vy += jimp * ny;
          }
        }
      }

      // حد أقصى للسرعة
      for (const b of (cue ? [cue, ...balls] : balls)) {
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > 26) {
          b.vx = (b.vx / sp) * 26;
          b.vy = (b.vy / sp) * 26;
        }
      }
    }

    function switchTurn() {
      turn = turn === 'p1' ? 'p2' : 'p1';
      statusEl.textContent = statusText();
    }

    function endGame() {
      over = true;
      if (mode === '2p' && scores.p1 === scores.p2) sfx.draw();
      else sfx.win();
      let title;
      if (mode === 'solo') {
        title = T('bp.soloDone', { n: shots });
      } else if (scores.p1 > scores.p2) {
        title = T('bp.win1', { a: scores.p1, b: scores.p2 });
      } else if (scores.p2 > scores.p1) {
        title = T('bp.win2', { a: scores.p2, b: scores.p1 });
      } else {
        title = T('bp.draw', { a: scores.p1 });
      }
      titleEl.textContent = title;
      msgEl.textContent = '';
      overlay.classList.remove('hidden');
      paintHud();
    }

    function resolveShot() {
      moving = false;
      if (mode === 'solo') {
        if (balls.length === 0) endGame();
        else statusEl.textContent = shotPocketed > 0 ? T('bp.pocketed') : statusText();
        paintHud();
        return;
      }
      if (cueFouled) {
        statusEl.textContent = T('bp.foul');
        switchTurn();
      } else if (shotPocketed > 0) {
        scores[turn] += shotPocketed;
        statusEl.textContent = `${T('bp.pocketed')} +${shotPocketed}`;
      } else {
        switchTurn();
      }
      pulse = null;
      paintHud();
      if (balls.length === 0) endGame();
    }

    function shoot() {
      if (!aim || !cue) return;
      if (aim.power < 0.08) return;
      const speed = 4 + aim.power * 20;
      sfx.shot();
      cue.vx = aim.px * speed;
      cue.vy = aim.py * speed;
      shots++;
      shotPocketed = 0;
      cueFouled = false;
      moving = true;
      aim = null;
      paintHud();
      statusEl.textContent = '…';
    }

    function toCanvas(e) {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    }

    function updateAim(e) {
      if (!cue) return;
      const p = toCanvas(e);
      const dx = cue.x - p.x;
      const dy = cue.y - p.y;
      const len = Math.hypot(dx, dy);
      if (len < 5) {
        aim = { x: p.x, y: p.y, px: 0, py: -1, power: 0 };
        return;
      }
      aim = { x: p.x, y: p.y, px: dx / len, py: dy / len, power: clamp(len / 150, 0, 1) };
    }

    function onDown(e) {
      e.preventDefault();
      if (over || moving || !allStopped()) return;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      updateAim(e);
    }
    function onMove(e) {
      if (!aim) return;
      e.preventDefault();
      updateAim(e);
    }
    function onUp(e) {
      if (!aim) return;
      e.preventDefault();
      if (aim.power >= 0.08) shoot();
      else aim = null;
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', () => { aim = null; });

    root.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        newGame();
      });
    });
    root.querySelector('#bpAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    // ===== الرسم =====
    function drawBall(b) {
      ctx.save();
      // ظل
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(b.x + 2.5, b.y + 3.5, b.r * 0.95, b.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
      // جسم الكرة
      const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r);
      if (b.cue) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.6, '#f1f5f9');
        g.addColorStop(1, '#cbd5e1');
      } else if (b.num > 8) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, '#f8fafc');
        g.addColorStop(1, '#cbd5e1');
      } else {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.25, b.color);
        g.addColorStop(1, b.color);
      }
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      if (!b.cue && b.num > 8) {
        // شريط الكور المخططة
        ctx.save();
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r - 0.5, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - b.r, b.y - b.r * 0.52, b.r * 2, b.r * 1.04);
        ctx.restore();
      }
      if (!b.cue) {
        // الرقم
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.52, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = `700 ${Math.round(b.r * 0.82)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.num), b.x, b.y + 0.5);
      }
      // لمعة
      ctx.beginPath();
      ctx.ellipse(b.x - b.r * 0.35, b.y - b.r * 0.42, b.r * 0.26, b.r * 0.16, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();
      ctx.restore();
    }

    function draw() {
      // خلفية
      ctx.fillStyle = '#0b1020';
      ctx.fillRect(0, 0, W, H);

      // إطار الطاولة الخشبي
      const wood = ctx.createLinearGradient(0, 0, W, H);
      wood.addColorStop(0, '#5b3a1e');
      wood.addColorStop(1, '#2d1a0b');
      ctx.fillStyle = wood;
      ctx.beginPath();
      ctx.roundRect(4, 4, W - 8, H - 8, 18);
      ctx.fill();

      // لباد الطاولة
      const felt = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, H * 0.7);
      felt.addColorStop(0, '#12824a');
      felt.addColorStop(1, '#07512e');
      ctx.fillStyle = felt;
      ctx.fillRect(L, TOP, R - L, BOT - TOP);

      // حواف الوسادة
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 5;
      ctx.strokeRect(L, TOP, R - L, BOT - TOP);

      // الثقوب
      for (const p of POCKETS) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
        ctx.fillStyle = '#05070d';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // الخط وعلامة البداية
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(L + 10, BOT - 120);
      ctx.lineTo(R - 10, BOT - 120);
      ctx.stroke();

      // وميض الثقب
      if (pulse) {
        ctx.beginPath();
        ctx.arc(pulse.x, pulse.y, 10 + (1 - pulse.t) * 26, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(250,204,21,${pulse.t * 0.8})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      for (const b of balls) drawBall(b);
      if (cue) drawBall(cue);

      // التصويب
      if (aim && cue && aim.power > 0.02) {
        const len = 46 + aim.power * 120;
        ctx.save();
        // خط التصويب
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + aim.px * (len + 70), cue.y + aim.py * (len + 70));
        ctx.stroke();
        ctx.setLineDash([]);
        // عصا البلياردو
        const bx = cue.x - aim.px * (14 + aim.power * 34);
        const by = cue.y - aim.py * (14 + aim.power * 34);
        ctx.strokeStyle = '#d6b07a';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - aim.px * 130, by - aim.py * 130);
        ctx.stroke();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - aim.px * 8, by - aim.py * 8);
        ctx.stroke();
        ctx.restore();
      }
    }

    function loop() {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (!over || moving) {
        if (moving) {
          physicsStep();
          if (pulse) {
            pulse.t -= 0.05;
            if (pulse.t <= 0) pulse = null;
          }
          if (allStopped()) resolveShot();
        }
      }
      draw();
    }

    newGame();
    draw();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
    };
  },
};
