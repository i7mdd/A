import * as THREE from 'three';
import { EffectComposer } from './vendor/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/postprocessing/OutputPass.js';
import { buildWorld } from './world.js?v=7';
import { initUI } from './ui.js?v=7';
import { CONFIG } from './config.js?v=7';

['32px Tajawal', '700 32px Tajawal', '28px Tajawal'].forEach(f => document.fonts && document.fonts.load(f, 'رتوجتي'));
const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 60);
const world = buildWorld(renderer, scene, { mobile, dvdVideo: CONFIG.dvdVideo });
const clock = new THREE.Clock();
const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), mobile ? .22 : .3, .55, 1.0); composer.addPass(bloom); composer.addPass(new OutputPass());

let returnToDvd = false;
let mode = 'intro', mx = 0, my = 0, hov = null, introDone = false;
const tgt = new THREE.Vector3(-.9, 1, -.9), dir = new THREE.Vector3(1, .95, 1).normalize();
const camPos = new THREE.Vector3(), look = new THREE.Vector3(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
let fov = 38, wantFov = 38;
const dist = () => 8.6 * Math.max(1, Math.min(3.0, 1.9 / cam.aspect));

const ui = initUI({
  photos: () => world.photos,
  onIntroDone() { introDone = true; mode = 'room'; document.body.classList.add('ready'); world.startReveal(clock.getElapsedTime() + .3); },
  onOverlayClose() { if (mode === 'focus') { mode = returnToDvd ? 'dvd' : 'room'; returnToDvd = false; } },
  onEject() { if (mode === 'dvd') exitDvd(); else if (ui.current) ui.close(); },
  onTogglePlay() { world.dvd.playpause(); },
  onMute(m) { world.dvd.host.mute(m); },
  onFiles(files) { world.dvd.loadMedia(files, clock.getElapsedTime()); },
});
world.dvd.attach({
  music: ui.music,
  overlay(id) { returnToDvd = true; mode = 'focus'; focusOn = world.dvdGroup; ui.open(id); },
  pick() { document.getElementById('file').click(); },
  mute(m) { world.dvd.muted = m; if (world.dvd.video) world.dvd.video.muted = m; ui.music.mute(m); },
});
const refreshLabel = () => { const d = world.dvd, v = d.mode === 'show' || d.mode === 'video'; ui.playLabel(v ? d.playing : ui.music.on); ui.duck(d.mode === 'video' && d.playing && !d.muted); };
world.dvd.onChange = refreshLabel;
ui.voice.onChange = () => { world.voicePlaying = ui.voice.playing; };
{ const prev = ui.music.onChange; ui.music.onChange = () => { prev(); refreshLabel(); }; }

function clearHover() { if (hov) { hov.userData.hs = 1; hl(hov, false); hov = null; } ui.tip(''); canvas.style.cursor = 'default'; }
function enterDvd() { clearHover(); world.dvdTarget = 1; mode = 'dvd'; ui.dvdBar(true); ui.hint(false); world.dvd.on(clock.getElapsedTime()); }
function exitDvd() { world.dvdTarget = 0; mode = 'room'; ui.dvdBar(false); world.dvd.off(clock.getElapsedTime()); ui.duck(false); }

function resize() {
  renderer.setSize(innerWidth, innerHeight, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
resize(); addEventListener('resize', resize);

/* ---------- picking ---------- */
const ray = new THREE.Raycaster(), mp = new THREE.Vector2();
function pick(e) {
  mp.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mp, cam);
  const hits = ray.intersectObjects(world.acts, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.act) o = o.parent; if (o) return o; }
  return null;
}
const hl = (o, on) => o.traverse(m => {
  const hi = o.userData.hlI ?? .22; // a dark model (letter 2) needs a softer glow
  if (!m.isMesh || !m.material.emissive) return; const mt = m.material, u = mt.userData;
  if (!u.e0) { u.e0 = mt.emissive.clone(); u.i0 = mt.emissiveIntensity; }
  if (on) { mt.emissive.set('#ffd2e2'); mt.emissiveIntensity = o.userData.hlI != null ? hi : Math.max(u.i0, hi); } else { mt.emissive.copy(u.e0); mt.emissiveIntensity = u.i0; }
});
/* ---------- click wheel: drag to scroll, tap zones ---------- */
const hitPt = new THREE.Vector3(); let drag = null, wheelAcc = 0;
function wheelPoint(e) { mp.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(mp, cam); return ray.ray.intersectPlane(world.dvd.wheelPlane(), hitPt) ? hitPt.clone() : null; }
canvas.addEventListener('pointerdown', e => {
  if (mode !== 'dvd') return; const p = wheelPoint(e); if (!p) return; const w = world.dvd.wheelPolar(p); if (w.r > 1.1) return;
  drag = { ang: w.ang, acc: 0, moved: false, zone: w }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', () => {
  if (!drag) return; const d = world.dvd, z = drag.zone; if (!drag.moved) {
    if (z.r < .38) d.select(); else if (Math.abs(z.ang) < Math.PI / 4) d.menu(); else if (Math.abs(z.ang) > Math.PI * .75) d.playpause(); else if (z.ang > 0) d.next(); else d.prevTrack();
  } drag = null;
});
canvas.addEventListener('wheel', e => { if (mode !== 'dvd') return; e.preventDefault(); wheelAcc += e.deltaY; if (Math.abs(wheelAcc) > 40) { world.dvd.scroll(Math.sign(wheelAcc)); wheelAcc = 0; } }, { passive: false });
addEventListener('keydown', e => {
  if (mode !== 'dvd') return; const d = world.dvd, k = e.key;
  if (k === 'ArrowUp' || k === 'ArrowLeft') d.scroll(-1); else if (k === 'ArrowDown' || k === 'ArrowRight') d.scroll(1);
  else if (k === 'Enter') d.select(); else if (k === 'Backspace' || k === 'm' || k === 'M') d.menu(); else if (k === ' ') { d.playpause(); e.preventDefault(); }
});
canvas.addEventListener('pointermove', e => {
  mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5;
  if (drag) {
    const p = wheelPoint(e); if (p) { const w = world.dvd.wheelPolar(p); if (w.r > .3) { let dl = w.ang - drag.ang; if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI; drag.ang = w.ang; drag.acc += dl; if (Math.abs(drag.acc) > .42) { world.dvd.scroll(Math.sign(drag.acc)); drag.acc = 0; drag.moved = true; } } }
    return;
  }
  if (mode === 'dvd') { const p = wheelPoint(e); canvas.style.cursor = p && world.dvd.wheelPolar(p).r < 1.1 ? 'pointer' : 'default'; return; }
  if (mode !== 'room' && mode !== 'dvd') return;
  const o = mode === 'room' ? pick(e) : null;
  if (o !== hov) { if (hov) { hov.userData.hs = 1; hl(hov, false); } if (o) { o.userData.hs = 1.06; hl(o, true); } hov = o; canvas.style.cursor = o ? 'pointer' : 'default'; }
  ui.tip(o ? o.userData.label : '', e.clientX, e.clientY);
});
canvas.addEventListener('pointerleave', () => ui.tip(''));
canvas.addEventListener('click', e => {
  if (mode !== 'room') return;
  const o = pick(e); if (!o) return; const a = o.userData.act; ui.hint(false); ui.tip('');
  if (a === 'photo') { clearHover(); ui.photo(o.userData.photo); return; }
  world.poke(o, clock.getElapsedTime());
  if (a === 'dvd') enterDvd();
  else if (a === 'voice') ui.voice.toggle();
  else if (a === 'note6' || a === 'note7') { clearHover(); mode = 'focus'; focusOn = o; const wait = world.giftOpen(a); setTimeout(() => { if (mode === 'focus' && focusOn === o && !ui.current) ui.open('n' + a.slice(4)); }, wait); } // gift: lid pops off + stars first, then the letter
  else if (a === 'scrap' || a === 'guest' || a === 'letter' || a === 'note' || a === 'note2' || a === 'note3' || a === 'note4' || a === 'note5') { clearHover(); mode = 'focus'; focusOn = o; ui.open(a === 'note' ? 'n1' : /^note\d$/.test(a) ? 'n' + a.slice(4) : a); }
});
let focusOn = null;

/* ---------- camera ---------- */
function aim(t, dt) {
  const d = dist();
  if (mode === 'dvd') {
    const f = world.dvd.focus(), tf = THREE.MathUtils.degToRad(cam.fov);
    const dd = Math.max(f.h / (2 * Math.tan(tf / 2)), 1.7 / (2 * Math.tan(tf / 2) * cam.aspect));
    wantLook.copy(f.p); wantPos.copy(f.p).addScaledVector(f.n, dd);
    wantFov = 38;
  } else if (mode === 'focus' && focusOn) {
    focusOn.getWorldPosition(wantLook); wantLook.y += .5; wantPos.copy(wantLook).addScaledVector(dir, d * .62); wantFov = 38;
  } else {
    wantLook.copy(tgt); wantPos.copy(tgt).addScaledVector(dir, d);
    if (mode === 'room') { wantPos.x += mx * .9 + Math.sin(t * .2) * .08; wantPos.y -= my * .5; }
    if (mode === 'intro') wantPos.addScaledVector(dir, 1.8);
  }
  const k = mode === 'intro' ? 1.4 : 3.2;
  camPos.x = THREE.MathUtils.damp(camPos.x, wantPos.x, k, dt); camPos.y = THREE.MathUtils.damp(camPos.y, wantPos.y, k, dt); camPos.z = THREE.MathUtils.damp(camPos.z, wantPos.z, k, dt);
  look.x = THREE.MathUtils.damp(look.x, wantLook.x, k, dt); look.y = THREE.MathUtils.damp(look.y, wantLook.y, k, dt); look.z = THREE.MathUtils.damp(look.z, wantLook.z, k, dt);
  cam.position.copy(camPos); cam.lookAt(look);
}
camPos.copy(tgt).addScaledVector(dir, dist() + 1.8); look.copy(tgt);

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), .05), t = clock.getElapsedTime();
  world.update(t, dt); aim(t, dt); composer.render();
});
window.__world = world; window.__setMode = m => { mode = m; };

window.__proj = a => { const o = world.acts.find(x => x.userData.act === a); const v = o.getWorldPosition(new THREE.Vector3()); v.y += .15; v.project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
window.__wheelXY = (dx = 0, dy = 0) => { const v = world.dvd.wheelWorld().project(cam); return [(v.x + 1) / 2 * innerWidth + dx, (1 - v.y) / 2 * innerHeight + dy]; };
window.__scene = scene; window.__focusObj = o => { focusOn = o; mode = 'focus'; };
window.__cam = cam;
