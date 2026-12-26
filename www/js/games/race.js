// سباق السيارات — تسابق ضد ثلاثة سيارات على طريق فيه مخاريط
import { T, getLang } from '../i18n.js';
import { sfx } from '../sfx.js';
import { getDifficulty, setDifficulty, diffBar, syncDiffBar } from '../difficulty.js';

const W = 480;
const H = 640;
const ROAD_X = 46;
const ROAD_W = 388;
const LANES = 4;
const LANE_W = ROAD_W / LANES;
const RACE_DIST = 600;
const PPM = 6;
const CAR_W = 44;
const CAR_H = 76;
const PLAYER_SPEED = 33;
const SLOW_SPEED = 14;
const RECOVER = 10;
const PLAYER_Y = Math.round(H * 0.8);

const laneX = (i) => ROAD_X + LANE_W * (i + 0.5);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// نصوص اللعبة: [العربية، الإنجليزية، الفرنسية]
const TXT = {
  pos: ['المركز', 'Place', 'Position'],
  left: ['المتبقي', 'Left', 'Restant'],
  m: ['م', 'm', 'm'],
  time: ['الوقت', 'Time', 'Temps'],
  you: ['أنت', 'You', 'Toi'],
  cpuA: ['السيارة الزرقاء', 'Blue car', 'Voiture bleue'],
  cpuB: ['السيارة الخضراء', 'Green car', 'Voiture verte'],
  cpuC: ['السيارة البنفسجية', 'Purple car', 'Voiture violette'],
  win: ['🏆 فزت بالمركز الأول!', '🏆 You finished first!', '🏆 Tu finis premier !'],
  lose: ['🏁 المركز {p} — فاز {name}', '🏁 Place {p} — {name} wins', '🏁 {p}e place — {name} gagne'],
  hint: ['استخدم ← → أو A/D أو اسحب على الطريق • تجنّب المخاريط البرتقالية', 'Use ← → or A/D, or drag on the road • Avoid the orange cones', 'Utilise ← → ou A/D, ou glisse sur la route • Évite les cônes orange'],
  camFollow: ['قريبة من السيارة', 'Close to the car', 'Près de la voiture'],
  camTop: ['من الأعلى', 'From above', 'Vue du dessus'],
  camFar: ['بعيدة', 'Wide', 'Vue large'],
};
const LOCS = ['ar', 'en', 'fr'];
function rc(key, vars) {
  const row = TXT[key];
  let s = row ? row[LOCS.indexOf(getLang())] || row[1] : key;
  if (vars) for (const k of Object.keys(vars)) s = s.replaceAll('{' + k + '}', String(vars[k]));
  return s;
}

// تنسيقات اللعبة (تُحقن مرة واحدة)
if (typeof document !== 'undefined' && !document.getElementById('raceStyles')) {
  const st = document.createElement('style');
  st.id = 'raceStyles';
  st.textContent =
    '.race-wrap{display:flex;flex-direction:column;align-items:center;gap:12px;width:100%}' +
    '.race-wrap .hud,.race-wrap .hint{width:100%;max-width:420px}' +
    '.race-box{max-width:360px;aspect-ratio:480/640;margin:0 auto}' +
    '.race-pad{display:flex;justify-content:center;gap:14px;direction:ltr}' +
    '.race-pad .race-steer{min-width:108px;height:58px;font-size:24px;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '.race-pad .race-steer:active{background:rgba(52,211,153,0.3);border-color:#34d399}';
  document.head.appendChild(st);
}

// أسعار الكمبيوتر حسب الصعوبة: سرعة من/إلى ومسافة الانتباه للمخاريط
const AI = {
  easy: { lo: 25, hi: 27.5, look: 14 },
  medium: { lo: 28.5, hi: 30.5, look: 24 },
  hard: { lo: 31.5, hi: 33.5, look: 34 },
  impossible: { lo: 34, hi: 36, look: 46 },
};

const CPU_KEYS = [
  { nameKey: 'cpuA', color: '#38bdf8' },
  { nameKey: 'cpuB', color: '#4ade80' },
  { nameKey: 'cpuC', color: '#c084fc' },
];

// أوضاع الكاميرا: تقريب المتابعة، المنظر العلوي الأصلي، والمنظر البعيد
const CAMERAS = [
  { id: 'follow', key: 'camFollow', zoom: 1.45, pan: true },
  { id: 'top', key: 'camTop', zoom: 1, pan: false },
  { id: 'far', key: 'camFar', zoom: 0.8, pan: false },
];

export const race = {
  id: 'race',
  multiplayer: false,
  title: { ar: 'سباق السيارات', en: 'Car Race', fr: 'Course de voitures' },
  icon: '🏎️',
  desc: {
    ar: 'تسابق ضد ثلاثة سيارات — انطلق وتجنّب المخاريط',
    en: 'Race against three cars — speed ahead and dodge the cones',
    fr: 'Cours contre trois voitures — fonce et évite les cônes',
  },
  c1: '#f59e0b',
  c2: '#7c2d12',
  mount(root) {
    let diff = getDifficulty();
    root.innerHTML = `
      <div class="race-wrap">
        ${diffBar(diff)}
        <div class="hud">
          <div class="chip">${rc('pos')}: <b id="racePos">1/4</b></div>
          <div class="chip">${rc('left')}: <b id="raceLeft">${RACE_DIST}</b> ${rc('m')}</div>
          <div class="chip">${rc('time')}: <b id="raceTime">0.0</b> ${T('mem.sec')}</div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="raceCam">📷 ${rc('camFollow')}</button>
          <button class="btn small ghost" id="raceNew">${T('c.restart')}</button>
        </div>
        <div class="canvas-box race-box">
          <canvas id="raceCanvas" width="${W}" height="${H}"></canvas>
          <div class="overlay hidden" id="raceOverlay">
            <div class="overlay-card">
              <h3 id="raceTitle"></h3>
              <p id="raceSub"></p>
              <button class="btn" id="raceAgain">${T('c.playAgain')}</button>
            </div>
          </div>
        </div>
        <div class="race-pad">
          <button class="btn ghost race-steer" data-steer="-1" aria-label="${T('dr.left')}">◀</button>
          <button class="btn ghost race-steer" data-steer="1" aria-label="${T('dr.right')}">▶</button>
        </div>
        <p class="hint">${rc('hint')}</p>
      </div>`;

    const canvas = root.querySelector('#raceCanvas');
    const ctx = canvas.getContext('2d');
    const posEl = root.querySelector('#racePos');
    const leftEl = root.querySelector('#raceLeft');
    const timeEl = root.querySelector('#raceTime');
    const overlay = root.querySelector('#raceOverlay');
    const titleEl = root.querySelector('#raceTitle');
    const subEl = root.querySelector('#raceSub');
    const camBtn = root.querySelector('#raceCam');

    let camIdx = 0;
    let camX = W / 2;
    let shake = 0;
    let player = null;
    let cpus = [];
    let cones = [];
    let running = false;
    let over = false;
    let time = 0;
    let raf = 0;
    let lastTs = 0;
    let destroyed = false;

    let pointerId = null;
    let pointerX = null;
    let keyL = false;
    let keyR = false;
    let padL = false;
    let padR = false;

    function carName(car) {
      return car.isPlayer ? rc('you') : rc(car.nameKey);
    }

    function buildTrack() {
      const res = [];
      let d = 90;
      while (d < RACE_DIST - 50) {
        const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        const n = Math.random() < 0.45 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          res.push({ dist: d, lane: order[k], x: laneX(order[k]), hit: {} });
        }
        d += 40 + Math.random() * 34;
      }
      return res;
    }

    function newGame() {
      const cfg = AI[diff] || AI.medium;
      player = {
        isPlayer: true,
        color: '#ef4444',
        dist: 0,
        x: laneX(1),
        targetX: laneX(1),
        speed: PLAYER_SPEED,
        base: PLAYER_SPEED,
      };
      const startLanes = [0, 2, 3];
      cpus = CPU_KEYS.map((c, i) => {
        const base = cfg.lo + Math.random() * (cfg.hi - cfg.lo);
        const lane = startLanes[i];
        return {
          isPlayer: false,
          nameKey: c.nameKey,
          color: c.color,
          dist: 0,
          lane,
          x: laneX(lane),
          targetX: laneX(lane),
          speed: base,
          base,
        };
      });
      cones = buildTrack();
      over = false;
      running = true;
      time = 0;
      camX = W / 2;
      shake = 0;
      pointerId = null;
      pointerX = null;
      overlay.classList.add('hidden');
      posEl.textContent = '1/4';
      leftEl.textContent = String(RACE_DIST);
      timeEl.textContent = '0.0';
    }

    function finish() {
      over = true;
      running = false;
      const ranking = [player, ...cpus].sort((a, b) => b.dist - a.dist);
      const place = ranking.indexOf(player) + 1;
      if (place === 1) sfx.win();
      else sfx.lose();
      titleEl.textContent = place === 1 ? rc('win') : rc('lose', { p: place, name: carName(ranking[0]) });
      subEl.textContent = `${rc('time')}: ${time.toFixed(1)} ${T('mem.sec')} • ${rc('pos')} ${place}/4`;
      overlay.classList.remove('hidden');
    }

    function update(dt) {
      time += dt;
      const LEFT = ROAD_X + CAR_W / 2 + 4;
      const RIGHT = ROAD_X + ROAD_W - CAR_W / 2 - 4;

      // توجيه اللاعب
      const steer = (keyL || padL ? -1 : 0) + (keyR || padR ? 1 : 0);
      if (pointerX != null) {
        player.targetX = clamp(pointerX, LEFT, RIGHT);
      } else if (steer) {
        player.targetX = clamp(player.targetX + steer * 430 * dt, LEFT, RIGHT);
      }
      const step = 660 * dt;
      player.x += clamp(player.targetX - player.x, -step, step);
      if (player.speed < PLAYER_SPEED) player.speed = Math.min(PLAYER_SPEED, player.speed + RECOVER * dt);
      player.dist += player.speed * dt;

      // سيارات الكمبيوتر
      const cfg = AI[diff] || AI.medium;
      for (let i = 0; i < cpus.length; i++) {
        const c = cpus[i];
        // ابحث عن أقرب مخروط في مساره
        let danger = null;
        for (const cone of cones) {
          const gap = cone.dist - c.dist;
          if (gap > -4 && gap <= cfg.look && !cone.hit['c' + i] && Math.abs(cone.x - c.x) < 44) {
            if (!danger || cone.dist < danger.dist) danger = cone;
          }
        }
        if (danger) {
          const blocked = new Set(cones.filter((k) => Math.abs(k.dist - danger.dist) < 6).map((k) => k.lane));
          let best = -1;
          let bestGap = 99;
          for (let l = 0; l < LANES; l++) {
            if (blocked.has(l)) continue;
            const g = Math.abs(l - c.lane);
            if (g < bestGap) {
              bestGap = g;
              best = l;
            }
          }
          if (best >= 0) {
            c.lane = best;
            c.targetX = laneX(best);
          }
        }
        const cStep = 330 * dt;
        c.x += clamp(c.targetX - c.x, -cStep, cStep);
        if (c.speed < c.base) c.speed = Math.min(c.base, c.speed + RECOVER * dt);
        c.dist += c.speed * dt;
        for (const cone of cones) {
          const key = 'c' + i;
          if (cone.hit[key]) continue;
          if (c.dist >= cone.dist - 4 && c.dist <= cone.dist + 5 && Math.abs(cone.x - c.x) < 32) {
            cone.hit[key] = true;
            c.speed = SLOW_SPEED;
          }
        }
      }

      // اصطدام اللاعب بالمخاريط
      for (const cone of cones) {
        if (cone.hit.player) continue;
        if (player.dist >= cone.dist - 4 && player.dist <= cone.dist + 5 && Math.abs(cone.x - player.x) < 32) {
          cone.hit.player = true;
          player.speed = SLOW_SPEED;
          shake = 0.25;
          sfx.hit();
        }
      }

      // الكاميرا تتبع السيارة أفقياً في وضع التقريب
      const cam = CAMERAS[camIdx] || CAMERAS[0];
      const targetCam = cam.pan ? clamp(player.x, W / 2 - 80, W / 2 + 80) : W / 2;
      camX += (targetCam - camX) * Math.min(1, 7 * dt);

      if (!over && (player.dist >= RACE_DIST || cpus.some((c) => c.dist >= RACE_DIST))) finish();
    }

    function updateHud() {
      const all = [player, ...cpus];
      const place = 1 + all.filter((c) => c.dist > player.dist + 0.001).length;
      posEl.textContent = `${place}/4`;
      leftEl.textContent = String(Math.max(0, Math.ceil(RACE_DIST - player.dist)));
      timeEl.textContent = time.toFixed(1);
    }

    function drawCar(x, y, color, isPlayer) {
      // الإطارات
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.roundRect(x - CAR_W / 2 - 4, y - CAR_H / 2 + 10, CAR_W + 8, 16, 5);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x - CAR_W / 2 - 4, y + CAR_H / 2 - 26, CAR_W + 8, 16, 5);
      ctx.fill();
      // الجسم
      if (isPlayer) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x - CAR_W / 2, y - CAR_H / 2, CAR_W, CAR_H, 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      // الزجاج
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.beginPath();
      ctx.roundRect(x - CAR_W / 2 + 7, y - CAR_H / 2 + 12, CAR_W - 14, 18, 6);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x - CAR_W / 2 + 8, y + CAR_H / 2 - 30, CAR_W - 16, 13, 5);
      ctx.fill();
      // خط الوسط
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(x - 2, y - CAR_H / 2 + 36, 4, CAR_H - 72);
      // المصابيح
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(x - CAR_W / 2 + 5, y - CAR_H / 2 + 3, 8, 4);
      ctx.fillRect(x + CAR_W / 2 - 13, y - CAR_H / 2 + 3, 8, 4);
    }

    function drawCheckLine(worldDist) {
      const bottom = PLAYER_Y - (worldDist - player.dist) * PPM;
      const band = 2 * PPM;
      const top = bottom - band;
      if (bottom < -10 || top > H + 10) return;
      const size = 12;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c * size < ROAD_W; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
          ctx.fillRect(ROAD_X + c * size, top + r * PPM, size, PPM);
        }
      }
    }

    function draw() {
      const cam = CAMERAS[camIdx] || CAMERAS[0];
      const z = cam.zoom;
      const halfW = W / (2 * z);
      const x0 = camX - halfW - 24;
      const x1 = camX + halfW + 24;
      const y0 = PLAYER_Y - PLAYER_Y / z - 24;
      const y1 = PLAYER_Y + (H - PLAYER_Y) / z + 24;
      ctx.save();
      // اهتزاز الكاميرا عند الاصطدام
      if (shake > 0) {
        const mag = shake / 0.25;
        ctx.translate((Math.random() * 2 - 1) * 9 * mag, (Math.random() * 2 - 1) * 9 * mag);
      }
      ctx.translate(W / 2, PLAYER_Y);
      ctx.scale(z, z);
      ctx.translate(-camX, -PLAYER_Y);
      // الخلفية والعشب
      ctx.fillStyle = '#12301f';
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      // الطريق
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(ROAD_X, y0, ROAD_W, y1 - y0);

      // حواف الطريق
      const curbStart = Math.floor((player.dist - 30) / 12) * 12;
      const curbEnd = player.dist + H / PPM + 30;
      for (let d = curbStart; d <= curbEnd; d += 12) {
        const top = PLAYER_Y - (d + 6 - player.dist) * PPM;
        if (top > H || top + 6 * PPM < 0) continue;
        ctx.fillStyle = Math.round(d / 12) % 2 === 0 ? '#ef4444' : '#f8fafc';
        ctx.fillRect(ROAD_X - 8, top, 8, 6 * PPM);
        ctx.fillRect(ROAD_X + ROAD_W, top, 8, 6 * PPM);
      }

      // خطوط المسارات
      ctx.fillStyle = 'rgba(226,232,240,0.28)';
      const dashStart = Math.floor((player.dist - 20) / 10) * 10;
      const dashEnd = player.dist + H / PPM + 20;
      for (let d = dashStart; d <= dashEnd; d += 10) {
        const top = PLAYER_Y - (d + 4 - player.dist) * PPM;
        if (top > H || top + 4 * PPM < 0) continue;
        for (let i = 1; i < LANES; i++) {
          ctx.fillRect(ROAD_X + LANE_W * i - 3, top, 6, 4 * PPM);
        }
      }

      // خط البداية والنهاية
      drawCheckLine(0);
      drawCheckLine(RACE_DIST);

      // المخاريط
      for (const cone of cones) {
        const y = PLAYER_Y - (cone.dist - player.dist) * PPM;
        if (y < y0 - 80 || y > y1 + 80) continue;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(cone.x, y, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(cone.x - 14, y);
        ctx.lineTo(cone.x + 14, y);
        ctx.lineTo(cone.x, y - 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.moveTo(cone.x - 8, y - 12);
        ctx.lineTo(cone.x + 8, y - 12);
        ctx.lineTo(cone.x + 5, y - 20);
        ctx.lineTo(cone.x - 5, y - 20);
        ctx.closePath();
        ctx.fill();
      }

      // السيارات
      const all = [...cpus, player].sort((a, b) => a.dist - b.dist);
      for (const car of all) {
        const y = PLAYER_Y - (car.dist - player.dist) * PPM;
        if (y < y0 - CAR_H || y > y1 + CAR_H) continue;
        drawCar(car.x, y, car.color, car.isPlayer);
      }
      ctx.restore();
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!lastTs) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.05);
      lastTs = ts;
      if (shake > 0) shake = Math.max(0, shake - dt);
      if (running && !over) {
        update(dt);
        updateHud();
      }
      draw();
    }

    function canvasX(e) {
      const rect = canvas.getBoundingClientRect();
      return ((e.clientX - rect.left) / rect.width) * W;
    }
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      pointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* ignore */
      }
      pointerX = canvasX(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (pointerId === e.pointerId) pointerX = canvasX(e);
    });
    const endPtr = (e) => {
      if (pointerId === e.pointerId) {
        pointerId = null;
        pointerX = null;
      }
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    root.querySelectorAll('.race-steer').forEach((btn) => {
      const dir = Number(btn.dataset.steer);
      const down = (e) => {
        e.preventDefault();
        sfx.click();
        if (dir < 0) padL = true;
        else padR = true;
        try {
          btn.setPointerCapture(e.pointerId);
        } catch (err) {
          /* ignore */
        }
      };
      const up = () => {
        if (dir < 0) padL = false;
        else padR = false;
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
    });

    const wanted = new Set(['ArrowLeft', 'ArrowRight', 'a', 'd']);
    const normKey = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    function onKeyDown(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = normKey(e);
      if (!wanted.has(k)) return;
      e.preventDefault();
      if (k === 'ArrowLeft' || k === 'a') keyL = true;
      else keyR = true;
    }
    function onKeyUp(e) {
      const k = normKey(e);
      if (k === 'ArrowLeft' || k === 'a') keyL = false;
      else if (k === 'ArrowRight' || k === 'd') keyR = false;
    }
    function onBlur() {
      keyL = false;
      keyR = false;
      padL = false;
      padR = false;
    }

    root.querySelectorAll('.diff-bar .mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (diff === btn.dataset.diff) return;
        sfx.click();
        diff = btn.dataset.diff;
        setDifficulty(diff);
        syncDiffBar(root, diff);
        newGame();
      });
    });
    camBtn.addEventListener('click', () => {
      sfx.click();
      camIdx = (camIdx + 1) % CAMERAS.length;
      camBtn.textContent = '📷 ' + rc(CAMERAS[camIdx].key);
    });
    root.querySelector('#raceNew').addEventListener('click', () => {
      sfx.click();
      newGame();
    });
    root.querySelector('#raceAgain').addEventListener('click', () => {
      sfx.click();
      newGame();
    });

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    newGame();
    updateHud();
    raf = requestAnimationFrame(loop);

    return () => {
      destroyed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  },
};
