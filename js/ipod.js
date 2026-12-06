// Classic-iPod style interface drawn on a 640x440 canvas. Pure UI state + rendering;
// the host (world.js) performs the actions (play music, show video, open overlays...).
const W = 640, H = 440, ROW = 58, HEAD = 58;
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

export class IPodOS {
  constructor(host) { this.host = host; this.reset(); this.settings = { sound: true, backlight: true }; }
  reset() { this.stack = [{ id: 'main', sel: 0, top: 0 }]; }
  get cur() { return this.stack[this.stack.length - 1]; }
  push(id, sel = 0) { this.stack.push({ id, sel, top: 0 }); }

  items() {
    const h = this.host, id = this.cur.id;
    if (id === 'main') {
      const a = [['الأغاني', 'music'], ['صورنا', 'photos'], ['عرض صورنا', 'videos'], ['ذكرياتنا', 'o:scrap'], ['رسالة لج', 'o:letter'], ['دفتر الضيوف', 'o:guest'], ['الإعدادات', 'settings']];
      if (h.music.current >= 0) a.splice(1, 0, ['الحين يشتغل', 'now']);
      return a.map(([l, k]) => ({ l, k, arrow: !k.startsWith('o:') }));
    }
    if (id === 'music') return h.music.tracks.map((t, i) => ({ l: t.name, k: 'track:' + i, note: h.music.current === i && h.music.on }));
    if (id === 'videos') return [{ l: 'عرض صورنا ♡', k: 'show' }, ...h.videos().map((v, i) => ({ l: v.name, k: 'video:' + i })), { l: 'أضيفي صور / فيديو…', k: 'pick' }];
    if (id === 'photos') return h.photos().map((p, i) => ({ l: p.caption || `صورة ${i + 1}`, k: 'photo:' + i }));
    if (id === 'settings') return [{ l: 'الصوت', k: 'sound', val: this.settings.sound ? 'شغال' : 'مطفي' }, { l: 'الإضاءة', k: 'light', val: this.settings.backlight ? 'شغال' : 'مطفي' }, { l: 'عن الآيبود', k: 'about' }];
    return [];
  }
  title() { return { main: 'iPod ♡', music: 'الأغاني', videos: 'عرض صورنا', photos: 'صورنا', settings: 'الإعدادات', now: 'الحين يشتغل', about: 'عن الآيبود' }[this.cur.id] || 'iPod'; }

  scroll(d) {
    const c = this.cur; if (c.id === 'now' || c.id === 'about') { if (c.id === 'now') this.host.music.volume(d * .1); return; }
    const n = this.items().length; c.sel = Math.max(0, Math.min(n - 1, c.sel + d));
    const vis = Math.floor((H - HEAD) / ROW); if (c.sel < c.top) c.top = c.sel; if (c.sel >= c.top + vis) c.top = c.sel - vis + 1;
  }
  select() {
    const c = this.cur; if (c.id === 'now') { this.host.music.toggle(); return; } if (c.id === 'about') return;
    const it = this.items()[c.sel]; if (!it) return; const k = it.k, h = this.host;
    if (k === 'music' || k === 'videos' || k === 'photos' || k === 'settings') this.push(k);
    else if (k === 'now') this.push('now');
    else if (k.startsWith('track:')) { h.music.play(+k.slice(6)); this.push('now'); }
    else if (k.startsWith('o:')) h.action('overlay', k.slice(2));
    else if (k === 'show') h.action('show');
    else if (k.startsWith('video:')) h.action('video', +k.slice(6));
    else if (k.startsWith('photo:')) h.action('photo', +k.slice(6));
    else if (k === 'pick') h.action('pick');
    else if (k === 'sound') { this.settings.sound = !this.settings.sound; h.action('sound', this.settings.sound); }
    else if (k === 'light') { this.settings.backlight = !this.settings.backlight; }
    else if (k === 'about') this.push('about');
  }
  back() { if (this.stack.length > 1) { this.stack.pop(); return true; } return false; }

  /* ---------- drawing ---------- */
  draw(c, t) {
    c.fillStyle = '#f7f9fc'; c.fillRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, 0, HEAD); g.addColorStop(0, '#eef3fa'); g.addColorStop(1, '#aebfdc'); c.fillStyle = g; c.fillRect(0, 0, W, HEAD);
    c.fillStyle = '#7c8fb2'; c.fillRect(0, HEAD - 1, W, 1);
    c.fillStyle = '#26324a'; c.font = 'bold 32px Tajawal, Helvetica, Arial, sans-serif'; c.textAlign = 'center'; c.fillText(this.title(), W / 2, 40);
    if (this.host.music.on) { c.textAlign = 'left'; c.fillStyle = '#2a63c8'; c.beginPath(); c.moveTo(16, 18); c.lineTo(16, 40); c.lineTo(36, 29); c.fill(); }
    c.strokeStyle = '#26324a'; c.lineWidth = 2; rr(c, W - 62, 18, 40, 22, 3); c.stroke(); c.fillStyle = '#58b368'; c.fillRect(W - 59, 21, 32, 16); c.fillStyle = '#26324a'; c.fillRect(W - 19, 25, 3, 8);
    const id = this.cur.id;
    if (id === 'now') return this.drawNow(c, t);
    if (id === 'about') { c.fillStyle = '#26324a'; c.textAlign = 'center'; c.font = '38px Tajawal, Georgia'; c.fillText('عالم صُنع لرتوجتي', W / 2, 210); c.font = '28px Tajawal, Georgia'; c.fillStyle = '#d6456b'; c.fillText('من حمودي ♥', W / 2, 262); return; }
    const items = this.items(), cur = this.cur, vis = Math.floor((H - HEAD) / ROW);
    for (let i = 0; i < vis; i++) {
      const it = items[cur.top + i]; if (!it) break; const y = HEAD + i * ROW, sel = cur.top + i === cur.sel;
      if (sel) { const s = c.createLinearGradient(0, y, 0, y + ROW); s.addColorStop(0, '#5aa0f0'); s.addColorStop(1, '#2162c9'); c.fillStyle = s; c.fillRect(0, y, W, ROW); }
      c.fillStyle = sel ? '#fff' : '#1e2a40'; c.textAlign = 'left'; c.font = '32px Tajawal, Helvetica, Arial, sans-serif'; c.fillText(it.l.length > 22 ? it.l.slice(0, 21) + '…' : it.l, 20, y + 40);
      c.textAlign = 'right'; if (it.val) { c.fillStyle = sel ? '#e4efff' : '#6a7a96'; c.fillText(it.val, W - 22, y + 40); } else if (it.note) c.fillText('♪', W - 24, y + 40); else if (it.arrow) c.fillText('›', W - 24, y + 42);
    }
    if (!items.length) { c.fillStyle = '#6a7a96'; c.textAlign = 'center'; c.font = 'italic 22px Georgia'; c.fillText('ما في شي للحين', W / 2, 230); }
    if (items.length > vis) { const th = (H - HEAD) * vis / items.length; c.fillStyle = '#9fb0cc'; rr(c, W - 7, HEAD + (H - HEAD - th) * cur.top / (items.length - vis), 4, th, 2); c.fill(); }
  }
  drawNow(c, t) {
    const m = this.host.music, tr = m.tracks[Math.max(0, m.current)];
    const g = c.createLinearGradient(0, 70, 150, 230); g.addColorStop(0, '#f6a6c0'); g.addColorStop(1, '#8a6fd0'); c.fillStyle = g; rr(c, 24, 76, 170, 170, 10); c.fill();
    c.fillStyle = '#fff'; c.font = '78px Georgia'; c.textAlign = 'center'; c.fillText('♥', 109, 185);
    c.textAlign = 'left'; c.fillStyle = '#1e2a40'; c.font = 'bold 32px Tajawal, Helvetica, Arial, sans-serif'; c.fillText(tr.name.length > 14 ? tr.name.slice(0, 13) + '…' : tr.name, 214, 112); c.font = '26px Tajawal, Helvetica, Arial, sans-serif'; c.fillStyle = '#4a5a78'; c.fillText(tr.artist, 214, 152); c.fillText('رسالة حمودي ♡', 214, 188);
    c.fillStyle = '#8795b0'; c.font = '18px Tajawal, Helvetica, Arial, sans-serif'; c.fillText(`${m.index + 1} of ${m.tracks.length}`, 214, 226);
    const e = m.elapsed(), D = m.duration() || 180, p = Math.min(1, e / D); c.fillStyle = '#d5dcea'; rr(c, 24, 292, W - 48, 12, 6); c.fill(); c.fillStyle = '#2a63c8'; rr(c, 24, 292, Math.max(8, (W - 48) * p), 12, 6); c.fill();
    const f = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; c.fillStyle = '#4a5a78'; c.font = '18px Tajawal, Helvetica, Arial, sans-serif'; c.textAlign = 'left'; c.fillText(f(e), 24, 332); c.textAlign = 'right'; c.fillText('-' + f(Math.max(0, D - e)), W - 24, 332);
    c.textAlign = 'center'; c.fillStyle = '#26324a'; c.font = '34px Tajawal, Helvetica, Arial, sans-serif'; c.fillText(m.on ? '❚❚' : '▶', W / 2, 394);
    c.fillStyle = '#9fb0cc'; rr(c, W / 2 + 90, 372, 110, 8, 4); c.fill(); c.fillStyle = '#2a63c8'; rr(c, W / 2 + 90, 372, 110 * m.vol, 8, 4); c.fill();
  }
}
