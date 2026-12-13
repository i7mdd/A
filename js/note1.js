// Letter 1 — the sealed 3D letter that opens when she taps the note on the table.
// Flow: sealed -> (tap) seal cracks -> flap opens -> letter slides out -> comes forward -> unfolds -> read.
// The words live in texts.js (note1). The look lives in style.css (search "LETTER 1").
import { note1 as T } from './texts.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function initNote1({ hook, close }) {
  const root = document.getElementById('n1');
  if (!root) return { start() { }, stop() { } };
  const q = s => root.querySelector(s);
  const tilt = q('.n1-tilt'), env = q('.n1-env'), paper = q('.n1-paper'), go = q('.n1-go'), seal = q('.e-seal'),
    body = q('.ly-body'), more = q('.ly-more'), cv = q('#n1fx'), cx = cv.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, K = reduce ? .08 : 1;

  /* ---- words ---- */
  q('#n1t').textContent = T.title; q('#n1h').textContent = T.hint;
  const paras = (T.text || '').trim().split(/\n+/).map(s => s.trim()).filter(Boolean); if (!paras.length) paras.push(T.empty);
  paras.forEach((t, i) => { const p = document.createElement('p'); p.textContent = t; p.style.setProperty('--i', Math.min(i, 12)); body.appendChild(p); });
  { const s = document.createElement('div'); s.className = 'sig'; s.textContent = T.from; s.style.setProperty('--i', Math.min(paras.length, 13)); body.appendChild(s); }

  /* ---- state ---- */
  let state = 'idle', timers = [], raf = 0, running = false, last = 0, W = 0, H = 0, dpr = 1, resetT = 0;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms * K));
  const tok = t => { root.dataset.s = (root.dataset.s + ' ' + t).trim(); };
  const silent = fn => { root.classList.add('n1-noanim'); fn(); void root.offsetWidth; requestAnimationFrame(() => root.classList.remove('n1-noanim')); };
  function measure() {
    const E = env.offsetWidth, Eh = env.offsetHeight, P = paper.offsetWidth || 1;
    root.style.setProperty('--s0', (E * .84 / P).toFixed(4)); root.style.setProperty('--y0', (Eh * .13).toFixed(1) + 'px'); root.style.setProperty('--rise', (Eh * .82).toFixed(1) + 'px');
  }
  function checkMore() { more.classList.toggle('on', body.scrollHeight - body.clientHeight > 12 && body.scrollTop < 8); }
  body.addEventListener('scroll', checkMore, { passive: true });

  /* ---- the opening sequence ---- */
  function open() {
    if (state !== 'sealed') return; state = 'busy'; hook("💌 رتوجتي فتحت الرسالة المختومة (" + T.label + ")");
    tok('break'); const r = seal.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2);
    later(520, () => tok('flap'));
    later(1250, () => tok('rise'));
    later(2150, () => tok('present'));
    later(3200, () => tok('unfold'));
    later(4750, () => { tok('read'); state = 'read'; shower(); checkMore(); });
  }
  go.addEventListener('click', open);
  go.addEventListener('pointerenter', () => root.classList.add('hot')); go.addEventListener('pointerleave', () => root.classList.remove('hot'));
  root.addEventListener('click', e => { if ((state === 'sealed' || state === 'read') && (e.target === root || e.target.classList.contains('n1-stage'))) close(); });

  /* ---- tilt (mouse / touch / phone gyro) ---- */
  let px = 0, py = 0, rx = 0, ry = 0;
  const onMove = e => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; };
  const onTilt = e => { if (e.gamma == null) return; px = clamp(e.gamma / 45, -.5, .5); py = clamp((e.beta - 50) / 70, -.5, .5); };
  const gyro = matchMedia('(pointer:coarse)').matches && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function';

  /* ---- particles ---- */
  const P = []; const GOLD = ['#ffe9a8', '#ffd36b', '#fff4cf'], PINK = ['#ff8fb3', '#ff5c8a', '#ffc2d6'], WAX = ['#8e1031', '#b40f38', '#d42a55'];
  const dust = init => P.push({ k: 'dust', x: rnd(0, W), y: init ? rnd(0, H) : H + 10, vx: rnd(-6, 6), vy: rnd(-24, -8), r: rnd(.8, 2.3), ph: rnd(0, TAU), life: 1e9, age: 0 });
  function burst(x, y) {
    for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), s = rnd(60, 240); P.push({ k: 'crumb', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, r: rnd(2, 5), rot: rnd(0, TAU), vr: rnd(-8, 8), c: WAX[i % 3], life: 1.6, age: 0, g: 620 }); }
    for (let i = 0; i < 12; i++) P.push({ k: 'heart', x, y, vx: rnd(-90, 90), vy: rnd(-230, -90), r: rnd(7, 15), rot: rnd(-.5, .5), ph: rnd(0, TAU), c: PINK[i % 3], life: rnd(1.8, 2.8), age: 0, g: -30 });
    for (let i = 0; i < 26; i++) { const a = rnd(0, TAU), s = rnd(40, 320); P.push({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rnd(1, 2.8), c: GOLD[i % 3], life: rnd(.6, 1.3), age: 0, g: 120 }); }
  }
  function shower() {
    for (let i = 0; i < 34; i++) P.push({ k: 'spark', x: rnd(0, W), y: rnd(-60, 0), vx: rnd(-14, 14), vy: rnd(50, 120), r: rnd(1.2, 3), c: i % 4 ? GOLD[i % 3] : PINK[i % 3], life: rnd(2.2, 4), age: 0, g: 0, delay: rnd(0, 1.2) });
    for (let i = 0; i < 9; i++) P.push({ k: 'heart', x: rnd(0, W), y: rnd(-80, -10), vx: rnd(-12, 12), vy: rnd(40, 80), r: rnd(8, 14), rot: rnd(-.5, .5), ph: rnd(0, TAU), c: PINK[i % 3], life: rnd(3, 4.5), age: 0, g: 0, delay: rnd(0, 1.5) });
  }
  function heart(c, x, y, s, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); c.beginPath(); c.moveTo(0, .9); c.bezierCurveTo(-1.4, -.1, -.7, -1.2, 0, -.4); c.bezierCurveTo(.7, -1.2, 1.4, -.1, 0, .9); c.closePath(); c.fill(); c.restore(); }
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); }

  function frame(now) {
    if (!running) return; raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05) || .016, t = now / 1000; last = now;
    // tilt
    const tx = clamp(-py * 9 + Math.cos(t * .55) * 1.6, -9, 9), ty = clamp(px * 13 + Math.sin(t * .7) * 2.4, -13, 13);
    rx += (tx - rx) * Math.min(1, dt * 6); ry += (ty - ry) * Math.min(1, dt * 6);
    tilt.style.transform = `translate3d(0,${(Math.sin(t * 1.1) * 5).toFixed(2)}px,0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    root.style.setProperty('--gx', (50 + ry * 3.2).toFixed(1) + '%');
    // particles
    cx.clearRect(0, 0, W, H);
    let nd = 0; for (const p of P) if (p.k === 'dust') nd++; while (nd++ < 34) dust(true);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.age += dt; if (p.age > p.life) { P.splice(i, 1); continue; }
      if (p.k === 'dust') {
        p.x += (p.vx + Math.sin(t + p.ph) * 8) * dt; p.y += p.vy * dt; if (p.y < -10) { P.splice(i, 1); dust(false); continue; }
        cx.globalCompositeOperation = 'lighter'; cx.fillStyle = `rgba(255,222,160,${(.25 + .3 * Math.sin(t * 1.6 + p.ph)).toFixed(3)})`; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, TAU); cx.fill(); continue;
      }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const a = clamp(1 - p.age / p.life, 0, 1), fade = Math.min(1, a * 2.2);
      if (p.k === 'crumb') { p.rot += p.vr * dt; p.vx *= .985; cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = fade; cx.fillStyle = p.c; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); cx.restore(); }
      else if (p.k === 'heart') { p.vx += Math.sin(t * 3 + p.ph) * 40 * dt; cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = fade * .9; cx.fillStyle = p.c; heart(cx, p.x, p.y, p.r, p.rot + Math.sin(t * 2 + p.ph) * .25); }
      else { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = fade; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r * (.6 + a * .6), 0, TAU); cx.fill(); }
    }
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  }

  function reset() { silent(() => { root.dataset.s = 'sealed'; root.classList.remove('hot'); body.scrollTop = 0; more.classList.remove('on'); }); state = 'sealed'; }
  return {
    start() {
      clearTimeout(resetT); timers.forEach(clearTimeout); timers = []; P.length = 0; px = py = rx = ry = 0;
      reset(); size(); running = true; last = performance.now(); raf = requestAnimationFrame(frame);
      addEventListener('pointermove', onMove); addEventListener('resize', size); if (gyro) addEventListener('deviceorientation', onTilt);
    },
    stop() {
      running = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = [];
      removeEventListener('pointermove', onMove); removeEventListener('resize', size); removeEventListener('deviceorientation', onTilt);
      resetT = setTimeout(() => { if (!running) { reset(); state = 'idle'; } }, 500);
    },
  };
}
