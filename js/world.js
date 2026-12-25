import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import * as M from './models.js?v=7';
import { std, add, rb, lathe, glassMat, PAL } from './models.js?v=7';
import { IPodOS } from './ipod.js?v=7';
import { MeshoptDecoder } from './vendor/meshopt_decoder.module.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { canvasTex, wallTexture, floorTexture, glowTexture, makePhoto, photoCanvas, onReady, rng } from './art.js?v=7';
import { CONFIG } from './config.js?v=7';
import * as T from './texts.js?v=7';

const ease = t => 1 - Math.pow(1 - t, 3);
const back = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export function buildWorld(renderer, scene, { mobile = false, dvdVideo = null } = {}) {
  const W = { acts: [], photos: [], upd: [], reveal: [], candles: [] };
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.background = new THREE.Color('#2a1322');

  /* ---- lights: soft ambient + warm key + rosy fill + candle glows ---- */
  scene.add(new THREE.HemisphereLight('#ffd3e4', '#5a2a45', .3));
  const key = new THREE.DirectionalLight('#ffc48a', .5); key.position.set(5, 8, 6); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); key.shadow.radius = 6; key.shadow.bias = -.0004; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 24 }); scene.add(key);
  const fill = new THREE.PointLight('#ff8fc0', 3.2, 12, 2); fill.position.set(-1.5, 2.4, 2.5); scene.add(fill);
  const lamp = new THREE.PointLight('#ffc888', 5, 10, 2); lamp.position.set(.6, 3.0, -1.2); scene.add(lamp);

  /* ---- room shell ---- */
  const wt = wallTexture(), wm = std('#ffffff', .9, 0, { map: wt, color: '#ffffff', emissive: '#b0587a', emissiveMap: wt, emissiveIntensity: .03, envMapIntensity: .2 });
  const wA = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 5), wm); wA.position.set(.3, 2.5, -3.2); wA.receiveShadow = true; scene.add(wA);
  const wB = wA.clone(); wB.rotation.y = Math.PI / 2; wB.position.set(-3.2, 2.5, .3); scene.add(wB);
  const ft = floorTexture();
  add(scene, rb(7.2, .3, 7.2, .12), std('#b9aea4', .75, 0, { map: ft }), .3, -.15, .3);
  for (const [x, z, r] of [[.3, -3.15, 0], [-3.15, .3, Math.PI / 2]]) {
    const base = add(scene, rb(7.2, .2, .1, .03), std('#c8708f', .6), x, .1, z, { cast: false }); base.rotation.y = r;
    const rail = add(scene, rb(7.2, .14, .14, .04), std('#c8708f', .6), x, 4.55, z, { cast: false }); rail.rotation.y = r;
  }
  for (const [x, z, r] of [[.3, -3.1, 0], [-3.1, .3, Math.PI / 2]]) { const s = M.shelfWith(r ? 2 : 1); s.position.set(x, 3.85, z + (r ? 0 : .27)); if (r) { s.position.set(x + .27, 3.85, z); } s.rotation.y = r; scene.add(s); }

  /* ---- string lights ---- */
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), bulbGeo = new THREE.SphereGeometry(.045, 10, 8), glowMap = glowTexture('255,200,120');
  const lights = [];
  [[-3.15, 3.55, -3.1, 3.75, 3.4, -3.1], [-3.1, 3.55, -3.1, -3.1, 3.4, 3.7]].forEach(([x1, y1, z1, x2, y2, z2]) => {
    const pts = []; for (let i = 0; i <= 44; i++) { const t = i / 44; pts.push(new THREE.Vector3(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t - .32 * Math.abs(Math.sin(t * 6.283 * 1.0)), z1 + (z2 - z1) * t)); }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#b79a8c' })));
    for (let i = 2; i < 44; i += 3) {
      const b = new THREE.Mesh(bulbGeo, bulbMat); b.position.copy(pts[i]); scene.add(b);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .75 })); s.scale.set(.5, .5, 1); s.position.copy(pts[i]); scene.add(s); lights.push(s);
    }
  });
  [[-2.6, 3.3, -2.8], [0, 3.2, -2.9], [2.8, 3.3, -2.8], [-2.9, 3.3, 0], [-2.9, 3.3, 2.6]].forEach(([x, y, z]) => { const l = new THREE.PointLight('#ffc27a', 2.2, 5, 2); l.position.set(x, y, z); scene.add(l); });
  W.upd.push(t => lights.forEach((s, i) => { s.material.opacity = .62 + .18 * Math.sin(t * 1.6 + i * 1.3); }));

  /* ---- wall polaroids ---- */
  [[.7, 2.75, -3.17, 0, 0, .06], [2.0, 3.0, -3.17, 0, 2, -.08], [-3.17, 2.6, .5, Math.PI / 2, 1, .05], [-3.17, 3.0, 1.9, Math.PI / 2, 3, -.06], [-1.3, 2.8, -3.17, 0, 4, -.05], [-3.17, 2.7, 3.1, Math.PI / 2, 5, .07]].forEach(([x, y, z, ry, i, rz]) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0, ry, rz); scene.add(g);
    add(g, rb(.52, .6, .02, .006, 2), std('#fffaf5', .8), 0, 0, 0);
    const pc = photoCanvas(CONFIG.wall[i].src, 336, 320, { fy: CONFIG.wall[i].fy }), t = new THREE.CanvasTexture(pc); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; onReady(pc, () => { t.needsUpdate = true; });
    add(g, new THREE.PlaneGeometry(.42, .4), new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 0, .05, .012, { cast: false });
    add(g, rb(.16, .05, .01, .003, 1), std('#ffb3cf', .5, 0, { transparent: true, opacity: .85 }), 0, .3, .015, { cast: false, r: [0, 0, .1] });
    add(g, new THREE.PlaneGeometry(.62, .7), new THREE.MeshBasicMaterial({ visible: false }), 0, 0, .03, { cast: false }); // bigger tap area
    Object.assign(g.userData, { act: 'photo', label: 'شوفي الصورة ♡', photo: CONFIG.wall[i].src, hs: 1, hov: 1 }); W.acts.push(g); (W.photoActs = W.photoActs || []).push(g);
  });

  /* ---- stage: everything on the floor, local +x = screen right, +z = toward viewer ---- */
  const G = new THREE.Group(); G.position.set(-1.7, 0, -1.7); G.rotation.y = Math.PI / 4; scene.add(G); W.stage = G;
  const register = (o, delay, act, label) => {
    o.userData.base = o.position.y; o.userData.delay = delay; o.userData.rs = 0; o.scale.setScalar(.001); W.reveal.push(o);
    if (act) { o.userData.act = act; o.userData.label = label; o.userData.hs = 1; o.userData.hov = 0; o.traverse(m => { if (m.isMesh && m.material.emissive && !m.material.map?.isVideoTexture) m.material = m.material.clone(); }); W.acts.push(o); }
    return o;
  };
  const place = (o, x, z, ry = 0, delay = 0, act = null, label = '') => { o.position.x = x; o.position.z = z; o.rotation.y = ry; G.add(o); return register(o, delay, act, label); };
  const mount = (o, x, y, z, ry, delay, act = null, label = '') => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return register(o, delay, act, label); };

  // photos (default + user)
  CONFIG.ipodPhotos.forEach(p => W.photos.push({ src: photoCanvas(p.src, 640, 440, { fit: 'contain' }), caption: p.caption }));

  const dvd = buildPlayer(W, dvdVideo); place(dvd.group, 0, 1.15, -.12, .2, 'dvd', 'افتحي الآيبود');
  // the star picture stands right behind the iPod
  { const st = new THREE.TextureLoader().load('assets/img/star.png'); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 8;
    const g = new THREE.Group(), w = 2.0, h = w * 573 / 600;
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: st, transparent: true, alphaTest: .05, side: THREE.DoubleSide, toneMapped: false }));
    pm.position.y = h / 2 + .06; pm.rotation.x = -.1; g.add(pm);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('255,150,200'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55 })); glow.scale.set(3.2, 3.2, 1); glow.position.set(0, h / 2 + .06, -.05); g.add(glow);
    place(g, 0, -1.0, 0, .3).userData.hideDvd = true; }
  // books live on a wall-mounted shelf on the left wall, far from the DVD
  const wallShelf = new THREE.Group(); wallShelf.userData.sc = 1;
  add(wallShelf, rb(2.5, .09, .8, .03), std('#dcc3ab', .6), 0, 0, .4);
  for (const k of [-1, 1]) add(wallShelf, rb(.08, .16, .6, .02, 2), std('#c9ad94', .6), k * .9, -.12, .32, { cast: false });
  const slip = M.slipcase(); slip.scale.set(.5, .5, .42); slip.position.set(-.85, .045, .38); wallShelf.add(slip);
  const books = M.bookRow(['السنين الحلوة', 'لحظاتنا', 'احنا', 'دايم']); books.scale.set(.85, .72, .42); books.position.set(-.35, .045, .38); wallShelf.add(books);
  const shPl = M.planter(); shPl.scale.setScalar(.8); shPl.position.set(.95, .045, .35); wallShelf.add(shPl);
  mount(wallShelf, -3.17, 2.15, -.9, Math.PI / 2, .35, 'scrap', 'ذكرياتنا');
  const fr = place(M.frame(photoCanvas(CONFIG.wall[0].src, 420, 525, { fy: .2 }), '#ff7fa8'), -1.6, .45, .25, .55, 'photo', 'شوفي الصورة ♡'); fr.userData.photo = CONFIG.wall[0].src; fr.scale.setScalar(.001);
  const vase = place(new THREE.Group(), 2.7, 1.45, 0, .6, 'vase', 'شمي الورد'); vase.userData.hideDvd = true; loadBouquet(vase);
  const c1 = M.candle('#efc9a8', .62, .09, true), c2 = M.candle('#fff0d6', .34, .08, true), c3 = M.candle('#d9a86a', .24, .07, false);
  const cg = new THREE.Group(); const dish = M.candleDish(); cg.add(dish); [[c1, -.05, -.02], [c2, .12, .1], [c3, -.1, .13]].forEach(([c, x, z]) => { c.position.set(x, .035, z); cg.add(c); W.candles.push(c); });
  place(cg, 1.1, 2.6, 0, .7, 'candle', 'شمعتنا').userData.hideDvd = true;
  const cl1 = new THREE.PointLight('#ff9a4a', 12, 9, 2); cl1.castShadow = true; cl1.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024); cl1.shadow.bias = -.002; cl1.shadow.radius = 5; G.add(cl1); W.candleLight = cl1; cl1.position.set(1.1, 1.0, 2.6);
  place(M.cake(), 3.6, 3.0, 0, .95);
  place(M.envelope(), -.9, 3.0, -.35, .9, 'letter', 'رسالة لج');
  place(M.notebook(), -2.6, 2.3, .25, .95, 'guest', 'دفتر الضيوف');
  const ma = place(new THREE.Group(), 2.1, 2.5, 0, 1.05, 'matcha', 'بالعافية');
  new GLTFLoader().load('assets/models/matcha_cat.glb', gl => {
    const m = gl.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.material && o.material.map) o.material.map.anisotropy = 8; } });
    let b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3()); m.scale.setScalar(1.15 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(m); const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b.min.y, -c.z); ma.add(m);
  });
  // a little note with its red wax seal + the seal stamp lying next to it (trimmed from seal_and_letter.glb, see README credits)
  const nt = place(new THREE.Group(), -1.5, 1.85, -.25, 1.1, 'note', CONFIG.note1.label);
  new GLTFLoader().load('assets/models/note_stamp.glb', gl => {
    const m = gl.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; o.material.envMapIntensity = .6; } });
    let b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3()); m.scale.setScalar(1.1 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(m); const c = b.getCenter(new THREE.Vector3()); m.position.set(-c.x, -b.min.y + .006, -c.z); nt.add(m);
  });

  // letter 2: the black airmail envelope (letter_envelope.glb). The model stands upright, so it is laid flat with the stamps facing up.
  const nt2 = place(new THREE.Group(), .6, 3.4, .28, 1.25, 'note2', CONFIG.note2.label); nt2.userData.hlI = .07;
  new GLTFLoader().load('assets/models/letter_envelope.glb', gl => {
    const m = gl.scene; const dead = [];
    m.traverse(o => { if (o.isMesh) { if (o.material && o.material.name === 'LetterFREE__0') { dead.push(o); return; } o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; o.material.envMapIntensity = .7; } });
    dead.forEach(o => o.parent.remove(o)); // the paper sheet is inside the closed envelope, never seen
    const flat = new THREE.Group(); flat.add(m); flat.rotation.x = -Math.PI / 2; // front (+z) -> up, top edge -> away from her
    let b = new THREE.Box3().setFromObject(flat), sz = b.getSize(new THREE.Vector3()); flat.scale.setScalar(1.15 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(flat); const c = b.getCenter(new THREE.Vector3()); flat.position.set(-c.x, -b.min.y + .006, -c.z); nt2.add(flat);
  });

  // letter 3: the matte black envelope with the black star seal (black_envelope.glb). The file already lies flat, face up, flap edge away from her.
  const nt3 = place(new THREE.Group(), -2.1, 3.45, -.3, 1.15, 'note3', CONFIG.note3.label); nt3.userData.hlI = .07;
  new GLTFLoader().load('assets/models/black_envelope.glb', gl => {
    const m = gl.scene;
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; o.material.envMapIntensity = .7; } });
    const flat = new THREE.Group(); flat.add(m);
    let b = new THREE.Box3().setFromObject(flat), sz = b.getSize(new THREE.Vector3()); flat.scale.setScalar(1.05 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(flat); const c = b.getCenter(new THREE.Vector3()); flat.position.set(-c.x, -b.min.y + .006, -c.z); nt3.add(flat);
  });

  // letter 4: the little ivory pick-up envelope (PickUpPack_Part_1_Envelope.fbx -> pickup_envelope.glb). The FBX has no materials, so the paper and the rose wax seal are made here.
  // It lies flat on the table with the flap edge away from her. Words: texts.js -> note4.
  const nt4 = place(new THREE.Group(), 2.3, 3.85, -.2, 1.55, 'note4', CONFIG.note4.label); nt4.userData.hlI = .08;
  new GLTFLoader().load('assets/models/pickup_envelope.glb', gl => {
    const m = gl.scene, paper = std('#f3e5cd', .82, 0, { envMapIntensity: .6 });
    m.traverse(o => { if (o.isMesh) { o.material = paper; o.castShadow = o.receiveShadow = true; } });
    // wax seal on the flap tip (model units are metres: the envelope is ~14 mm wide, the tip sits at y -2.05 mm, z 19.2 mm; +x is the face that ends up on top)
    const wax = std('#c2335a', .32, 0, { clearcoat: 1, clearcoatRoughness: .25, envMapIntensity: .8 });
    const sealG = new THREE.Group(); sealG.position.set(.0008, -.00205, .01916); sealG.rotation.z = -Math.PI / 2; m.add(sealG);
    add(sealG, new THREE.CylinderGeometry(.0016, .0018, .0008, 32), wax, 0, 0, 0, { cast: true });
    add(sealG, new THREE.TorusGeometry(.00145, .00028, 8, 32), wax, 0, .0004, 0, { r: [Math.PI / 2, 0, 0], cast: false });
    // stand the model on its face: local +x -> up, local +y (flap edge) -> away from her
    const flat = new THREE.Group(); flat.add(m);
    flat.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)));
    flat.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(flat), sz = b.getSize(new THREE.Vector3()); flat.scale.setScalar(1.1 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(flat); const c = b.getCenter(new THREE.Vector3()); flat.position.set(-c.x, -b.min.y + .006, -c.z); nt4.add(flat);
  });

  // letter 5: the glowing lilies. glowing_lilies.py (pygame ASCII-art lilies in smoke, by diamondart.dev) is baked into assets/media/glowing_lilies.mp4 (4 s intro, then it loops seamlessly from 4.0 s).
  // It plays on a little standing screen on the left of the table. Tap it -> sealed letter 5. Words: texts.js -> note5.
  const lil = place(new THREE.Group(), -2.5, 1.0, .3, 1.45, 'note5', CONFIG.note5.label); lil.userData.hideDvd = true; lil.userData.hlI = .08;
  const lv = document.createElement('video'); lv.src = 'assets/media/glowing_lilies.mp4'; lv.muted = true; lv.loop = false; lv.playsInline = true; lv.preload = 'auto'; lv.setAttribute('playsinline', '');
  const lvTex = new THREE.VideoTexture(lv); lvTex.colorSpace = THREE.SRGBColorSpace;
  const lvPlay = () => { if (lv.paused) lv.play().catch(() => { }); };
  lvPlay(); addEventListener('pointerdown', lvPlay, { capture: true }); document.addEventListener('visibilitychange', lvPlay);
  W.upd.push(() => { if (lv.duration && lv.currentTime > lv.duration - .1) { lv.currentTime = 4; lvPlay(); } });
  { const SW = .72, SH = SW * 16 / 9, dark = std('#1c1218', .45, .25);
    add(lil, rb(.7, .06, .42, .02), std('#2a1822', .5, .2), 0, .03, 0);                    // foot
    const stand = new THREE.Group(); stand.position.set(0, .06, 0); stand.rotation.x = -.1; lil.add(stand); // leans back a little
    add(stand, rb(SW + .1, SH + .1, .06, .03), dark, 0, (SH + .1) / 2, 0);                  // bezel
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: lvTex, toneMapped: false })); scr.position.set(0, (SH + .1) / 2, .032); stand.add(scr);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('255,100,170'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .3 })); halo.scale.set(SW * 2.5, SH * 1.5, 1); halo.position.set(0, (SH + .1) / 2, -.06); halo.raycast = () => { }; stand.add(halo);
    const lp = new THREE.PointLight('#ff7ab8', .9, 3.2); lp.position.set(0, SH * .6, .55); stand.add(lp);
    add(lil, new THREE.BoxGeometry(SW + .3, SH + .3, .6), new THREE.MeshBasicMaterial({ visible: false }), 0, (SH + .2) / 2, 0, { cast: false }); } // bigger tap area

  // gift boxes (letters 6 and 7). Tap one: the lid pops off, little stars pour out, then its sealed letter opens. Words: texts.js -> note6 / note7.
  const makeGift = (act, label, x, z, ry, delay, url, prep) => {
  const gift = place(new THREE.Group(), x, z, ry, delay, act, label); gift.userData.hlI = .07;
  const gIn = new THREE.Group(); gIn.scale.setScalar(.8); gift.add(gIn);
  const GS = { open: false, t0: 0, now: 0 }; let lidPv = null;
  add(gift, new THREE.BoxGeometry(1.15, 1.35, 1.15), new THREE.MeshBasicMaterial({ visible: false }), 0, .62, 0, { cast: false }); // tap area
  new GLTFLoader().load(url, gl => {
    const m = prep ? prep(gl.scene) : gl.scene; m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.envMapIntensity = .8; } });
    const body = m.getObjectByName('body'), lid = m.getObjectByName('lid');
    lidPv = new THREE.Group(); lidPv.rotation.order = 'YXZ'; lidPv.position.set(0, .87, 0); lid.position.set(0, -.87, 0); lidPv.add(lid); gIn.add(body, lidPv);
  });
  { // inside of the box: floor + a golden glow that wakes up when the lid comes off
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.18), new THREE.MeshStandardMaterial({ color: '#3a1030', emissive: '#4a1238', roughness: .9, side: THREE.DoubleSide })); floor.rotation.x = -Math.PI / 2; floor.position.y = .06; gIn.add(floor);
    const bed = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('255,170,215'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); bed.scale.set(1.9, 1.9, 1); bed.position.y = .95; gIn.add(bed);
    const gl2 = new THREE.PointLight('#ffa8d4', 0, 3.4); gl2.position.set(0, 1.1, 0); gIn.add(gl2);
    // the stars: lots of little copies of the big pink "رتوجتيي is the best" star (assets/img/star.png), all hidden inside the box until it opens. Own tiny shader = per-star fade, size and spin.
    const SN = 320, stex = new THREE.TextureLoader().load('assets/img/star.png'); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 4;
    const pos = new Float32Array(SN * 3), alp = new Float32Array(SN), siz = new Float32Array(SN), rot = new Float32Array(SN), base = [];
    const R = rng(77); for (let i = 0; i < SN; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * .5; siz[i] = .24 + R() * .22; base.push({ bx: Math.cos(a) * r, bz: Math.sin(a) * r, by: .12 + R() * .7, H: .3 + R() * 1.5, sp: .08 + R() * .14, ph: R(), dl: R() * 1.8, tw: R() * 6, spin: (R() - .5) * 2.2 }); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); sg.setAttribute('aA', new THREE.BufferAttribute(alp, 1)); sg.setAttribute('aS', new THREE.BufferAttribute(siz, 1)); sg.setAttribute('aR', new THREE.BufferAttribute(rot, 1));
    const sMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: stex }, uScale: { value: 400 } },
      vertexShader: 'attribute float aA; attribute float aS; attribute float aR; varying float vA; varying float vR; uniform float uScale; void main(){ vA=aA; vR=aR; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aS*uScale/-mv.z; gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'uniform sampler2D map; varying float vA; varying float vR; void main(){ vec2 p=gl_PointCoord-.5; float c=cos(vR), s=sin(vR); p=vec2(c*p.x-s*p.y, s*p.x+c*p.y)+.5; if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) discard; vec4 t=texture2D(map, vec2(p.x,1.-p.y)); gl_FragColor=vec4(t.rgb*(.8+.4*vA), t.a*vA); if(gl_FragColor.a<.01) discard;\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' });
    const stars = new THREE.Points(sg, sMat); stars.frustumCulled = false; stars.raycast = () => { }; bed.raycast = () => { }; gIn.add(stars); // glows + stars are not clickable (only the box is)
    const bs = new THREE.Vector2();
    const sm = x => x * x * (3 - 2 * x), cl = x => Math.min(1, Math.max(0, x));
    W.upd.push(t => {
      GS.now = t; const ts = GS.open ? t - GS.t0 : -1, ok = GS.open ? sm(cl(ts / .9)) : 0;
      bed.material.opacity = ok * (.5 + .08 * Math.sin(t * 2)); gl2.intensity = ok * 1.1;
      for (let i = 0; i < SN; i++) {
        const s = base[i], go = ts - s.dl, k = i * 3;
        if (go <= 0) { pos[k] = s.bx; pos[k + 1] = s.by; pos[k + 2] = s.bz; alp[i] = 0; continue; }
        const u = go * s.sp + s.ph, p = u - Math.floor(u), e = 1 - (1 - p) * (1 - p), spread = 1 + p * .9, w = Math.sin(u * 6.283 + s.tw) * .06 * p;
        pos[k] = s.bx * spread + w; pos[k + 1] = s.by + (.95 + s.H - s.by) * e; pos[k + 2] = s.bz * spread + Math.cos(u * 6.283 + s.tw) * .06 * p;
        const b = Math.pow(Math.sin(Math.PI * p), .6) * (.72 + .28 * Math.sin(t * 5 + s.tw * 3)) * cl(go / .4);
        alp[i] = Math.min(1, b * 1.15); rot[i] = s.tw + go * s.spin + Math.sin(t * 1.5 + s.tw) * .25;
      }
      sg.attributes.position.needsUpdate = true; sg.attributes.aA.needsUpdate = true; sg.attributes.aR.needsUpdate = true; renderer.getDrawingBufferSize(bs); sMat.uniforms.uScale.value = bs.y * .5;
      if (lidPv) { // lid: little shake -> lifts up -> flies to the right and lands on its side next to the box
        let x = 0, y = .87, rz = 0, ry = 0;
        if (ts >= 0) {
          if (ts < .3) { rz = Math.sin(ts * 55) * .035 * (ts / .3); }
          else if (ts < .85) { const e2 = 1 - Math.pow(1 - (ts - .3) / .55, 3); y = .87 + .55 * e2; rz = -.18 * e2; }
          else { const u = Math.min(1, (ts - .85) / .75), e3 = sm(u); x = .78 * e3; y = 1.42 + (.66 - 1.42) * u * u + Math.sin(Math.PI * u) * .3; rz = -.18 + (-Math.PI / 2 + .18) * e3; ry = .28 * e3; if (u >= 1) { const q = ts - 1.6; y = .66 + Math.max(0, Math.sin(q * 14)) * .05 * Math.exp(-q * 7); } }
        }
        lidPv.position.set(x, y, 0); lidPv.rotation.set(0, ry, rz);
      }
    });
  }
  return { gift, open() { if (GS.open) return 250; GS.open = true; GS.t0 = GS.now; return 4800; } };
  };
  // gift_box_2.glb is one piece: cut it into body + lid at the lid's lower edge, and size it like the first box
  const splitBox = src => {
    src.updateMatrixWorld(true);
    const out = new THREE.Group(), body = new THREE.Group(), lid = new THREE.Group(); body.name = 'body'; lid.name = 'lid';
    src.traverse(o => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
      const p = g.attributes.position;
      for (const [part, isLid] of [[body, false], [lid, true]]) {
        const keep = [];
        for (let i = 0; i < p.count; i += 3) if ((Math.min(p.getY(i), p.getY(i + 1), p.getY(i + 2)) > 1.45) === isLid) keep.push(i, i + 1, i + 2);
        if (!keep.length) continue;
        const ng = new THREE.BufferGeometry();
        for (const [name, a] of Object.entries(g.attributes)) {
          const arr = new Float32Array(keep.length * a.itemSize);
          keep.forEach((v, n) => { for (let c = 0; c < a.itemSize; c++) arr[n * a.itemSize + c] = a.getComponent(v, c); });
          ng.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
        }
        const mesh = new THREE.Mesh(ng.scale(.54, .54, .54).translate(0, .035, 0), o.material.clone()); mesh.material.side = THREE.DoubleSide; mesh.material.map = null;
        mesh.material.color.set(o.material.color.b > o.material.color.r ? '#f7a8cb' : '#d93d88'); part.add(mesh); // all pink: box light, ribbon deep
      }
    });
    out.add(body, lid); return out;
  };
  const gifts = {
    note6: makeGift('note6', CONFIG.note6.label, -.6, 4.0, .35, 1.6, 'assets/models/gift_box_split.glb'),
    note7: makeGift('note7', CONFIG.note7.label, .85, 4.5, -.3, 1.7, 'assets/models/gift_box_2.glb', splitBox), // "Gift box" by Kyn, CC BY 4.0
  };
  W.giftOpen = act => gifts[act].open();

  // MP3 player (mp3_player.glb): lies flat on the table; tapping it plays her voice recording (CONFIG.voice.src), see js/ui.js -> makeVoice
  const mp3 = place(new THREE.Group(), 1.55, .45, -.45, 1.35, 'voice', T.voiceMsg.tip); mp3.userData.hideDvd = true; mp3.userData.hlI = .12;
  const mp3Glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('255,140,190'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })); mp3Glow.scale.set(1.9, 1.9, 1); mp3Glow.position.y = .18; mp3.add(mp3Glow);
  let mp3Flat = null;
  new GLTFLoader().load('assets/models/mp3_player.glb', gl => {
    const m = gl.scene;
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.map) o.material.map.anisotropy = 8; o.material.envMapIntensity = .6; } });
    // the file's own node transforms already lay it flat, face up, top edge pointing away from her
    const flat = new THREE.Group(); flat.add(m);
    let b = new THREE.Box3().setFromObject(flat), sz = b.getSize(new THREE.Vector3()); flat.scale.setScalar(1.45 / Math.max(sz.x, sz.z));
    b = new THREE.Box3().setFromObject(flat); const c = b.getCenter(new THREE.Vector3()); flat.position.set(-c.x, -b.min.y + .006, -c.z);
    mp3Flat = flat; mp3Flat.userData.y0 = flat.position.y; mp3.add(flat);
  });
  W.voicePlaying = false;
  W.upd.push((t, dt) => {
    const k = W.voicePlaying ? 1 : 0, m = mp3Glow.material;
    m.opacity += ((k ? .35 + .25 * Math.sin(t * 5) : 0) - m.opacity) * Math.min(1, dt * 6);
    if (mp3Flat) { const y0 = mp3Flat.userData.y0; mp3Flat.position.y += ((y0 + (k ? .03 + .012 * Math.sin(t * 5) : 0)) - mp3Flat.position.y) * Math.min(1, dt * 8); }
  });

  // petals
  const R = rng(21), pg = new THREE.CircleGeometry(.06, 8), pm = [std('#f4a9be', .7, 0, { side: THREE.DoubleSide }), std('#fbd7df', .7, 0, { side: THREE.DoubleSide })];
  const petals = new THREE.Group(); G.add(petals);
  for (let i = 0; i < 10; i++) { const p = new THREE.Mesh(pg, pm[i % 2]); p.position.set(-3 + R() * 6.4, .012 + R() * .004, -1 + R() * 4.6); p.rotation.x = -Math.PI / 2; p.rotation.z = R() * 6; p.scale.set(1, .7 + R() * .5, 1); p.receiveShadow = true; petals.add(p); }

  // bunting along the two front edges
  const b1 = M.bunting(7.0, .25, 14); b1.position.set(-2.95 + .0, .02, 3.92); b1.rotation.y = Math.PI / 2; b1.rotation.set(0, 0, 0);
  const bw1 = new THREE.Group(); bw1.position.set(3.88, -.02, -3.0); bw1.rotation.y = Math.PI / 2; bw1.add(M.bunting(6.9, .3, 14)); scene.add(bw1);
  const bw2 = new THREE.Group(); bw2.position.set(-3.0, -.02, 3.88); bw2.add(M.bunting(6.9, .3, 14)); scene.add(bw2);

  // floating dust / sparkles
  const N = mobile ? 70 : 140, pos = new Float32Array(N * 3), seed = [];
  for (let i = 0; i < N; i++) { pos.set([-3 + R() * 7, .3 + R() * 4, -3 + R() * 7], i * 3); seed.push(R() * 6.28); }
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pgeo, new THREE.PointsMaterial({ map: glowTexture('255,214,170'), size: .07, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); scene.add(pts);
  W.upd.push(t => { const a = pgeo.attributes.position; for (let i = 0; i < N; i++) { a.setY(i, a.getY(i) + Math.sin(t * .4 + seed[i]) * .0008 + .0006); a.setX(i, a.getX(i) + Math.cos(t * .3 + seed[i]) * .0006); if (a.getY(i) > 4.6) a.setY(i, .2); } a.needsUpdate = true; });

  /* ---- click fx + per-frame animation ---- */
  W.poke = (o, t) => {
    o.userData.fx = t;
    if (o.userData.act === 'candle') { const on = !W.candles[0].userData.lit; W.candles.forEach(c => { c.userData.lit = on; }); }
  };
  W.dvdF = 0; W.dvdTarget = 0;
  W.upd.push((t, dt) => {
    W.dvdF += (W.dvdTarget - W.dvdF) * Math.min(1, dt * 5);
    for (const g of W.photoActs || []) { g.userData.hov += (g.userData.hs - g.userData.hov) * Math.min(1, dt * 10); g.scale.setScalar(g.userData.hov); }
    for (const o of W.reveal) {
      const k = Math.min(1, Math.max(0, (t - W.revealT - o.userData.delay) / .9)); o.userData.rs = W.revealT < 0 ? 0 : (k <= 0 ? .001 : back(k));
      let s = o.userData.rs * (o.userData.hideDvd ? 1 - W.dvdF * .999 : 1); if (o.userData.act) { o.userData.hov += ((o.userData.hs - o.userData.hov) * Math.min(1, dt * 10)); s *= o.userData.hov || 1; }
      if (o.userData.act) { /* hover scale default 1 */ }
      o.scale.setScalar(Math.max(.001, s * (o.userData.sc || 1)));
      let fx = 0, dy = 0, rz = 0; const f = o.userData.fx; if (f !== undefined) { const u = t - f; if (u < 1.2) { fx = Math.exp(-u * 3.5) * Math.sin(u * 16); } else o.userData.fx = undefined; }
      if (o.userData.act === 'heart' || o.userData.float) { dy = .05 + Math.sin(t * 1.6) * .05; o.rotation.y = t * .6; }
      o.position.y = (o.userData.base || 0) + dy + Math.abs(fx) * .08; o.rotation.z = fx * .08;
      if (o.userData.act === 'vase' && o.children[0]?.userData.flowers) { const fl = o.children[0].userData.flowers; fl.rotation.z = Math.sin(t * 1.1) * .012 + fx * .06; fl.rotation.x = Math.cos(t * .9) * .01; }
      if (o.userData.act === 'bear') { const hd = o.children[0]?.userData.head; if (hd) { hd.rotation.z = Math.sin(t * 1.3) * .04 + fx * .35; } }
    }
    let on = false;
    W.candles.forEach((c, i) => { const u = c.userData; const fl = u.flame; fl.visible = u.lit; if (u.lit) { on = true; const f = .94 + Math.sin(t * 9 + i * 2) * .05 + Math.sin(t * 17 + i) * .03; fl.scale.set(1 / Math.sqrt(f), f, 1 / Math.sqrt(f)); fl.rotation.z = Math.sin(t * 3 + i) * .06; u.glow.material.opacity = .6 + (f - .94) * 3; } });
    W.candleLight.intensity += ((on ? 12 + Math.sin(t * 11) * .5 + Math.sin(t * 23) * .3 : 0) - W.candleLight.intensity) * Math.min(1, dt * 6);
  });
  W.revealT = -1; W.startReveal = t => { W.revealT = t; };
  W.dvd = dvd.api; W.dvdGroup = dvd.group; W.update = (t, dt) => { W.upd.forEach(f => f(t, dt)); dvd.api.update(t, dt); };
  W.matchaPop = o => o;
  return W;
}

/* ================= iPod player (user-supplied GLB, lying on the table) ================= */
function buildPlayer(W, videoUrl) {
  const g = new THREE.Group(), SC = 1.65;
  const cv = document.createElement('canvas'); cv.width = 640; cv.height = 440; const cx = cv.getContext('2d');
  const canTex = new THREE.CanvasTexture(cv); canTex.colorSpace = THREE.SRGBColorSpace; canTex.flipY = false; canTex.anisotropy = 8;
  const screenMat = new THREE.MeshBasicMaterial({ map: canTex, toneMapped: false, color: '#ffffff' });
  screenMat.color.setScalar(1.25);
  const screenLight = new THREE.PointLight('#cfe0ff', 0, 3.5, 2); g.add(screenLight);
  const A = { mode: 'idle', t0: 0, playing: true, slide: 0, lastAdv: 0, prev: -1, slideT: 0, photo: 0, video: null, vtex: null, vids: [], vi: -1, onChange: () => { }, ready: false, os: null, host: null };
  const centre = new THREE.Vector3(0, .05, 0), wheelC = new THREE.Vector3(0, .05, .3); let wheelR = .4;
  new GLTFLoader().load('assets/models/ipod.glb', gl => {
    const m = gl.scene, lean = new THREE.Group(); lean.add(m); m.rotation.y = -Math.PI / 2; lean.rotation.x = -Math.PI / 2; lean.scale.setScalar(SC);
    let body = null, wheel = null;
    m.traverse(o => {
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      if (o.name === 'earphones' || o.name === 'wire') { o.visible = false; return; }
      if (o.name === 'ipod') body = o; if (o.name === 'ipod_menu') wheel = o;
      if (o.name === 'art') { o.material.map?.dispose(); o.material = screenMat; o.castShadow = false; return; }
      o.material = o.material.clone(); o.material.envMapIntensity = .6; o.material.color.multiplyScalar(.8);
    });
    lean.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(body), c = bb.getCenter(new THREE.Vector3());
    lean.position.set(-c.x, -bb.min.y + .012, -c.z); lean.updateMatrixWorld(true); g.add(lean);
    const wb = new THREE.Box3().setFromObject(wheel); wheelC.copy(wb.getCenter(new THREE.Vector3())); wheelR = wb.getSize(new THREE.Vector3()).z / 2;
    centre.set(0, (bb.max.y - bb.min.y) / 2 + .012, 0); screenLight.position.set(0, .8, -.5); A.ready = true;
  });
  A.focus = () => {
    const o = g.localToWorld(new THREE.Vector3()), n = new THREE.Vector3(0, 1, 0), f = g.localToWorld(new THREE.Vector3(0, 0, 1)).sub(o).normalize();
    return { p: g.localToWorld(centre.clone().add(new THREE.Vector3(0, 0, .05))), n: n.add(f.multiplyScalar(.4)).normalize(), h: 2.2 };
  };
  /* click-wheel geometry: polar coords of a world point on the table plane through the wheel */
  A.wheelPolar = pt => {
    const o = g.localToWorld(new THREE.Vector3()), C = g.localToWorld(wheelC.clone());
    const right = g.localToWorld(new THREE.Vector3(1, 0, 0)).sub(o).normalize(), top = g.localToWorld(new THREE.Vector3(0, 0, -1)).sub(o).normalize();
    const d = pt.clone().sub(C), R = wheelR * g.getWorldScale(new THREE.Vector3()).x, u = d.dot(right), v = d.dot(top);
    return { r: Math.hypot(u, v) / R, ang: Math.atan2(u, v) };
  };
  A.wheelWorld = () => g.localToWorld(wheelC.clone());
  A.wheelPlane = () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -g.localToWorld(wheelC.clone()).y);

  /* ---------- input (called by the click wheel, keyboard and buttons) ---------- */
  const set = m => { A.mode = m; A.onChange(); };
  A.scroll = d => {
    if (A.mode === 'ui') A.os.scroll(d);
    else if (A.mode === 'photo') A.photo = (A.photo + d + W.photos.length) % W.photos.length;
    else if (A.mode === 'video' && A.video) A.video.currentTime = Math.max(0, A.video.currentTime + d * 3);
    else if (A.mode === 'show') { A.prev = A.slide; A.slide = (A.slide + d + W.photos.length) % W.photos.length; A.lastAdv = A.t; A.slideT = A.t; }
  };
  A.select = () => { if (A.mode === 'ui') A.os.select(); else if (A.mode === 'show' || A.mode === 'video') A.toggle(); };
  A.menu = () => { if (A.mode === 'ui') return A.os.back(); if (A.video) A.video.pause(); useVideoTex(false); set('ui'); return true; };
  A.playpause = () => { if (A.mode === 'show' || A.mode === 'video') A.toggle(); else A.host.music.toggle(); };
  A.next = () => { if (A.mode === 'ui') A.host.music.next(); else A.scroll(1); };
  A.prevTrack = () => { if (A.mode === 'ui') A.host.music.prev(); else A.scroll(-1); };
  A.attach = host => {
    A.host = host; host.action = (k, v) => {
      if (k === 'show') { useVideoTex(false); A.slide = 0; A.prev = -1; A.lastAdv = A.t; A.slideT = A.t - 5; A.t0 = A.t; A.playing = true; set('show'); }
      else if (k === 'video') { A.playVideo(v); }
      else if (k === 'photo') { A.photo = v; set('photo'); }
      else if (k === 'overlay') host.overlay(v);
      else if (k === 'pick') host.pick();
      else if (k === 'sound') host.mute(!v);
    };
    A.os = new IPodOS({ music: host.music, videos: () => A.vids, photos: () => W.photos, action: (k, v) => host.action(k, v) });
  };

  const fmt = s => { s = Math.floor(s); return `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const drawImg = (img, a, k) => { const w = img.width || img.videoWidth, h = img.height || img.videoHeight, s = Math.max(640 / w, 440 / h) * k; cx.globalAlpha = a; cx.drawImage(img, (640 - w * s) / 2, (440 - h * s) / 2, w * s, h * s); cx.globalAlpha = 1; };
  const useVideoTex = on => { screenMat.map = on ? A.vtex : canTex; screenMat.needsUpdate = true; };
  const boot = (t, p) => {
    const gr = cx.createLinearGradient(0, 0, 0, 440); gr.addColorStop(0, '#12328a'); gr.addColorStop(1, '#0a1c5a'); cx.fillStyle = gr; cx.fillRect(0, 0, 640, 440);
    cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = '84px Tajawal, Georgia'; cx.fillText('رتوجتي', 320, 220); cx.font = '44px Georgia'; cx.fillStyle = '#ff8fab'; cx.fillText('♥', 320, 150);
    cx.font = '28px Tajawal, Georgia'; cx.fillStyle = '#fff'; cx.fillText(p === undefined ? 'اضغطي على الزر في النص' : 'لحظة…', 320, 270);
    if (p !== undefined) { cx.fillStyle = '#ffffff44'; cx.fillRect(130, 330, 380, 10); cx.fillStyle = '#fff'; cx.fillRect(130, 330, 380 * p, 10); }
  };
  A.draw = t => {
    A.t = t;
    if (A.mode === 'idle') boot(t);
    else if (A.mode === 'boot') { const p = Math.min(1, (t - A.t0) / 1.5); boot(t, p); if (p >= 1) { A.os.reset(); set('ui'); } }
    else if (A.mode === 'ui') A.os.draw(cx, t);
    else if (A.mode === 'photo') { const p = W.photos[A.photo]; cx.fillStyle = '#000'; cx.fillRect(0, 0, 640, 440); drawImg(p.src, 1, 1); cx.fillStyle = '#fff'; cx.font = '26px Tajawal, Georgia'; cx.textAlign = 'center'; cx.fillText(p.caption || '', 320, 424); cx.textAlign = 'right'; cx.font = '14px monospace'; cx.fillText(`${A.photo + 1}/${W.photos.length}`, 626, 24); }
    else if (A.mode === 'show') {
      const S = W.photos, n = S.length; if (A.playing && t - A.lastAdv > 4) { A.prev = A.slide; A.slide = (A.slide + 1) % n; A.lastAdv = t; A.slideT = t; }
      const fade = Math.min(1, (t - A.slideT) / 1), cur = S[A.slide % n].src, zoom = 1 + .06 * Math.min(1, (t - A.lastAdv) / 4);
      cx.fillStyle = '#000'; cx.fillRect(0, 0, 640, 440); if (A.prev >= 0 && fade < 1) drawImg(S[A.prev % n].src, 1, 1.06); drawImg(cur, fade, zoom);
      const gr = cx.createLinearGradient(0, 380, 0, 440); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#000a'); cx.fillStyle = gr; cx.fillRect(0, 380, 640, 60);
      cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = '28px Tajawal, Georgia'; cx.fillText(S[A.slide % n].caption || '', 320, 424);
      cx.textAlign = 'right'; cx.font = '14px monospace'; cx.fillStyle = '#ffffffcc'; cx.fillText(fmt(t - A.t0), 626, 424);
    }
    if (A.mode !== 'video') canTex.needsUpdate = true;
  };
  A.on = t => { if (A.mode === 'idle' || !A.os) { A.mode = 'boot'; A.t0 = t; } A.light = 1; A.onChange(); };
  A.off = t => { if (A.video) A.video.pause(); useVideoTex(false); A.mode = 'idle'; A.light = 0; A.host && A.host.music && 0; A.onChange(); };
  A.toggle = () => { A.playing = !A.playing; if (A.video && A.mode === 'video') A.playing ? A.video.play() : A.video.pause(); A.onChange(); return A.playing; };
  A.playVideo = i => {
    const v = A.vids[i]; if (!v) return;
    if (A.video) { A.video.pause(); A.video.removeAttribute('src'); }
    const el = document.createElement('video'); el.src = v.url; el.loop = true; el.playsInline = true; el.preload = 'auto'; el.crossOrigin = 'anonymous'; A.video = el;
    A.vtex = new THREE.VideoTexture(el); A.vtex.colorSpace = THREE.SRGBColorSpace; A.vtex.flipY = false; A.vi = i;
    useVideoTex(true); el.muted = !!A.muted; el.play().catch(() => { A.playing = false; A.onChange(); }); A.playing = true; set('video');
  };
  A.addVideo = (url, name) => { A.vids.push({ url, name: name || `Video ${A.vids.length + 1}` }); };
  A.loadMedia = (files, nowT) => {
    let added = 0;
    [...files].forEach(f => {
      if (f.type.startsWith('video/')) { A.addVideo(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, '')); added++; }
      else if (f.type.startsWith('image/')) { const i = new Image(); i.onload = () => { W.photos.push({ src: i, caption: f.name.replace(/\.[^.]+$/, '') }); A.onChange(true); }; i.src = URL.createObjectURL(f); added++; }
    });
    if (A.vids.length && added && A.mode === 'ui') { const h = A.vids.length; setTimeout(() => A.playVideo(h - 1), 0); } return added;
  };
  if (videoUrl) A.addVideo(videoUrl, 'Our Video');
  A.update = (t, dt) => {
    A.draw(t);
    const bl = A.os && !A.os.settings.backlight && A.mode === 'ui' ? .5 : 1.25; screenMat.color.setScalar(bl);
    screenLight.intensity += ((A.light ? .5 : .1) - screenLight.intensity) * Math.min(1, dt * 4);
  };
  A.draw(0);
  return { group: g, api: A };
}

/* ================= pink lilies & roses bouquet (user-supplied FBX, converted + decimated to GLB) ================= */
function loadBouquet(group) {
  const rough = (c, r, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, side: THREE.DoubleSide, envMapIntensity: .6, ...o });
  const mats = {
    glass: new THREE.MeshPhysicalMaterial({ color: '#dfeff2', transparent: true, opacity: .1, roughness: .02, clearcoat: 1, envMapIntensity: .8, side: THREE.DoubleSide, depthWrite: false }),
    rose: rough('#e8688f', .55, { emissive: '#5a1030', emissiveIntensity: .12 }),
    lily: rough('#f6bfd0', .55, { emissive: '#6a2a45', emissiveIntensity: .08 }),
    lilyM: rough('#e98ab0', .5), lilyM2: rough('#f0d27a', .8),
    leaf: rough('#4f7f4a', .6), stem: rough('#5f8f58', .65),
  };
  const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder);
  L.load('assets/models/bouquet.glb', gl => {
    const m = gl.scene;
    m.traverse(o => {
      if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      const n = (o.material.name || '').toLowerCase().trim();
      o.material = n.includes('glass') ? mats.glass : n.includes('leaf') ? mats.leaf : n.includes('steam') || n.includes('stem') ? mats.stem : n === 'rose' ? mats.rose : n === 'lily m2' ? mats.lilyM2 : n === 'lily m' ? mats.lilyM : mats.lily;
      if (n.includes('glass')) { o.castShadow = false; o.renderOrder = 2; }
      o.material = o.material.clone();
    });
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -box.min.y, -c.z);
    const s = new THREE.Group(); s.add(m); s.scale.setScalar(.85); s.userData.flowers = s; group.add(s);
  });
}
