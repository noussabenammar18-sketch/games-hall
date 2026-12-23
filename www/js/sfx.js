// مؤثرات صوتية مولّدة بـ Web Audio API (بدون ملفات صوتية، تعمل دون إنترنت)
const KEY = 'hub_sfx_muted';
let muted = false;
try {
  muted = localStorage.getItem(KEY) === '1';
} catch (e) {
  /* ignore */
}

let ac = null;
let master = null;
let noiseBuf = null;
const lastAt = {};

function ctx() {
  if (muted) return null;
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.55;
      master.connect(ac.destination);
      const len = Math.floor(ac.sampleRate * 0.7);
      noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  } catch (e) {
    return null;
  }
}

function ok(name, ms) {
  if (!ms) return true;
  const now = performance.now();
  if (lastAt[name] && now - lastAt[name] < ms) return false;
  lastAt[name] = now;
  return true;
}

// نغمة واحدة: f التردد، to التردد النهائي (اختياري)، t المدة بالثواني
function tone({ f = 440, to = null, t = 0.12, type = 'sine', v = 0.2, delay = 0 }) {
  const c = ctx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0);
    if (to != null) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + t);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + t + 0.03);
  } catch (e) {
    /* ignore */
  }
}

// ضجيج مُرشَّح للانفجارات والاصطدامات
function noise({ t = 0.2, v = 0.25, f = 1200, q = 0.8, type = 'lowpass', delay = 0 }) {
  const c = ctx();
  if (!c || !noiseBuf) return;
  try {
    const t0 = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const flt = c.createBiquadFilter();
    flt.type = type;
    flt.frequency.setValueAtTime(f, t0);
    flt.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(v, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t);
    src.connect(flt);
    flt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + t + 0.03);
  } catch (e) {
    /* ignore */
  }
}

export const sfx = {
  get muted() {
    return muted;
  },
  setMuted(v) {
    muted = !!v;
    try {
      localStorage.setItem(KEY, muted ? '1' : '0');
    } catch (e) {
      /* ignore */
    }
    if (!muted) {
      ctx();
      sfx.click();
    }
  },
  toggle() {
    sfx.setMuted(!muted);
    return muted;
  },
  unlock() {
    ctx();
  },
  click() {
    if (ok('click', 30)) tone({ f: 620, to: 440, t: 0.06, type: 'triangle', v: 0.12 });
  },
  select() {
    if (ok('select', 40)) tone({ f: 520, to: 660, t: 0.07, type: 'triangle', v: 0.12 });
  },
  move() {
    if (ok('move', 40)) tone({ f: 280, to: 200, t: 0.09, type: 'sine', v: 0.14 });
  },
  place() {
    if (ok('place', 40)) {
      tone({ f: 220, to: 140, t: 0.11, type: 'triangle', v: 0.2 });
      noise({ t: 0.05, v: 0.08, f: 800 });
    }
  },
  pop() {
    if (ok('pop', 40)) tone({ f: 340, to: 620, t: 0.1, type: 'sine', v: 0.16 });
  },
  merge() {
    if (ok('merge', 50)) tone({ f: 480, to: 760, t: 0.09, type: 'sine', v: 0.16 });
  },
  flip() {
    if (ok('flip', 40)) tone({ f: 740, to: 980, t: 0.06, type: 'triangle', v: 0.12 });
  },
  open() {
    if (ok('open', 35)) tone({ f: 440, to: 520, t: 0.05, type: 'sine', v: 0.1 });
  },
  flag() {
    if (ok('flag', 60)) tone({ f: 880, to: 1100, t: 0.07, type: 'triangle', v: 0.12 });
  },
  hit() {
    if (ok('hit', 45)) tone({ f: 180, to: 120, t: 0.07, type: 'square', v: 0.1 });
  },
  bounce() {
    if (ok('bounce', 40)) tone({ f: 150, to: 110, t: 0.05, type: 'triangle', v: 0.09 });
  },
  clack() {
    if (ok('clack', 45)) {
      tone({ f: 1100, to: 700, t: 0.045, type: 'square', v: 0.08 });
      noise({ t: 0.03, v: 0.06, f: 2600, type: 'highpass' });
    }
  },
  brick() {
    if (ok('brick', 35)) tone({ f: 660 + Math.random() * 160, to: 990, t: 0.08, type: 'square', v: 0.09 });
  },
  eat() {
    if (ok('eat', 50)) {
      tone({ f: 660, to: 880, t: 0.08, type: 'sine', v: 0.16 });
      tone({ f: 880, to: 1180, t: 0.08, type: 'sine', v: 0.12, delay: 0.06 });
    }
  },
  launch() {
    if (ok('launch', 80)) tone({ f: 300, to: 700, t: 0.12, type: 'sine', v: 0.16 });
  },
  shot() {
    tone({ f: 160, to: 90, t: 0.08, type: 'triangle', v: 0.2 });
    noise({ t: 0.05, v: 0.09, f: 1800, type: 'highpass' });
  },
  pocket() {
    tone({ f: 520, to: 260, t: 0.16, type: 'sine', v: 0.16 });
    tone({ f: 780, to: 1040, t: 0.12, type: 'sine', v: 0.1, delay: 0.1 });
  },
  check() {
    tone({ f: 880, to: 660, t: 0.14, type: 'square', v: 0.09 });
    tone({ f: 660, to: 880, t: 0.14, type: 'square', v: 0.09, delay: 0.14 });
  },
  match() {
    [523, 659, 784].forEach((f, i) => tone({ f, t: 0.14, type: 'sine', v: 0.16, delay: i * 0.07 }));
  },
  wrong() {
    if (ok('wrong', 80)) tone({ f: 200, to: 130, t: 0.2, type: 'sawtooth', v: 0.1 });
  },
  fall() {
    if (ok('fall', 120)) tone({ f: 520, to: 180, t: 0.3, type: 'sine', v: 0.16 });
  },
  goal() {
    noise({ t: 0.08, v: 0.12, f: 900 });
    tone({ f: 392, t: 0.12, type: 'square', v: 0.1 });
    tone({ f: 523, t: 0.16, type: 'square', v: 0.1, delay: 0.12 });
  },
  crash() {
    noise({ t: 0.45, v: 0.35, f: 500 });
    tone({ f: 120, to: 40, t: 0.4, type: 'sawtooth', v: 0.22 });
  },
  boom() {
    noise({ t: 0.6, v: 0.4, f: 350 });
    tone({ f: 90, to: 30, t: 0.55, type: 'sawtooth', v: 0.3 });
  },
  dice() {
    if (ok('dice', 55)) tone({ f: 300 + Math.random() * 500, t: 0.03, type: 'square', v: 0.07 });
  },
  overtake() {
    if (ok('overtake', 180)) tone({ f: 880, to: 1320, t: 0.08, type: 'sine', v: 0.08 });
  },
  level() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: 0.12, type: 'triangle', v: 0.14, delay: i * 0.06 }));
  },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: 0.22, type: 'sine', v: 0.18, delay: i * 0.1 }));
  },
  lose() {
    [392, 330, 262].forEach((f, i) => tone({ f, t: 0.26, type: 'triangle', v: 0.16, delay: i * 0.13 }));
  },
  draw() {
    [440, 440].forEach((f, i) => tone({ f, t: 0.2, type: 'sine', v: 0.14, delay: i * 0.16 }));
  },
};

// فتح الصوت عند أول لمسة أو ضغطة مفتاح (شرط المتصفحات والهواتف)
if (typeof window !== 'undefined') {
  const unlock = () => {
    if (!muted) ctx();
  };
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);
  window.addEventListener('touchstart', unlock, { passive: true });
}
