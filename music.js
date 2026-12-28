// ===== Egg Card Clash: the soundtrack =====
// Every track is made live in the browser (no recordings): a genre recipe plus a seed gives it its own key, tempo,
// chords, melody and arrangement. Tracks play in a random order with repeats spaced out, and cross-fade into each other.
(function () {
'use strict';
let ac = null, master = null, rev = null, revIn = null, dly = null, dlyIn = null, comp = null;
let on = true, vol = 0.45, genresOn = null;
try { const s = JSON.parse(localStorage.getItem('clashMusic') || 'null'); if (s) { on = s.on !== false; vol = +s.vol >= 0 ? +s.vol : 0.45; genresOn = s.g || null; } } catch (_) {}
const saveSet = () => { try { localStorage.setItem('clashMusic', JSON.stringify({ on, vol, g: genresOn })); } catch (_) {} };
const M = n => 440 * 2 ** ((n - 69) / 12);
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];

function init() {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = 0.004; comp.release.value = 0.25;
  master = ac.createGain(); master.gain.value = on ? vol : 0; master.connect(comp); comp.connect(ac.destination);
  // a soft hall and a tempo delay, shared by every track
  const len = ac.sampleRate * 3.2, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); y += 0.3 * (x - y); d[i] = y; } }
  rev = ac.createConvolver(); rev.buffer = b; revIn = ac.createGain(); const rl = ac.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 6000; revIn.connect(rl); rl.connect(rev); const rw = ac.createGain(); rw.gain.value = 0.6; rev.connect(rw); rw.connect(master);
  dly = ac.createDelay(2); dly.delayTime.value = 0.375; const fb = ac.createGain(); fb.gain.value = 0.38; const dl = ac.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600;
  dlyIn = ac.createGain(); dlyIn.connect(dly); dly.connect(dl); dl.connect(fb); fb.connect(dly); const dw = ac.createGain(); dw.gain.value = 0.5; dl.connect(dw); dw.connect(master);
  noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return ac;
}
let noise = null;

// ================= instruments (each plays into a track's own bus) =================
function out(T, node, o = {}) {        // pan + sends
  const p = ac.createStereoPanner(); p.pan.value = o.pan || 0; node.connect(p); p.connect(T.bus);
  if (o.rev) { const g = ac.createGain(); g.gain.value = o.rev; p.connect(g); g.connect(T.rev); }
  if (o.dly) { const g = ac.createGain(); g.gain.value = o.dly; p.connect(g); g.connect(T.dly); }
}
function g0() { const g = ac.createGain(); g.gain.value = 0; return g; }   // silent until its first scheduled value (a default of 1 let one loud sample through = a click)
function env(t, a, h, r, v) { const g = g0(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + h); g.gain.exponentialRampToValueAtTime(0.0001, t + a + h + r); return g; }
function osc(type, f, t, end, det = 0) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.start(t); o.stop(end); return o; }
function wob(T, o, t, end) { if (!T.wob) return; const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = T.wob.f; g.gain.value = T.wob.d; l.connect(g); g.connect(o.detune); l.start(t); l.stop(end); }
const I = {
  piano(T, n, t, d, v = .12, o = {}) { const f = M(n), end = t + d + 1.8, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + d + 1.2);
    const g = g0(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(v * 0.35, t + 0.25); g.gain.setTargetAtTime(0.0001, t + d, 0.35);
    [[1, 1, 0], [2, .45, 3], [3, .18, -4], [4, .08, 6]].forEach(([m, a, dt]) => { const x = osc('sine', f * m, t, end, dt); const xg = ac.createGain(); xg.gain.value = a; x.connect(xg); xg.connect(lp); wob(T, x, t, end); });
    lp.connect(g); out(T, g, { pan: o.pan ?? (n - 64) / 40, rev: o.rev ?? .5, dly: o.dly || 0 }); },
  epiano(T, n, t, d, v = .09, o = {}) { const f = M(n), end = t + d + 1.2, c = osc('sine', f, t, end), m = osc('sine', f * 1, t, end), mg = ac.createGain(); mg.gain.setValueAtTime(f * 1.8, t); mg.gain.exponentialRampToValueAtTime(f * .1, t + .6); m.connect(mg); mg.connect(c.frequency); wob(T, c, t, end);
    const g = env(t, .005, d * .5, d * .5 + .8, v); c.connect(g); out(T, g, { pan: o.pan || 0, rev: o.rev ?? .35, dly: o.dly ?? .15 }); },
  pad(T, ns, t, d, v = .04, o = {}) { const end = t + (o.a ?? .6) + d + 1.6, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.cut || 900, t); lp.frequency.linearRampToValueAtTime(o.cut2 || 1600, t + d / 2); lp.Q.value = .7;
    const g = env(t, o.a ?? .6, d - .4, 1.4, v); lp.connect(g); for (const n of ns) for (const dt of [-11, 0, 9]) { const x = osc(o.w || 'sawtooth', M(n), t, end, dt + (Math.random() - .5) * 4); x.connect(lp); wob(T, x, t, end); }
    out(T, g, { pan: 0, rev: o.rev ?? .7 }); },
  strings(T, ns, t, d, v = .035, o = {}) { const end = t + d + 1.2, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut || 2200;
    const g = env(t, o.a ?? .35, d - .2, .9, v); lp.connect(g); for (const n of ns) for (const dt of [-7, 6]) { const x = osc('sawtooth', M(n), t, end, dt); const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5.2; vg.gain.value = 9; vib.connect(vg); vg.connect(x.detune); vib.start(t); vib.stop(end); x.connect(lp); }
    out(T, g, { pan: o.pan || 0, rev: o.rev ?? .6 }); },
  organ(T, ns, t, d, v = .045, o = {}) { const end = t + d + .3, g = env(t, .01, d - .05, .15, v); const ch = ac.createBiquadFilter(); ch.type = 'lowpass'; ch.frequency.value = 3200; ch.connect(g);
    for (const n of ns) [[1, 1], [2, .5], [3, .3], [4, .18], [.5, .4]].forEach(([m, a]) => { const x = osc('sine', M(n) * m, t, end, (Math.random() - .5) * 6); const xg = ac.createGain(); xg.gain.value = a; x.connect(xg); xg.connect(ch); wob(T, x, t, end);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 6.4; vg.gain.value = 7; vib.connect(vg); vg.connect(x.detune); vib.start(t); vib.stop(end); });
    out(T, g, { pan: o.pan || 0, rev: o.rev ?? .25 }); },
  lead(T, n, t, d, v = .05, o = {}) { const f = M(n), end = t + d + .4, x = osc(o.w || 'square', f, t, end), x2 = osc(o.w || 'square', f, t, end, 8), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = o.cut || 2600;
    if (o.bend) { x.frequency.setValueAtTime(f * Math.pow(2, o.bend / 12), t); x.frequency.exponentialRampToValueAtTime(f, t + .08); x2.frequency.setValueAtTime(f * Math.pow(2, o.bend / 12), t); x2.frequency.exponentialRampToValueAtTime(f, t + .08); }
    const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = o.vib || 5.5; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(o.vd ?? 14, t + Math.min(.3, d)); vib.connect(vg); vg.connect(x.detune); vg.connect(x2.detune); vib.start(t); vib.stop(end); wob(T, x, t, end); wob(T, x2, t, end);
    const g = env(t, .008, d * .8, .18, v); x.connect(lp); x2.connect(lp); lp.connect(g); out(T, g, { pan: o.pan || 0, rev: o.rev ?? .3, dly: o.dly ?? .2 }); },
  chip(T, n, t, d, v = .04, o = {}) { const f = M(n), end = t + d + .05, x = ac.createOscillator(); if (o.duty) { const re = new Float32Array(32), im = new Float32Array(32); for (let k = 1; k < 32; k++) im[k] = 2 / (k * Math.PI) * Math.sin(k * Math.PI * o.duty); x.setPeriodicWave(ac.createPeriodicWave(re, im)); } else x.type = o.w || 'square';
    x.frequency.setValueAtTime(f, t); if (o.slide) x.frequency.exponentialRampToValueAtTime(M(n + o.slide), t + d); x.start(t); x.stop(end); const g = env(t, .002, d * .85, .03, v); x.connect(g); out(T, g, { pan: o.pan || 0, rev: o.rev ?? .12, dly: o.dly || 0 }); },
  bass(T, n, t, d, v = .1, o = {}) { const f = M(n), end = t + d + .2, x = osc(o.w || 'sawtooth', f, t, end), x2 = osc('sine', f / 2, t, end), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = o.q || 3;
    lp.frequency.setValueAtTime(o.cut || 900, t); lp.frequency.exponentialRampToValueAtTime(o.cut2 || 220, t + Math.min(d, .35)); wob(T, x, t, end); if (o.reese) { const x3 = osc('sawtooth', f, t, end, 18); x3.connect(lp); }
    const g = env(t, .006, d * .85, .1, v), g2 = ac.createGain(); g2.gain.value = .6; x.connect(lp); x2.connect(g2); g2.connect(g); lp.connect(g); out(T, g, { pan: 0, rev: .05 }); },
  sub808(T, n, t, d, v = .32, o = {}) { const f = M(n), end = t + d + .3, x = ac.createOscillator(); x.type = 'sine'; x.frequency.setValueAtTime(f * 2.2, t); x.frequency.exponentialRampToValueAtTime(f, t + .06); if (o.glide) x.frequency.setValueAtTime(f, t + d * .5), x.frequency.exponentialRampToValueAtTime(M(n + o.glide), t + d * .5 + .12);
    x.start(t); x.stop(end); const sh = ac.createWaveShaper(), k = o.dist || 4, c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const xx = i / 511.5 - 1; c[i] = Math.tanh(xx * k) / Math.tanh(k); } sh.curve = c;
    const g = env(t, .003, d * .7, d * .3 + .2, v); x.connect(sh); sh.connect(g); out(T, g, { rev: .02 }); },
  bell(T, n, t, d, v = .05, o = {}) { const f = M(n), end = t + 2.4, c = osc('sine', f, t, end), m = osc('sine', f * (o.r || 3.5), t, end), mg = ac.createGain(); mg.gain.setValueAtTime(f * (o.i || 2.2), t); mg.gain.exponentialRampToValueAtTime(f * .05, t + 1.2); m.connect(mg); mg.connect(c.frequency);
    const g = env(t, .002, .02, o.dec || 1.6, v); c.connect(g); out(T, g, { pan: o.pan ?? (Math.random() - .5) * .6, rev: o.rev ?? .45, dly: o.dly ?? .25 }); },
  guitar(T, n, t, d, v = .14, o = {}) { const buf = ks(n), s = ac.createBufferSource(); s.buffer = buf; const g = g0(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .002); g.gain.setTargetAtTime(0.0001, Math.min(t + d, t + 1.2), .3);
    const ch = ac.createDelay(.05), lfo = ac.createOscillator(), lg = ac.createGain(); ch.delayTime.value = .012; lfo.frequency.value = .9; lg.gain.value = .004; lfo.connect(lg); lg.connect(ch.delayTime); lfo.start(t); lfo.stop(t + 3);
    s.connect(g); g.connect(ch); const mix = ac.createGain(); g.connect(mix); ch.connect(mix); s.start(t); s.stop(t + Math.min(2.6, d + 2)); out(T, mix, { pan: o.pan ?? .2, rev: o.rev ?? .85, dly: o.dly ?? .3 }); },
  // drums: real drum hits worked out once as samples (punchy kick, snare with body, metallic hats), then just played back;
  // cheaper than building each hit from oscillators, so busy beats can't stutter
  kick(T, t, v = .5, o = {}) { hit(T, 'kick', t, v * .75, { rate: o.f0 ? o.f0 / 150 : 1, rev: o.rev || .02, cut: o.dec && o.dec < .2 ? .26 : 0 }); },
  snare(T, t, v = .22, o = {}) { const ghost = v < .05 || (o.dec && o.dec < .06), brush = o.noTone && !ghost;
    hit(T, ghost ? 'ghost' : brush ? 'brush' : 'snare', t, v * (ghost ? 1.6 : brush ? 1.1 : 1.25), { rev: Math.min(.5, o.rev ?? .18), pan: o.pan || 0, rr: 3 }); },
  hat(T, t, v = .06, o = {}) { hit(T, o.dec && o.dec > .08 ? 'ohat' : 'hat', t, v * 1.1, { pan: o.pan ?? .22, rev: .03, rr: 3 }); },
  crackle(T, t, d, v = .02) { for (let i = 0; i < d * 9; i++) { const tt = t + Math.random() * d, s = ac.createBufferSource(); s.buffer = noise; const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2000 + Math.random() * 4000; const g = env(tt, .0005, .001, .006, v * Math.random()); s.connect(hp); hp.connect(g); s.start(tt, Math.random()); s.stop(tt + .03); out(T, g, { pan: (Math.random() - .5) }); } },
};
// ---- drum samples (made once per audio context) ----
let DR = null;
function drums() {
  if (DR && DR.ctx === ac) return DR; const sr = ac.sampleRate; DR = { ctx: ac };
  const mk = (name, secs, f, n = 1) => { DR[name] = []; for (let r = 0; r < n; r++) { const len = Math.floor(sr * secs), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0); f(d, sr, r); let pk = 0; for (let i = 0; i < len; i++) pk = Math.max(pk, Math.abs(d[i]));
      for (let i = 0; i < len; i++) d[i] /= pk || 1; for (let i = 0; i < 64; i++) d[len - 1 - i] *= i / 64; DR[name].push(b); } };   // normalised, and the last samples fade to nothing
  const rnd = () => Math.random() * 2 - 1;
  mk('kick', .5, (d, sr) => { let ph = 0, lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 48 + 122 * Math.exp(-t / .028); ph += 2 * Math.PI * f / sr;
      const body = Math.tanh(1.6 * Math.sin(ph)) * Math.exp(-t / .17) * Math.min(1, t / .0015); lp += .25 * (rnd() - lp); d[i] = body + lp * .35 * Math.exp(-t / .0025); } });
  mk('snare', .4, (d, sr) => { let p1 = 0, p2 = 0, hp = 0, prev = 0, bp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; p1 += 2 * Math.PI * (180 + 70 * Math.exp(-t / .012)) / sr; p2 += 2 * Math.PI * (330 + 60 * Math.exp(-t / .01)) / sr;
      const n = rnd(); hp = .86 * (hp + n - prev); prev = n; bp += .55 * (hp - bp);
      const body = (Math.sin(p1) * .7 + Math.sin(p2) * .35) * Math.exp(-t / .055), wire = bp * Math.exp(-t / .1) * .85; d[i] = Math.tanh(1.3 * (body + wire)) * Math.min(1, t / .001); } }, 3);
  mk('brush', .3, (d, sr) => { let hp = 0, prev = 0, lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); hp = .9 * (hp + n - prev); prev = n; lp += .4 * (hp - lp); d[i] = lp * Math.exp(-t / .07) * Math.min(1, t / .004); } }, 3);
  mk('ghost', .12, (d, sr) => { let p = 0, hp = 0, prev = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = rnd(); hp = .85 * (hp + n - prev); prev = n; p += 2 * Math.PI * 200 / sr; d[i] = (hp * .8 + Math.sin(p) * .4) * Math.exp(-t / .025) * Math.min(1, t / .001); } }, 3);
  const metal = (d, sr, dec) => { const fs = [2, 3, 4.16, 5.43, 6.79, 8.21].map(m => m * 317), ph = fs.map(() => Math.random()); let h1 = 0, p1 = 0, h2 = 0, p2 = 0;
    for (let i = 0; i < d.length; i++) { const t = i / sr; let x = 0; for (let k = 0; k < 6; k++) { ph[k] += fs[k] / sr; x += (ph[k] % 1) < .5 ? 1 : -1; } x = x / 6 + rnd() * .35;
      h1 = .7 * (h1 + x - p1); p1 = x; h2 = .7 * (h2 + h1 - p2); p2 = h1; d[i] = h2 * Math.exp(-t / dec) * Math.min(1, t / .0008); } };
  mk('hat', .15, (d, sr) => metal(d, sr, .022), 3); mk('ohat', .5, (d, sr) => metal(d, sr, .13), 2);
  return DR;
}
function hit(T, name, t, v, o = {}) { const bank = drums()[name], s = ac.createBufferSource(); s.buffer = bank[Math.floor(Math.random() * bank.length)]; if (o.rate) s.playbackRate.value = o.rate;
  const g = g0(); g.gain.setValueAtTime(v, t); if (o.cut) { g.gain.setValueAtTime(v, t + o.cut); g.gain.linearRampToValueAtTime(0, t + o.cut + .04); }
  s.connect(g); s.start(t); out(T, g, { pan: o.pan || 0, rev: o.rev || 0 }); }
const KS = {};
function ks(n) {               // a plucked string (Karplus-Strong), worked out once per note
  if (KS[n]) return KS[n]; const sr = ac.sampleRate, len = Math.floor(sr * 2.6), b = ac.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / M(n))), buf = new Float32Array(p);
  { let y = 0; for (let i = 0; i < p * 3; i++) { y += .45 * ((Math.random() * 2 - 1) - y); buf[i % p] = y * .9; } } let k = 0;   // a softened burst: a warmer pick, no harsh first sample
  for (let i = 0; i < len; i++) { const a = buf[k], b2 = buf[(k + 1) % p]; d[i] = a; buf[k] = (a + b2) * .4985; k = (k + 1) % p; }
  return KS[n] = b;
}

// ================= harmony =================
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
// scale degree (1 = tonic, 8 = tonic an octave up, 0 = the 7th below) to MIDI
const dn = (T, d, oct = 0) => { const sc = SCALES[T.scale], i = d - 1, o = Math.floor(i / 7), k = ((i % 7) + 7) % 7; return T.root + sc[k] + 12 * (o + oct); };
// a chord token: "1" triad on degree 1, "5^" with its 7th, "5h" the harmonic-minor V (major), "4m" forced minor
function chordPCs(T, tok) { const d = parseInt(tok), seven = tok.includes('^'); const sc = SCALES[T.scale]; const pc = k => sc[(((d - 1 + k) % 7) + 7) % 7];
  const out = [pc(0), pc(2), pc(4)]; if (seven) out.push(pc(6)); if (tok.includes('h')) out[1] = (out[0] + 4) % 12; return { root: out[0], pcs: out.map(x => (x + T.root) % 12) }; }
// voice-led chord: each new chord keeps its notes close to the last one (smooth, like a player would)
function voice(prev, pcs, center) { let best = null, bs = 1e9; for (let inv = 0; inv < pcs.length; inv++) { const ns = []; let base = center - 6; for (let k = 0; k < pcs.length; k++) { const pc = pcs[(k + inv) % pcs.length]; let n = base; while ((n % 12 + 12) % 12 !== pc) n++; ns.push(n); base = n + 1; }
    const sc = prev ? ns.reduce((a, n, k) => a + Math.abs(n - (prev[k] ?? prev[prev.length - 1])), 0) : Math.abs(ns[0] - center); if (sc < bs) { bs = sc; best = ns; } } return best; }
// ---- the songs: chords per bar and a written melody (degree:beats, r = rest), in sections played in a form ----
// melodies are composed (chord tones on the beat, steps between, phrases that answer each other and land home)
const SONGS = {
 comfy: [
  { name: 'Puddle Steps', scale: 'major', bpm: 86, form: 'I A A B A O',
    A: { ch: '1^ 6^ 2^ 5^ 1^ 6^ 4^ 1^', mel: '3:1 5:.5 6:.5 5:1 3:1 | 8:1.5 6:.5 5:1 3:1 | 4:1 6:.5 5:.5 4:1 2:1 | 2:.5 3:.5 5:2 r:1 | 3:1 5:.5 6:.5 5:1 8:1 | 10:1.5 9:.5 8:1 6:1 | 6:1 5:.5 4:.5 3:1 2:1 | 1:3 r:1' },
    B: { ch: '4^ 5 3^ 6^ 4^ 5 1^ 1^', mel: '6:.5 8:.5 6:.5 8:.5 9:2 | 7:.5 9:.5 7:.5 9:.5 10:2 | 10:1 9:1 8:1 7:1 | 8:3 r:1 | 6:.5 8:.5 6:.5 8:.5 9:1 8:1 | 7:1 9:1 12:2 | 10:1.5 9:.5 8:2 | r:4' } },
  { name: 'Mossy Window', scale: 'mixo', bpm: 92, form: 'I A B A B O',
    A: { ch: '1 4 1 5 1 4 6 5', mel: '5:.5 6:.5 8:1 6:.5 5:1.5 | 4:.5 5:.5 6:1 5:2 | 5:.5 6:.5 8:1 9:.5 8:1.5 | 7:3 r:1 | 5:.5 6:.5 8:1 6:.5 5:1.5 | 4:.5 5:.5 6:1 8:2 | 6:1 5:1 3:1 2:1 | 2:3 r:1' },
    B: { ch: '4 4 1 1 2 2 5 5', mel: '8:1 9:.5 8:.5 6:2 | 4:1 6:1 8:2 | 5:1 6:.5 5:.5 3:2 | 1:1 3:1 5:2 | 2:1 3:.5 4:.5 6:2 | 5:1 4:1 3:2 | 2:1 3:1 5:1 7:1 | 8:2 r:2' } } ],
 dream: [
  { name: 'Pale Motel', scale: 'major', bpm: 72, form: 'I A A B A O',
    A: { ch: '1^ 4^ 1^ 4^ 6 4^ 1^ 5', mel: '5:3 3:1 | 4:4 | 5:2 6:1 5:1 | 3:4 | 1:2 3:2 | 4:2 6:2 | 5:3 3:1 | 2:4' },
    B: { ch: '6 3 4 1 6 3 4 5', mel: '8:3 7:1 | 5:4 | 6:2 5:1 4:1 | 3:4 | 8:3 9:1 | 7:4 | 6:2 5:1 4:1 | 5:4' } },
  { name: 'Late Shoreline', scale: 'major', bpm: 68, form: 'I A B A O',
    A: { ch: '6 4 1 5 6 4 1 5', mel: '3:2 2:1 1:1 | 1:4 | 3:2 4:1 5:1 | 5:4 | 6:2 5:1 3:1 | 4:4 | 3:2 2:1 1:1 | 2:4' },
    B: { ch: '4 5 6 6 4 5 1 1', mel: '6:2 8:2 | 7:2 5:2 | 8:3 6:1 | 6:4 | 6:2 8:2 | 9:2 7:2 | 8:4 | r:4' } } ],
 blocks: [
  { name: 'Birch Morning', scale: 'major', bpm: 66, form: 'A B A O',
    A: { ch: '1 3 4 1 6 3 4 5', mel: '5:2 r:2 | 7:1.5 5:.5 r:2 | 8:2 6:2 | 5:4 | 3:2 r:1 5:1 | 7:3 r:1 | 6:2 4:2 | 2:4' },
    B: { ch: '4 1 4 5 4 1 2 5', mel: 'r:2 6:2 | 5:2 3:2 | r:2 6:1 8:1 | 7:4 | r:2 6:2 | 8:2 10:2 | 9:3 r:1 | 7:4' } },
  { name: 'Snowfall Hollow', scale: 'lydian', bpm: 62, form: 'A A B A O',
    A: { ch: '1 2 1 2 6 5 4 1', mel: '8:3 r:1 | 9:2 11:2 | 10:3 r:1 | 9:4 | 6:2 r:2 | 7:2 5:2 | 6:3 r:1 | 5:4' },
    B: { ch: '4 5 6 5 4 5 1 1', mel: 'r:2 4:1 6:1 | 9:3 r:1 | 8:2 6:2 | 5:4 | r:2 4:1 6:1 | 9:2 10:2 | 8:4 | r:4' } } ],
 anime: [
  { name: 'Falling Blossom', scale: 'major', bpm: 78, form: 'I A A B A O',
    A: { ch: '4^ 5 3^ 6 4^ 5 1 1', mel: '6:1 5:.5 6:.5 8:2 | 7:1 6:.5 5:.5 5:2 | 3:1 5:1 7:1 6:1 | 6:3 r:1 | 6:1 5:.5 6:.5 8:2 | 9:1 8:.5 9:.5 10:2 | 10:2 9:1 8:1 | 8:3 r:1' },
    B: { ch: '6 3 4 1 2 5 1 5', mel: '10:1.5 9:.5 8:2 | 7:1.5 8:.5 5:2 | 6:1 8:1 11:2 | 10:4 | 9:1.5 8:.5 6:2 | 7:1 9:1 12:2 | 10:3 8:1 | 9:4' } },
  { name: 'Last Sky', scale: 'major', bpm: 140, form: 'I A B A B O',
    A: { ch: '6 4 5 1 6 4 5 5', mel: '3:.5 5:.5 6:1 6:.5 5:.5 6:1 | 8:1 6:1 5:2 | 5:.5 6:.5 8:1 9:1 8:1 | 10:4 | 3:.5 5:.5 6:1 6:.5 5:.5 6:1 | 8:1 9:1 10:2 | 9:1 8:1 9:1 10:1 | 9:4' },
    B: { ch: '4 5 3 6 4 5 1 1', mel: '10:1.5 9:.5 8:1 9:1 | 10:1.5 12:.5 12:2 | 10:1 9:1 8:1 7:1 | 8:2 6:2 | 10:1.5 9:.5 8:1 9:1 | 12:2 13:2 | 12:4 | r:4' } } ],
 casino: [
  { name: 'Velvet Ante', scale: 'dorian', bpm: 100, form: 'I A A B A O',
    A: { ch: '1^ 1^ 4^ 4^ 1^ 1^ 5h 5h', mel: '1:.5 3:.5 5:.5 6:1 5:.5 3:1 | r:1 3:.5 4:.5 3:.5 1:1.5 | 4:.5 6:.5 8:.5 9:1 8:.5 6:1 | r:1 6:.5 5:.5 4:.5 3:1.5 | 1:.5 3:.5 5:.5 6:1 5:.5 3:1 | 8:1 7:.5 6:.5 5:2 | 5:.5 7:.5 9:.5 8:1 7:.5 5:1 | 5:3 r:1' },
    B: { ch: '6^ 7 1 1 6^ 7 5h 5h', mel: '8:1 6:1 8:1 6:1 | 7:1.5 5:.5 7:2 | 8:.5 10:.5 8:.5 5:.5 6:2 | r:4 | 8:1 6:1 8:1 9:1 | 10:1.5 9:.5 7:2 | 7:1 9:1 7:1 5:1 | 5:3 r:1' } },
  { name: 'Crooked Blinds', scale: 'minor', bpm: 104, form: 'I A B A B O',
    A: { ch: '1 6 7 1 4 5h 1 1', mel: '5:1 5:.5 6:.5 5:1 3:1 | 3:1.5 4:.5 3:1 1:1 | 2:.5 4:.5 2:.5 4:.5 6:1 5:1 | 5:3 r:1 | 6:1 6:.5 5:.5 4:1 6:1 | 7:1.5 5:.5 2:2 | 3:.5 4:.5 3:.5 2:.5 1:2 | r:4' },
    B: { ch: '6 7 3 6 4 5h 1 5h', mel: '8:2 7:1 6:1 | 9:2 8:1 7:1 | 8:1 7:1 5:2 | 3:4 | 6:1 8:1 9:1 8:1 | 7:1.5 9:.5 7:2 | 8:3 r:1 | 7:4' } } ],
 breakcore: [
  { name: 'Glass Bloom', scale: 'minor', bpm: 174, form: 'I A A B A O',
    A: { ch: '1 1 6 6 3 3 7 7', mel: '8:1 10:1 12:1 10:1 | 11:2 10:1 8:1 | 8:1 10:1 13:1 12:1 | 10:4 | 10:1 12:1 15:1 12:1 | 13:2 12:1 10:1 | 9:1 10:1 12:1 9:1 | 7:4' },
    B: { ch: '4 4 5h 5h 6 6 5h 5h', mel: '11:.5 12:.5 13:1 12:1 11:1 | 10:2 8:2 | 9:.5 10:.5 12:1 11:1 9:1 | 7:4 | 13:1 12:1 10:1 8:1 | 10:2 13:2 | 12:2 11:2 | 12:4' } },
  { name: 'Cyan Tears', scale: 'minor', bpm: 180, form: 'I A B A B O',
    A: { ch: '6 4 1 5h 6 4 1 5h', mel: '10:1.5 8:.5 6:2 | 8:1.5 6:.5 4:2 | 3:1 5:1 8:1 10:1 | 9:4 | 10:1.5 8:.5 6:2 | 8:1.5 9:.5 10:2 | 12:1 10:1 8:1 5:1 | 7:4' },
    B: { ch: '1 3 7 4 1 3 5h 5h', mel: '8:.5 8:.5 10:1 12:2 | 10:.5 10:.5 12:1 15:2 | 14:1 12:1 11:1 10:1 | 11:4 | 8:.5 8:.5 10:1 12:2 | 10:.5 12:.5 13:1 15:2 | 14:2 12:2 | 12:4' } } ],
 rage: [
  { name: 'Ice Bells', scale: 'minor', bpm: 150, form: 'I A A B A O', loop: '8:.5 10:.5 12:.5 10:.5 11:.5 10:.5 8:.5 7:.5',
    A: { ch: '1 1 6 6 4 4 5h 5h' }, B: { ch: '6 6 7 7 1 1 5h 5h' } },
  { name: 'Chrome Drip', scale: 'harm', bpm: 156, form: 'I A B A B O', loop: '12:.5 11:.5 8:.5 11:.5 12:.5 13:.5 12:.5 8:.5',
    A: { ch: '1 1 6 6 1 1 5h 5h' }, B: { ch: '4 4 6 6 4 4 5h 5h' } } ],
 field: [
  { name: 'Clockwork Parade', scale: 'major', bpm: 128, form: 'I A A B A O',
    A: { ch: '1 1 4 5 1 1 4 5', mel: '1:.5 3:.5 5:1 3:.5 5:.5 8:1 | 7:.5 8:.5 9:.5 8:.5 7:1 5:1 | 6:.5 6:.5 8:1 6:.5 5:.5 4:1 | 5:2 r:2 | 1:.5 3:.5 5:1 3:.5 5:.5 8:1 | 10:.5 9:.5 8:.5 7:.5 8:1 10:1 | 9:.5 8:.5 6:.5 4:.5 7:1 9:1 | 8:2 r:2' },
    B: { ch: '6 6 2 2 4 4 5 5', mel: '6:1 r:.5 6:.5 8:1 6:1 | 5:1.5 3:.5 5:2 | 2:.5 4:.5 6:.5 8:.5 9:1 8:1 | 6:4 | 4:.5 6:.5 8:.5 6:.5 9:1 8:1 | 6:1 8:1 11:2 | 9:.5 8:.5 7:.5 6:.5 5:1 7:1 | 5:4' } },
  { name: 'Yolk Hollow', scale: 'dorian', bpm: 120, form: 'I A B A B O',
    A: { ch: '1 7 6 7 1 7 4 5', mel: '5:1 8:1 7:.5 6:.5 5:1 | 4:1.5 5:.5 2:2 | 3:1 6:1 5:.5 4:.5 3:1 | 2:1.5 3:.5 4:2 | 5:1 8:1 7:.5 6:.5 5:1 | 9:1.5 8:.5 7:2 | 6:.5 5:.5 4:.5 3:.5 4:1 6:1 | 5:4' },
    B: { ch: '4 4 1 1 4 4 5 5', mel: '8:1 6:1 4:1 6:1 | 8:2 9:2 | 8:1 5:1 3:1 5:1 | 8:4 | 8:1 6:1 4:1 6:1 | 10:2 11:2 | 12:1 11:1 10:1 9:1 | 8:4' } } ]
};
// strong beats and long notes sit on a chord tone (nearest one, keeping the melody's shape); quick notes between may pass
function fitChord(T, n, pcs) { const strong = (n.pos % 2 === 0 && n.dur >= .5) || n.dur >= 1.5; const ok = d => pcs.includes(((dn(T, d) % 12) + 12) % 12);
  if (!strong || ok(n.d)) return n.d; for (const k of [-1, 1, -2, 2]) if (ok(n.d + k)) return n.d + k; return n.d; }
function parseMel(str) { const bars = []; for (const b of (str || '').split('|')) { const notes = []; let pos = 0; for (const tok of b.trim().split(/\s+/).filter(Boolean)) { const [d, du] = tok.split(':'); const dur = +du; if (d !== 'r') notes.push({ d: +d, pos, dur }); pos += dur; } bars.push(notes); } return bars; }
// arrangement per genre: which layers play in each part of the form (I intro, A/B sections, O outro)
const LAY = {
  comfy: { I: 'keys', A: 'keys,bass,drums,lead', B: 'keys,bass,drums,lead,counter', O: 'keys,lead' },
  dream: { I: 'keys,pad', A: 'keys,pad,bass,drums,lead', B: 'keys,pad,bass,drums,lead', O: 'keys,pad' },
  blocks: { I: 'keys', A: 'keys,lead,pad', B: 'keys,lead,pad,bass', O: 'keys' },
  anime: { I: 'keys', A: 'keys,bass,pad,lead', B: 'keys,bass,pad,lead,drums', O: 'keys,pad' },
  casino: { I: 'keys,bass', A: 'keys,bass,drums,lead', B: 'keys,bass,drums,lead', O: 'keys' },
  breakcore: { I: 'pad,keys', A: 'pad,keys,bass,drums,lead', B: 'pad,bass,drums,lead,chop', O: 'pad,lead' },
  rage: { I: 'lead,pad', A: 'lead,bass,drums', B: 'lead,bass,drums,rolls,pad', O: 'lead' },
  field: { I: 'bass', A: 'bass,drums,lead,keys', B: 'bass,drums,lead,keys', O: 'lead,keys' },
};
// ================= genres: how each one plays a bar of a song =================
const G = {};
const each = (T, f) => f;
G.comfy = { label: 'Comfy chip', bar(T, i, t, b, S, X) { const q = b / 4, sw = x => t + x * q + ((x * 2) % 2 === 1 ? .06 * q : 0);
  if (S.keys) X.voicing.forEach((n, k) => { I.epiano(T, n, t + k * .012, q * 1.7, .032); I.epiano(T, n, t + q * 2 + k * .012, q * 1.6, .024); });
  if (S.bass) { I.chip(T, X.root - 12, t, q * 1.6, .06, { w: 'triangle', rev: .05 }); I.chip(T, X.root - 12 + 7, t + q * 2, q * .9, .045, { w: 'triangle', rev: .05 }); I.chip(T, X.root - 12, t + q * 3, q * .9, .045, { w: 'triangle', rev: .05 }); }
  if (S.drums) { I.kick(T, t, .26, { dec: .25 }); I.kick(T, sw(2.5), .16, { dec: .2 }); I.snare(T, t + q, .045, { ft: 'bandpass', f: 1800, dec: .09, noTone: true, rev: .15 }); I.snare(T, t + 3 * q, .045, { ft: 'bandpass', f: 1800, dec: .09, noTone: true, rev: .15 }); for (let k = 0; k < 8; k++) I.hat(T, sw(k / 2), k % 2 ? .008 : .014, { f: 7000 }); }
  if (S.lead) for (const n of X.mel) I.chip(T, dn(T, n.d, 1), sw(n.pos), Math.max(.12, n.dur * q * .85), .028, { duty: .25, rev: .18, dly: .18, cut: 2400 });
  } };
G.dream = { label: 'Dream pop', bar(T, i, t, b, S, X) { const q = b / 4, v = X.voicing;
  if (S.keys) { const arp = [0, 1, 2, 3, 2, 1, 2, 3]; for (let k = 0; k < 8; k++) I.guitar(T, v[arp[k] % v.length] + 12, t + k * q / 2, q * 1.2, .075, { pan: .25 }); }
  if (S.pad) I.pad(T, v, t, b, .009, { w: 'triangle', cut: 700, cut2: 1000, a: 1 });
  if (S.bass) I.bass(T, X.root - 12, t, b * .95, .07, { w: 'sine', cut: 400, cut2: 380, q: .3 });
  if (S.drums) { I.kick(T, t, .24, { dec: .45, rev: .15 }); I.kick(T, t + 2.5 * q, .14, { rev: .15 }); I.snare(T, t + q, .05, { ft: 'bandpass', f: 1200, rev: .9, dec: .28, noTone: true }); I.snare(T, t + 3 * q, .05, { ft: 'bandpass', f: 1200, rev: .9, dec: .28, noTone: true }); }
  if (S.lead) for (const n of X.mel) I.guitar(T, dn(T, n.d, 1), t + n.pos * q, n.dur * q, .1, { pan: -.25, rev: 1, dly: .35 }); } };
G.blocks = { label: 'Block world', bar(T, i, t, b, S, X) { const q = b / 4, v = X.voicing;
  if (S.keys) { I.piano(T, X.root - 12, t, b, .045, { rev: .9 }); v.slice(0, 3).forEach((n, k) => I.piano(T, n, t + q * (k === 0 ? 0 : k === 1 ? 1.02 : 2.04), q * 2.5, .028, { rev: .9 })); }
  if (S.pad) I.pad(T, v.slice(0, 3), t, b, .006, { w: 'sine', a: 1.6, cut: 1000 });
  if (S.bass) I.piano(T, X.root - 24, t, b, .04, { rev: .8 });
  if (S.lead) for (const n of X.mel) I.piano(T, dn(T, n.d, 1), t + n.pos * q, n.dur * q, .05, { rev: .95, pan: .15 }); } };
G.anime = { label: 'Anime soundtrack', bar(T, i, t, b, S, X) { const q = b / 4, v = X.voicing, fast = T.bpm > 110;
  if (S.keys) { if (fast) for (let k = 0; k < 8; k++) I.piano(T, v[k % v.length] + (k >= 4 ? 12 : 0), t + k * q / 2, q / 2, .035); else { const arp = [0, 1, 2, 3, 2, 1, 2, 3]; for (let k = 0; k < 8; k++) I.piano(T, v[arp[k] % v.length], t + k * q / 2, q, .035, { rev: .6 }); } }
  if (S.pad) I.strings(T, v.slice(0, 3), t, b, .016, { a: fast ? .1 : .6, cut: 1800 });
  if (S.bass) I.piano(T, X.root - 12, t, b, .06, { pan: -.2 });
  if (S.drums && fast) for (let k = 0; k < 4; k++) { if (k % 2 === 0) I.kick(T, t + k * q, .26); else I.snare(T, t + k * q, .09, { f: 2200 }); I.hat(T, t + k * q + q / 2, .02); }
  if (S.lead) for (const n of X.mel) (fast ? I.lead : I.piano)(T, dn(T, n.d, 1), t + n.pos * q, n.dur * q * .95, fast ? .03 : .065, fast ? { w: 'sawtooth', cut: 2200, vd: 10, rev: .4 } : { rev: .7 }); } };
G.casino = { label: 'Casino synth', bar(T, i, t, b, S, X) { const q = b / 4, v = X.voicing, sw = x => t + x * q + ((x * 2) % 2 === 1 ? .15 * q : 0);
  if (S.keys) for (let k = 0; k < 4; k++) I.organ(T, v, sw(k + .5), q * .4, .022);
  if (S.bass) { const ln = [0, 7, 12, 7]; for (let k = 0; k < 4; k++) I.bass(T, X.root - 12 + ln[k], t + k * q, q * .8, .085, { cut: 800, cut2: 200, q: 2 }); }
  if (S.drums) for (let k = 0; k < 4; k++) { if (k % 2 === 0) I.kick(T, t + k * q, .3); else I.snare(T, t + k * q, .1, { f: 2000 }); I.hat(T, sw(k + .5), .028); }
  if (S.lead) for (const n of X.mel) I.lead(T, dn(T, n.d, 1), sw(n.pos), n.dur * q * .9, .032, { vd: 18, cut: 1900, bend: n.dur >= 1 && n.d % 2 ? -1 : 0 }); } };
G.breakcore = { label: 'Breakcore', bar(T, i, t, b, S, X) { const s = b / 16, q = b / 4, v = X.voicing;
  if (S.pad) I.pad(T, v, t, b, .012, { cut: 1100, cut2: 1800, a: .4 });
  if (S.keys) for (let k = 0; k < 4; k++) I.piano(T, v[k % v.length] + 12, t + k * q, q * 1.5, .026, { rev: .5 });
  if (S.bass) I.bass(T, X.root - 12, t, b * .92, .07, { reese: true, cut: 380, cut2: 300, q: .8 });
  if (S.drums) { // a two-bar break, the same every time so it grooves: K . . . S . . K . K S . . K S .
    const A = 'k...s..k.ks..ks.', B2 = 'k...s..k..s.k.s.', pat = i % 2 ? B2 : A, fill = S.chop && i % 8 === 7;
    for (let k = 0; k < 16; k++) { const tt = t + k * s, c = fill && k >= 12 ? 's' : pat[k];
      if (c === 'k') I.kick(T, tt, .3, { dec: .18 }); else if (c === 's') I.snare(T, tt, fill && k >= 12 ? .07 + (k - 12) * .02 : .13, { f: 1500, dec: .11 });
      else if (k % 2 === 1) I.snare(T, tt, .025, { f: 2500, dec: .04, noTone: true });            // quiet ghost notes
      if (k % 2 === 0) I.hat(T, tt, .018, { dec: .03 }); } }
  if (S.lead) for (const n of X.mel) I.bell(T, dn(T, n.d, 0), t + n.pos * q, n.dur, .03, { r: 3.01, i: .8, dec: Math.min(1.4, .4 + n.dur * .3), rev: .5, dly: .15 }); } };
G.rage = { label: 'Rage trap', bar(T, i, t, b, S, X) { const s = b / 16, q = b / 4;
  if (S.lead) for (const n of T.loop) I.bell(T, dn(T, n.d, 0) + (X.root % 12 === T.root % 12 ? 0 : 0), t + n.pos * q, .4, .03, { r: 2, i: 1.2, dec: .55, dly: .2, rev: .35 });
  if (S.pad) I.pad(T, X.voicing.slice(0, 3), t, b, .007, { w: 'triangle', cut: 800 });
  if (S.bass) { I.sub808(T, X.root - 24, t, q * 2.8, .26, { dist: 3 }); I.sub808(T, X.root - 24, t + q * 3, q * .9, .2, { dist: 3, glide: i % 4 === 3 ? 12 : 0 }); }
  if (S.drums) { I.kick(T, t, .34); if (i % 2) I.kick(T, t + 10 * s, .25); I.snare(T, t + 8 * s, .17, { f: 1300, dec: .14 });
    for (let k = 0; k < 16; k += 2) { if (S.rolls && k === 14 && i % 2) { for (let z = 0; z < 4; z++) I.hat(T, t + k * s + z * s / 2, .02, { f: 9000, dec: .015 }); } else I.hat(T, t + k * s, .025, { f: 9000 }); } } } };
G.field = { label: 'Monster RPG', bar(T, i, t, b, S, X) { const q = b / 4, v = X.voicing;
  if (S.bass) for (let k = 0; k < 8; k++) I.chip(T, X.root - 12 + (k % 2 ? 12 : 0), t + k * q / 2, q * .38, .045, { w: 'triangle', rev: .05 });
  if (S.keys) for (let k = 0; k < 4; k++) v.slice(0, 3).forEach(n => I.chip(T, n, t + k * q + q / 2, q * .25, .009, { duty: .125, rev: .1 }));
  if (S.drums) { I.kick(T, t, .26, { f0: 120 }); I.kick(T, t + 2 * q, .2, { f0: 120 }); I.snare(T, t + q, .07, { f: 3000, dec: .06, noTone: true }); I.snare(T, t + 3 * q, .07, { f: 3000, dec: .06, noTone: true }); }
  if (S.lead) for (const n of X.mel) I.chip(T, dn(T, n.d, 1), t + n.pos * q, Math.max(.1, n.dur * q * .8), .03, { duty: .25, rev: .2, dly: .12 }); } };
// menus get the chill pieces, battles the active ones
const MOOD = { comfy: 'chill', dream: 'chill', blocks: 'chill', anime: 'both', casino: 'active', breakcore: 'active', rage: 'active', field: 'active' };
const LEVEL = { comfy: 1.4, dream: 1.15, blocks: 1.5, anime: .9, casino: 1, breakcore: .5, rage: .4, field: 2 };
// the catalogue: every composed song, in two keys (a second performance a few steps away, so repeats feel fresh)
const TRACKS = [];
for (const g in SONGS) SONGS[g].forEach((song, k) => [0, 1].forEach(v => { const keyBase = { comfy: 53, dream: 52, blocks: 55, anime: 53, casino: 50, breakcore: 52, rage: 49, field: 55 }[g];
  const root = keyBase + (v ? [5, -2, 3, 2][k % 4] : [0, 2, -1, 1][k % 4]); const mood = MOOD[g] === 'both' ? (song.bpm > 110 ? 'active' : 'chill') : MOOD[g];
  TRACKS.push({ id: g + k + '_' + v, g, k, v, root, mood, name: song.name + (v ? ' (Reprise)' : ''), seed: (k * 31 + v * 7 + g.length) }); }));
// ================= player: scheduling, cross-fades, shuffle with spaced repeats =================
let cur = null, nxt = null, timer = 0, hist = [], listeners = [], scene = 'menu:play';
const moodOf = sc => sc === 'battle' ? 'active' : 'chill';
// each menu has its own little motif (scale steps), played on a music box over whatever chill piece is on
const MOTIFS = { 'menu:play': [0, 2, 4, 7, 4], 'menu:deck': [4, 2, 0, -1, 0], 'menu:cards': [0, 4, 7, 9, 7], 'menu:rules': [2, 0, -3, 0, 2] };
function quote(T, at, soft) { const m = MOTIFS[scene]; if (!m || !T) return; const q = T.barDur / 4; m.forEach((d, k) => I.bell(T, dn(T, d + 1, 1), at + k * q * (k === m.length - 1 ? 1 : .5), .6, soft ? .018 : .03, { r: 4.01, i: .9, dec: 1.4, rev: .7, dly: .3 })); }
const FADE = 6;
function makeTrack(def) {
  const song = SONGS[def.g][def.k], T0bpm = song.bpm + (def.v ? -4 : 0), T = { def, g: def.g, name: def.name, scale: song.scale, root: def.root, bpm: song.bpm + (def.v ? -4 : 0), r: rng(def.seed) };
  T.bus = ac.createGain(); T.bus.gain.value = 0.0001; T.bus.connect(master); T.rev = ac.createGain(); T.rev.connect(revIn); T.dly = ac.createGain(); { const d = ac.createDelay(2), fb = ac.createGain(), lp = ac.createBiquadFilter(), w = ac.createGain(); d.delayTime.value = Math.min(1.5, 180 / T0bpm); fb.gain.value = .32; lp.type = 'lowpass'; lp.frequency.value = 2600; w.gain.value = .45; T.dly.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(w); w.connect(T.bus); }
  T.barDur = 240 / T.bpm; if (song.loop) T.loop = parseMel(song.loop)[0];
  // lay the form out bar by bar: chords (voice-led), melody, and which layers play
  T.bars = []; let prev = null; const secOf = n => song[n] || song.A;
  for (const part of song.form.split(' ')) { const sec = part === 'I' || part === 'O' ? song.A : secOf(part), chs = sec.ch.split(' '), mel = parseMel(sec.mel);
    const n = part === 'I' ? 4 : part === 'O' ? 4 : chs.length, lay = Object.fromEntries((LAY[def.g][part] || LAY[def.g].A).split(',').map(x => [x, true]));
    for (let k = 0; k < n; k++) { const ci = part === 'O' ? chs.length - 4 + k : k, c = chordPCs(T, chs[ci % chs.length]); const v = voice(prev, c.pcs, 58); prev = v;
      let root = T.root + c.root; while (root > T.root + 6) root -= 12; while (root < T.root - 6) root += 12;
      const bm = (part === 'I' ? [] : mel[ci % mel.length] || []).map(n => ({ ...n, d: fitChord(T, n, c.pcs) }));
      T.bars.push({ voicing: v, root, mel: bm, S: lay }); } }
  T.sections = T.bars.map(x => x.S); T.bar = 0; return T;
}
// a song plays to the end of its outro and its echoes ring out, then the next one starts from its own intro;
// a skip or a menu↔battle change fades the song out quickly, then the next begins cleanly
const GAP = 1.4, OUT = 1.8;
function startTrack(T, at, fadeIn) { T.next = at; const g = T.bus.gain, L = .9 * LEVEL[T.g]; g.cancelScheduledValues(0); g.setValueAtTime(fadeIn ? 0.0001 : L, at); if (fadeIn) g.exponentialRampToValueAtTime(L, at + .6); }
function stopTrack(T, at) { const g = T.bus.gain; g.cancelScheduledValues(at); g.setValueAtTime(Math.max(.0001, g.value), at); g.setTargetAtTime(0.0001, at, OUT / 5); T.end = at + OUT + .2; T.stopped = true; }
function retire(T, after) { setTimeout(() => { try { T.bus.disconnect(); T.dly.disconnect(); T.rev.disconnect(); } catch (_) {} }, after * 1000); }
function choose() {
  const want = moodOf(scene), mood = TRACKS.filter(x => x.mood === want), pool = mood.filter(x => !genresOn || genresOn.includes(x.g)); const all = pool.length ? pool : mood;
  const space = Math.max(0, Math.floor(all.length * .6)), recent = hist.slice(-space);
  let c = all.filter(x => !recent.includes(x.id) && (!cur || x.id !== cur.def.id)); if (!c.length) c = all.filter(x => !cur || x.id !== cur.def.id);
  if (cur && c.some(x => x.g !== cur.g) && Math.random() < .7) c = c.filter(x => x.g !== cur.g);        // usually move to another genre
  const d = c[Math.floor(Math.random() * c.length)]; hist.push(d.id); if (hist.length > 60) hist.shift(); return d;
}
function tick() {
  // music off: stop making notes, not just silence them
  if (!ac || !on) return; const now = ac.currentTime, ahead = now + .25;
  for (const T of [cur, nxt]) { if (!T || T.stopped) continue; while (T.next < ahead && T.bar < T.bars.length && (T === cur || true)) { if (T.next < now - .05) { T.next += T.barDur; T.bar++; continue; } const S = T.sections[T.bar]; try { G[T.g].bar(T, T.bar, T.next, T.barDur, S, T.bars[T.bar]); if (T === cur && scene !== 'battle' && T.def.mood === 'chill' && T.bar % 16 === 15 && T.bar < T.bars.length - 4) quote(T, T.next + T.barDur / 2, true); } catch (e) { console.warn(e); } T.next += T.barDur; T.bar++; } }
  // the song finished its outro: let it ring, then start the next one
  if (cur && !nxt && !cur.stopped && cur.bar >= cur.bars.length) { const old = cur; retire(old, (old.next - now) + 5); nxt = makeTrack(choose()); startTrack(nxt, old.next + GAP, false); cur = nxt; nxt = null; emit(); }
}
function showing() { return cur; }
function emit() { const T = showing(); for (const f of listeners) try { f(T ? { name: T.name, genre: G[T.g].label } : null); } catch (_) {} }
function begin() { if (!on) return; init(); if (ac.state === 'suspended') ac.resume(); if (cur) return; cur = makeTrack(choose()); startTrack(cur, ac.currentTime + .1, true); clearInterval(timer); timer = setInterval(tick, 80); tick(); emit(); }
function skip() { if (!ac || !cur) { begin(); return; } const now = ac.currentTime; const old = cur; stopTrack(old, now); retire(old, OUT + 1); cur = makeTrack(choose()); startTrack(cur, now + OUT * .8, true); emit(); }
function setScene(sc) {
  if (sc === scene) return; const before = moodOf(scene); scene = sc;
  if (!ac || !cur || !on) return;
  if (moodOf(sc) !== before) { skip(); return; }                 // menus ↔ battle: cross-fade to the other kind of music
  quote(cur, ac.currentTime + .05, false);                                    // another menu: its motif rings out over the music
}
function setOn(v) { on = !!v; saveSet(); if (on) { begin(); if (master) master.gain.setTargetAtTime(vol, ac.currentTime, .3); } else if (master) { master.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(() => { try { if (!on && ac && ac.state === 'running') ac.suspend(); } catch (_) {} }, 1500); } emit(); }
function setVol(v) { vol = Math.max(0, Math.min(1, v)); saveSet(); if (master && on) master.gain.setTargetAtTime(vol, ac.currentTime, .05); }
function setGenres(list) { genresOn = list && list.length ? list : null; saveSet(); }
const wake = () => { if (on) try { begin(); } catch (e) { console.warn(e); } };
document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true);
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend(); else if (on) ac.resume(); });
window.MUSIC = { _I: () => I, _ctx: (c) => { const k = [ac, master, revIn, dlyIn, noise]; ac = c; master = c.createGain(); master.connect(c.destination); revIn = c.createGain(); revIn.connect(master); dlyIn = c.createGain(); noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; return () => { [ac, master, revIn, dlyIn, noise] = k; }; }, _master: () => master, begin, skip, setScene, get scene() { return scene; }, setOn, setVol, setGenres, onChange: f => { listeners.push(f); }, get on() { return on; }, get vol() { return vol; }, get genres() { return genresOn; },
  GENRES: Object.fromEntries(Object.entries(G).map(([k, v]) => [k, v.label])), TRACKS, get now() { const T = showing(); return T ? { name: T.name, genre: G[T.g].label } : null; },
  _render: async (id, secs = 8, only) => { const def = TRACKS.find(x => x.id === id); const sr = 44100, oac = new OfflineAudioContext(2, sr * secs, sr); const keep = [ac, master, revIn, dlyIn, noise]; ac = oac; master = oac.createGain(); master.connect(oac.destination);
    revIn = oac.createGain(); revIn.connect(master); dlyIn = oac.createGain(); dlyIn.connect(master); noise = oac.createBuffer(1, sr * 2, sr); const nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; for (const k in KS) delete KS[k];
    const T = makeTrack(def); T.bus.gain.value = .9; let t = 0, b = 0; while (t < secs && b < T.sections.length) { const bi = Math.min(b + 8, T.bars.length - 1); G[T.g].bar(T, bi, t, T.barDur, only ? { [only]: true, chop: true } : T.sections[bi], T.bars[bi]); t += T.barDur; b++; }
    const buf = await oac.startRendering(); [ac, master, revIn, dlyIn, noise] = keep; for (const k in KS) delete KS[k]; return buf; }
};
})();
