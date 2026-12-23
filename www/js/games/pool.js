// حوض الكور - محاكاة فيزيائية بسيطة
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';
const COLORS = [
  '#ef4444', '#f59e0b', '#facc15', '#22c55e', '#06b6d4', '#3b82f6',
  '#8b5cf6', '#ec4899', '#f97316', '#14b8a6', '#e11d48', '#84cc16',
];

export const pool = {
  id: 'pool',
  title: { ar: 'حوض الكور', en: 'Ball Pit', fr: 'Bac à balles' },
  icon: '🔴',
  desc: {
    ar: 'كور ملوّنة تتقافز وتتصادم — اسحب وارمِ وأضف كوراً',
    en: 'Colorful balls bounce and collide. Drag, throw and add balls',
    fr: 'Des balles colorées rebondissent. Glisse, lance et ajoute des balles',
  },
  c1: '#2563eb',
  c2: '#1e3a8a',
  mount(root) {
    root.innerHTML = `
      <div class="pool-wrap">
        <div class="hud">
          <div class="chip">${T('pl.count')}: <b id="plCount">0</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="plAdd">${T('pl.add')}</button>
          <button class="btn small" id="plReset">${T('pl.refill')}</button>
        </div>
        <div class="canvas-box pool-box">
          <canvas id="plCanvas"></canvas>
        </div>
        <p class="hint">${T('pl.hint')}</p>
      </div>`;

    const box = root.querySelector('.pool-box');
    const canvas = root.querySelector('#plCanvas');
    const ctx = canvas.getContext('2d');
    const countEl = root.querySelector('#plCount');

    let W = 0, H = 0, dpr = 1;
    let balls = [];
    let raf = 0, last = 0, acc = 0;
    let drag = null;
    let ro = null;
    let destroyed = false;

    const rand = (a, b) => a + Math.random() * (b - a);
    const G = 0.42;

    function resize() {
      const rect = box.getBoundingClientRect();
      W = Math.max(200, rect.width);
      H = Math.max(200, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function addBall(x, y, r, vx, vy) {
      const ball = {
        x: Math.min(Math.max(x, r), W - r),
        y: Math.min(Math.max(y, r), H - r),
        r,
        vx: vx ?? rand(-3, 3),
        vy: vy ?? rand(-3, 1),
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rot: rand(0, Math.PI * 2),
        spin: rand(-0.06, 0.06),
      };
      balls.push(ball);
      return ball;
    }

    function fill() {
      balls = [];
      if (!W) resize();
      const n = 42;
      for (let i = 0; i < n; i++) {
        const r = rand(12, 27);
        addBall(rand(r, W - r), rand(r, H * 0.75), r);
      }
      updateCount();
    }

    function updateCount() {
      countEl.textContent = balls.length;
    }

    function collide(a, b) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (dist === 0 || dist >= min) return;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = min - dist;
      const ma = a.r * a.r;
      const mb = b.r * b.r;
      const total = ma + mb;
      // فصل الكرتين
      a.x -= nx * overlap * (mb / total);
      a.y -= ny * overlap * (mb / total);
      b.x += nx * overlap * (ma / total);
      b.y += ny * overlap * (ma / total);
      // السرعة النسبية على المحور العمودي
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn > 0) return;
      if (-vn > 0.45) sfx.hit();
      const e = 0.92;
      const j = (-(1 + e) * vn) / (1 / ma + 1 / mb);
      const ix = j * nx;
      const iy = j * ny;
      a.vx -= ix / ma;
      a.vy -= iy / ma;
      b.vx += ix / mb;
      b.vy += iy / mb;
      // دوران بسيط عند الاصطدام
      a.spin += (-ny * rvx + nx * rvy) * 0.0004;
      b.spin -= (-ny * rvx + nx * rvy) * 0.0004;
    }

    function step() {
      const sub = 2;
      for (let s = 0; s < sub; s++) {
        for (const b of balls) {
          if (drag === b) continue;
          b.vy += G / sub;
          // مقاومة الهواء
          b.vx *= 0.999;
          b.x += b.vx / sub;
          b.y += b.vy / sub;
          b.rot += b.spin;
          // الحواف
          if (b.x - b.r < 0) { b.x = b.r; if (b.vx < 0) { b.vx = -b.vx * 0.8; if (b.vx > 1.2) sfx.bounce(); } }
          if (b.x + b.r > W) { b.x = W - b.r; if (b.vx > 0) { b.vx = -b.vx * 0.8; if (b.vx < -1.2) sfx.bounce(); } }
          if (b.y + b.r > H) {
            b.y = H - b.r;
            if (b.vy > 0) {
              b.vy = -b.vy * 0.7;
              if (b.vy > 0.9) sfx.bounce();
              if (Math.abs(b.vy) < 0.7) b.vy = 0;
            }
            b.vx *= 0.985;
            b.spin *= 0.96;
          }
          if (b.y - b.r < 0) { b.y = b.r; if (b.vy < 0) { b.vy = -b.vy * 0.8; if (b.vy > 1.2) sfx.bounce(); } }
        }
        // تصادم الكور مع بعضها
        for (let i = 0; i < balls.length; i++) {
          for (let j = i + 1; j < balls.length; j++) {
            collide(balls[i], balls[j]);
          }
        }
      }
    }

    function draw() {
      // الخلفية
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0d1b2e');
      grad.addColorStop(1, '#0a1220');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
      // أرضية
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(0, H - 10, W, 10);

      for (const b of balls) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        // ظل
        ctx.shadowColor = 'rgba(0,0,0,0.45)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        // جسم الكرة
        const g = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, b.r * 0.1, 0, 0, b.r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.22, b.color);
        g.addColorStop(1, shade(b.color, -35));
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        // شريط أبيض مثل كرة البلياردو
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-b.r, -b.r * 0.28, b.r * 2, b.r * 0.22);
        ctx.restore();
        // لمعة
        ctx.beginPath();
        ctx.ellipse(-b.r * 0.35, -b.r * 0.45, b.r * 0.22, b.r * 0.14, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fill();
        ctx.restore();
      }
    }

    function shade(hex, amt) {
      const n = parseInt(hex.slice(1), 16);
      let r = (n >> 16) + amt;
      let g = ((n >> 8) & 0xff) + amt;
      let b = (n & 0xff) + amt;
      r = Math.max(0, Math.min(255, r));
      g = Math.max(0, Math.min(255, g));
      b = Math.max(0, Math.min(255, b));
      return `rgb(${r},${g},${b})`;
    }

    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      let dt = ts - last;
      last = ts;
      if (dt > 100) dt = 100;
      acc += dt;
      // خطوة ثابتة 60 إطار/ثانية
      let guard = 0;
      while (acc >= 16.666 && guard < 4) {
        acc -= 16.666;
        guard++;
        step();
      }
      draw();
    }

    // ===== إدخال المؤشر =====
    function pos(e) {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    let movePrev = 0;
    let movePrevPos = null;

    function onDown(e) {
      e.preventDefault();
      canvas.setPointerCapture?.(e.pointerId);
      const p = pos(e);
      // ابحث عن كرة تحت المؤشر (من الأعلى طبقة)
      let hit = null;
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (Math.hypot(b.x - p.x, b.y - p.y) <= b.r + 4) { hit = b; break; }
      }
      if (hit) {
        drag = hit;
        hit.vx = 0;
        hit.vy = 0;
        movePrev = performance.now();
        movePrevPos = p;
        sfx.click();
      } else {
        const r = rand(14, 26);
        addBall(p.x, p.y, r, rand(-1, 1), -1);
        sfx.pop();
        updateCount();
      }
    }

    function onMove(e) {
      if (!drag) return;
      const p = pos(e);
      const now = performance.now();
      const dt = Math.max(1, now - movePrev);
      const nx = Math.max(drag.r, Math.min(W - drag.r, p.x));
      const ny = Math.max(drag.r, Math.min(H - drag.r, p.y));
      if (movePrevPos) {
        // سرعة متوسطة ثم تُستخدم عند الإفلات
        drag.vx = ((nx - movePrevPos.x) / dt) * 16.666;
        drag.vy = ((ny - movePrevPos.y) / dt) * 16.666;
      }
      drag.x = nx;
      drag.y = ny;
      drag.rot += (nx - (movePrevPos?.x ?? nx)) * 0.02;
      movePrev = now;
      movePrevPos = { x: nx, y: ny };
    }

    function onUp() {
      if (!drag) return;
      const b = drag;
      drag = null;
      const max = 38;
      b.vx = Math.max(-max, Math.min(max, b.vx * 1.05));
      b.vy = Math.max(-max, Math.min(max, b.vy * 1.05));
      b.spin = b.vx * 0.004;
      if (Math.hypot(b.vx, b.vy) > 6) sfx.launch();
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    const onAdd = () => {
      for (let i = 0; i < 10; i++) {
        const r = rand(12, 26);
        addBall(rand(r, W - r), rand(r, H * 0.4), r);
      }
      sfx.pop();
      updateCount();
    };
    const onReset = () => {
      sfx.click();
      fill();
    };
    root.querySelector('#plAdd').addEventListener('click', onAdd);
    root.querySelector('#plReset').addEventListener('click', onReset);

    resize();
    fill();
    ro = new ResizeObserver(() => {
      const oldW = W, oldH = H;
      resize();
      // أعِ ضبط الكور داخل الحدود الجديدة
      if (oldW && oldH && (oldW !== W || oldH !== H)) {
        for (const b of balls) {
          b.x = Math.min(Math.max(b.x * (W / oldW), b.r), W - b.r);
          b.y = Math.min(Math.max(b.y * (H / oldH), b.r), H - b.r);
        }
      }
    });
    ro.observe(box);
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  },
};
