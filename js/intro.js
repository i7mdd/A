// login (gate) -> ASCII lily bouquet video (lily_bouquet.py, baked to assets/media/lily_bouquet.mp4) -> the room (the song starts when the code is right)
import { CONFIG } from './config.js?v=3';
import { intro as TX } from './texts.js?v=3';
const $ = id => document.getElementById(id), sleep = ms => new Promise(r => setTimeout(r, ms));

let ac = null;
const au = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { } return ac; };
function beep(f, d = .1, type = 'sine', v = .05, when = 0) { const c = au(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .02); }

export async function runIntro({ music, hook, done }) {
  $('gs').textContent = TX.lockHint; document.querySelector('#gate h2').textContent = TX.lockTitle; const G = $('gate'), L = $('lock'), dots = [...document.querySelectorAll('#gd i')], sub = $('gs'); let v = '', busy = 0;
  const draw = () => dots.forEach((d, i) => d.classList.toggle('f', i < v.length));
  $('lilyv').load();                                                          // preload the bouquet video quietly while she types the code
  const press = k => {
    if (busy) return; au(); music.prime && music.prime();
    if (k === 'x') { v = v.slice(0, -1); draw(); return; } if (v.length >= 4) return;
    v += k; beep(520 + v.length * 60, .06, 'sine', .04); draw(); if (v.length === 4) setTimeout(check, 180);
  };
  $('kp').onclick = e => { const b = e.target.closest('[data-n]'); if (b) press(b.dataset.n); };
  addEventListener('keydown', e => { if (!$('gate')) return; if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('x'); });

  async function check() {
    busy = 1;
    if (v !== CONFIG.gateCode) {
      hook('🔒 رمز غلط في البوابة: ' + v); L.classList.remove('bad'); void L.offsetWidth; L.classList.add('bad'); sub.textContent = TX.wrongCode; beep(150, .25, 'sawtooth', .05);
      await sleep(550); v = ''; draw(); busy = 0; return;
    }
    hook('🔐 رتوجتي دخلت الرمز الصح'); music.play(0);   // the song starts right here, at normal volume, and loops
    L.classList.add('open'); sub.textContent = TX.welcome; [659, 784, 988, 1318].forEach((q, i) => beep(q, .35, 'sine', .06, i * .11));
    await sleep(1400); sub.innerHTML = TX.loggingIn + '<span class="ld"></span>'; await sleep(2300);
    try { await bouquet(); } catch (e) { console.error(e); try { $('lilyw').remove(); $('gate').remove(); } catch (e2) { } done(); }   // never get stuck on the gate
  }

  async function bouquet() {
    const W = $('lilyw'), cap = $('lcap'), vid = $('lilyv'); W.classList.add('on');
    let ok = true; try { vid.currentTime = 0; await vid.play(); } catch (e) { ok = false; }   // 15 s: 4 s build-up, then one full turn
    hook('💐 باقة الزهور ظهرت');
    if (ok) {
      await sleep(400); W.classList.add('vis');
      await sleep(10000); cap.innerHTML = '<span>' + TX.finalLine + '<br><small>' + TX.finalFrom + '</small></span>'; cap.classList.add('on'); await sleep(4200);
      W.classList.remove('vis'); await sleep(1300);
    }
    vid.pause(); W.remove(); $('gate').remove();
    done();
  }
}
