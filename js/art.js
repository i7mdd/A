// Procedural 2D painting helpers used for textures, photos and screen art.
import * as THREE from 'three';

export function rng(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function canvasTex(w, h, fn, { repeat, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

const SCENES = [
  ['#fbd5c2', '#9a86a8', '#fff0dd'], ['#c3dcee', '#6b88a6', '#f4f8fb'],
  ['#f7c3cb', '#8f6c80', '#fff0ea'], ['#ffe6bd', '#86a07c', '#fff7e6'],
];
// Soft illustrated "memory" photo: sky, sun, hills, two silhouettes.
export function paintScene(g, w, h, i = 0) {
  const [sky, ground, glow] = SCENES[i % 4];
  const r = g.createLinearGradient(0, 0, 0, h);
  r.addColorStop(0, sky); r.addColorStop(.6, glow); r.addColorStop(.6, ground); r.addColorStop(1, ground);
  g.fillStyle = r; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * .7, h * .3, 0, w * .7, h * .3, h * .3);
  sun.addColorStop(0, '#fffbe8'); sun.addColorStop(.35, '#fff3d255'); sun.addColorStop(1, '#fff0');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  g.fillStyle = ground + 'cc'; g.beginPath(); g.moveTo(0, h * .62); g.quadraticCurveTo(w * .3, h * .5, w * .6, h * .6); g.quadraticCurveTo(w * .85, h * .66, w, h * .56); g.lineTo(w, h); g.lineTo(0, h); g.fill();
  [[.4, '#3a2a36', 1], [.56, '#59384a', .92]].forEach(([k, c, s]) => {
    g.fillStyle = c; g.beginPath(); g.arc(w * k, h * (.5 + (1 - s) * .1), h * .075 * s, 0, 7); g.fill();
    g.beginPath(); g.roundRect(w * k - h * .085 * s, h * (.58 + (1 - s) * .1), h * .17 * s, h * .3 * s, h * .06); g.fill();
  });
  g.fillStyle = '#ffffff22'; for (let k = 0; k < 24; k++) { g.beginPath(); g.arc((k * 97 % w), (k * 53 % h), 1 + k % 2, 0, 7); g.fill(); }
}

// Loads a real picture into a canvas (cover crop, or blurred-backdrop 'contain'). Shows a pink placeholder until loaded.
export function photoCanvas(url, w, h, { fit = 'cover', fy = .35 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.ready = [];
  const g = c.getContext('2d'), p = g.createLinearGradient(0, 0, w, h); p.addColorStop(0, '#ffd6e6'); p.addColorStop(1, '#e8d6ff'); g.fillStyle = p; g.fillRect(0, 0, w, h);
  const im = new Image(); im.onload = () => {
    const iw = im.naturalWidth, ih = im.naturalHeight;
    if (fit === 'contain') {
      const s = Math.max(w / iw, h / ih); g.filter = 'blur(18px)'; g.drawImage(im, (w - iw * s) / 2, (h - ih * s) / 2, iw * s, ih * s); g.filter = 'none'; g.fillStyle = '#ffffff33'; g.fillRect(0, 0, w, h);
      const k = Math.min(w / iw, h / ih); g.drawImage(im, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k);
    } else {
      const s = Math.max(w / iw, h / ih), dw = iw * s, dh = ih * s; g.drawImage(im, (w - dw) / 2, -(dh - h) * fy, dw, dh);
    }
    c.loaded = true; c.ready.forEach(f => f());
  }; im.src = url; return c;
}
export const onReady = (c, f) => { if (c.loaded) f(); else (c.ready = c.ready || []).push(f); };

export function makePhoto(i, w = 640, h = 440) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paintScene(c.getContext('2d'), w, h, i); return c;
}

// Cream tile wall with tiny sage sprigs and pink hearts.
export function wallTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const R = rng(7);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * 256, y = j * 256;
      g.fillStyle = (i + j) % 2 ? '#f7c9d9' : '#fad8e4'; g.fillRect(x, y, 256, 256);
      const gr = g.createLinearGradient(x, y, x + 256, y + 256); gr.addColorStop(0, '#ffffff33'); gr.addColorStop(1, '#d06a9033');
      g.fillStyle = gr; g.fillRect(x, y, 256, 256);
      g.strokeStyle = '#e08aa8'; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, 250, 250);
      g.strokeStyle = '#fff2f866'; g.lineWidth = 2; g.strokeRect(x + 8, y + 8, 240, 240);
      const px = x + 50 + R() * 150, py = y + 50 + R() * 150, a = R() * 6.28;
      g.save(); g.translate(px, py); g.rotate(a);
      g.strokeStyle = '#3f6b3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -14); g.stroke();
      g.fillStyle = '#4c7d44'; for (const s of [-1, 1]) for (const k of [-8, 0, 8]) { g.beginPath(); g.ellipse(s * 6, k, 7, 3.2, s * .7, 0, 7); g.fill(); }
      g.restore();
      if ((i + j) % 2 === 0) { g.fillStyle = '#ee5f90'; const hx = x + 40 + R() * 170, hy = y + 40 + R() * 170; g.beginPath(); g.arc(hx - 3, hy, 4, 0, 7); g.arc(hx + 3, hy, 4, 0, 7); g.fill(); g.beginPath(); g.moveTo(hx - 7, hy + 2); g.lineTo(hx, hy + 10); g.lineTo(hx + 7, hy + 2); g.fill(); }
    }
  }, { repeat: [6.5, 4.5] });
}

export function floorTexture() {
  return canvasTex(512, 512, (g, w, h) => {
    const R = rng(3); g.fillStyle = '#f6e4ea'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) { g.fillStyle = `rgba(${190 + R() * 40},${150 + R() * 40},${130 + R() * 40},${.04 + R() * .06})`; g.fillRect(R() * w, R() * h, 2 + R() * 3, 1 + R() * 2); }
  }, { repeat: [3, 3] });
}

export const glowTexture = (rgb = '255,214,150') => canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, `rgba(${rgb},1)`); r.addColorStop(.2, `rgba(${rgb},.5)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});

export function discTexture() {
  return canvasTex(256, 256, (g) => {
    const cx = 128, base = g.createRadialGradient(cx, cx, 20, cx, cx, 126);
    base.addColorStop(0, '#f4f1f7'); base.addColorStop(1, '#dcd6e4'); g.fillStyle = base; g.beginPath(); g.arc(cx, cx, 126, 0, 7); g.fill();
    if (g.createConicGradient) {
      const c = g.createConicGradient(0, cx, cx); ['#ffd6e8', '#d6f0ff', '#e6ffd6', '#fff3c4', '#e6d6ff', '#ffd6e8'].forEach((col, i, a) => c.addColorStop(i / (a.length - 1), col));
      g.globalAlpha = .55; g.fillStyle = c; g.beginPath(); g.arc(cx, cx, 122, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    g.fillStyle = '#ffffffaa'; g.beginPath(); g.arc(cx, cx, 38, 0, 7); g.fill();
    g.fillStyle = '#b7a6c9'; g.beginPath(); g.arc(cx, cx, 14, 0, 7); g.fill();
    g.font = 'italic 15px Georgia'; g.fillStyle = '#7a5a74'; g.textAlign = 'center'; g.fillText('حمودي ♥ رتوجتي', cx, 205);
  });
}

export const coverTexture = (title, c1, c2) => canvasTex(256, 340, (g, w, h) => {
  const r = g.createLinearGradient(0, 0, w, h); r.addColorStop(0, c1); r.addColorStop(1, c2); g.fillStyle = r; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffffcc'; g.fillRect(24, 24, w - 48, h - 48); g.fillStyle = c1; g.fillRect(34, 34, w - 68, 6);
  g.fillStyle = '#6b5470'; g.font = 'italic 34px Georgia'; g.textAlign = 'center'; g.fillText(title, w / 2, 120);
  g.beginPath(); g.arc(w / 2, 210, 44, 0, 7); g.fillStyle = c2; g.fill();
  g.fillStyle = '#fff'; g.font = '40px Georgia'; g.fillText('♥', w / 2, 224);
});
