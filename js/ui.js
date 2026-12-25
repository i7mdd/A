// DOM layer: intro, music, overlays (letter / scrapbook / guestbook), DVD controls.
import { CONFIG } from './config.js?v=7';
import { guestFirst, reply as RP, voiceMsg } from './texts.js?v=7';
import { initNote1 } from './note1.js?v=7';
const $ = id => document.getElementById(id);

/* ---------- intro: the envelope opens and roses fill the screen ---------- */
const COLS = ['#ff4f86', '#ff8fb3', '#ffd0df', '#fff7ee', '#e6336f', '#f9a8c9', '#c9a7f5'];
function runFlowers(done) {
  const cv = $('flowers'), X = cv.getContext('2d'); let W, H;
  const rs = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; }; rs(); addEventListener('resize', rs);
  const fl = []; for (let i = 0; i < 170; i++) fl.push({ a: Math.random() * 6.283, d: Math.pow(Math.random(), .7), c: COLS[i % 7], rot: Math.random() * 6, ph: Math.random() * 6, sz: .6 + Math.random() * .7 });
  function rose(x, y, r, c, rot) {
    for (let k = 0; k < 4; k++) {
      const rr = r * (1 - k * .22);
      for (let j = 0; j < 5; j++) {
        const g = rot + j * 1.2566 + k * .55, px = x + Math.cos(g) * rr * .42, py = y + Math.sin(g) * rr * .42;
        const gr = X.createRadialGradient(px, py, 0, px, py, rr * .6); gr.addColorStop(0, k % 2 ? '#ffffff30' : c); gr.addColorStop(1, k % 2 ? '#00000012' : c + 'dd');
        X.beginPath(); X.ellipse(px, py, rr * .55, rr * .42, g, 0, 7); X.fillStyle = k % 2 ? c : gr; X.fill(); X.strokeStyle = '#0002'; X.stroke();
      }
    }
    X.fillStyle = c; X.beginPath(); X.arc(x, y, r * .14, 0, 7); X.fill();
  }
  const t0 = performance.now(); let skip = 0, over = false;
  (function frame(now) {
    if (over) return; const t = (now - t0) / 1000 + skip; X.clearRect(0, 0, W, H); const R = Math.hypot(W, H) / 2;
    for (const f of fl) {
      const dl = f.d * 3 + .2, s = Math.min(1, Math.max(0, (t - dl) / .8)), e = 1 - Math.pow(1 - s, 3); if (!e) continue;
      const sp = .25 + Math.min(1, t / 3.2) * .95, x = W / 2 + Math.cos(f.a) * R * f.d * sp * 1.05, y = H / 2 + Math.sin(f.a) * R * f.d * sp * 1.05 + Math.sin(t * 1.5 + f.ph) * 5;
      rose(x, y, (Math.min(W, H) * .09 + Math.min(1, t / 3) * Math.min(W, H) * .06) * f.sz * e, f.c, f.rot + t * .05);
    }
    if (t > 4.4) { over = true; done(); } else requestAnimationFrame(frame);
  })(performance.now());
  cv.onclick = () => { skip += 9; };
}

/* ---------- real songs (your embedded mp3s) ---------- */
const TRACKS = CONFIG.tracks;
function makeMusic() {
  // ONE song, loops forever. It starts by itself when the gate code is right (play(0)); the pill button pauses / resumes it.
  const au = new Audio(); au.preload = 'auto'; au.loop = true; let primed = false, on = false, idx = 0, cur = -1, vol = .8, ducked = false, vduck = false, muted = false, retry = false;
  const api = {
    tracks: TRACKS, onChange() { },
    get on() { return on; }, get index() { return idx; }, get current() { return cur; }, get vol() { return vol; },
    elapsed() { return au.currentTime || 0; }, duration() { return isFinite(au.duration) ? au.duration : 0; },
  };
  const apply = () => { au.volume = muted || ducked ? 0 : vol * (vduck ? .12 : 1); };
  const load = i => { idx = (i + TRACKS.length) % TRACKS.length; cur = idx; au.src = TRACKS[idx].src; au.currentTime = 0; };
  au.onplay = () => { on = true; api.onChange(); }; au.onpause = () => { on = false; api.onChange(); };
  // if the browser refuses to start the sound by itself, the very next tap / key starts it
  const again = () => { if (retry) return; retry = true; const go = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); retry = false; if (want) au.play().catch(() => { }); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); };
  let want = false;
  const start = () => { want = true; apply(); const r = au.play(); if (r && r.catch) r.catch(again); };
  Object.assign(api, {
    set(v) { if (v && cur < 0) load(idx); if (v) start(); else { want = false; au.pause(); } api.onChange(); },
    toggle() { api.set(!on); },
    prime() { if (primed) return; primed = true; try { au.preload = 'auto'; if (!au.src) { au.src = TRACKS[0].src; au.load(); } } catch (e) { } },
    play(i) { if (i !== cur || !au.src) load(i); start(); api.onChange(); },
    next() { api.play(idx + 1); }, prev() { api.play(idx - 1); },
    volume(d) { vol = Math.max(0, Math.min(1, vol + d)); apply(); },
    mute(m) { muted = m; apply(); }, duck(v) { ducked = v; apply(); }, voiceDuck(v) { vduck = v; apply(); },
  });
  return api;
}


/* ---------- her voice recording (the MP3 player on the table) ---------- */
function makeVoice(music, notify) {
  const au = new Audio(); au.preload = 'none'; let loaded = false, playing = false, announced = false, missT = 0;
  const bar = document.getElementById('vbar'), btn = document.getElementById('vpp'), fill = document.getElementById('vfill'), trk = document.getElementById('vtrk'), tm = document.getElementById('vtm'), lab = document.getElementById('vlab');
  const f = s => { s = isFinite(s) ? Math.max(0, s) : 0; return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
  const api = { onChange() { }, get playing() { return playing; } };
  const paint = () => { btn.textContent = playing ? '❚❚' : '▶'; const d = au.duration, p = isFinite(d) && d > 0 ? au.currentTime / d : 0; fill.style.width = (p * 100) + '%'; tm.textContent = f(au.currentTime) + ' / ' + f(au.duration); };
  const set = v => { playing = v; music.voiceDuck(v); paint(); api.onChange(); };
  au.onplay = () => { clearTimeout(missT); lab.textContent = voiceMsg.label; bar.classList.add('on'); set(true); };
  au.onpause = () => set(false);
  au.onended = () => { set(false); setTimeout(() => { if (!playing) bar.classList.remove('on'); }, 1200); };
  au.ontimeupdate = au.onloadedmetadata = paint;
  au.onerror = () => { loaded = false; au.removeAttribute('src'); set(false); lab.textContent = voiceMsg.missing; tm.textContent = ''; fill.style.width = '0'; bar.classList.add('on'); clearTimeout(missT); missT = setTimeout(() => bar.classList.remove('on'), 2600); };
  const play = () => {
    if (!loaded) { au.src = CONFIG.voice.src; loaded = true; }
    if (au.ended) au.currentTime = 0;
    const r = au.play(); if (r && r.catch) r.catch(() => { });
    if (!announced) { announced = true; notify(); }
  };
  Object.assign(api, {
    toggle() { if (playing) au.pause(); else play(); },
    stop() { if (loaded) au.pause(); bar.classList.remove('on'); },
  });
  btn.onclick = () => api.toggle();
  trk.onclick = e => { const r = trk.getBoundingClientRect(), d = au.duration; if (!isFinite(d) || !d) return; const x = (e.clientX - r.left) / r.width; au.currentTime = Math.max(0, Math.min(1, getComputedStyle(trk).direction === 'rtl' ? 1 - x : x)) * d; paint(); };
  return api;
}

/* ---------- discord webhook (same one as the original site) ---------- */
const hook = m => { try { fetch(CONFIG.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: m }) }).catch(() => { }); } catch (e) { } };
export const hookImg = f => { try { const fd = new FormData(); fd.append('payload_json', JSON.stringify({ content: '📸 رتوجتي أضافت صورة' })); fd.append('files[0]', f, f.name || 'photo.jpg'); fetch(CONFIG.webhook, { method: 'POST', body: fd }).catch(() => { }); } catch (e) { } };

export function initUI(cb) {
  const music = makeMusic(); let wasOn = false;
  const setPP = () => { $('pp').textContent = music.on ? '❚❚' : '▶'; document.querySelector('.pill .ttl').textContent = TRACKS[Math.max(0, music.current)].name; };
  music.onChange = setPP;
  const voice = makeVoice(music, () => hook('🎙️ رتوجتي شغّلت التسجيل الصوتي'));
  $('pp').onclick = () => { music.toggle(); };

  // intro: login -> fake hack -> lily bouquet -> room
  import('./intro.js?v=7').then(m => m.runIntro({ music, hook, done: () => { document.body.classList.add('opened'); cb.onIntroDone(); } }));

  // overlays
  let current = null;
  const note1 = initNote1({ id: 'n1', text: CONFIG.note1, hook, close: () => closeM() });
  const note2 = initNote1({ id: 'n2', text: CONFIG.note2, hook, close: () => closeM() });
  const note3 = initNote1({ id: 'n3', text: CONFIG.note3, hook, close: () => closeM() });
  const note4 = initNote1({ id: 'n4', text: CONFIG.note4, hook, close: () => closeM() });
  const note5 = initNote1({ id: 'n5', text: CONFIG.note5, hook, close: () => closeM() });
  const note6 = initNote1({ id: 'n6', text: CONFIG.note6, hook, close: () => closeM() });
  const note7 = initNote1({ id: 'n7', text: CONFIG.note7, hook, close: () => closeM() });
  const opening = id => {
    current = id; $('m').classList.add('on'); ['letter', 'scrap', 'guest', 'n1', 'n2', 'n3', 'n4', 'n5', 'n6', 'n7'].forEach(k => $(k).classList.remove('show', 'in'));
    $('form').style.display = id === 'guest' ? 'block' : 'none'; const p = $(id); p.classList.add('show'); void p.offsetWidth; requestAnimationFrame(() => p.classList.add('in'));
    if (id === 'scrap') drawScrap(); if (id === 'guest') drawGuestPhoto(); if (id === 'letter') hook('💌 رتوجتي فتحت رسالتك'); if (id === 'n1') note1.start(); if (id === 'n2') note2.start(); if (id === 'n3') note3.start(); if (id === 'n4') note4.start(); if (id === 'n5') note5.start(); if (id === 'n6') note6.start(); if (id === 'n7') note7.start();
  };
  const closeM = () => { if (!current) return; if (current === 'n1') note1.stop(); if (current === 'n2') note2.stop(); if (current === 'n3') note3.stop(); if (current === 'n4') note4.stop(); if (current === 'n5') note5.stop(); if (current === 'n6') note6.stop(); if (current === 'n7') note7.stop(); const p = document.querySelector('.p.show'); if (p) p.classList.remove('in'); current = null; setTimeout(() => { if (!current) $('m').classList.remove('on'); }, 350); cb.onOverlayClose(); };
  $('m').onclick = e => { if (e.target.id === 'm') closeM(); }; $('x').onclick = closeM;
  addEventListener('keydown', e => { if (e.key === 'Escape') { current ? closeM() : cb.onEject(); } });

  // scrapbook carousel (chat screenshots, drawings, quotes, notes)
  let si = 0; const SC = CONFIG.scrap;
  function drawScrap() {
    si = (si + SC.length) % SC.length; const it = SC[si];
    $('scimg').style.display = it.img ? 'block' : 'none'; $('scnote').style.display = it.note ? 'flex' : 'none';
    if (it.img) $('scimg').src = it.img; else $('scnote').textContent = it.note;
    $('scn').textContent = `${si + 1} / ${SC.length}`; $('scc').textContent = it.cap || '';
    const nx = SC[(si + 1) % SC.length]; if (nx.img) new Image().src = nx.img;
  }
  $('sp').onclick = () => { si--; drawScrap(); }; $('sn').onclick = () => { si++; drawScrap(); };
  const photo = src => { $('lbi').src = src; $('lb').classList.add('on'); };
  $('scimg').onclick = () => { $('lbi').src = $('scimg').src; $('lb').classList.add('on'); }; $('lb').onclick = () => $('lb').classList.remove('on');
  function drawGuestPhoto() { $('gc').src = CONFIG.wall[0].src; }

  // guestbook (localStorage key kept from the original build)
  let msgs = [{ n: CONFIG.from, t: guestFirst }]; try { const s = JSON.parse(localStorage.getItem('gb_ruto') || 'null'); if (Array.isArray(s) && s.length) msgs = s; } catch (e) { }
  function render() {
    const l = $('list'); l.textContent = '';
    msgs.forEach(m => { const p = document.createElement('p'), s = document.createElement('small'); p.textContent = m.t; s.textContent = '— ' + m.n; p.appendChild(s); l.appendChild(p); });
    $('pgn').textContent = 'صفحة ' + (msgs.length + 1); l.scrollTop = 1e5;
  }
  $('done').onclick = () => {
    const t = $('tx').value.trim(); if (!t) return; msgs.push({ n: $('nm').value.trim() || 'رتوجتي', t }); hook('📖 دفتر الضيوف — ' + msgs[msgs.length - 1].n + ': ' + t); $('tx').value = ''; render();
    try { localStorage.setItem('gb_ruto', JSON.stringify(msgs)); } catch (e) { }
  }; render();


  // her reply to the letter -> sent to Discord in the background (queued in localStorage if offline)
  {
    const KQ = 'rp_q', KS = 'rp_sent', rd = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
    let sent = rd(KS, []), busyQ = false;
    $('rtt').textContent = RP.title; $('rtx').placeholder = RP.placeholder; $('rsend').textContent = RP.button;
    const chunks = t => { const o = []; for (let i = 0; i < t.length; i += 1800) o.push(t.slice(i, i + 1800)); return o; };
    const post = async (text, i, n) => {
      const r = await fetch(CONFIG.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: text.length < 3000,
        body: JSON.stringify({ embeds: [{ title: '💌 ردّ رتوجتي على رسالتك' + (n > 1 ? ` (${i + 1}/${n})` : ''), description: text, color: 0xff6fa3, timestamp: new Date().toISOString() }] }) });
      if (!r.ok) throw new Error('hook ' + r.status);
    };
    async function flush() {
      if (busyQ) return; busyQ = true;
      try { let q = rd(KQ, []); while (q.length) { const t = q[0], cs = chunks(t); for (let i = 0; i < cs.length; i++) await post(cs[i], i, cs.length); q.shift(); wr(KQ, q); } } catch (e) { }
      busyQ = false;
    }
    const draw = () => { const l = $('rlist'); l.textContent = ''; if (!sent.length) return; const h = document.createElement('small'); h.textContent = RP.yourReplies; l.appendChild(h); sent.forEach(t => { const p = document.createElement('p'); p.textContent = t; l.appendChild(p); }); };
    $('rsend').onclick = () => {
      const t = $('rtx').value.trim(); const ok = $('rok');
      if (!t) { ok.textContent = RP.empty; ok.classList.add('on'); setTimeout(() => ok.classList.remove('on'), 1800); return; }
      const q = rd(KQ, []); q.push(t); wr(KQ, q); sent.push(t); wr(KS, sent); $('rtx').value = ''; draw(); flush();
      ok.textContent = RP.sent; ok.classList.add('on'); setTimeout(() => ok.classList.remove('on'), 2200);
    };
    addEventListener('online', flush); draw(); flush();
  }

  // DVD bar
  $('ej').onclick = () => cb.onEject();
  $('play').onclick = () => cb.onTogglePlay();
  $('file').onchange = e => { [...e.target.files].filter(f => f.type.startsWith('image/')).forEach(hookImg); cb.onFiles(e.target.files); e.target.value = ''; };
  let muted = false; $('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? '🔇' : '🔊'; cb.onMute(muted); };

  return {
    open: opening, close: closeM, photo, get current() { return current; },
    dvdBar(on) { $('bar').classList.toggle('on', on); },
    playLabel(playing) { $('play').textContent = playing ? 'إيقاف' : 'تشغيل'; },
    hint(show) { $('hint').style.opacity = show ? 1 : 0; },
    tip(text, x, y) { const t = $('tip'); if (!text) { t.style.opacity = 0; return; } t.textContent = text; t.style.left = x + 'px'; t.style.top = y + 'px'; t.style.opacity = 1; },
    duck(v) { music.duck(v); }, music, voice,
  };
}
