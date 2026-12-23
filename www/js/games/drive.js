// لعبة قيادة السيارات على الطريق
import { T } from '../i18n.js';
import { getCarSettings } from '../settings.js';
import { sfx } from '../sfx.js';

const W = 640;
const H = 420;
const HORIZON = 150;
const ROAD_HALF = 6.2;
const LANE_CENTERS = [-4.5, -1.5, 1.5, 4.5];
const LANE_MARKS = [-3, 0, 3];
const TRAFFIC_COLORS = ['#ef4444', '#3b82f6', '#f59e0b', '#a855f7', '#10b981', '#f472b6', '#e2e8f0'];
const CAMERAS = [
  { id: 'chase', key: 'dr.camChase' },
  { id: 'hood', key: 'dr.camHood' },
  { id: 'top', key: 'dr.camTop' },
];
const MAX_SPEED = 50; // متر/ثانية (~180 كم/س)
const PLAYER_COLOR = '#38bdf8';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function project(wx, wz, cam) {
  const dz = wz - cam.z;
  if (dz < 0.9) return null;
  const s = cam.scale / dz;
  return { x: W / 2 + (wx - cam.x) * s, y: HORIZON + cam.h * s, s };
}

function drawSky(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON);
  g.addColorStop(0, '#070b18');
  g.addColorStop(0.6, '#1b1f4b');
  g.addColorStop(1, '#3b2f63');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON);

  const rg = ctx.createRadialGradient(W / 2, HORIZON, 10, W / 2, HORIZON, 260);
  rg.addColorStop(0, 'rgba(251,191,36,0.45)');
  rg.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, W, HORIZON + 20);

  // تلال بعيدة
  ctx.fillStyle = '#131a36';
  ctx.beginPath();
  ctx.moveTo(0, HORIZON);
  for (let i = 0; i <= 10; i++) {
    const px = (i / 10) * W;
    const py = HORIZON - 16 - Math.sin(i * 1.7) * 14 - (i % 3) * 6;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(W, HORIZON);
  ctx.closePath();
  ctx.fill();

  // الأرض
  const gg = ctx.createLinearGradient(0, HORIZON, 0, H);
  gg.addColorStop(0, '#123524');
  gg.addColorStop(1, '#0c2419');
  ctx.fillStyle = gg;
  ctx.fillRect(0, HORIZON, W, H - HORIZON);
}

function drawTree(ctx, x, y, s) {
  if (s > 75) return;
  const h = 6.5 * s;
  const w = 2.6 * s;
  if (h < 2) return;
  ctx.fillStyle = '#3f2d1d';
  ctx.fillRect(x - 0.22 * s, y - 2.2 * s, 0.44 * s, 2.2 * s);
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - w / 2, y - 2.0 * s);
  ctx.lineTo(x + w / 2, y - 2.0 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.8);
  ctx.lineTo(x - w * 0.38, y - 1.6 * s);
  ctx.lineTo(x + w * 0.38, y - 1.6 * s);
  ctx.closePath();
  ctx.fill();
}

function drawRearCar(ctx, x, y, s, color) {
  const w = 2.05 * s;
  const h = 1.35 * s;
  if (w < 3) return;
  // ظل
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.56, Math.max(2, h * 0.16), 0, 0, Math.PI * 2);
  ctx.fill();
  // إطارات
  ctx.fillStyle = '#0b1220';
  const ww = w * 0.18;
  const wh = h * 0.34;
  rr(ctx, x - w / 2 - ww * 0.1, y - wh, ww, wh, 3);
  ctx.fill();
  rr(ctx, x + w / 2 - ww * 0.9, y - wh, ww, wh, 3);
  ctx.fill();
  // الجسم
  ctx.fillStyle = color;
  rr(ctx, x - w / 2, y - h * 0.72, w, h * 0.62, w * 0.09);
  ctx.fill();
  // الكابينة
  rr(ctx, x - w * 0.38, y - h, w * 0.76, h * 0.5, w * 0.09);
  ctx.fill();
  // الزجاج الخلفي
  ctx.fillStyle = 'rgba(8,15,35,0.85)';
  rr(ctx, x - w * 0.3, y - h * 0.93, w * 0.6, h * 0.3, w * 0.06);
  ctx.fill();
  // الأضواء الخلفية
  ctx.fillStyle = '#f87171';
  rr(ctx, x - w * 0.46, y - h * 0.42, w * 0.2, h * 0.12, 2);
  ctx.fill();
  rr(ctx, x + w * 0.26, y - h * 0.42, w * 0.2, h * 0.12, 2);
  ctx.fill();
  // الصدام
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x - w * 0.5, y - h * 0.16, w, h * 0.1, 3);
  ctx.fill();
}

function drawCockpit(ctx, steer) {
  // لوحة القيادة
  ctx.fillStyle = '#0b1220';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 322);
  ctx.quadraticCurveTo(W / 2, 286, W, 322);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(56,189,248,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 322);
  ctx.quadraticCurveTo(W / 2, 286, W, 322);
  ctx.stroke();
  // المقود
  ctx.save();
  ctx.translate(W / 2 - steer * 42, 392);
  ctx.rotate(steer * 0.9);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(0, 0, 78, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-70, -18);
  ctx.lineTo(0, 0);
  ctx.lineTo(70, -18);
  ctx.stroke();
  ctx.restore();
}

function drawScene3D(ctx, st, mode) {
  drawSky(ctx);
  const cam =
    mode === 'hood'
      ? { x: st.x, z: st.z + 0.6, h: 1.3, scale: 640 }
      : { x: st.x * 0.88, z: st.z - 10.5, h: 2.9, scale: 560 };
  const p = (wx, wz) => project(wx, wz, cam);

  // الطريق
  const nl = p(-ROAD_HALF, cam.z + 0.95);
  const nr = p(ROAD_HALF, cam.z + 0.95);
  const fl = p(-ROAD_HALF, cam.z + 190);
  const fr = p(ROAD_HALF, cam.z + 190);
  if (nl && nr && fl && fr) {
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(nl.x, nl.y);
    ctx.lineTo(nr.x, nr.y);
    ctx.lineTo(fr.x, fr.y);
    ctx.lineTo(fl.x, fl.y);
    ctx.closePath();
    ctx.fill();

    // خطا الحافة
    ctx.fillStyle = 'rgba(226,232,240,0.85)';
    for (const ex of [-ROAD_HALF + 0.18, ROAD_HALF - 0.18]) {
      const a = p(ex - 0.12, cam.z + 0.95);
      const b = p(ex + 0.12, cam.z + 0.95);
      const c = p(ex + 0.12, cam.z + 190);
      const d = p(ex - 0.12, cam.z + 190);
      if (!a || !b || !c || !d) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // خطوط منتصف الحارات المتقطعة
  ctx.fillStyle = 'rgba(248,250,252,0.8)';
  const startZ = Math.floor((cam.z + 1) / 11) * 11;
  for (let z0 = startZ; z0 < cam.z + 185; z0 += 11) {
    const zn = Math.max(z0, cam.z + 1.0);
    const zf = z0 + 4.5;
    if (zf <= zn + 0.2) continue;
    for (const lx of LANE_MARKS) {
      const a = p(lx - 0.13, zn);
      const b = p(lx + 0.13, zn);
      const c = p(lx + 0.13, zf);
      const d = p(lx - 0.13, zf);
      if (!a || !b || !c || !d) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // الأشجار على الجانبين
  const tStart = Math.floor((cam.z + 4) / 16) * 16;
  for (let zt = tStart; zt < cam.z + 180; zt += 16) {
    for (const side of [-1, 1]) {
      const wx = side * (8.6 + (Math.abs(zt) % 5) * 0.9);
      const q = p(wx, zt + 4);
      if (!q || q.x < -120 || q.x > W + 120 || q.y > H + 200) continue;
      drawTree(ctx, q.x, q.y, q.s);
    }
  }

  // سيارات المرور (من الأبعد للأقرب)
  const list = st.traffic.slice().sort((a, b) => b.z - a.z);
  for (const t of list) {
    const q = p(t.x, t.z);
    if (!q || q.x < -150 || q.x > W + 150 || q.y < HORIZON - 20) continue;
    drawRearCar(ctx, q.x, q.y, q.s, t.color);
  }

  // سيارة اللاعب
  if (mode === 'chase') {
    const q = p(st.x, st.z);
    if (q) {
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(-st.steer * 0.06);
      drawRearCar(ctx, 0, 0, q.s, PLAYER_COLOR);
      ctx.restore();
    }
  } else {
    drawCockpit(ctx, st.steer);
  }
}

function drawTopCar(ctx, x, y, color, steer = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer * 0.2);
  const w = 84;
  const l = 60;
  // ظل
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, -w / 2 + 4, -l / 2 + 5, w, l, 12);
  ctx.fill();
  // إطارات
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(-w / 2 - 5, -l / 2 + 8, 7, 16);
  ctx.fillRect(w / 2 - 2, -l / 2 + 8, 7, 16);
  ctx.fillRect(-w / 2 - 5, l / 2 - 24, 7, 16);
  ctx.fillRect(w / 2 - 2, l / 2 - 24, 7, 16);
  // الجسم
  ctx.fillStyle = color;
  rr(ctx, -w / 2, -l / 2, w, l, 13);
  ctx.fill();
  // الزجاج الأمامي والخلفي
  ctx.fillStyle = 'rgba(8,15,35,0.85)';
  rr(ctx, -w / 2 + 9, -l / 2 + 9, w - 18, 13, 5);
  ctx.fill();
  rr(ctx, -w / 2 + 9, l / 2 - 20, w - 18, 11, 5);
  ctx.fill();
  // السقف
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  rr(ctx, -w / 2 + 11, -l / 2 + 24, w - 22, 16, 5);
  ctx.fill();
  ctx.restore();
}

function drawTop(ctx, st) {
  ctx.fillStyle = '#0e2a1d';
  ctx.fillRect(0, 0, W, H);
  const pxX = 26;
  const pxZ = 9;
  const cx = W / 2;
  const roadW = ROAD_HALF * 2 * pxX;
  const carY = H - 110;

  // الطريق
  ctx.fillStyle = '#1f2937';
  ctx.fillRect(cx - roadW / 2, 0, roadW, H);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(cx - roadW / 2, 0, 4, H);
  ctx.fillRect(cx + roadW / 2 - 4, 0, 4, H);

  // الخطوط المتقطعة
  ctx.fillStyle = 'rgba(248,250,252,0.8)';
  const startZ = Math.floor((st.z - 14) / 11) * 11;
  for (let z0 = startZ; z0 < st.z + 54; z0 += 11) {
    const y2 = carY - (z0 + 4.5 - st.z) * pxZ;
    for (const lx of LANE_MARKS) ctx.fillRect(cx + lx * pxX - 1.5, y2, 3, 4.5 * pxZ);
  }

  // الأشجار
  const tStart = Math.floor((st.z - 12) / 16) * 16;
  for (let zt = tStart; zt < st.z + 52; zt += 16) {
    const y = carY - (zt - st.z) * pxZ;
    for (const side of [-1, 1]) {
      const x = cx + side * (ROAD_HALF + 2.4) * pxX;
      ctx.fillStyle = '#15803d';
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(x - 3, y - 3, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // سيارات المرور
  for (const t of st.traffic) {
    const y = carY - (t.z - st.z) * pxZ;
    if (y < -50 || y > H + 50) continue;
    drawTopCar(ctx, cx + t.x * pxX, y, t.color);
  }
  // سيارة اللاعب
  drawTopCar(ctx, cx + st.x * pxX, carY, PLAYER_COLOR, st.steer);
}

export const drive = {
  id: 'drive',
  title: { ar: 'قيادة السيارات', en: 'Car Driving', fr: 'Conduite de voiture' },
  icon: '🚗',
  desc: {
    ar: 'سُق بين السيارات بثلاثة منظورات وتحكم قابل للتخصيص',
    en: 'Drive through traffic with three views and custom controls',
    fr: 'Conduis dans la circulation avec trois vues et des contrôles personnalisables',
  },
  c1: '#0ea5e9',
  c2: '#1d4ed8',
  mount(root) {
    const cfg = getCarSettings();
    const scheme = ['buttons', 'wheel', 'drag'].includes(cfg.scheme) ? cfg.scheme : 'buttons';
    const sensFactor = cfg.sensitivity === 1 ? 0.78 : cfg.sensitivity === 3 ? 1.3 : 1;
    const sizeCls = cfg.size === 's' ? 'sz-s' : cfg.size === 'l' ? 'sz-l' : 'sz-m';
    const hint = T(scheme === 'wheel' ? 'dr.hintWheel' : scheme === 'drag' ? 'dr.hintDrag' : 'dr.hintButtons');

    const steerBtns = `
      <div class="group steer-group">
        <button data-k="left" aria-label="${T('dr.left')}">◀</button>
        <button data-k="right" aria-label="${T('dr.right')}">▶</button>
      </div>`;
    const pedalBtns = `
      <div class="group pedal-group">
        <button data-k="down" aria-label="${T('dr.brake')}">${T('dr.brake')}</button>
        ${scheme === 'drag' ? '' : `<button data-k="up" aria-label="${T('dr.accel')}">${T('dr.accel')}</button>`}
      </div>`;

    let padsHTML = '';
    const wheelHTML = '';
    if (scheme === 'buttons') {
      padsHTML = `<div class="drive-pad ${sizeCls} ${cfg.swap ? 'swap' : ''}">${cfg.swap ? pedalBtns + steerBtns : steerBtns + pedalBtns}</div>`;
    } else if (scheme === 'wheel') {
      padsHTML = `
        <div class="drive-pad wheel-pad ${sizeCls} ${cfg.swap ? 'swap' : ''}">
          <div class="group steer-group">
            <div class="drive-wheel" id="drWheel" aria-label="${T('set.wheel')}"><span class="wheel-mark">▲</span></div>
          </div>
          ${pedalBtns}
        </div>`;
    } else {
      padsHTML = `<div class="drive-pad drag-pad ${sizeCls} ${cfg.swap ? 'swap' : ''}">${pedalBtns}</div>`;
    }

    root.innerHTML = `
      <div class="drive-wrap">
        <div class="hud">
          <div class="chip">${T('dr.speed')}: <b id="drSpeed">0</b> ${T('dr.kmh')}</div>
          <div class="chip">${T('dr.dist')}: <b id="drDist">0</b> ${T('dr.m')}</div>
          <div class="chip">${T('c.score')}: <b id="drScore">0</b></div>
          <div class="chip">${T('c.best')}: <b id="drBest">0</b></div>
          <div class="spacer"></div>
          <button class="btn small ghost" id="drCam">📷 ${T('dr.camChase')}</button>
          <button class="btn small ghost" id="drSet">${T('dr.controls')}</button>
          <button class="btn small" id="drRestartTop">${T('c.restart')}</button>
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
        <p class="hint">${hint}</p>
        ${padsHTML}
      </div>`;

    const canvas = root.querySelector('#drCanvas');
    const ctx = canvas.getContext('2d');
    const speedEl = root.querySelector('#drSpeed');
    const distEl = root.querySelector('#drDist');
    const scoreEl = root.querySelector('#drScore');
    const bestEl = root.querySelector('#drBest');
    const overlay = root.querySelector('#drOverlay');
    const titleEl = root.querySelector('#drTitle');
    const msgEl = root.querySelector('#drMsg');
    const camBtn = root.querySelector('#drCam');
    const wheelEl = root.querySelector('#drWheel');

    let best = Number(localStorage.getItem('hub_drive_best') || 0);
    bestEl.textContent = best;

    const keys = { up: false, down: false, left: false, right: false };
    let wheelRot = 0; // دوران المقود (راديان)
    let dragSteer = 0; // قيمة التوجيه في وضع السحب
    let dragId = null;
    let dragStartX = 0;
    let dragActive = false;
    let st;
    let raf = 0;
    let last = 0;

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const scoreOf = (s) => Math.floor(s.dist / 4) + s.overtakes * 25;

    function addTraffic(atZ) {
      let x = 0;
      let z = atZ;
      for (let tries = 0; tries < 8; tries++) {
        x = LANE_CENTERS[Math.floor(Math.random() * LANE_CENTERS.length)];
        z = atZ + Math.random() * 14;
        if (!st.traffic.some((o) => Math.abs(o.x - x) < 2.2 && Math.abs(o.z - z) < 16)) break;
      }
      st.traffic.push({
        x,
        z,
        speed: 13 + Math.random() * 17,
        color: TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)],
      });
    }

    function updateWheelVisual() {
      if (wheelEl) wheelEl.style.transform = `rotate(${(wheelRot * 57.3).toFixed(1)}deg)`;
    }

    function reset() {
      st = { x: 1.5, z: 0, speed: 16, steer: 0, dist: 0, overtakes: 0, alive: true, cam: 0, traffic: [] };
      for (let i = 0; i < 8; i++) addTraffic(90 + i * 32);
      keys.up = keys.down = keys.left = keys.right = false;
      wheelRot = 0;
      dragSteer = 0;
      dragActive = false;
      dragId = null;
      updateWheelVisual();
      root.querySelectorAll('.drive-pad button').forEach((b) => b.classList.remove('on'));
      camBtn.textContent = '📷 ' + T(CAMERAS[st.cam].key);
      speedEl.textContent = Math.round(st.speed * 3.6);
      distEl.textContent = 0;
      scoreEl.textContent = 0;
      overlay.classList.add('hidden');
    }

    function crash() {
      st.alive = false;
      sfx.crash();
      const sc = scoreOf(st);
      titleEl.textContent = T('dr.crashTitle');
      msgEl.textContent = T('dr.crashMsg', { dist: Math.floor(st.dist), score: sc });
      overlay.classList.remove('hidden');
    }

    function update(dt) {
      let target = 0;
      if (scheme === 'wheel') target = clamp(wheelRot / 1.5, -1, 1);
      else if (scheme === 'drag') target = dragSteer;
      else target = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);

      st.steer += (target - st.steer) * Math.min(1, dt * 10 * sensFactor);
      if (keys.up || (scheme === 'drag' && dragActive)) st.speed += 15 * dt;
      if (keys.down) st.speed -= 44 * dt;
      st.speed -= (st.speed * 0.08 + 1.5) * dt;
      if (st.speed < 0) st.speed = 0;
      if (st.speed > MAX_SPEED) st.speed = MAX_SPEED;

      st.x += st.steer * (4 + st.speed * 0.22) * sensFactor * dt;
      const lim = ROAD_HALF - 1.0;
      if (st.x < -lim) st.x = -lim;
      if (st.x > lim) st.x = lim;

      st.z += st.speed * dt;
      st.dist += st.speed * dt;

      for (const t of st.traffic) {
        t.z += t.speed * dt;
        if (Math.abs(t.x - st.x) < 1.85 && Math.abs(t.z - st.z) < 3.3) {
          crash();
          return;
        }
        if (t.z < st.z - 26) {
          st.overtakes++;
          sfx.overtake();
          const atZ = st.z + 200 + Math.random() * 120;
          let nx = t.x;
          let nz = atZ;
          for (let tries = 0; tries < 8; tries++) {
            nx = LANE_CENTERS[Math.floor(Math.random() * LANE_CENTERS.length)];
            nz = atZ + Math.random() * 14;
            if (!st.traffic.some((o) => o !== t && Math.abs(o.x - nx) < 2.2 && Math.abs(o.z - nz) < 16)) break;
          }
          t.x = nx;
          t.z = nz;
          t.speed = 13 + Math.random() * 17;
          t.color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
        }
      }

      const sc = scoreOf(st);
      speedEl.textContent = Math.round(st.speed * 3.6);
      distEl.textContent = Math.floor(st.dist);
      scoreEl.textContent = sc;
      if (sc > best) {
        best = sc;
        bestEl.textContent = best;
        localStorage.setItem('hub_drive_best', String(best));
      }
    }

    function render() {
      const mode = CAMERAS[st.cam].id;
      if (mode === 'top') drawTop(ctx, st);
      else drawScene3D(ctx, st, mode);
    }

    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      let dt = (ts - last) / 1000;
      last = ts;
      if (dt > 0.05) dt = 0.05;
      if (st.alive) update(dt);
      render();
    }

    function cycleCam() {
      sfx.click();
      st.cam = (st.cam + 1) % CAMERAS.length;
      camBtn.textContent = '📷 ' + T(CAMERAS[st.cam].key);
    }

    const keyMap = {
      arrowup: 'up',
      w: 'up',
      arrowdown: 'down',
      s: 'down',
      arrowleft: 'left',
      a: 'left',
      arrowright: 'right',
      d: 'right',
    };

    function onKeyDown(e) {
      const k = (e.key || '').toLowerCase();
      if (k === 'c') {
        cycleCam();
        return;
      }
      if (!(k in keyMap)) return;
      e.preventDefault();
      keys[keyMap[k]] = true;
    }
    function onKeyUp(e) {
      const k = (e.key || '').toLowerCase();
      if (!(k in keyMap)) return;
      keys[keyMap[k]] = false;
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    const onBlur = () => {
      keys.up = keys.down = keys.left = keys.right = false;
      dragActive = false;
      dragId = null;
      root.querySelectorAll('.drive-pad button').forEach((b) => b.classList.remove('on'));
    };
    window.addEventListener('blur', onBlur);

    // أزرار الضغط المستمر (فرامل / تسريع / يسار / يمين)
    root.querySelectorAll('.drive-pad button[data-k]').forEach((btn) => {
      const k = btn.dataset.k;
      const down = (e) => {
        e.preventDefault();
        if (btn.setPointerCapture && e.pointerId != null) {
          try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        }
        keys[k] = true;
        btn.classList.add('on');
      };
      const up = (e) => {
        if (e) e.preventDefault();
        keys[k] = false;
        btn.classList.remove('on');
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // المقود: اسحب بإصبعك حول المقود
    if (wheelEl) {
      let wId = null;
      let startAngle = 0;
      let startRot = 0;
      const angleOf = (e) => {
        const r = wheelEl.getBoundingClientRect();
        return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
      };
      wheelEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        wId = e.pointerId;
        try { wheelEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        startAngle = angleOf(e);
        startRot = wheelRot;
        wheelEl.classList.add('grab');
      });
      wheelEl.addEventListener('pointermove', (e) => {
        if (e.pointerId !== wId) return;
        e.preventDefault();
        let d = angleOf(e) - startAngle;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        wheelRot = clamp(startRot + d, -1.6, 1.6);
        updateWheelVisual();
      });
      const end = (e) => {
        if (e && e.pointerId !== wId) return;
        wId = null;
        wheelEl.classList.remove('grab');
      };
      wheelEl.addEventListener('pointerup', end);
      wheelEl.addEventListener('pointercancel', end);
      wheelEl.addEventListener('lostpointercapture', end);
    }

    // وضع السحب: اسحب يميناً أو يساراً على الطريق
    if (scheme === 'drag') {
      canvas.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (dragId !== null) return;
        dragId = e.pointerId;
        dragActive = true;
        dragStartX = e.clientX;
        dragSteer = 0;
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      });
      canvas.addEventListener('pointermove', (e) => {
        if (e.pointerId !== dragId) return;
        dragSteer = clamp((e.clientX - dragStartX) / 60, -1, 1);
      });
      const endDrag = (e) => {
        if (e && e.pointerId !== dragId) return;
        dragId = null;
        dragActive = false;
        dragSteer = 0;
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);
    }

    camBtn.addEventListener('click', cycleCam);
    root.querySelector('#drSet').addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('open-car-settings'));
    });
    root.querySelector('#drRestart').addEventListener('click', () => {
      sfx.click();
      reset();
    });
    root.querySelector('#drRestartTop').addEventListener('click', () => {
      sfx.click();
      reset();
    });

    reset();
    render();
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  },
};
