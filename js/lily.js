// Renders the LEGO-style lily bouquet (exported from lily_bouquet.py by Lenda Almalki) in its own canvas.
import * as THREE from 'three';
const FACES = [
  [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]], [[0, -1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]],
  [[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]],
  [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1]]],
];
const AO = [.45, .65, .83, 1], GAP = .485;
const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };

export async function loadLily(url) {
  const buf = await (await fetch(url)).arrayBuffer(), dv = new DataView(buf);
  const cx = dv.getFloat32(0, true), cy = dv.getFloat32(4, true), cz = dv.getFloat32(8, true), n = dv.getUint32(12, true);
  const pos = new Float32Array(n * 12), col = new Float32Array(n * 12), nor = new Float32Array(n * 12), idx = new Uint32Array(n * 6);
  let o = 16;
  for (let q = 0; q < n; q++, o += 11) {
    const x = dv.getInt16(o, true), y = dv.getInt16(o + 2, true), z = dv.getInt16(o + 4, true), f = dv.getUint8(o + 6), ao = dv.getUint8(o + 7);
    const r = lin(dv.getUint8(o + 8)), g = lin(dv.getUint8(o + 9)), b = lin(dv.getUint8(o + 10));
    const [nm, cs] = FACES[f];
    for (let c = 0; c < 4; c++) {
      const [a, bb, d] = cs[c], k = AO[(ao >> (2 * c)) & 3], v = (q * 4 + c) * 3;
      pos[v] = x + (nm[0] ? .5 * a : GAP * a) - cx; pos[v + 1] = y + (nm[1] ? .5 * bb : GAP * bb) - cy; pos[v + 2] = z + (nm[2] ? .5 * d : GAP * d) - cz;
      col[v] = r * k; col[v + 1] = g * k; col[v + 2] = b * k; nor[v] = nm[0]; nor[v + 1] = nm[1]; nor[v + 2] = nm[2];
    }
    const i = q * 6, w = q * 4; idx[i] = w; idx[i + 1] = w + 1; idx[i + 2] = w + 2; idx[i + 3] = w; idx[i + 4] = w + 2; idx[i + 5] = w + 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geo, quads: n };
}

// builds the bouquet "brick by brick" from the bottom up, then spins it. Returns { stop() }.
export function showLily(canvas, data, { buildSecs = 6 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setClearColor('#05030a'); r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, 1, 5, 3000);
  sc.add(new THREE.AmbientLight('#fff4f8', 1.7)); const key = new THREE.DirectionalLight('#fff0dd', 2.4); key.position.set(-.5, .8, 1); sc.add(key);
  const fill = new THREE.DirectionalLight('#b8c8ff', .7); fill.position.set(.8, -.2, -.6); sc.add(fill);
  const mesh = new THREE.Mesh(data.geo, new THREE.MeshLambertMaterial({ vertexColors: true })); const pivot = new THREE.Group(); pivot.add(mesh); sc.add(pivot);
  // glow behind + floating sparkles
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const g = gc.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,170,210,.55)'); gr.addColorStop(1, 'rgba(255,170,210,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const gt = new THREE.CanvasTexture(gc); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending })); glow.scale.set(420, 420, 1); glow.position.set(0, 10, -90); sc.add(glow);
  const N = 90, sp = new Float32Array(N * 3), sv = [];
  for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - .5) * 260; sp[i * 3 + 1] = (Math.random() - .5) * 300; sp[i * 3 + 2] = (Math.random() - .5) * 200; sv.push(.1 + Math.random() * .3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const pt = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffd1e4', size: 3.2, map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sc.add(pt);
  const total = data.quads * 6; let t0 = performance.now(), raf = 0, dead = false;
  const fit = () => {
    const w = innerWidth, h = innerHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const th = Math.tan(cam.fov * Math.PI / 360), d = Math.max(92 * 1.18 / th, 66 * 1.18 / (th * cam.aspect)); cam.position.set(0, 8, d); cam.lookAt(0, 8, 0);
  };
  fit(); addEventListener('resize', fit);
  const loop = now => {
    if (dead) return; raf = requestAnimationFrame(loop); const t = (now - t0) / 1000, p = Math.min(1, t / buildSecs), e = 1 - Math.pow(1 - p, 2);
    data.geo.setDrawRange(0, Math.floor(total * e / 6) * 6);
    pivot.rotation.y = t * .5; pivot.position.y = Math.sin(t * 1.2) * 1.5;
    const a = pg.attributes.position; for (let i = 0; i < N; i++) { a.array[i * 3 + 1] += sv[i]; if (a.array[i * 3 + 1] > 150) a.array[i * 3 + 1] = -150; } a.needsUpdate = true;
    r.render(sc, cam);
  };
  raf = requestAnimationFrame(loop);
  return { stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); r.dispose(); data.geo.dispose(); r.forceContextLoss && r.forceContextLoss(); } };
}
