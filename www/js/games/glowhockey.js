// Glow Hockey - هوكي هوائي متوهج (لاعب ضد الكمبيوتر أو لاعبان على نفس الشاشة)
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

const W = 480;
const H = 760;
const PAD_R = 36;
const PUCK_R = 15;
const GOAL_HALF = 80;
const WIN_SCORE = 7;
const P1_COLOR = '#38bdf8';
const P2_COLOR = '#f472b6';

// إعدادات الكمبيوتر حسب مستوى الصعوبة
const AI = {
  easy: { speed: 420, follow: 6, predict: 0 },
  medium: { speed: 680, follow: 9, predict: 0.25 },
  hard: { speed: 880, follow: 12, predict: 0.35 },
  impossible: { speed: 1120, follow: 18, predict: 0.45 },
};

export const glowhockey = {
  id: 'glowhockey',
  multiplayer: true,
  title: { ar: 'Glow Hockey', en: 'Glow Hockey', fr: 'Glow Hockey' },
  icon: '🏒',
  desc: {
    ar: 'هوكي هوائي متوهج — ضد الكمبيوتر أو لاعبَين على نفس الجهاز',
    en: 'Neon air hockey — against the computer or two players on one device',
    fr: 'Air hockey néon — contre l’ordinateur ou deux joueurs sur un appareil',
  },
  c1: '#ec4899',
  c2: '#312e81',
  mount(root, opts = {}) {
    let mode = opts.multiplayer ? '2p' : 'cpu';
    let diff = getDifficulty();

    root.innerHTML = `
      <div class="gh-wrap">
        <div class="mode-bar">
          <button class="mode-btn" data-mode="cpu">🤖 ${T('c.vsCpu')}</button>
          <button class="mode-btn" data-mode="2p">👥 ${T('c.twoPlayers')}</button>
        </div>
        ${diffBar(diff)}
        <div class="hud">
          <div class="chip gh-chip p1">${T('gh.you')}: <b id="ghS1">0</b></div>
          <div class="chip gh-chip p2"><span id="ghP2Name">${T('gh.cpu')}</span>: <b id="ghS2">0</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="ghNew">${T('c.newGame')}</button>
        </div>
        <div class="canvas-box glow-box">
          <canvas id="ghCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="ghOverlay">
            <div class="overlay-card">
              <h3 id="ghTitle"></h3>
              <p id="ghMsg"></p>
              <button class="btn" id="ghAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint" id="ghHint"></p>
      </div>`;

    const canvas = root.querySelector('#ghCanvas');
    const ctx = canvas.getContext('2d');
    const s1El = root.querySelector('#ghS1');
    const s2El = root.querySelector('#ghS2');
    const p2NameEl = root.querySelector('#ghP2Name');
    const overlay = root.querySelector('#ghOverlay');
    const titleEl = root.querySelector('#ghTitle');
    const msgEl = root.querySelector('#ghMsg');
    const hintEl = root.querySelector('#ghHint');

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    let st;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let destroyed = false;
    let flash = 0;
    let flashColor = '#fff';
    const targets = { p1: { x: W / 2, y: H - 100, has: false }, p2: { x: W / 2, y: 100, has: false } };
    const pointers = new Map(); // pointerId -> 'p1' | 'p2'

    function resetPuck(dirY) {
      st.puck.x = W / 2;
      st.puck.y = H / 2;
      st.puck.vx = (Math.random() - 0.5) * 180;
      st.puck.vy = dirY;
    }

    function reset() {
      st = {
        p1: { x: W / 2, y: H - 100, vx: 0, vy: 0 },
        p2: { x: W / 2, y: 100, vx: 0, vy: 0 },
        puck: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
        s1: 0,
        s2: 0,
        over: false,
        freeze: 0,
        aiPause: 0,
      };
      targets.p1.x = W / 2;
      targets.p1.y = H - 100;
      targets.p2.x = W / 2;
      targets.p2.y = 100;
      targets.p1.has = false;
      targets.p2.has = false;
      s1El.textContent = 0;
      s2El.textContent = 0;
      flash = 0;
      overlay.classList.add('hidden');
      syncModeUI();
      resetPuck(-380);
    }

    function syncModeUI() {
      root.querySelectorAll('.mode-btn[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
      root.querySelector('.diff-bar').hidden = mode !== 'cpu';
      p2NameEl.textContent = mode === 'cpu' ? T('gh.cpu') : T('gh.p2');
      hintEl.textContent = mode === 'cpu' ? T('gh.hintCpu', { n: WIN_SCORE }) : T('gh.hint2p');
      targets.p2.has = false;
      if (mode === 'cpu') {
        targets.p2.x = W / 2;
        targets.p2.y = 100;
      }
    }

    function endGame() {
      st.over = true;
      if (mode === 'cpu' && st.s2 > st.s1) sfx.lose();
      else sfx.win();
      let title;
      if (mode === 'cpu') title = st.s1 > st.s2 ? T('gh.winYou') : T('gh.winCpu');
      else title = st.s1 > st.s2 ? T('gh.winP1Short') : T('gh.winP2');
      titleEl.textContent = title;
      msgEl.textContent = `${st.s1} - ${st.s2}`;
      overlay.classList.remove('hidden');
    }

    function movePaddle(pad, tx, ty, maxV, dt) {
      const dx = tx - pad.x;
      const dy = ty - pad.y;
      const dist = Math.hypot(dx, dy);
      const step = maxV * dt;
      if (dist > 0.01) {
        const k = Math.min(1, step / dist);
        pad.vx = (dx * k) / dt;
        pad.vy = (dy * k) / dt;
        pad.x += dx * k;
        pad.y += dy * k;
      } else {
        pad.vx = 0;
        pad.vy = 0;
      }
    }

    function collidePaddle(pad, dt) {
      const puck = st.puck;
      let dx = puck.x - pad.x;
      let dy = puck.y - pad.y;
      let dist = Math.hypot(dx, dy);
      const min = PUCK_R + PAD_R;
      if (dist >= min) return;
      if (dist < 0.001) {
        dx = 0;
        dy = puck.y < pad.y ? -1 : 1;
        dist = 1;
      }
      const nx = dx / dist;
      const ny = dy / dist;
      puck.x = pad.x + nx * min;
      puck.y = pad.y + ny * min;
      const rvx = puck.vx - pad.vx;
      const rvy = puck.vy - pad.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        puck.vx -= 1.9 * vn * nx;
        puck.vy -= 1.9 * vn * ny;
        sfx.hit();
      }
      puck.vx += pad.vx * 0.22;
      puck.vy += pad.vy * 0.22;
      let sp = Math.hypot(puck.vx, puck.vy);
      if (sp < 300) {
        const k = 300 / (sp || 1);
        puck.vx *= k;
        puck.vy *= k;
        sp = 300;
      }
      if (sp > 950) {
        const k = 950 / sp;
        puck.vx *= k;
        puck.vy *= k;
      }
    }

    function goal(byP1) {
      sfx.goal();
      if (byP1) {
        st.s1++;
        s1El.textContent = st.s1;
        flashColor = P1_COLOR;
        resetPuck(-380);
      } else {
        st.s2++;
        s2El.textContent = st.s2;
        flashColor = P2_COLOR;
        resetPuck(380);
      }
      flash = 1;
      st.freeze = 0.9;
      targets.p1.has = false;
      targets.p2.has = false;
      if (st.s1 >= WIN_SCORE || st.s2 >= WIN_SCORE) {
        endGame();
      }
    }

    function step(dt) {
      if (st.over) {
        // بعد نهاية اللعبة تبقى المضارب تتحرك بهدوء
        moveHumanPaddle('p1', dt);
        moveHumanPaddle('p2', dt);
        return;
      }

      if (flash > 0) flash = Math.max(0, flash - dt * 2.2);

      // ===== حركة المضارب =====
      moveHumanPaddle('p1', dt);
      if (mode === '2p') {
        moveHumanPaddle('p2', dt);
      } else {
        aiMove(dt);
      }
      st.p1.x = clamp(st.p1.x, PAD_R, W - PAD_R);
      st.p1.y = clamp(st.p1.y, H / 2 + PAD_R, H - PAD_R);
      st.p2.x = clamp(st.p2.x, PAD_R, W - PAD_R);
      st.p2.y = clamp(st.p2.y, PAD_R, H / 2 - PAD_R);

      if (st.freeze > 0) {
        st.freeze -= dt;
        return;
      }

      // ===== القرص =====
      const puck = st.puck;
      // الاحتكاك
      puck.vx *= 0.9992;
      puck.vy *= 0.9992;
      puck.x += puck.vx * dt;
      puck.y += puck.vy * dt;

      // الحواف الجانبية
      if (puck.x - PUCK_R < 6) {
        puck.x = 6 + PUCK_R;
        if (puck.vx < 0) {
          puck.vx = -puck.vx * 0.96;
          sfx.bounce();
        }
      }
      if (puck.x + PUCK_R > W - 6) {
        puck.x = W - 6 - PUCK_R;
        if (puck.vx > 0) {
          puck.vx = -puck.vx * 0.96;
          sfx.bounce();
        }
      }

      // الحواف العلوية والسفلية مع فتحة الهدف
      const inGoal = Math.abs(puck.x - W / 2) < GOAL_HALF;
      if (puck.y - PUCK_R < 6) {
        if (inGoal) {
          if (puck.y < -PUCK_R) {
            goal(false);
            return;
          }
        } else if (puck.vy < 0) {
          puck.y = 6 + PUCK_R;
          puck.vy = -puck.vy * 0.96;
          sfx.bounce();
        }
      }
      if (puck.y + PUCK_R > H - 6) {
        if (inGoal) {
          if (puck.y > H + PUCK_R) {
            goal(true);
            return;
          }
        } else if (puck.vy > 0) {
          puck.y = H - 6 - PUCK_R;
          puck.vy = -puck.vy * 0.96;
          sfx.bounce();
        }
      }

      // تصادم القرص مع المضارب
      collidePaddle(st.p1, dt);
      collidePaddle(st.p2, dt);
    }

    function moveHumanPaddle(who, dt) {
      const pad = st[who];
      const tg = targets[who];
      if (!tg.has) {
        pad.vx = 0;
        pad.vy = 0;
        return;
      }
      movePaddle(pad, tg.x, tg.y, 1500, dt);
    }

    let aiThink = { x: W / 2, y: 100 };
    function aiMove(dt) {
      const pad = st.p2;
      const puck = st.puck;
      const cfg = AI[diff] || AI.medium;
      let tx;
      let ty;
      if (st.freeze > 0 || st.over) {
        tx = W / 2;
        ty = 100;
      } else if (puck.y < H / 2 + 40 && puck.vy < 40) {
        // القرص في نصف الكمبيوتر: اقترب منه واضرب
        tx = puck.x + puck.vx * cfg.predict;
        ty = puck.y - 34;
      } else {
        // دفاع: قف أمام القرص
        tx = W / 2 + (puck.x - W / 2) * 0.55;
        ty = 96;
      }
      tx = clamp(tx, PAD_R, W - PAD_R);
      ty = clamp(ty, PAD_R, H / 2 - PAD_R);
      aiThink.x += (tx - aiThink.x) * Math.min(1, dt * cfg.follow);
      aiThink.y += (ty - aiThink.y) * Math.min(1, dt * cfg.follow);
      movePaddle(pad, aiThink.x, aiThink.y, cfg.speed, dt);
    }

    // ===== الرسم =====
    function draw() {
      // الخلفية
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#120a2a');
      bg.addColorStop(0.5, '#0a1024');
      bg.addColorStop(1, '#0b1a2c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // الملعب
      ctx.save();
      ctx.shadowColor = 'rgba(129,140,248,0.8)';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = 'rgba(129,140,248,0.9)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(8, 8, W - 16, H - 16, 26);
      ctx.stroke();
      ctx.restore();

      // خط المنتصف ودائرة الوسط
      ctx.save();
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(12, H / 2);
      ctx.lineTo(W - 12, H / 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // فتحتا الهدف
      ctx.save();
      ctx.shadowBlur = 22;
      ctx.shadowColor = P2_COLOR;
      ctx.strokeStyle = P2_COLOR;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(W / 2 - GOAL_HALF, 8);
      ctx.lineTo(W / 2 + GOAL_HALF, 8);
      ctx.stroke();
      ctx.shadowColor = P1_COLOR;
      ctx.strokeStyle = P1_COLOR;
      ctx.beginPath();
      ctx.moveTo(W / 2 - GOAL_HALF, H - 8);
      ctx.lineTo(W / 2 + GOAL_HALF, H - 8);
      ctx.stroke();
      ctx.restore();

      // وميض الهدف
      if (flash > 0) {
        ctx.save();
        ctx.globalAlpha = flash * 0.35;
        ctx.fillStyle = flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // نقاط كبيرة باهتة في الخلفية
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '900 140px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(56,189,248,0.10)';
      ctx.fillText(String(st.s1), W / 2, H - 80);
      ctx.fillStyle = 'rgba(244,114,182,0.10)';
      ctx.fillText(String(st.s2), W / 2, 190);
      ctx.restore();

      drawPad(st.p2, P2_COLOR);
      drawPad(st.p1, P1_COLOR);

      if (st.freeze <= 0 || st.over) {
        const puck = st.puck;
        ctx.save();
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 24;
        const g = ctx.createRadialGradient(puck.x - 4, puck.y - 5, 2, puck.x, puck.y, PUCK_R);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.5, '#e0f2fe');
        g.addColorStop(1, '#7dd3fc');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(puck.x, puck.y, PUCK_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawPad(pad, color) {
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 26;
      const g = ctx.createRadialGradient(pad.x - 10, pad.y - 12, 4, pad.x, pad.y, PAD_R);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.25, color);
      g.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, PAD_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, PAD_R - 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // ===== الإدخال =====
    function toCanvas(e) {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    }

    function ownerFor(e) {
      if (mode === 'cpu') return 'p1';
      const p = toCanvas(e);
      return p.y > H / 2 ? 'p1' : 'p2';
    }

    function applyTarget(e, who) {
      const p = toCanvas(e);
      if (who === 'p1') {
        targets.p1.x = clamp(p.x, PAD_R, W - PAD_R);
        targets.p1.y = clamp(p.y, H / 2 + PAD_R, H - PAD_R);
        targets.p1.has = true;
      } else {
        targets.p2.x = clamp(p.x, PAD_R, W - PAD_R);
        targets.p2.y = clamp(p.y, PAD_R, H / 2 - PAD_R);
        targets.p2.has = true;
      }
    }

    function onDown(e) {
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      const who = ownerFor(e);
      pointers.set(e.pointerId, who);
      applyTarget(e, who);
    }
    function onMove(e) {
      const who = pointers.get(e.pointerId);
      if (!who) return;
      e.preventDefault();
      applyTarget(e, who);
    }
    function onUp(e) {
      const who = pointers.get(e.pointerId);
      if (!who) return;
      pointers.delete(e.pointerId);
      targets[who].has = false;
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('lostpointercapture', onUp);

    root.querySelectorAll('.mode-btn[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mode === btn.dataset.mode) return;
        sfx.click();
        mode = btn.dataset.mode;
        reset();
      });
    });
    root.querySelectorAll('.diff-bar .mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (diff === btn.dataset.diff) return;
        sfx.click();
        diff = btn.dataset.diff;
        setDifficulty(diff);
        syncDiffBar(root, diff);
      });
    });
    root.querySelector('#ghNew').addEventListener('click', () => {
      sfx.click();
      reset();
    });
    root.querySelector('#ghAgain').addEventListener('click', () => {
      sfx.click();
      reset();
    });

    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      let dt = (ts - last) / 1000;
      last = ts;
      if (dt > 0.05) dt = 0.05;
      acc += dt;
      let guard = 0;
      const stepDt = 1 / 120;
      while (acc >= stepDt && guard < 8) {
        acc -= stepDt;
        guard++;
        step(stepDt);
      }
      draw();
    }

    reset();
    draw();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
    };
  },
};
