// Hand-modelled props. Everything is built from lathes, rounded boxes, extrusions and curves
// (no downloadable GLB assets were reachable from the build environment - see README).
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { canvasTex, rng, glowTexture, discTexture, coverTexture, makePhoto } from './art.js?v=3';
export const discTex = () => discTexture();

export const PAL = { cream: '#f7ecdc', warm: '#fff6ea', pink: '#f2bccb', rose: '#e58fab', peach: '#f4c9a8', sage: '#a9c4a0', sageD: '#7fa17a', brown: '#b58f72', lav: '#cbbbe8', lavD: '#a58fd6' };

export const std = (color, rough = .65, metal = 0, o = {}) => new (('clearcoat' in o) ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ color, roughness: rough, metalness: metal, envMapIntensity: .55, ...o });
export const glassMat = (tint = '#ffffff', o = {}) => new THREE.MeshPhysicalMaterial({ color: tint, transparent: true, opacity: .26, roughness: .04, metalness: 0, envMapIntensity: 1.6, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, ...o });
export const rb = (w, h, d, r = .03, s = 3) => new RoundedBoxGeometry(w, h, d, s, r);
export const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

export function add(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (o.r) m.rotation.set(...o.r); if (o.s) m.scale.set(...o.s);
  m.castShadow = o.cast ?? true; m.receiveShadow = o.recv ?? true; parent.add(m); return m;
}
const grp = (x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; return g; };
const UP = new THREE.Vector3(0, 1, 0);
function stem(parent, a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .8, r, len, 6), mat); m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP, d.normalize()); m.castShadow = true; parent.add(m); return m;
}
const glowSprite = (rgb, size, y = 0, op = 1) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(rgb), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op }));
  s.scale.set(size, size, 1); s.position.y = y; return s;
};

/* ---------- flowers ---------- */
export function rose(color, size = 1, seed = 1) {
  const g = new THREE.Group(), R = rng(seed), m = std(color, .5, 0, { side: THREE.DoubleSide });
  add(g, new THREE.SphereGeometry(.05, 12, 10), m, 0, .04, 0, { s: [1, 1.2, 1] });
  for (let k = 0; k < 6; k++) {
    const r = .07 + k * .022, cup = new THREE.SphereGeometry(r, 14, 10, 0, Math.PI * (1.25 + R() * .3), 0, Math.PI * (.5 + k * .03));
    add(g, cup, m, 0, .02 + k * .006, 0, { r: [Math.PI + (R() - .5) * .25, R() * 6.28, (R() - .5) * .25], s: [1, .9 - k * .03, 1] });
  }
  g.scale.setScalar(size); return g;
}
export function tulip(color, size = 1) {
  const g = new THREE.Group(), m = std(color, .45, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283 + (i % 2) * .3, p = add(g, new THREE.SphereGeometry(.06, 10, 10), m, Math.cos(a) * .035, .07, Math.sin(a) * .035, { s: [.8, 1.7, .42] });
    p.rotation.y = -a; p.rotation.z = Math.cos(0) * .0; p.rotateOnWorldAxis(new THREE.Vector3(Math.sin(a), 0, -Math.cos(a)), .22 + (i % 2) * .08);
  }
  g.scale.setScalar(size); return g;
}
const daisy = (size = 1) => {
  const g = new THREE.Group(), m = std('#fffaf0', .6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(g, new THREE.SphereGeometry(.03, 8, 6), m, Math.cos(a) * .04, 0, Math.sin(a) * .04, { s: [1.5, .3, .7], r: [0, -a, 0] }); }
  add(g, new THREE.SphereGeometry(.022, 8, 8), std('#f4cf6a', .6), 0, .008, 0); g.scale.setScalar(size); return g;
};

export function bouquetVase() {
  const g = new THREE.Group();
  const vase = std('#fbe9ee', .22, 0, { clearcoat: 1, clearcoatRoughness: .08 });
  const prof = [[0, 0], [.13, 0], [.16, .02], [.2, .12], [.21, .25], [.15, .42], [.1, .52], [.1, .58], [.135, .64], [.13, .66], [.085, .6], [0, .6]];
  add(g, lathe(prof), vase, 0, 0, 0);
  add(g, new THREE.TorusGeometry(.17, .012, 8, 40), std('#e9a6bb', .3), 0, .2, 0, { r: [Math.PI / 2, 0, 0], s: [1.15, 1.15, 1] });
  add(g, new THREE.TorusGeometry(.19, .01, 8, 40), std('#e9a6bb', .3), 0, .15, 0, { r: [Math.PI / 2, 0, 0], s: [1.1, 1.1, 1] });
  const leaf = std(PAL.sageD, .6, 0, { side: THREE.DoubleSide }), sm = std('#6f9a68', .6);
  const top = new THREE.Vector3(0, .6, 0), R = rng(11);
  const specs = [
    ['r', '#e7799b', 0, 1.18, 0, .9], ['r', '#f5b6c8', .2, 1.02, .07, .85], ['r', '#ee94ae', -.18, 1.0, -.1, .85], ['r', '#fbd0dc', .05, .96, .22, .8],
    ['t', '#f6aab6', -.26, .98, .1, 1], ['t', '#fff1e6', .3, .92, -.12, 1], ['t', '#f09fb5', -.04, 1.1, -.22, 1],
  ];
  const flowers = new THREE.Group(); g.add(flowers); g.userData.flowers = flowers;
  specs.forEach(([k, c, x, y, z, s], i) => {
    const head = new THREE.Vector3(x, y, z), f = k === 'r' ? rose(c, s * 1.15, i + 2) : tulip(c, s * 1.1);
    f.position.copy(head); const d = head.clone().sub(top).normalize(); f.quaternion.setFromUnitVectors(UP, d.clone().lerp(UP, .6).normalize()); flowers.add(f);
    stem(flowers, top, head.clone().add(new THREE.Vector3(0, -.03, 0)), .012, sm);
    const mid = top.clone().lerp(head, .5); add(flowers, new THREE.SphereGeometry(.05, 8, 6), leaf, mid.x + .03, mid.y, mid.z, { s: [1.5, .25, 1], r: [0, i, .5] });
  });
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.28, head = new THREE.Vector3(Math.cos(a) * .3, .86 + R() * .18, Math.sin(a) * .3), d = daisy(1.1); d.position.copy(head); d.rotation.x = .3; flowers.add(d);
    stem(flowers, top, head, .006, sm);
  }
  g.userData.sc = 1.3; return g;
}

/* ---------- candles ---------- */
export function candle(color, h = .55, r = .085, wavy = true, glow = '#ffe0b8') {
  const g = new THREE.Group(), pts = [[0, 0], [r * 1.1, 0]];
  for (let i = 0; i <= 20; i++) { const y = i / 20 * h; pts.push([r * (1 + (wavy ? .09 * Math.sin(i * 1.25) : 0)), y]); }
  pts.push([r * .75, h + .01], [r * .3, h - .015], [0, h - .03]);
  const wax = std(color, .38, 0, { emissive: glow, emissiveIntensity: .09 });
  add(g, lathe(pts, 36), wax, 0, 0, 0);
  add(g, new THREE.CylinderGeometry(.006, .006, .06, 6), std('#3b2d2a'), 0, h + .0, 0);
  const fl = new THREE.Group(); fl.position.y = h + .05; g.add(fl);
  const body = lathe([[0, 0], [.03, .02], [.042, .06], [.03, .11], [.012, .16], [0, .19]], 14);
  add(fl, body, new THREE.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: .96 }), 0, 0, 0, { cast: false, recv: false });
  add(fl, lathe([[0, .0], [.018, .02], [.02, .05], [0, .09]], 10), new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: .55 }), 0, .01, 0, { cast: false, recv: false });
  const gl = glowSprite('255,206,140', .42, .1, .6); fl.add(gl);
  g.userData = { flame: fl, glow: gl, lit: true }; return g;
}
export function candleDish() {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [.24, 0], [.3, .03], [.31, .05], [.26, .05], [.1, .035], [0, .035]]), std('#fbe3e8', .3, 0, { clearcoat: 1 }), 0, 0, 0);
  return g;
}

/* ---------- drinks ---------- */
export function matcha() {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [.27, 0], [.29, .015], [.29, .03], [.0, .03]]), std('#f3dfe4', .4, 0, { clearcoat: .6 }), 0, 0, 0); // coaster
  const H = .74, rb0 = .17, rt = .21;
  const liquid = canvasTex(8, 256, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6d9a4c'); gr.addColorStop(.18, '#86b05f'); gr.addColorStop(.42, '#b6cf8d'); gr.addColorStop(.62, '#eaf0d6'); gr.addColorStop(1, '#fbf8ec'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
  });
  add(g, new THREE.CylinderGeometry(rt - .014, rb0 - .012, H * .8, 40, 1, true), std('#ffffff', .3, 0, { map: liquid, side: THREE.DoubleSide, emissive: '#8bb26a', emissiveIntensity: .12, transparent: true, opacity: .96 }), 0, .04 + H * .4, 0, { cast: false });
  add(g, new THREE.CircleGeometry(rt - .014, 40), std('#8fb766', .35), 0, .04 + H * .8, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, new THREE.CircleGeometry(rb0 - .012, 32), std('#fbf8ec', .5), 0, .042, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, new THREE.CylinderGeometry(rt, rb0, H, 40, 1, true), glassMat('#ffffff'), 0, .04 + H / 2, 0, { cast: false });
  add(g, new THREE.CylinderGeometry(rb0 + .003, rb0 + .003, .045, 32), glassMat('#e8f4ff', { opacity: .5 }), 0, .062, 0, { cast: false });
  const R = rng(5), ice = glassMat('#eaf6ff', { opacity: .5, roughness: .12, ior: 1.31 });
  for (let i = 0; i < 6; i++) {
    const a = R() * 6.28, rr = R() * .08, ic = add(g, rb(.1, .1, .1, .025, 2), ice, Math.cos(a) * rr, .04 + H * (.62 + R() * .2) + (i > 3 ? .06 : 0), Math.sin(a) * rr, { cast: false });
    ic.rotation.set(R() * 3, R() * 3, R() * 3);
  }
  const straw = std('#f8b8cb', .35, 0, { clearcoat: .6 }), sg = new THREE.Group(); sg.rotation.z = -.09; sg.position.set(.04, 0, 0); g.add(sg);
  add(sg, new THREE.CylinderGeometry(.017, .017, .98, 12), straw, 0, .55, 0);
  const st = canvasTex(16, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#f19ab5'; for (let y = 0; y < h; y += 24) c.fillRect(0, y, w, 12); });
  add(sg, new THREE.CylinderGeometry(.0175, .0175, .6, 12, 1, true), std('#fff', .4, 0, { map: st, transparent: true, opacity: 1 }), 0, .8, 0, { cast: false });
  add(sg, new THREE.CylinderGeometry(.017, .017, .16, 12), straw, .06, 1.04, 0, { r: [0, 0, 1.0] });
  add(g, new THREE.SphereGeometry(.045, 10, 8), std(PAL.sageD, .6), -.03, .04 + H * .8 + .01, .06, { s: [1.5, .25, 1] });
  return g;
}
export function teacup() {
  const g = new THREE.Group(), mat = std('#fff9f2', .22, 0, { clearcoat: 1 });
  add(g, lathe([[0, 0], [.2, 0], [.27, .025], [.28, .035], [.2, .04], [0, .04]]), mat, 0, 0, 0);
  add(g, lathe([[0, .04], [.09, .04], [.13, .09], [.17, .2], [.18, .21], [.16, .21], [.12, .19], [.07, .08], [0, .06]]), mat, 0, 0, 0);
  add(g, new THREE.CircleGeometry(.158, 32), std('#a6714f', .15, 0, { clearcoat: 1 }), 0, .195, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  add(g, new THREE.TorusGeometry(.06, .014, 8, 20, Math.PI * 1.2), mat, .18, .12, 0, { r: [0, 0, -Math.PI * .6] });
  add(g, new THREE.TorusGeometry(.27, .006, 6, 40), std('#eba6bb', .3), 0, .036, 0, { r: [Math.PI / 2, 0, 0], cast: false });
  return g;
}
export function teapot() {
  const g = new THREE.Group();
  const dots = canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#d9532c'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6dcc0';
    for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) { c.beginPath(); c.arc(i * 16 + (j % 2) * 8, j * 16 + 8, 3.2, 0, 7); c.fill(); }
  }), mat = std('#ffffff', .2, 0, { map: dots, clearcoat: 1 }), plain = std('#d9532c', .25, 0, { clearcoat: 1 });
  add(g, lathe([[0, 0], [.2, 0], [.3, .08], [.36, .22], [.32, .36], [.2, .44], [.12, .46], [0, .46]]), mat, 0, 0, 0);
  add(g, lathe([[.13, .45], [.15, .47], [.1, .53], [.04, .55], [0, .55]]), plain, 0, 0, 0);
  add(g, new THREE.SphereGeometry(.035, 12, 10), std('#f6dcc0', .3, 0, { clearcoat: 1 }), 0, .57, 0);
  const sp = new THREE.CatmullRomCurve3([new THREE.Vector3(-.3, .16, 0), new THREE.Vector3(-.42, .22, 0), new THREE.Vector3(-.5, .36, 0), new THREE.Vector3(-.55, .42, 0)]);
  add(g, new THREE.TubeGeometry(sp, 14, .045, 10), plain, 0, 0, 0);
  add(g, new THREE.TorusGeometry(.15, .028, 8, 24, Math.PI * 1.3), plain, .33, .26, 0, { r: [0, 0, -Math.PI * .65] });
  g.rotation.y = .4; return g;
}

/* ---------- desserts / snacks ---------- */
export function cake() {
  const g = new THREE.Group(), R = rng(9);
  add(g, lathe([[0, 0], [.2, 0], [.22, .04], [.12, .1], [.08, .28], [.12, .34], [.62, .36], [.64, .4], [.64, .43], [0, .43]]), std('#f6c3d1', .25, 0, { clearcoat: .8 }), 0, 0, 0);
  add(g, new THREE.CylinderGeometry(.04, .05, .27, 12), std('#f6c3d1', .25), 0, .2, 0);
  add(g, lathe([[0, .43], [.4, .43], [.4, .66], [0, .66]], 40), std('#fff3ee', .5), 0, 0, 0);
  add(g, lathe([[0, .66], [.405, .66], [.405, .8], [0, .8]], 40), std('#fbe0e6', .5), 0, 0, 0);
  add(g, new THREE.CylinderGeometry(.41, .41, .02, 40), std('#f2a2b8', .4), 0, .8, 0);
  const cream = std('#fffaf5', .45), sb = std('#e13a52', .35, 0, { clearcoat: .6 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(g, new THREE.SphereGeometry(.05, 10, 8), cream, Math.cos(a) * .36, .83, Math.sin(a) * .36, { s: [1, .8, 1] }); }
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283 + .3, s = add(g, new THREE.ConeGeometry(.075, .13, 10), sb, Math.cos(a) * .26, .9, Math.sin(a) * .26, { r: [Math.PI, 0, 0] });
    add(g, new THREE.SphereGeometry(.03, 6, 5), std('#5f9a58'), Math.cos(a) * .26, .97, Math.sin(a) * .26, { s: [1.6, .3, 1.6] });
  }
  for (let i = 0; i < 18; i++) { const a = R() * 6.283, d = R() * .3; add(g, new THREE.SphereGeometry(.012, 5, 4), std(['#fff', '#cfe3c8', '#e9c6ee'][i % 3], .5), Math.cos(a) * d, .815, Math.sin(a) * d, { cast: false }); }
  return g;
}
export function popcorn() {
  const g = new THREE.Group();
  const st = canvasTex(256, 64, (c, w, h) => { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#fff6ee' : '#ef8fa8'; c.fillRect(i * w / 12, 0, w / 12, h); } });
  add(g, lathe([[0, 0], [.28, 0], [.4, .62], [.43, .64], [.42, .6], [0, .0]], 36), std('#fff', .55, 0, { map: st }), 0, 0, 0);
  add(g, new THREE.TorusGeometry(.415, .012, 6, 40), std('#ef8fa8'), 0, .63, 0, { r: [Math.PI / 2, 0, 0] });
  const R = rng(4), geo = new THREE.IcosahedronGeometry(.085, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (.8 + R() * .4), p.getY(i) * (.8 + R() * .4), p.getZ(i) * (.8 + R() * .4)); geo.computeVertexNormals();
  const im = new THREE.InstancedMesh(geo, std('#fff2cf', .85), 46), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < 40; i++) { const a = R() * 6.283, d = R() * .32; e.set(R() * 3, R() * 3, R() * 3); q.setFromEuler(e); M.compose(new THREE.Vector3(Math.cos(a) * d, .62 + R() * .17 * (1 - d), Math.sin(a) * d), q, new THREE.Vector3().setScalar(.85 + R() * .5)); im.setMatrixAt(i, M); }
  for (let i = 40; i < 46; i++) { const a = R() * 6.283, d = .5 + R() * .5; M.compose(new THREE.Vector3(Math.cos(a) * d, .06, Math.sin(a) * d), q, new THREE.Vector3().setScalar(.8)); im.setMatrixAt(i, M); }
  im.castShadow = true; im.receiveShadow = true; g.add(im); return g;
}
export function cookies() {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [.3, 0], [.4, .03], [.42, .05], [.3, .045], [0, .04]]), std('#fbe3e8', .3, 0, { clearcoat: 1 }), 0, 0, 0);
  const sw = std('#d9a074', .8), pk = std('#f2bccb', .6);
  add(g, rb(.34, .05, .26, .02), sw, -.1, .075, 0, { r: [0, .3, 0] }); add(g, rb(.34, .05, .26, .02), pk, .1, .12, .04, { r: [0, -.2, 0] });
  return g;
}

/* ---------- small decor ---------- */
export function heart(color = '#f08aa8', s = 1) {
  const sh = new THREE.Shape(); sh.moveTo(0, -.5); sh.bezierCurveTo(-.9, .1, -.4, .75, 0, .35); sh.bezierCurveTo(.4, .75, .9, .1, 0, -.5);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: .22, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 5, curveSegments: 20 }); geo.center();
  const m = new THREE.Mesh(geo, std(color, .22, 0, { clearcoat: 1, clearcoatRoughness: .1 })); m.scale.setScalar(.14 * s); m.castShadow = true; const g = new THREE.Group(); g.add(m); return g;
}
export function bow(color = '#f08aa8', s = 1) {
  const g = new THREE.Group(), m = std(color, .35, 0, { clearcoat: .6 });
  for (const k of [-1, 1]) {
    const l = add(g, new THREE.TorusGeometry(.1, .032, 10, 28), m, k * .11, .02, 0, { s: [1.1, 1, .6], r: [0, k * .35, 0] });
    add(g, new THREE.SphereGeometry(.08, 12, 8), m, k * .09, .02, -.01, { s: [1, .8, .35], r: [0, 0, k * .1] });
    add(g, rb(.04, .22, .012, .006, 2), m, k * .06, -.12, 0, { r: [0, 0, k * .28] });
  }
  add(g, new THREE.SphereGeometry(.05, 12, 10), m, 0, .02, .02, { s: [1, 1.1, 1] }); g.scale.setScalar(s); return g;
}
export function giftBox() {
  const g = new THREE.Group(), box = std('#fbd9bd', .5), rib = std('#e98aa8', .35, 0, { clearcoat: .5 });
  add(g, rb(.6, .34, .6, .03), box, 0, .17, 0); add(g, rb(.64, .12, .64, .03), std('#fcc6cf', .5), 0, .38, 0);
  add(g, rb(.08, .5, .66, .01, 2), rib, 0, .27, 0); add(g, rb(.66, .13, .08, .01, 2), rib, 0, .38, 0);
  const b = bow('#e98aa8', 1.2); b.position.set(0, .5, 0); g.add(b); return g;
}
export function perfume() {
  const g = new THREE.Group(), glass = glassMat('#ffd0de', { opacity: .55, roughness: .05 });
  add(g, rb(.3, .38, .2, .05), glass, 0, .22, 0, { cast: true }); add(g, rb(.25, .25, .15, .04), std('#f5a3bd', .15, 0, { transparent: true, opacity: .85 }), 0, .17, 0, { cast: false });
  add(g, rb(.14, .1, .005, .01, 2), std('#fff7f0', .6), 0, .2, .104, { cast: false });
  add(g, new THREE.CylinderGeometry(.05, .06, .05, 16), std('#d9b266', .25, .85), 0, .44, 0);
  add(g, new THREE.SphereGeometry(.08, 20, 16), std('#e9c27a', .2, .9), 0, .54, 0);
  return g;
}
export function bear() {
  const g = new THREE.Group(), fur = std('#e8c4a2', .95), light = std('#f7e4cf', .95), dark = std('#4a3535', .5);
  add(g, new THREE.SphereGeometry(.24, 24, 18), fur, 0, .26, 0, { s: [1, 1.05, .9] });
  add(g, new THREE.SphereGeometry(.15, 20, 14), light, 0, .24, .1, { s: [1, 1.1, .6] });
  const head = new THREE.Group(); head.position.set(0, .56, .01); g.add(head); g.userData.head = head;
  add(head, new THREE.SphereGeometry(.19, 24, 18), fur, 0, 0, 0);
  for (const k of [-1, 1]) {
    add(head, new THREE.SphereGeometry(.07, 14, 10), fur, k * .14, .14, -.01); add(head, new THREE.SphereGeometry(.04, 12, 8), std('#f4b6c4', .9), k * .14, .14, .03, { s: [1, 1, .6] });
    add(head, new THREE.SphereGeometry(.022, 10, 8), dark, k * .07, .035, .17);
  }
  add(head, new THREE.SphereGeometry(.08, 16, 12), light, 0, -.05, .14, { s: [1, .8, .8] }); add(head, new THREE.SphereGeometry(.028, 10, 8), dark, 0, -.025, .21, { s: [1.2, .8, .8] });
  for (const k of [-1, 1]) {
    add(g, new THREE.SphereGeometry(.075, 14, 10), fur, k * .26, .3, .06, { s: [1, 1.5, 1], r: [0, 0, k * .6] });
    add(g, new THREE.SphereGeometry(.09, 14, 10), fur, k * .15, .06, .16, { s: [1, .9, 1.4] });
    add(g, new THREE.SphereGeometry(.05, 10, 8), std('#f4b6c4', .9), k * .15, .06, .27, { s: [1, .9, .5] });
  }
  const b = bow('#f08aa8', .8); b.position.set(0, .4, .13); b.rotation.x = -.2; g.add(b); return g;
}
export function stationery() {
  const g = new THREE.Group(), body = std('#f4a9c0', .35, 0, { clearcoat: .5 });
  add(g, new THREE.CylinderGeometry(.018, .018, .5, 10), body, 0, .02, 0, { r: [0, 0, Math.PI / 2] });
  add(g, new THREE.ConeGeometry(.018, .06, 10), std('#f3dcc4'), .28, .02, 0, { r: [0, 0, -Math.PI / 2] });
  add(g, new THREE.CylinderGeometry(.019, .019, .05, 10), std('#d9b266', .3, .8), -.22, .02, 0, { r: [0, 0, Math.PI / 2] });
  return g;
}
export function magazines() {
  const g = new THREE.Group(), cs = [['spring', '#f5c1cf', '#c7b3e6'], ['bloom', '#cfe3c6', '#f4d4b6'], ['dreamy', '#e1d1f3', '#f6c3d1']];
  cs.forEach(([t, a, b], i) => {
    const m = add(g, rb(.62, .035, .82, .008, 2), std('#fff', .6), (i - 1) * .05, .02 + i * .038, (i - 1) * .02, { r: [0, (i - 1) * .22, 0] });
    const top = add(m, new THREE.PlaneGeometry(.58, .78), std('#fff', .55, 0, { map: coverTexture(t, a, b) }), 0, .0185, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  }); return g;
}
export function planter() {
  const g = new THREE.Group();
  add(g, lathe([[0, 0], [.14, 0], [.2, .24], [.22, .26], [.19, .26], [0, .24]]), std('#fff6ee', .35, 0, { clearcoat: .6 }), 0, 0, 0);
  add(g, new THREE.CircleGeometry(.19, 20), std('#6c4b3a', 1), 0, .24, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  const m = std('#8fb88a', .55, 0, { side: THREE.DoubleSide });
  for (let i = 0; i < 12; i++) { const a = i * 2.4, l = add(g, new THREE.SphereGeometry(.12, 10, 8), m, Math.cos(a) * .1, .38 + (i % 4) * .05, Math.sin(a) * .1, { s: [.45, 1.5, .18] }); l.rotation.set(Math.sin(a) * .7, -a, Math.cos(a) * .7); }
  return g;
}

/* ---------- flat things on the floor ---------- */
export function notebook() {
  const g = new THREE.Group();
  const cov = canvasTex(256, 320, (c, w, h) => { const R = rng(2); c.fillStyle = '#4b4150'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${R() * .35})`; c.fillRect(R() * w, R() * h, 2, 2); } c.fillStyle = '#fbf3ea'; c.beginPath(); c.roundRect(66, 90, 124, 90, 6); c.fill(); c.fillStyle = '#7a6290'; c.font = 'italic 17px Georgia'; c.textAlign = 'center'; c.fillText('guestbook', 128, 128); c.font = '11px Georgia'; c.fillText('for Emma ♥', 128, 152); });
  add(g, rb(.95, .08, 1.25, .02), std('#fff', .7, 0, { map: cov }), 0, .04, 0);
  add(g, new THREE.PlaneGeometry(.2, .01), std('#c9b8e6'), -.46, .085, 0, { cast: false });
  return g;
}
export function envelope() {
  const g = new THREE.Group(), pap = std('#e8d3a8', .7);
  add(g, rb(.9, .035, .6, .01, 2), pap, 0, .02, 0);
  const fl = new THREE.Shape(); fl.moveTo(-.45, .3); fl.lineTo(.45, .3); fl.lineTo(0, -.06); fl.closePath();
  add(g, new THREE.ShapeGeometry(fl), std('#d9bd88', .7, 0, { side: THREE.DoubleSide }), 0, .041, 0, { r: [-Math.PI / 2, 0, 0], cast: false });
  const seal = heart('#c93a5c', 1.15); seal.position.set(0, .06, .0); seal.rotation.x = -Math.PI / 2; seal.scale.z = .5; g.add(seal);
  add(g, new THREE.PlaneGeometry(.4, .09), std('#fff7f0', .6, 0, { map: canvasTex(256, 56, (c, w, h) => { c.fillStyle = '#fff7f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#9a5b72'; c.font = '30px Tajawal, Georgia'; c.textAlign = 'center'; c.fillText('لرتوجتي ♥', w / 2, 38); }) }), 0, .041, .22, { r: [-Math.PI / 2, 0, 0], cast: false });
  return g;
}
export function cdCase() {
  const g = new THREE.Group();
  add(g, rb(1.5, .04, .9, .015, 2), glassMat('#f1e9ff', { opacity: .4 }), 0, .03, 0, { cast: true });
  add(g, new THREE.PlaneGeometry(.74, .84), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(makePhoto(1, 300, 340)), roughness: .6 }), -.37, .056, 0, { r: [-Math.PI / 2, 0, 0], cast: false }).material.map.colorSpace = THREE.SRGBColorSpace;
  add(g, new THREE.CylinderGeometry(.34, .34, .008, 40), std('#fff', .25, .2, { map: discTexture(), clearcoat: 1 }), .39, .052, 0, { cast: false });
  return g;
}
export function frame(photoCanvas, color = '#e8a8b8', w = 1, h = 1.25) {
  const g = new THREE.Group(), inner = new THREE.Group(); inner.rotation.x = -.14; g.add(inner);
  add(inner, rb(w, h, .08, .03), std(color, .4, 0, { clearcoat: .5 }), 0, h / 2 + .05, 0);
  add(inner, new THREE.PlaneGeometry(w * .86, h * .86), std('#fffaf5', .8, 0, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0, h / 2 + .05, .05, { cast: false });
  const t = new THREE.CanvasTexture(photoCanvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; (photoCanvas.ready = photoCanvas.ready || []).push(() => { t.needsUpdate = true; }); if (photoCanvas.loaded) t.needsUpdate = true;
  add(inner, new THREE.PlaneGeometry(w * .7, h * .7), new THREE.MeshStandardMaterial({ map: t, roughness: .4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0, h / 2 + .05, .06, { cast: false });
  add(g, rb(.08, h * .75, .05, .01, 2), std(color, .5), 0, h * .4, -.3, { r: [.45, 0, 0] });
  return g;
}
export function bookRow(titles) {
  const g = new THREE.Group(), cols = [['#8b5fbf', '#f1dca0'], ['#d96a8a', '#f6e2b5'], ['#e0a050', '#5a3010'], ['#5f9a62', '#f1dca0'], ['#c8453d', '#f6e2b5']];
  titles.forEach((t, i) => {
    const [c, c2] = cols[i % 5], h = 1.35 - i * .05, w = .24;
    const spine = canvasTex(64, 256, (cx, ww, hh) => { cx.fillStyle = c; cx.fillRect(0, 0, ww, hh); cx.fillStyle = c2; cx.fillRect(0, 20, ww, 8); cx.fillRect(0, hh - 28, ww, 8); cx.save(); cx.translate(ww / 2 + 4, hh / 2); cx.rotate(-Math.PI / 2); cx.font = '700 19px Tajawal, Georgia'; cx.textAlign = 'center'; cx.fillStyle = '#fff6e8'; cx.fillText(t, 0, 0); cx.restore(); cx.fillStyle = '#fff8'; cx.beginPath(); cx.arc(ww / 2, 56, 7, 0, 7); cx.fill(); });
    const b = add(g, rb(w, h, 1.0, .025, 2), [std(c, .6), std(c, .6), std(c, .6), std(c, .6), std('#fff', .6, 0, { map: spine }), std(c, .6)][4] && std('#fff', .6, 0, { map: spine }), i * (w + .02), h / 2, 0, { r: [0, 0, 0] });
    b.rotation.z = -.025 * i;
  }); return g;
}
export function slipcase() {
  const g = new THREE.Group();
  const dots = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#34344c'; c.fillRect(0, 0, w, h); c.fillStyle = '#d98aa5'; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { c.beginPath(); c.arc(i * 26 + 13 + (j % 2) * 13, j * 26 + 13, 5, 0, 7); c.fill(); } });
  add(g, rb(.8, 1.5, 1.05, .04), std('#fff', .55, 0, { map: dots }), 0, .75, 0);
  add(g, rb(.6, .3, .02, .02), std('#fff7f0', .6), 0, 1.0, .53, { cast: false });
  return g;
}
export function bunting(len, sag = .22, n = 12) {
  const g = new THREE.Group(), cols = ['#6f8a5a', '#c8453d', '#e0a050', '#8b5fbf', '#d96a8a'];
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push(new THREE.Vector3(t * len, -sag * Math.sin(t * Math.PI), 0)); }
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#b79a8c' })));
  const tri = new THREE.Shape(); tri.moveTo(-.1, 0); tri.lineTo(.1, 0); tri.lineTo(0, -.22); tri.closePath(); const tg = new THREE.ShapeGeometry(tri);
  for (let i = 1; i < n; i++) { const t = i / n, m = new THREE.Mesh(tg, std(cols[i % 5], .8, 0, { side: THREE.DoubleSide })); m.position.set(t * len, -sag * Math.sin(t * Math.PI), 0); m.castShadow = true; g.add(m); }
  return g;
}
export function shelfWith(kind) {
  const g = new THREE.Group();
  add(g, rb(3.6, .09, .55, .02), std('#5a3f32', .6), 0, 0, 0);
  const R = rng(kind), cols = ['#b45a74', '#6f5aa0', '#d9a25a', '#5f9a62', '#c8683d', '#8a6fb8'];
  let x = -1.6; for (let i = 0; i < 9; i++) { const w = .1 + R() * .08, h = .38 + R() * .22; add(g, rb(w, h, .34, .01, 2), std(cols[i % 6], .7), x + w / 2, .045 + h / 2, -.05, { r: [0, 0, (i === 8 ? .22 : 0)] }); x += w + .01; }
  const jar = (jx) => { add(g, new THREE.CylinderGeometry(.12, .12, .3, 18), glassMat('#fff', { opacity: .3 }), jx, .2, .0, { cast: false }); add(g, new THREE.CylinderGeometry(.1, .1, .18, 18), std('#f8e2d0', .8), jx, .15, 0); add(g, new THREE.CylinderGeometry(.125, .125, .04, 18), std('#d9b266', .3, .6), jx, .37, 0); };
  jar(.5); jar(.85);
  const pl = planter(); pl.scale.setScalar(.8); pl.position.set(1.4, .045, 0); g.add(pl);
  return g;
}
