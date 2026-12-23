// Turbo Drive - قيادة سريعة: تجاوز السيارات، اجمع البنزين، لا تصطدم
import { T } from '../i18n.js';
import { sfx } from '../sfx.js';

const W = 480;
const H = 720;
const ROAD_X = 60;
const ROAD_W = W - ROAD_X * 2;
const LANES = 3;
const LANE_W = ROAD_W / LANES;
const PLAYER_W = 44;
const PLAYER_H = 80;
const KMH_FACTOR = 1.1; // 1 px/step يساوي تقريباً 1.1 كم/س
const MAX_KMH = 320;

export const drive = {
  id: 'drive',
  title: { ar: 'Turbo Drive', en: 'Turbo Drive', fr: 'Turbo Drive' },
  icon: '🏎️',
  desc: {
    ar: 'قيادة سريعة بلا نهاية — راوغ السيارات واجمع البنزين وسابق الزمن',
    en: 'Endless fast driving. Dodge cars, collect fuel and race the clock',
    fr: 'Conduite rapide sans fin. Évite les voitures, ramasse l’essence et cours contre le temps',
  },
  c1: '#f97316',
  c2: '#7c2d12',
  mount(root) {
    root.innerHTML = `
      <div class="dr-wrap">
        <div class="hud">
          <div class="chip">${T('dr.score')}: <b id="drScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="drBest">0</b></div>
          <div class="chip">${T('dr.speed')}: <b id="drKmh">0</b> km/h</div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="drPause">${T('c.pause')}</button>
        </div>
        <div class="canvas-box drive-box">
          <canvas id="drCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="drOverlay">
            <div class="overlay-card">
              <h3 id="drTitle"></h3>
              <p id="drMsg"></p>
              <button class="btn" id="drRestart">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <p class="hint">${T('dr.hint')}</p>
        <div class="dr-keys">
          <button data-key="left" aria-label="يسار">◀</button>
          <button data-key="right" aria-label="يمين">▶</button>
        </div>
      </div>`;

    const canvas = root.querySelector('#drCanvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = root.querySelector('#drScore');
    const bestEl = root.querySelector('#drBest');
    const kmhEl = root.querySelector('#drKmh');
    const overlay = root.querySelector('#drOverlay');
    const titleEl = root.querySelector('#drTitle');
    const msgEl = root.querySelector('#drMsg');
    const pauseBtn = root.querySelector('#drPause');

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let best = Number(localStorage.getItem('hub_drive_best') || 0);
    bestEl.textContent = best;

    const CAR_COLORS = ['#ef4444', '#3b82f6', '#8b5cf6', '#22c55e', '#eab308', '#ec4899', '#06b6d4', '#f97316'];
    const TRUCK_COLORS = ['#94a3b8', '#64748b', '#d97706'];

    let st;
    let raf = 0;
    let last = 0;
    let acc = 0;
    let destroyed = false;
    const keys = { left: false, right: false };

    function reset() {
      st = {
        player: { x: W / 2, y: H - 150, targetX: W / 2, vx: 0 },
        cars: [],
        fuels: [],
        fuel: 100,
        speed: 240, // px/s في البداية
        score: 0,
        best: best,
        dist: 0,
        spawnIn: 0.9,
        fuelIn: 4,
        roadOffset: 0,
        over: false,
        paused: false,
        time: 0,
        shake: 0,
        hitFlash: 0,
        smoke: [],
      };
      scoreEl.textContent = '0';
      kmhEl.textContent = '0';
      pauseBtn.textContent = T('c.pause');
      overlay.classList.add('hidden');
    }

    function laneX(l) {
      return ROAD_X + LANE_W * (l + 0.5);
    }

    function spawnCar() {
      // اختر مساراً لا فيه سيارة قريبة منه في الأعلى
      const free = [];
      for (let l = 0; l < LANES; l++) {
        const lx = laneX(l);
        const blocked = st.cars.some((c) => Math.abs(c.x - lx) < LANE_W * 0.8 && c.y < 240);
        if (!blocked) free.push(l);
      }
      if (!free.length) return;
      const lane = free[Math.floor(Math.random() * free.length)];
      const truck = Math.random() < 0.22;
      const w = truck ? 58 : 44;
      const h = truck ? 118 : 80;
      const speedFactor = 0.42 + Math.random() * 0.3; // أبطأ من اللاعب
      st.cars.push({
        x: laneX(lane),
        y: -h - 10,
        w,
        h,
        lane,
        color: truck ? TRUCK_COLORS[Math.floor(Math.random() * TRUCK_COLORS.length)] : CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)],
        truck,
        laneChange: Math.random() < 0.22 ? { t: 1.2 + Math.random() * 2, dir: Math.random() < 0.5 ? -1 : 1 } : null,
        passed: false,
      });
    }

    function spawnFuel() {
      const lane = Math.floor(Math.random() * LANES);
      if (st.cars.some((c) => c.lane === lane && c.y < 200)) return;
      st.fuels.push({
        x: laneX(lane),
        y: -40,
        w: 30,
        h: 40,
        bob: Math.random() * 6,
      });
    }

    function crash() {
      if (st.over) return;
      st.over = true;
      sfx.crash();
      sfx.boom();
      st.shake = 0.6;
      st.hitFlash = 1;
      if (st.score > best) {
        best = st.score;
        localStorage.setItem('hub_drive_best', String(best));
        bestEl.textContent = best;
      }
      titleEl.textContent = T('dr.over');
      const record = st.score >= best && st.score > 0 ? T('dr.record') : '';
      msgEl.textContent = T('dr.msg', { score: st.score, record });
      overlay.classList.remove('hidden');
    }

    function endFuel() {
      if (st.over) return;
      st.over = true;
      sfx.lose();
      if (st.score > best) {
        best = st.score;
        localStorage.setItem('hub_drive_best', String(best));
        bestEl.textContent = best;
      }
      titleEl.textContent = T('dr.noFuel');
      const record = st.score >= best && st.score > 0 ? T('dr.record') : '';
      msgEl.textContent = T('dr.msg', { score: st.score, record });
      overlay.classList.remove('hidden');
    }

    function togglePause() {
      if (st.over) return;
      sfx.click();
      st.paused = !st.paused;
      pauseBtn.textContent = st.paused ? T('c.resume') : T('c.pause');
      overlay.classList.toggle('hidden', !st.paused);
      if (st.paused) {
        titleEl.textContent = T('dr.pausedTitle');
        msgEl.textContent = T('c.pauseHint');
      }
    }

    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') { keys.left = true; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { keys.right = true; e.preventDefault(); }
      if (k === 'p' || k === ' ') { e.preventDefault(); togglePause(); }
    }
    function onKeyUp(e) {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
    }

    function step(dt) {
      if (st.over || st.paused) return;
      st.time += dt;

      // السرعة تزيد تدريجياً مع الزمن
      st.speed = Math.min(680, 240 + st.time * 9);
      const scroll = st.speed * dt;
      st.dist += scroll;
      st.roadOffset = (st.roadOffset + scroll) % 80;

      // النقاط
      const before = Math.floor(st.score);
      st.score += scroll * 0.045;
      if (Math.floor(st.score) !== before) scoreEl.textContent = Math.floor(st.score);
      kmhEl.textContent = Math.round(st.speed * KMH_FACTOR);

      // الوقود يتناقص أسرع كلما زادت السرعة
      st.fuel = Math.max(0, st.fuel - (6.5 + st.speed * 0.006) * dt);
      if (st.fuel <= 0) {
        endFuel();
        return;
      }

      // ===== حركة اللاعب =====
      const p = st.player;
      const minX = ROAD_X + PLAYER_W / 2 + 4;
      const maxX = ROAD_X + ROAD_W - PLAYER_W / 2 - 4;
      if (keys.left) p.targetX -= 330 * dt;
      if (keys.right) p.targetX += 330 * dt;
      p.targetX = clamp(p.targetX, minX, maxX);
      const prevX = p.x;
      p.x += (p.targetX - p.x) * Math.min(1, dt * 14);
      p.vx = (p.x - prevX) / Math.max(dt, 0.001);

      // دخان العادم
      if (Math.random() < 0.5) {
        st.smoke.push({ x: p.x + (Math.random() - 0.5) * 18, y: p.y + PLAYER_H / 2, life: 0.4, r: 4 + Math.random() * 4 });
      }
      for (const s of st.smoke) {
        s.y += (st.speed * 0.55) * dt;
        s.life -= dt;
        s.r += dt * 14;
      }
      st.smoke = st.smoke.filter((s) => s.life > 0 && s.y < H + 20);

      // ===== توليد السيارات =====
      st.spawnIn -= dt;
      if (st.spawnIn <= 0) {
        spawnCar();
        st.spawnIn = Math.max(0.38, 0.95 - st.time * 0.012) * (0.7 + Math.random() * 0.6);
      }
      st.fuelIn -= dt;
      if (st.fuelIn <= 0) {
        spawnFuel();
        st.fuelIn = 5 + Math.random() * 3.5;
      }

      // ===== حركة السيارات =====
      for (const c of st.cars) {
        c.y += (st.speed - st.speed * (c.truck ? 0.4 : 0.55)) * dt;
        if (c.laneChange) {
          c.laneChange.t -= dt;
          if (c.laneChange.t <= 0) {
            const nl = c.lane + c.laneChange.dir;
            if (nl >= 0 && nl < LANES && !st.cars.some((o) => o !== c && o.lane === nl && Math.abs(o.y - c.y) < 170)) {
              c.lane = nl;
              c.laneChange.dir = -c.laneChange.dir;
            }
            c.laneChange.t = 1.4 + Math.random() * 2.2;
          }
        }
        // انزلاق نحو المسار
        c.x += (laneX(c.lane) - c.x) * Math.min(1, dt * 4);
        if (!c.passed && c.y > p.y + PLAYER_H / 2) {
          c.passed = true;
          st.score += c.truck ? 12 : 20;
          scoreEl.textContent = Math.floor(st.score);
          sfx.overtake();
        }
      }
      st.cars = st.cars.filter((c) => c.y < H + c.h + 40);

      // ===== الوقود =====
      for (const f of st.fuels) {
        f.y += (st.speed - 40) * dt;
        f.bob += dt * 5;
      }
      st.fuels = st.fuels.filter((f) => {
        if (f.y > H + 60) return false;
        const dx = Math.abs(f.x - p.x);
        const dy = Math.abs(f.y - p.y);
        if (dx < PLAYER_W / 2 + f.w / 2 - 6 && dy < PLAYER_H / 2 + f.h / 2 - 8) {
          st.fuel = Math.min(100, st.fuel + 32);
          sfx.place();
          return false;
        }
        return true;
      });

      // ===== التصادم =====
      for (const c of st.cars) {
        const dx = Math.abs(c.x - p.x);
        const dy = Math.abs(c.y - p.y);
        if (dx < (c.w + PLAYER_W) / 2 - 8 && dy < (c.h + PLAYER_H) / 2 - 10) {
          crash();
          return;
        }
      }

      if (st.shake > 0) st.shake -= dt;
      if (st.hitFlash > 0) st.hitFlash = Math.max(0, st.hitFlash - dt * 2.8);
    }

    // ===== الرسم =====
    function drawRoad() {
      // أرضية عشبية
      const grass = ctx.createLinearGradient(0, 0, 0, H);
      grass.addColorStop(0, '#14532d');
      grass.addColorStop(1, '#052e16');
      ctx.fillStyle = grass;
      ctx.fillRect(0, 0, W, H);

      // الطريق
      const road = ctx.createLinearGradient(ROAD_X, 0, ROAD_X + ROAD_W, 0);
      road.addColorStop(0, '#1f2937');
      road.addColorStop(0.5, '#374151');
      road.addColorStop(1, '#1f2937');
      ctx.fillStyle = road;
      ctx.fillRect(ROAD_X, 0, ROAD_W, H);

      // خطوط الطريق
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(ROAD_X - 6, 0, 6, H);
      ctx.fillRect(ROAD_X + ROAD_W, 0, 6, H);

      // خطوط المسارات المتقطعة (متحركة)
      ctx.save();
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      for (let l = 1; l < LANES; l++) {
        const x = ROAD_X + LANE_W * l - 3;
        for (let y = -80 + st.roadOffset; y < H; y += 80) {
          ctx.fillRect(x, y, 6, 42);
        }
      }
      ctx.restore();

      // حواجز جانبية
      for (let y = -60 + st.roadOffset; y < H + 60; y += 80) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ROAD_X - 22, y, 10, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ROAD_X - 22, y + 26, 10, 26);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(ROAD_X + ROAD_W + 12, y, 10, 26);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(ROAD_X + ROAD_W + 12, y + 26, 10, 26);
      }
    }

    function drawCar(x, y, w, h, color, isPlayer, truck) {
      ctx.save();
      ctx.translate(x, y);
      // ظل
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 12);
      ctx.fill();
      // جسم السيارة
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, shade(color, -30));
      g.addColorStop(0.5, color);
      g.addColorStop(1, shade(color, -30));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, truck ? 8 : 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (truck) {
        // صندوق الشاحنة
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(-w / 2 + 5, -h / 2 + 10, w - 10, h * 0.55);
        // كابينة
        ctx.fillStyle = shade(color, 25);
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 4, h / 2 - 32, w - 8, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-w / 2 + 8, h / 2 - 28, w - 16, 10);
      } else {
        // الزجاج الأمامي والخلفي
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 6, -h / 2 + 12, w - 12, h * 0.22, 6);
        ctx.fill();
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 6, h / 2 - 12 - h * 0.2, w - 12, h * 0.2, 6);
        ctx.fill();
        // لمعة الزجاج
        ctx.fillStyle = 'rgba(125,211,252,0.35)';
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 9, -h / 2 + 14, w - 18, 8, 4);
        ctx.fill();
      }

      // الأضواء
      if (isPlayer) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-w / 2 + 8, -h / 2 + 4, 4, 0, Math.PI * 2);
        ctx.arc(w / 2 - 8, -h / 2 + 4, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-w / 2 + 8, h / 2 - 4, 4, 0, Math.PI * 2);
        ctx.arc(w / 2 - 8, h / 2 - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // أضواء خلفية للسيارات الأخرى (نراها من الخلف)
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-w / 2 + 8, h / 2 - 4, 4, 0, Math.PI * 2);
        ctx.arc(w / 2 - 8, h / 2 - 4, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      // العجلات
      ctx.fillStyle = '#0b1220';
      ctx.beginPath();
      ctx.roundRect(-w / 2 - 4, -h / 2 + 12, 6, 18, 3);
      ctx.roundRect(w / 2 - 2, -h / 2 + 12, 6, 18, 3);
      ctx.roundRect(-w / 2 - 4, h / 2 - 32, 6, 18, 3);
      ctx.roundRect(w / 2 - 2, h / 2 - 32, 6, 18, 3);
      ctx.fill();
      ctx.restore();
    }

    function shade(hex, amt) {
      const n = parseInt(hex.slice(1), 16);
      let r = (n >> 16) + amt;
      let g = ((n >> 8) & 0xff) + amt;
      let b = (n & 0xff) + amt;
      r = clamp(r, 0, 255);
      g = clamp(g, 0, 255);
      b = clamp(b, 0, 255);
      return `rgb(${r},${g},${b})`;
    }

    function draw() {
      ctx.save();
      if (st.shake > 0) {
        const m = st.shake * 10;
        ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
      }
      drawRoad();

      // الوقود
      for (const f of st.fuels) {
        ctx.save();
        ctx.translate(f.x, f.y + Math.sin(f.bob) * 3);
        // توهج
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.roundRect(-f.w / 2, -f.h / 2, f.w, f.h, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#dcfce7';
        ctx.font = '700 18px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⛽', 0, 1);
        ctx.restore();
      }

      // السيارات
      for (const c of st.cars) drawCar(c.x, c.y, c.w, c.h, c.color, false, c.truck);

      // الدخان
      for (const s of st.smoke) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(148,163,184,${s.life * 0.9})`;
        ctx.fill();
      }

      // اللاعب
      const p = st.player;
      const tilt = clamp(p.vx / 600, -0.22, 0.22);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(tilt);
      ctx.translate(-p.x, -p.y);
      drawCar(p.x, p.y, PLAYER_W, PLAYER_H, '#facc15', true, false);
      ctx.restore();

      ctx.restore();

      // وميض الاصطدام
      if (st.hitFlash > 0) {
        ctx.fillStyle = `rgba(255,120,80,${st.hitFlash * 0.55})`;
        ctx.fillRect(0, 0, W, H);
      }

      // شريط الوقود
      const bw = 220;
      const bh = 16;
      const bx = W / 2 - bw / 2;
      const by = H - 34;
      ctx.fillStyle = 'rgba(2,6,23,0.75)';
      ctx.beginPath();
      ctx.roundRect(bx - 4, by - 4, bw + 8, bh + 8, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      const frac = st.fuel / 100;
      const col = frac > 0.5 ? '#22c55e' : frac > 0.25 ? '#eab308' : '#ef4444';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(8, bw * frac), bh, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`⛽ ${Math.round(st.fuel)}%`, W / 2, by + bh / 2 + 0.5);
    }

    function loop(ts) {
      if (destroyed) return;
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      let dt = (ts - last) / 1000;
      last = ts;
      if (dt > 0.05) dt = 0.05;
      acc += dt;
      const stepDt = 1 / 60;
      let guard = 0;
      while (acc >= stepDt && guard < 4) {
        acc -= stepDt;
        guard++;
        step(stepDt);
      }
      draw();
    }

    // الإدخال
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    const onPointer = (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W;
      if (st.over || st.paused) return;
      st.player.targetX = clamp(x, ROAD_X + PLAYER_W / 2 + 4, ROAD_X + ROAD_W - PLAYER_W / 2 - 4);
    };
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.setPointerCapture?.(e.pointerId); onPointer(e); });
    canvas.addEventListener('pointermove', (e) => { if (e.buttons) onPointer(e); });

    const holdKey = (dir, on) => {
      keys[dir] = on;
    };
    root.querySelectorAll('.dr-keys button').forEach((b) => {
      const k = b.dataset.key;
      const on = (e) => { e.preventDefault(); holdKey(k, true); };
      const off = (e) => { e.preventDefault(); holdKey(k, false); };
      b.addEventListener('pointerdown', on);
      b.addEventListener('pointerup', off);
      b.addEventListener('pointerleave', off);
      b.addEventListener('pointercancel', off);
    });

    root.querySelector('#drPause').addEventListener('click', togglePause);
    root.querySelector('#drRestart').addEventListener('click', () => {
      sfx.click();
      reset();
    });

    reset();
    draw();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
    };
  },
};
