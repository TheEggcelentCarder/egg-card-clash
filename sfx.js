window.SFX = (() => {
// ================= engine: one bus with a gentle top cut, a long dark reverb, stereo voices =================
let ac = null, bus = null, master = null, revIn = null, roomIn = null, noiseBuf = null, on = true, vol = 0.7;
try { const sv = JSON.parse(localStorage.getItem('clashSound') || 'null'); if (sv) { on = sv.on !== false; vol = Math.max(0, Math.min(1, +sv.vol >= 0 ? +sv.vol : 0.7)); } } catch (_) {}
let SP = { hall: 0.12, room: 0.55 };                                    // how much space the sound playing now gets (set per sound)
const SPACE = { dry: { hall: 0, room: 0.18 }, room: { hall: 0.12, room: 0.55 }, hall: { hall: 1, room: 0.3 } };
function impulse(sec, decay) {                                   // a long, soft, dark hall
  const r = ac.sampleRate, len = Math.floor(r * sec), b = ac.createBuffer(2, len, r);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0;
    for (let i = 0; i < len; i++) { const x = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); y += 0.28 * (x - y); d[i] = y * (i < r * 0.02 ? i / (r * 0.02) : 1); } }
  return b;
}
function A() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.25;
    master = ac.createGain(); master.gain.value = on ? vol : 0; master.connect(comp); const sc = ac.createWaveShaper(), cn = 2048, cc = new Float32Array(cn); for (let i = 0; i < cn; i++) { const x = i / (cn - 1) * 2 - 1, a = Math.abs(x); cc[i] = Math.sign(x) * (a < 0.6 ? a : 0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); } sc.curve = cc; sc.oversample = '4x'; /* anything loud rounds off softly instead of clipping: clipping is what pops */ comp.connect(sc); sc.connect(ac.destination);
    const shelf = ac.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 6500; shelf.gain.value = -7;   // nothing shrill
    const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28;
    bus = ac.createGain(); bus.connect(shelf); shelf.connect(hp); hp.connect(master);
    const rev = ac.createConvolver(); rev.buffer = impulse(4.2, 2.4); revIn = ac.createGain(); const wet = ac.createGain(); wet.gain.value = 0.6;
    const rlp = ac.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 5200;
    revIn.connect(rlp); rlp.connect(rev); rev.connect(wet); wet.connect(bus);
    const room = ac.createConvolver(); room.buffer = impulse(0.7, 3.2); roomIn = ac.createGain(); const rw = ac.createGain(); rw.gain.value = 0.5; roomIn.connect(room); room.connect(rw); rw.connect(bus);   // a small wooden room for everyday sounds
    const n = ac.sampleRate * 3; noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
const M = n => 440 * 2 ** ((n - 69) / 12);
let TS = 0, LV = 1, PANFLIP = false;                                              // time shift and level for layering several sounds into one moment
const now = () => ac.currentTime + TS;
function at(dt, lv, id) { const x = byId[id]; TS += dt; LV = lv; SP = SPACE[x.sp || 'dry']; try { x.p(); } finally { TS -= dt; LV = 1; } }
function outp(node, pan = 0, send = 0.45, dry = 1) {             // to the bus (and the hall), placed left-right
  const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, PANFLIP ? -pan : pan)); node.connect(p);
  const d = ac.createGain(); d.gain.value = dry * LV; p.connect(d); d.connect(bus);
  if (SP.hall) { const s = ac.createGain(); s.gain.value = send * SP.hall * LV; p.connect(s); s.connect(revIn); }
  if (SP.room) { const r = ac.createGain(); r.gain.value = Math.min(0.6, send + 0.15) * SP.room * LV; p.connect(r); r.connect(roomIn); } return p;
}
function envG(t, a, d, v) { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setTargetAtTime(0, t + a, Math.max(0.01, d / 4)); return g; }
const rnd = (a, b) => a + Math.random() * (b - a);
// D Lydian: the bright, dreamy, slightly magical mode
const LY = [62, 64, 66, 68, 69, 71, 73, 74, 76, 78, 80, 81, 83, 85, 86, 88];

// glass: a soft FM bell, mostly in the hall
function glass(n, t = 0, o = {}) {
  const T = now() + t, f = M(n), d = o.d || 1.8, c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain();
  c.type = 'sine'; m.type = 'sine'; c.frequency.value = f; m.frequency.value = f * (o.r || 3.01);
  mg.gain.setValueAtTime(f * (o.i || 1.1), T); mg.gain.exponentialRampToValueAtTime(f * 0.02, T + d * 0.6);
  m.connect(mg); mg.connect(c.frequency);
  const g = envG(T, o.a || 0.004, d, o.v || 0.07); c.connect(g); outp(g, o.pan !== undefined ? o.pan : rnd(-0.35, 0.35), o.send !== undefined ? o.send : 0.75);
  c.start(T); m.start(T); c.stop(T + d + 0.2); m.stop(T + d + 0.2);
}
// pad: detuned saws through a slowly opening lowpass
function pad(ns, t = 0, o = {}) {
  const T = now() + t, a = o.a || 0.35, d = o.d || 2.2;
  ns.forEach((n, k) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.6; f.frequency.setValueAtTime(o.cut || 700, T); f.frequency.linearRampToValueAtTime(o.cut2 || 1800, T + a + d * 0.5);
    const g = envG(T, a, d, (o.v || 0.022)); f.connect(g); outp(g, o.wide ? (k % 2 ? 0.45 : -0.45) : rnd(-0.25, 0.25), o.send || 0.7);
    [-9, 0, 9].forEach(dc => { const s = ac.createOscillator(); s.type = o.w || 'sawtooth'; s.frequency.value = M(n); s.detune.value = dc + rnd(-2, 2); s.connect(f); s.start(T); s.stop(T + a + d + 0.3); }); });
}
// air: breathy filtered noise that sweeps (and can travel across the stereo field)
function air(t = 0, o = {}) {
  const T = now() + t, a = o.a || 0.05, d = o.d || 0.4, s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf; s.loop = true; f.type = o.ft || 'bandpass'; f.Q.value = o.q || 0.9;
  f.frequency.setValueAtTime(o.f || 600, T); f.frequency.exponentialRampToValueAtTime(o.f2 || o.f || 600, T + a + d * 0.7);
  const g = envG(T, a, d, o.v || 0.08); s.connect(f); f.connect(g);
  const p = outp(g, o.p0 || 0, o.send !== undefined ? o.send : 0.5); if (o.p1 !== undefined) p.pan.linearRampToValueAtTime(PANFLIP ? -o.p1 : o.p1, T + a + d * 0.8);
  s.start(T, rnd(0, 2)); s.stop(T + a + d + 0.3);
}
// bloom: a deep, round magical thump with a slow tail
function bloom(t = 0, o = {}) {
  const T = now() + t, f = o.f || 55, s = ac.createOscillator(); s.type = 'sine'; s.frequency.setValueAtTime(f * (o.up ? 0.85 : 1.12), T); s.frequency.exponentialRampToValueAtTime(f, T + 0.35);
  const g = envG(T, o.a || 0.035, o.d || 1.6, o.v || 0.3); s.connect(g); outp(g, 0, o.send || 0.35); s.start(T); s.stop(T + (o.d || 1.6) + 0.4);
  if (!o.noPuff) air(t, { ft: 'lowpass', f: 900, f2: 200, d: 0.5, v: (o.v || 0.3) * 0.35, send: 0.4 });
}
// choir: soft "aah" voices
function choir(ns, t = 0, o = {}) {
  const T = now() + t, a = o.a || 0.45, d = o.d || 2.2;
  ns.forEach((n, k) => { const s = ac.createOscillator(); s.type = 'sawtooth'; s.frequency.value = M(n);
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 4.6 + k * 0.3; lg.gain.value = M(n) * 0.006; l.connect(lg); lg.connect(s.frequency);
    const g = envG(T, a, d, o.v || 0.03), mix = ac.createGain(); mix.gain.value = 1;
    [[720, 7], [1150, 8], [2600, 9]].forEach(([fr, q], i) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr * (o.vow || 1); b.Q.value = q; const bg = ac.createGain(); bg.gain.value = [1, 0.6, 0.18][i] * 3; s.connect(b); b.connect(bg); bg.connect(g); });
    outp(g, (k % 2 ? 1 : -1) * 0.35, o.send || 0.85); s.start(T); l.start(T); s.stop(T + a + d + 0.3); l.stop(T + a + d + 0.3); });
}
// riser: air swelling up into a moment
function riser(t = 0, dur = 0.8, o = {}) {
  const T = now() + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(o.f || 350, T); f.frequency.exponentialRampToValueAtTime(o.f2 || 4200, T + dur);
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(o.v || 0.12, T + dur); g.gain.exponentialRampToValueAtTime(0.0001, T + dur + 0.12);
  s.connect(f); f.connect(g); outp(g, 0, 0.5); s.start(T); s.stop(T + dur + 0.2);
  const sw = ac.createOscillator(), sg = ac.createGain(); sw.type = 'sine'; sw.frequency.setValueAtTime(M(o.n0 || 50), T); sw.frequency.exponentialRampToValueAtTime(M(o.n1 || 62), T + dur);
  sg.gain.setValueAtTime(0.0001, T); sg.gain.exponentialRampToValueAtTime((o.v || 0.12) * 0.6, T + dur); sg.gain.exponentialRampToValueAtTime(0.0001, T + dur + 0.1); sw.connect(sg); outp(sg, 0, 0.4); sw.start(T); sw.stop(T + dur + 0.2);
}
// shimmer: a cloud of tiny bells from the scale
function shimmer(t = 0, dur = 0.8, n = 10, o = {}) {
  const lo = o.lo || 74, hi = o.hi || 90, sc = LY.flatMap(x => [x, x + 12]).filter(x => x >= lo && x <= hi);
  for (let i = 0; i < n; i++) { const k = o.up ? Math.floor(i / n * sc.length) : Math.floor(Math.random() * sc.length);
    glass(sc[Math.min(sc.length - 1, k)], t + (o.up ? i / n * dur : Math.random() * dur), { v: (o.v || 0.03) * rnd(0.6, 1), d: o.d || 1.4, i: 0.7, pan: rnd(-0.8, 0.8) }); }
}
// tap: a soft, rounded UI touch (wood and glass, never a beep)
function tap(t = 0, o = {}) {                                        // a crisp UI click: tick + a resonant little body + a soft bubble, never a drum
  const T = now() + t, f = (o.f || 640) * 1.7, v = o.v || 0.09, pan = o.pan || 0;
  air(t, { ft: 'highpass', f: 3200, a: 0.0004, d: 0.005, v: v * 0.8, q: 0.7, p0: pan, send: 0.03 });
  air(t, { ft: 'bandpass', f, q: 11, a: 0.0008, d: Math.min(0.06, (o.d || 0.1) * 0.4), v: v * 2.2, p0: pan, send: 0.05 });
  const b = ac.createOscillator(); b.type = 'triangle'; b.frequency.setValueAtTime(f * 0.45, T); b.frequency.exponentialRampToValueAtTime(f * 0.62, T + 0.025);
  const g = envG(T, 0.002, 0.05, v * 0.35); b.connect(g); outp(g, pan, 0.04); b.start(T); b.stop(T + 0.15);
}
function thump(t = 0, o = {}) { air(t, { ft: 'lowpass', f: o.f || 260, a: 0.002, d: o.d || 0.14, v: o.v || 0.16, send: 0.08 }); air(t, { f: (o.f || 260) * 3, q: 1.2, a: 0.001, d: 0.03, v: (o.v || 0.16) * 0.5, send: 0.05 }); }   // weight without a pitch
// paper: grains of torn card stock
function paper(t = 0, dur = 0.3, n = 14, o = {}) { for (let i = 0; i < n; i++) air(t + Math.random() * dur, { a: 0.002, d: rnd(0.015, 0.05), f: (o.f || 1800) * rnd(0.6, 1.6), q: 2.2, v: (o.v || 0.09) * rnd(0.5, 1), p0: rnd(-0.4, 0.4), send: 0.25 }); }
// a short crack of breaking glass/crystal
function shards(t = 0, n = 10, o = {}) { for (let i = 0; i < n; i++) glass(LY[Math.floor(rnd(8, 16))] + 12 * (Math.random() < 0.3), t + Math.random() * (o.dur || 0.35), { v: (o.v || 0.035) * rnd(0.5, 1), d: rnd(0.3, 0.9), r: rnd(4.1, 6.7), i: 2.2, pan: rnd(-0.9, 0.9) }); }


// ---- physical sounds: card stock, foil and the table
function am(node, T, dur, rate, depth = 1, jit = 0.35) {              // rapid on/off: the teeth of a tear, a fluttering card
  const g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); l.type = 'square'; l.frequency.setValueAtTime(rate, T);
  for (let k = 1; k < 8; k++) l.frequency.setValueAtTime(rate * rnd(1 - jit, 1 + jit), T + dur * k / 8);
  g.gain.value = 1 - depth / 2; lg.gain.value = depth / 2; l.connect(lg); lg.connect(g.gain); node.connect(g); l.start(T); l.stop(T + dur + 0.1); return g;
}
function rip(t = 0, dur = 0.35, o = {}) {                            // a crisp, toothy tear: foil and card stock giving way
  const T = now() + t, v = o.v || 0.12, s = ac.createBufferSource(), f = ac.createBiquadFilter();
  s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(o.f || 1100, T); f.frequency.exponentialRampToValueAtTime(o.f2 || 2600, T + dur);
  s.connect(f); const a = am(f, T, dur, o.rate || 46, 0.9), g = ac.createGain();
  g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v, T + 0.015); g.gain.setValueAtTime(v * 0.9, T + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, T + dur + 0.04);
  a.connect(g); outp(g, o.pan || 0, 0.2); s.start(T, rnd(0, 2)); s.stop(T + dur + 0.1);
  for (let i = 0; i < (o.crinkle || 10); i++) air(t + Math.random() * dur, { ft: 'bandpass', f: rnd(2600, 4200), a: 0.001, d: rnd(0.006, 0.018), v: v * rnd(0.2, 0.45), q: 0.7, p0: rnd(-0.5, 0.5), send: 0.1 });   // foil crinkle
  air(t, { ft: 'lowpass', f: 420, a: 0.004, d: dur * 0.7, v: v * 0.5, send: 0.1 });   // the body of the pack
}
function flick(t = 0, o = {}) { air(t, { f: o.f || 2200, q: 1.6, a: 0.001, d: 0.03, v: o.v || 0.09, p0: o.pan || 0, send: 0.12 }); air(t + 0.004, { ft: 'highpass', f: 3000, a: 0.0005, d: 0.006, v: (o.v || 0.09) * 0.6, send: 0.05 }); }
function slap(t = 0, o = {}) { air(t, { ft: 'bandpass', f: o.f || 1300, q: 0.8, a: 0.0008, d: 0.045, v: o.v || 0.14, send: 0.12 }); air(t, { ft: 'highpass', f: 3500, a: 0.0004, d: 0.008, v: (o.v || 0.14) * 0.6, send: 0.04 }); thump(t, { v: (o.v || 0.14) * 0.6, d: 0.08, f: 300 }); }   // a card hitting the table
function flutter(t = 0, dur = 0.6, o = {}) { const T = now() + t, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(o.f || 900, T); f.frequency.linearRampToValueAtTime(o.f2 || 1500, T + dur);
  s.connect(f); const a = am(f, T, dur, o.rate || 14, 1, 0.15), g = envG(T, 0.03, dur, o.v || 0.08); a.connect(g); const p = outp(g, -0.3, 0.15); p.pan.linearRampToValueAtTime(0.3, T + dur); s.start(T, rnd(0, 2)); s.stop(T + dur + 0.3); }

const tone200 = t => { const T = now() + t, o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(150, T); o.frequency.exponentialRampToValueAtTime(230, T + 0.3); const g = envG(T, 0.1, 0.35, 0.05); o.connect(g); outp(g, 0, 0.2); o.start(T); o.stop(T + 0.7); };
// ---- new materials: struck objects (modal) and plucked strings (Karplus-Strong)
function modal(t, fs, o = {}) {                                     // a tiny noise strike ringing a few resonances: ceramic, stone, wood
  const T = now() + t, s2 = ac.createBufferSource(), e = ac.createGain(), q = o.q || 30, v = o.v || 0.1;
  s2.buffer = noiseBuf; e.gain.setValueAtTime(0, T); e.gain.linearRampToValueAtTime(1, T + 0.0004); e.gain.exponentialRampToValueAtTime(0.0001, T + (o.ex || 0.004)); s2.connect(e);
  const mix = ac.createGain(); mix.gain.value = 1; outp(mix, o.pan || 0, o.send !== undefined ? o.send : 0.04);
  fs.forEach((f, i) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = v * (o.w ? o.w[i] : 1) * Math.sqrt(q) * 5; e.connect(b); b.connect(g); g.connect(mix); });
  s2.start(T, rnd(0, 2)); s2.stop(T + 0.03);
}
const PC = {};
function pluck(n, t = 0, o = {}) {                                   // a plucked string: harp, kalimba, muted when damped
  const f = M(n), sr = ac.sampleRate, d = o.d || 0.5, br = o.bright || 0.45, dm = o.damp || 0.994, key = [n, d, br, dm].join('|');
  let b = PC[key]; if (!b) { const len = Math.floor(sr * d), N = Math.max(2, Math.round(sr / f)); b = ac.createBuffer(1, len, sr); const y = b.getChannelData(0); let lp = 0;
    for (let i = 0; i < N; i++) { lp += br * ((Math.random() * 2 - 1) - lp); y[i] = lp; } y[N] = y[N - 1]; for (let i = N + 1; i < len; i++) y[i] = dm * 0.5 * (y[i - N] + y[i - N - 1]);
    for (let i = 0; i < len; i++) if (i > len - sr * 0.03) y[i] *= (len - i) / (sr * 0.03); PC[key] = b; }
  const T = now() + t, src = ac.createBufferSource(), g = ac.createGain(), lp2 = ac.createBiquadFilter(); src.buffer = b; lp2.type = 'lowpass'; lp2.frequency.value = o.cut || 3200; g.gain.value = (o.v || 0.1) * 2.2;
  src.connect(lp2); lp2.connect(g); outp(g, o.pan !== undefined ? o.pan : rnd(-0.2, 0.2), o.send !== undefined ? o.send : 0.06); src.start(T);
}
function boom(t = 0, o = {}) {                                     // a cinematic low impact: felt in the chest, not a drum (starts low and falls lower)
  const T = now() + t, s2 = ac.createOscillator(), v = o.v || 0.3; s2.type = 'sine'; s2.frequency.setValueAtTime(o.f0 || 78, T); s2.frequency.exponentialRampToValueAtTime(o.f || 36, T + 0.25);
  const g = envG(T, o.a || 0.004, o.d || 0.55, v); s2.connect(g); outp(g, 0, 0.1); s2.start(T); s2.stop(T + (o.d || 0.55) + 0.3);
  air(t, { ft: 'lowpass', f: 1400, f2: 120, a: o.na || 0.002, d: 0.3, v: v * 0.45, send: 0.15 });
}
function gong(n, t = 0, o = {}) {                                  // a low, dull "dong": an ending, not a ringtone
  glass(n, t, { v: o.v || 0.1, r: 1.41, i: 0.9, d: o.d || 2.2, a: 0.006, pan: 0, send: o.send || 0.25 }); glass(n - 12, t, { v: (o.v || 0.1) * 0.7, r: 2.76, i: 0.5, d: (o.d || 2.2) * 1.1, a: 0.008, pan: 0, send: 0.15 });
  thump(t, { v: (o.v || 0.1) * 0.9, f: 200, d: 0.2 });
}

// the pack bursting open: the same moment every time, never quite the same sound
const SPARK = [[74, 81, 86], [74, 78, 81], [69, 74, 78], [78, 81, 86], [74, 78, 86], [69, 74, 81]];   // all bright D-major notes, always rising: a reward every time
function packBurst(T0, o = {}) {                                     // o.soft: the burst swells in over a few hundredths of a second instead of cracking
  const sd = rnd(-0.6, 0.6), sa = o.soft ? 0.025 : 0;
  boom(T0, { v: rnd(0.29, 0.34), f0: rnd(72, 84), f: rnd(33, 39), d: rnd(0.5, 0.62), a: sa || 0.004, na: sa || 0.002 }); air(T0, { f: rnd(270, 340), f2: 120, a: sa || 0.003, d: rnd(0.22, 0.3), v: 0.1, q: 1, send: 0.1 });
  air(T0 + 0.01, { ft: 'highpass', f: rnd(4000, 5000), f2: rnd(6500, 7500), a: sa ? 0.04 : 0.004, d: rnd(0.42, 0.58), v: 0.05, p0: -sd, p1: sd, send: 0.5 });
  pad([50, 57, 62, 66], T0, { a: 0.01, d: rnd(1, 1.25), v: 0.012, cut: 2400, cut2: 700, wide: 1 });
  const sp = SPARK[Math.floor(Math.random() * SPARK.length)], gap = rnd(0.04, 0.065); sp.forEach((n, i) => glass(n, T0 + 0.02 + i * gap, { v: rnd(0.026, 0.034), d: 0.9, i: 0.5 }));
  air(T0 + 0.02, { f: rnd(1400, 1800), f2: 700, a: 0.03, d: 0.4, v: 0.035, p0: sd * 0.8, p1: -sd * 0.8, send: 0.2 });
}
// opening a pack: the rip, the burst, and (for a levelled-up pack) a lighter touch of its finish right in the burst
function packOpen(shine, neg, fa) { const r1 = rnd(0.17, 0.23), r2 = rnd(0.07, 0.11); riser(0, 0.22, { v: 0.05, f: 500, f2: rnd(1600, 2000), n0: 50, n1: 57 }); rip(0.05, r1, { v: 0.14, f: rnd(620, 780), f2: rnd(1300, 1500), rate: rnd(40, 52), crinkle: 6, pan: rnd(-0.15, 0.15) }); rip(0.05 + r1 - 0.01, r2, { v: 0.13, f: rnd(1000, 1200), f2: rnd(1800, 2000), rate: rnd(64, 80), crinkle: 4 }); const T0 = 0.05 + r1 + r2 - 0.02; packBurst(T0); packFin(T0, shine, neg, fa); return T0; }
function packFin(T0, shine, neg, fa) {
  const sp0 = SP; if (neg) { const st = Math.max(0, T0 - 0.6); SP = SPACE.room; negC(st, Math.max(0.2, T0 - st), 0.6); }   // the backwards breath rises under the rip, peaking on the burst
  if (shine) at(T0 + 0.04, 0.6, 'fin' + shine);
  if (fa) at(T0 + (shine ? 0.2 : 0.08), 0.65, 'finFA'); SP = sp0;
}
// Negative: the chord swells in backwards, then rings out forwards again, like the colours inverting and turning back (peaks at t + pre)
function revTone(n, T, dur, v, pan) {
  [[1, 1], [2.01, 0.3], [3.0, 0.12]].forEach(([r, a]) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = M(n) * r; const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v * a, T + dur); g.gain.linearRampToValueAtTime(0, T + dur + 0.03); o.connect(g); outp(g, pan, 0.35); o.start(T); o.stop(T + dur + 0.05); });
}
function negC(t, pre = 0.6, k = 1) { const T = now() + t; [62, 69, 74, 78].forEach((n, i) => revTone(n, T, pre, 0.02 * k, -0.5 + i * 0.33));
  [62, 69, 74, 78].forEach((n, i) => glass(n + 12 * (i > 1), t + pre + 0.03 + i * 0.02, { v: 0.018 * k, d: 1.1, i: 0.5, pan: 0.5 - i * 0.33 })); shimmer(t + pre + 0.06, 0.5, 5, { v: 0.012 * k, lo: 78 }); }
// ---- Menus & UI: three styles to choose from
let UIS = 'table';
const chip = (t, o = {}) => modal(t, [2250, 3650, 5200].map(f => f * (o.p || 1)), { q: 45, v: (o.v || 0.06) * 1.5, w: [1, 0.6, 0.35], pan: o.pan || 0 });
const felt = (t, o = {}) => { air(t, { ft: 'lowpass', f: o.f || 500, a: 0.012, d: 0.06, v: o.v || 0.1, send: 0.03 }); };
const stone = (t, o = {}) => { modal(t, [560, 1340, 2410, 3900].map(f => f * (o.p || 1)), { q: o.q || 22, v: (o.v || 0.06) * 1.5, w: [1, 0.8, 0.5, 0.25], pan: o.pan || 0 }); air(t, { ft: 'lowpass', f: 320, a: 0.001, d: 0.03, v: (o.v || 0.06) * 0.8, send: 0.02 }); };
const glim = (t, o = {}) => { air(t, { ft: 'highpass', f: 6000, a: 0.003, d: 0.07, v: o.v || 0.02, send: 0.05 }); };
const grind = (t, dur, f0, f1, v) => { const T = now() + t, s2 = ac.createBufferSource(), f = ac.createBiquadFilter(); s2.buffer = noiseBuf; s2.loop = true; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(f0, T); f.frequency.exponentialRampToValueAtTime(f1, T + dur); s2.connect(f); const a = am(f, T, dur, 55, 0.8, 0.5), g = envG(T, dur * 0.4, dur * 0.6, v); a.connect(g); outp(g, 0, 0.05); s2.start(T, rnd(0, 2)); s2.stop(T + dur + 0.2); };
const PL = (n, t, o = {}) => pluck(n, t, { d: 0.35, damp: 0.988, bright: 0.4, v: 0.07, cut: 2600, ...o });
const UIK = {
  table: {   // card table: poker-chip clacks, card snaps, sleeves and felt
    click: () => { chip(0); chip(0.018, { v: 0.03, p: 1.05 }); },
    select: () => chip(0, { v: 0.045, p: 1.18 }),
    tab: () => { air(0, { f: 900, f2: 2600, a: 0.004, d: 0.05, v: 0.06, q: 1.4, p0: -0.3, p1: 0.3, send: 0.03 }); flick(0.045, { v: 0.07 }); },
    toggleOn: () => { chip(0, { p: 0.92 }); chip(0.06, { p: 1.12 }); },
    toggleOff: () => { chip(0, { p: 1.08 }); chip(0.06, { p: 0.86, v: 0.05 }); felt(0.06, { v: 0.05 }); },
    open: () => { air(0, { f: 500, f2: 1700, a: 0.06, d: 0.14, v: 0.06, q: 2, send: 0.05 }); flick(0.19, { v: 0.07 }); },
    close: () => { air(0, { f: 1700, f2: 500, a: 0.01, d: 0.13, v: 0.06, q: 2, send: 0.03 }); felt(0.12, { v: 0.08 }); },
    next: () => { air(0, { f: 1100, f2: 2600, a: 0.004, d: 0.07, v: 0.06, q: 1.4, p0: -0.6, p1: 0.6, send: 0.03 }); flick(0.06, { v: 0.07, pan: 0.4 }); },
    hold: () => { for (let i = 0; i < 7; i++) chip(0.3 * Math.pow(i / 7, 0.7), { v: 0.022 + i * 0.004, p: 0.9 + i * 0.04, pan: rnd(-0.3, 0.3) }); air(0, { f: 400, f2: 1300, a: 0.2, d: 0.15, v: 0.035, q: 1.5, send: 0.03 }); },
    keep: () => { felt(0, { v: 0.09 }); chip(0.005, { v: 0.07, p: 0.88 }); chip(0.035, { v: 0.05, p: 1 }); },
    letGo: () => { air(0, { f: 1300, f2: 400, a: 0.01, d: 0.16, v: 0.045, q: 1.5, send: 0.03 }); felt(0.14, { v: 0.06 }); },
    texture: () => { flick(0, { v: 0.06 }); flick(0.05, { v: 0.05, f: 2800 }); },
    nope: () => { felt(0, { v: 0.12, p: 1.1 }); felt(0.1, { v: 0.1, p: 0.9 }); },
    fav: () => { chip(0, { p: 1.25 }); PL(86, 0.02, { v: 0.04, d: 0.6, damp: 0.995 }); },
  },
  stone: {   // rune stones: small carved stones knocking, sliding and locking, with a faint glimmer
    click: () => { stone(0); glim(0.004, { v: 0.012 }); },
    select: () => stone(0, { v: 0.045, p: 1.25 }),
    tab: () => { grind(0, 0.07, 600, 1000, 0.05); stone(0.06, { p: 1.1, v: 0.05 }); },
    toggleOn: () => { stone(0, { p: 0.9 }); stone(0.07, { p: 1.2 }); glim(0.07); },
    toggleOff: () => { stone(0, { p: 1.15 }); stone(0.07, { p: 0.8, v: 0.05 }); },
    open: () => { grind(0, 0.12, 300, 900, 0.05); stone(0.1, { v: 0.06 }); glim(0.11, { v: 0.025 }); },
    close: () => { grind(0, 0.1, 900, 350, 0.04); stone(0.09, { p: 0.82, v: 0.06 }); },
    next: () => { grind(0, 0.08, 700, 1100, 0.04); stone(0.07, { p: 1.05, v: 0.05, pan: 0.3 }); },
    hold: () => { grind(0, 0.34, 380, 950, 0.06); stone(0.32, { p: 1.15, v: 0.04 }); glim(0.32, { v: 0.02 }); },
    keep: () => { stone(0, { p: 0.75, v: 0.08 }); stone(0.045, { p: 1.02, v: 0.06 }); glim(0.05, { v: 0.02 }); },
    letGo: () => { grind(0, 0.12, 900, 400, 0.035); stone(0.1, { p: 0.85, v: 0.045 }); },
    texture: () => { stone(0, { p: 1.4, v: 0.04 }); glim(0.01, { v: 0.02 }); },
    nope: () => { stone(0, { p: 0.55, q: 9, v: 0.09 }); stone(0.1, { p: 0.5, q: 9, v: 0.08 }); },
    fav: () => { stone(0, { p: 1.2, v: 0.05 }); glass(86, 0.02, { v: 0.02, d: 0.5, i: 0.5, send: 0.05 }); },
  },
  pluck: {   // soft plucked strings: a muted harp or kalimba, single notes, no echo
    click: () => PL(74),
    select: () => PL(78, 0, { v: 0.05 }),
    tab: () => { PL(69, 0, { v: 0.05 }); PL(74, 0.035); },
    toggleOn: () => { PL(69); PL(76, 0.06); },
    toggleOff: () => { PL(76); PL(69, 0.06, { v: 0.055 }); },
    open: () => [62, 66, 69, 74].forEach((n, i) => PL(n, i * 0.025, { v: 0.05, pan: -0.4 + i * 0.27 })),
    close: () => [74, 69, 66, 62].forEach((n, i) => PL(n, i * 0.025, { v: 0.045, pan: 0.4 - i * 0.27 })),
    next: () => { PL(71, 0, { v: 0.06 }); air(0, { f: 1200, f2: 2400, a: 0.004, d: 0.06, v: 0.03, send: 0.02 }); },
    hold: () => [62, 64, 66, 69, 71, 74].forEach((n, i) => PL(n, i * 0.055, { v: 0.03 + i * 0.006, pan: -0.5 + i * 0.2 })),
    keep: () => [62, 69, 74].forEach(n => PL(n, 0, { v: 0.05, d: 0.5, damp: 0.992 })),
    letGo: () => { PL(74, 0, { v: 0.05 }); PL(69, 0.05, { v: 0.045 }); },
    texture: () => PL(81, 0, { v: 0.045, d: 0.25 }),
    nope: () => { PL(50, 0, { damp: 0.96, v: 0.1, cut: 900 }); PL(49, 0.1, { damp: 0.96, v: 0.09, cut: 900 }); },
    fav: () => { PL(81, 0, { v: 0.05 }); PL(86, 0.05, { v: 0.045, d: 0.6, damp: 0.995 }); },
  },
};
// ---- one card, several finishes: each layer gets its own moment so they stack instead of smearing
const HIT = [0, 0, 0.35, 0.5, 0.75, 0.85, 1.3, 0.78];               // when each rarity's reveal lands
function cardMix(shine, neg, fa, nd, ty = -1, sw = false) { side(sw, () => cardMix0(shine, neg, fa, nd, ty, sw)); }
function cardMix0(shine, neg, fa, nd, ty, sw) {                     // one card turning over in an open pack
  const n = (shine ? 1 : 0) + (neg ? 1 : 0) + (fa ? 1 : 0), lv = [1, 1, 0.85, 0.75][n];
  const off = neg ? 0.32 : 0, hit = off + 0.07;
  if (neg) at(0, lv, 'finNeg');                                       // Negative swells in backwards, right up to the flip
  at(off, 1, 'flipCard'); { const sp0 = SP; SP = SPACE.room; tint(hit, ty, sw, 0.9); SP = sp0; }
  let t = hit + 0.08;
  if (shine) { at(t, lv, 'fin' + shine); t += shine === 'Poly' ? 0.35 : 0.22; }
  if (fa) { at(t, 1, 'finFA'); t += 0.25; }                            // the art itself: never turned down
  if (n === 3) { TS += t + 0.05; SP = SPACE.hall; shimmer(0, 0.5, 7, { v: 0.016, up: 1, lo: 81, hi: 93 }); TS -= t + 0.05; }   // all three: a little extra crown
  if (nd) at(n ? t + 0.15 : 0.25, 1, nd);
}
const TYPES = ['Dragon', 'Warp', 'Mystic', 'Void'];
// a type's little signature, laid into the main moment: the sound stays the same, just coloured
function tint(t, ty, sw, k = 1) {
  if (ty === 0) { for (let i = 0; i < 14; i++) air(t + rnd(0, 0.5), { ft: 'bandpass', f: rnd(900, 2200), q: 2.5, a: 0.0008, d: rnd(0.01, 0.03), v: 0.075 * k * rnd(0.4, 1), p0: rnd(-0.6, 0.6), send: 0.1 });
    air(t, { f: 520, f2: 260, q: 1.2, a: 0.04, d: 0.45, v: 0.09 * k, send: 0.1 }); }                                                    // Dragon: embers popping and a warm, fiery breath
  if (ty === 1) { const T = now() + t, o = ac.createOscillator(), vb = ac.createOscillator(), vg = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(M(69), T); o.frequency.exponentialRampToValueAtTime(M(76), T + 0.14); o.frequency.exponentialRampToValueAtTime(M(71), T + 0.38);
    vb.frequency.value = 7; vg.gain.value = 40; vb.connect(vg); vg.connect(o.detune); const g = envG(T, 0.02, 0.38, 0.03 * k); o.connect(g); outp(g, 0, 0.3); o.start(T); vb.start(T); o.stop(T + 0.7); vb.stop(T + 0.7);
    air(t, { f: 700, f2: 2200, q: 3, a: 0.12, d: 0.25, v: 0.05 * k, p0: -0.5, p1: 0.5, send: 0.2 }); }                              // Warp: a wobbling, bending whoosh through space
  if (ty === 2) { [LY[13], LY[15]].forEach((n, i) => glass(n + 12 * (i === 1), t + 0.03 + i * 0.07, { v: 0.011 * k, d: 0.8, i: 0.4, a: 0.015, pan: i ? 0.5 : -0.5 })); air(t, { ft: 'highpass', f: 6500, a: 0.05, d: 0.3, v: 0.02 * k, send: 0.3 }); }   // Mystic: a whisper of starlight
  if (ty === 3) { const st = Math.max(0, t - 0.3), T = now() + st, o = ac.createOscillator(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = M(38); lp.type = 'lowpass'; lp.frequency.setValueAtTime(150, T); lp.frequency.exponentialRampToValueAtTime(700, T + 0.3); lp.frequency.exponentialRampToValueAtTime(120, T + 0.8);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(0.06 * k, T + 0.3); g.gain.exponentialRampToValueAtTime(0.0001, T + 0.85); o.connect(lp); lp.connect(g); outp(g, 0, 0.2); o.start(T); o.stop(T + 0.9);
    air(st, { ft: 'lowpass', f: 250, f2: 700, a: 0.3, d: 0.3, v: 0.07 * k, send: 0.3 }); }                                            // Void: a hollow pull from below, sucking in then fading
  if (sw) { air(t + 0.02, { f: 1800, f2: 3200, q: 2.5, a: 0.06, d: 0.06, v: 0.07 * k, p0: 0.9, p1: 0, send: 0.1 }); air(t + 0.13, { f: 3200, f2: 1800, q: 2.5, a: 0.01, d: 0.12, v: 0.07 * k, p0: 0, p1: -0.9, send: 0.1 }); }   // Swapped: a quick flip-flop swish, right then left (the whole sound is mirrored too)
}
function side(sw, fn) { const o = PANFLIP; PANFLIP = !!sw; try { return fn(); } finally { PANFLIP = o; } }
function packMix(r, shine, neg, fa, ty = -1, sw = false) { side(sw, () => { const T0 = packOpen(shine, neg, fa); const sp0 = SP; SP = SPACE.room; tint(T0, ty, sw, 1); SP = sp0; at(T0 + 0.3, 1, 'reveal' + RAR[r]); }); }   // a whole pack: rip, burst (+ its finish), then its rarity once
// ================= the sounds =================
const RAR = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Relic', 'Godly', 'Unlucky'];
function reveal(r) {
  if (r === 0) { air(0, { f: 700, f2: 1600, a: 0.03, d: 0.22, v: 0.05, send: 0.2 }); return; }
  if (r === 1) { air(0, { f: 700, f2: 2400, a: 0.03, d: 0.3, v: 0.06, send: 0.25 }); glass(78, 0.05, { v: 0.04, d: 1, i: 0.6 }); return; }
  if (r === 2) { riser(0, 0.35, { v: 0.07, n0: 57, n1: 62 }); bloom(0.35, { f: 62, v: 0.08, d: 0.8 }); glass(74, 0.36, { v: 0.05 }); glass(81, 0.36, { v: 0.035 }); shimmer(0.42, 0.5, 4, { v: 0.018 }); return; }
  if (r === 3) { riser(0, 0.5, { v: 0.08, n0: 55, n1: 62 }); bloom(0.5, { f: 55, v: 0.12, d: 1 }); pad([50, 57, 61, 66], 0.45, { a: 0.08, d: 1.8, v: 0.015, cut: 900, cut2: 2500 }); glass(74, 0.5, { v: 0.05 }); glass(81, 0.56, { v: 0.04 }); shimmer(0.55, 0.8, 8, { v: 0.02 }); return; }
  if (r === 4) { riser(0, 0.75, { v: 0.11, n0: 50, n1: 62 }); bloom(0.75, { f: 55, v: 0.26 }); choir([62, 66, 69, 73], 0.72, { a: 0.12, d: 2.4, v: 0.024 }); pad([50, 57, 62, 68], 0.75, { a: 0.05, d: 2.6, v: 0.016, cut: 1200, cut2: 3200, wide: 1 });
    [74, 78, 81, 85, 86, 90].forEach((n, i) => glass(n, 0.8 + i * 0.075, { v: 0.06 })); shimmer(0.8, 1.6, 18, { v: 0.022, hi: 93 }); return; }
  if (r === 5) { riser(0, 0.85, { v: 0.11, n0: 43, n1: 55 }); bloom(0.85, { f: 41, v: 0.32, d: 2.2 }); choir([50, 57, 62, 66], 0.8, { a: 0.15, d: 2.6, v: 0.026, vow: 0.85 }); pad([38, 45, 50, 57, 62, 66], 0.85, { a: 0.06, d: 2.8, v: 0.015, cut: 700, cut2: 2600, wide: 1 });
    [62, 69, 74, 78].forEach((n, i) => glass(n, 0.9 + i * 0.1, { v: 0.055, r: 2.01, d: 2.2 })); shimmer(0.95, 1.5, 12, { v: 0.018, lo: 66, hi: 86 }); return; }
  if (r === 6) { riser(0, 1.3, { v: 0.14, n0: 38, n1: 62, f2: 6000 }); bloom(1.3, { f: 41, v: 0.36, d: 3 }); bloom(1.32, { f: 82, v: 0.12, d: 2 });
    choir([50, 57, 62, 66, 69, 73], 1.25, { a: 0.3, d: 3.8, v: 0.024 }); pad([38, 50, 57, 62, 68, 73], 1.3, { a: 0.1, d: 4, v: 0.015, cut: 600, cut2: 3600, wide: 1 });
    [62, 66, 69, 73, 74, 78, 81, 85, 86, 90].forEach((n, i) => glass(n, 1.35 + i * 0.06, { v: 0.055 })); shimmer(1.4, 2.6, 34, { v: 0.02, hi: 95 }); air(1.3, { f: 3000, f2: 600, d: 2.2, v: 0.05, p0: -0.8, p1: 0.8 }); return; }
  // unlucky: the magic deflates
  riser(0, 0.75, { v: 0.11, n0: 50, n1: 62 }); air(0.72, { f: 2600, f2: 700, a: 0.01, d: 0.25, v: 0.08 });   // building up like a big one…
  const T = now() + 0.78; [62, 66, 69].forEach((n, k) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(M(n), T); o.frequency.exponentialRampToValueAtTime(M(n - 9), T + 1.1);
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(1800, T); f.frequency.exponentialRampToValueAtTime(350, T + 1.1); const g = envG(T, 0.02, 1.4, 0.03); o.connect(f); f.connect(g); outp(g, (k - 1) * 0.4, 0.5); o.start(T); o.stop(T + 1.7); });   // …then the whole chord sags
  air(0.8, { f: 1800, f2: 200, a: 0.05, d: 1.1, v: 0.07 }); glass(69, 0.8, { v: 0.05, r: 1.41, i: 1.8, d: 1.4 }); glass(68, 1.2, { v: 0.04, r: 1.41, i: 1.8, d: 1 }); gong(45, 1.55, { v: 0.12, d: 2.2 }); boom(1.55, { v: 0.14, f0: 60, f: 34, d: 0.8 });
}
const S = [
 // ---- menus & UI: dry, short, tactile
 { g: 'ui', id: 'click', n: 'Button', d: 'Any ordinary button', p: () => UIK[UIS].click() },
 { g: 'ui', id: 'tab', n: 'Tab / page switch', d: 'Library, Collection, Packs, Flip, sub-tabs', p: () => UIK[UIS].tab() },
 { g: 'ui', id: 'toggleOn', n: 'Switch on', d: 'Spoiler mode, Glow On, Shield On…', p: () => UIK[UIS].toggleOn() },
 { g: 'ui', id: 'toggleOff', n: 'Switch off', d: '', p: () => UIK[UIS].toggleOff() },
 { g: 'ui', id: 'select', n: 'Menu choice', d: 'Sort, background, card back', p: () => UIK[UIS].select() },
 { g: 'ui', id: 'open', n: 'Close-up opens', d: 'Clicking a card or pack', p: () => UIK[UIS].open() },
 { g: 'ui', id: 'close', n: 'Close-up closes', d: '', p: () => UIK[UIS].close() },
 { g: 'ui', id: 'next', n: 'Next / previous card', d: 'Arrows in the close-up', p: () => UIK[UIS].next() },
 { g: 'ui', id: 'hold', n: 'Hold to focus', d: 'Holding click makes it bigger', p: () => UIK[UIS].hold() },
 { g: 'ui', id: 'keep', n: 'Keep in focus', d: 'Space or a second finger', p: () => UIK[UIS].keep() },
 { g: 'ui', id: 'letGo', n: 'Let go', d: 'Click or Esc', p: () => UIK[UIS].letGo() },
 { g: 'ui', id: 'texture', n: 'Full texture on/off', d: 'Right-click', p: () => UIK[UIS].texture() },
 { g: 'ui', id: 'nope', n: "Can't do that", d: 'Flipping in a cooldown, a locked card', p: () => UIK[UIS].nope() },
 { g: 'ui', id: 'fav', n: 'Favourite a design', d: 'The star (same in every style)', sp: 'room', p: () => { tap(0, { f: 700, v: 0.06, d: 0.05 }); glass(86, 0.02, { v: 0.03, d: 0.8, i: 0.6 }); } },
 // ---- packs & pulls
 { g: 'packs', id: 'packHover', n: 'Pack hum', d: 'Hovering or picking up a pack: a quiet hum of what’s inside', sp: 'room', p: () => { pad([50, 57], 0, { a: 0.25, d: 0.7, v: 0.006, cut: 350, cut2: 550 }); air(0, { f: 500, f2: 700, a: 0.1, d: 0.25, v: 0.015 }); } },
 { g: 'packs', id: 'packOpenClick', n: 'Pack rips open', d: 'Clicking a pack, or finishing a tear', sp: 'room', p: () => packOpen() },
 { g: 'packs', id: 'cardsOut', n: 'Cards slide out', d: 'The cards fan onto the table', sp: 'room', p: () => air(0, { f: 900, f2: 2000, a: 0.03, d: 0.25, v: 0.06, p0: -0.5, p1: 0.5, send: 0.1 }) },
 { g: 'packs', id: 'flipCard', n: 'Card turns over', d: 'Revealing a pulled card', p: () => air(0, { f: 700, f2: 1900, a: 0.012, d: 0.11, v: 0.065, send: 0.1 }) },
 ...RAR.map((r, i) => ({ g: 'packs', id: 'reveal' + r, n: r + ' reveal', sp: i < 2 || i === 7 ? 'room' : 'hall', d: i === 6 ? 'The rarest: a huge moment' : i === 7 ? 'The unlucky pull: the magic deflates' : i >= 4 ? 'Rarer: rising air, a deep bloom, voices' : i < 2 ? 'Small: kept quick' : 'Plays as the card shows', p: () => reveal(i) })),
 { g: 'packs', id: 'finFoil', n: 'Foil shine', d: 'Layered over the reveal for a foil card', sp: 'room', p: () => { air(0, { f: 2400, f2: 3400, a: 0.02, d: 0.2, v: 0.05, q: 5, p0: -0.3, p1: 0.3 }); glass(88, 0.04, { v: 0.022, d: 0.6, i: 0.4 }); } },
 { g: 'packs', id: 'finHolo', n: 'Holographic shine', d: '', sp: 'room', p: () => { const T = now(), s2 = ac.createBufferSource(), f = ac.createBiquadFilter(); s2.buffer = noiseBuf; s2.loop = true; f.type = 'bandpass'; f.Q.value = 5; f.frequency.setValueAtTime(1800, T); f.frequency.exponentialRampToValueAtTime(4200, T + 0.5); s2.connect(f); const a = am(f, T, 0.55, 9, 0.7, 0.05), g = envG(T, 0.08, 0.5, 0.06); a.connect(g); const pp = outp(g, -0.6, 0.4); pp.pan.linearRampToValueAtTime(PANFLIP ? -0.6 : 0.6, T + 0.5); s2.start(T); s2.stop(T + 0.8); glass(86, 0.1, { v: 0.022, d: 0.8, i: 0.4 }); glass(90, 0.22, { v: 0.018, d: 0.8, i: 0.4 }); } },
 { g: 'packs', id: 'finPoly', n: 'Polychrome shine', d: 'Sweeps across the speakers', sp: 'hall', p: () => { air(0, { f: 1200, f2: 5000, a: 0.15, d: 0.7, v: 0.055, p0: -0.9, p1: 0.9, q: 5 }); [81, 83, 85, 86, 88, 90].forEach((n, i) => glass(n, 0.1 + i * 0.07, { v: 0.02, d: 1.2, i: 0.4, pan: -0.8 + i * 0.32 })); shimmer(0.45, 0.6, 6, { v: 0.014, lo: 81 }); } },
 { g: 'packs', id: 'finNeg', n: 'Negative', d: 'Swells in backwards, then rings out forwards again', sp: 'room', p: () => negC(0) },
 { g: 'packs', id: 'finFA', n: 'Full Art', d: 'Voices and a golden ring', sp: 'hall', p: () => { choir([62, 69, 74], 0, { a: 0.16, d: 1.9, v: 0.042, vow: 1.05 }); choir([62, 69, 74], 0.02, { a: 0.16, d: 1.9, v: 0.016, vow: 1.05 }); bloom(0.05, { f: 62, v: 0.2, d: 1.4, noPuff: 1 }); } },
 { g: 'packs', id: 'comboPNF', n: 'Card: Poly + Negative + Full Art', d: 'One card turning over with all three finishes. Try any card in the Card Mixer below', p: () => cardMix('Poly', 1, 1, 'newCard', 2, false) },
 { g: 'packs', id: 'packPolyNeg', n: 'Pack: Poly Negative opens', d: 'A levelled-up pack: its finish joins the burst. Try any pack in the Pack Mixer below', sp: 'room', p: () => packOpen('Poly', 1, 0) },
 { g: 'packs', id: 'newCard', n: 'NEW card', d: "One you didn't have", sp: 'room', p: () => { glass(81, 0, { v: 0.04, d: 1, i: 0.7, a: 0.012 }); air(0, { f: 2000, f2: 4000, a: 0.02, d: 0.25, v: 0.025, q: 3 }); } },
 { g: 'packs', id: 'dupe', n: 'Duplicate', d: 'One more of a card you have', p: () => { const T = now() + 0.02, o = ac.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(M(74), T); o.frequency.exponentialRampToValueAtTime(M(81), T + 0.07); const g = envG(T, 0.004, 0.12, 0.045); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3000; o.connect(f); f.connect(g); outp(g, 0.2, 0.08); o.start(T); o.stop(T + 0.3); } },
 { g: 'packs', id: 'nextPack', n: 'Next Pack', d: 'A fresh pack slides in', sp: 'room', p: () => { air(0, { f: 350, f2: 1100, a: 0.08, d: 0.3, v: 0.07, p0: 0.6, p1: 0, send: 0.15 }); } },
 // ---- flip game
 { g: 'flip', id: 'toss', n: 'Toss', d: 'The card flutters up and over', sp: 'room', p: () => { flick(0, { v: 0.09, f: 1800 }); flutter(0.03, 0.9, { v: 0.09, rate: 13, f: 700, f2: 1300 }); } },
 { g: 'flip', id: 'land', n: 'Land', d: 'It comes down', sp: 'room', p: () => slap(0, { v: 0.15, f: 1400 }) },
 { g: 'flip', id: 'right', n: 'Right call', d: '', sp: 'room', p: () => { tap(0, { f: 600, v: 0.06, d: 0.05 }); glass(78, 0.02, { v: 0.045, d: 1, i: 0.7 }); glass(85, 0.09, { v: 0.035, d: 1, i: 0.7 }); } },
 { g: 'flip', id: 'wrong', n: 'Wrong call', d: '', sp: 'room', p: () => { tap(0, { f: 300, v: 0.09, d: 0.12 }); air(0.02, { f: 900, f2: 250, d: 0.3, v: 0.05 }); } },
 { g: 'flip', id: 'streak', n: 'Streak milestone', d: 'Every 5 right in a row', sp: 'hall', p: () => { air(0, { f: 600, f2: 3000, a: 0.2, d: 0.3, v: 0.04 }); glass(74, 0.2, { v: 0.045, d: 1.4 }); glass(81, 0.2, { v: 0.035, d: 1.4 }); shimmer(0.25, 0.5, 5, { v: 0.015 }); } },
 { g: 'flip', id: 'luck', n: 'Lucky boost', d: 'The pack-luck bonus grows', sp: 'room', p: () => { air(0, { f: 1600, f2: 3000, a: 0.08, d: 0.3, v: 0.05, q: 4 }); tap(0, { f: 700, v: 0.05 }); } },
 { g: 'flip', id: 'coolStart', n: 'Cooldown starts', d: '3 misses in a row: it frosts over', sp: 'hall', p: () => { air(0, { f: 3500, f2: 1500, a: 0.15, d: 0.7, v: 0.04, q: 3 }); pad([57, 60], 0, { a: 0.08, d: 1.2, v: 0.014, cut: 1800, cut2: 400 }); tap(0, { f: 250, v: 0.08, d: 0.15 }); } },
 { g: 'flip', id: 'coolEnd', n: 'Cooldown over', d: 'It can be flipped again', sp: 'room', p: () => { air(0, { f: 600, f2: 2500, a: 0.15, d: 0.3, v: 0.04 }); tap(0.2, { f: 620, v: 0.06 }); } },
 { g: 'flip', id: 'donOffer', n: 'Double or Nothing?', d: 'The offer appears', sp: 'hall', p: () => { bloom(0, { f: 50, v: 0.1, d: 1.2, up: 1 }); pad([50, 56], 0, { a: 0.25, d: 1.2, v: 0.014, cut: 400, cut2: 900 }); } },
 { g: 'flip', id: 'donWin', n: 'Double or Nothing won', d: '', sp: 'hall', p: () => { riser(0, 0.55, { v: 0.09, n0: 50, n1: 62 }); bloom(0.55, { f: 55, v: 0.22 }); choir([62, 66, 69, 74], 0.53, { a: 0.1, d: 2.2, v: 0.024 }); [74, 81, 86].forEach((n, i) => glass(n, 0.58 + i * 0.08, { v: 0.045 })); shimmer(0.65, 1.2, 12, { v: 0.018 }); } },
 { g: 'flip', id: 'donLose', n: 'Double or Nothing lost', d: '', sp: 'room', p: () => { air(0, { f: 2200, f2: 300, a: 0.01, d: 0.7, v: 0.06 }); glass(69, 0, { v: 0.045, r: 1.41, i: 1.6, d: 0.8 }); glass(65, 0.18, { v: 0.045, r: 1.41, i: 1.6, d: 0.8 }); glass(62, 0.36, { v: 0.045, r: 1.41, i: 1.6, d: 1 }); pad([50, 53], 0.1, { a: 0.05, d: 1.2, v: 0.014, cut: 1400, cut2: 300 }); gong(43, 0.6, { v: 0.11, d: 2 }); boom(0.6, { v: 0.12, f0: 60, f: 34, d: 0.7 }); } },
 { g: 'flip', id: 'rescueTick', n: 'Rescue progress', d: '1 of 3, 2 of 3', sp: 'room', p: () => { tap(0, { f: 560, v: 0.07 }); air(0, { f: 1500, f2: 3000, d: 0.15, v: 0.025 }); } },
 { g: 'flip', id: 'broken', n: 'Card breaks (100%)', d: 'It hits full damage', sp: 'room', p: () => { rip(0, 0.1, { v: 0.1, f: 1400, f2: 2200, crinkle: 6 }); slap(0.02, { v: 0.12, f: 1000 }); bloom(0.02, { f: 45, v: 0.12, d: 0.8 }); } },
 { g: 'flip', id: 'shieldGain', n: 'Shield gained', d: '24 hours of protection', sp: 'hall', p: () => { bloom(0, { f: 62, v: 0.14, up: 1 }); choir([62, 69, 74], 0.05, { a: 0.3, d: 2.2, v: 0.022 }); air(0, { f: 500, f2: 3500, a: 0.3, d: 0.7, v: 0.045, p0: -0.7, p1: 0.7 }); shimmer(0.35, 0.9, 8, { v: 0.018, up: 1 }); } },
 { g: 'flip', id: 'shieldBlock', n: 'Shield blocks a fail', d: 'No cooldown this time', sp: 'room', p: () => { glass(74, 0, { v: 0.06, r: 1.41, i: 2, d: 1.2 }); tap(0, { f: 300, v: 0.07 }); } },
 { g: 'flip', id: 'shieldBreak', n: 'Shield breaks', d: 'Its second fail, or 24 hours up', sp: 'room', p: () => { air(0, { ft: 'highpass', f: 2500, a: 0.0005, d: 0.03, v: 0.09, q: 0.6 }); modal(0, [2900, 4700, 6100].map(f => f * rnd(0.95, 1.05)), { q: 18, v: 0.05 }); for (let i = 0; i < 9; i++) glass(LY[Math.floor(rnd(9, 16))] + (Math.random() < 0.3 ? 12 : 0), 0.01 + Math.pow(Math.random(), 1.6) * 0.32, { v: rnd(0.012, 0.026), d: rnd(0.15, 0.4), r: rnd(4.3, 7.1), i: 2.6, pan: rnd(-0.8, 0.8), send: 0.25 }); for (let i = 0; i < 10; i++) air(0.01 + Math.random() * 0.35, { ft: 'bandpass', f: rnd(3000, 5500), q: rnd(8, 14), a: 0.0005, d: rnd(0.015, 0.05), v: rnd(0.015, 0.035), p0: rnd(-0.8, 0.8), send: 0.1 }); air(0, { f: 2500, f2: 700, d: 0.35, v: 0.03 }); } },
 // ---- damage & level up
 { g: 'dmg', id: 'wear', n: 'Wear goes up', d: 'A wrong call scuffs it', p: () => { air(0, { f: 1300, f2: 900, a: 0.005, d: 0.12, v: 0.06, q: 1.2, send: 0.1 }); paper(0, 0.1, 5, { v: 0.07, f: 1300 }); } },
 { g: 'dmg', id: 'healTick', n: 'Wear heals', d: 'A right call mends a little', p: () => air(0, { f: 1200, f2: 2400, a: 0.04, d: 0.2, v: 0.06, q: 3, send: 0.15 }) },
 { g: 'dmg', id: 'bTear', n: 'Break: tear', d: 'The card rips in two', sp: 'room', p: () => { rip(0, 0.5, { v: 0.12, f: 800, f2: 2000, rate: 38, crinkle: 4 }); air(0.5, { f: 1500, f2: 600, d: 0.4, v: 0.04 }); } },
 { g: 'dmg', id: 'bShatter', n: 'Break: shatter', d: 'Into shards', sp: 'room', p: () => { air(0, { ft: 'highpass', f: 1800, a: 0.0005, d: 0.05, v: 0.2, q: 0.6 }); rip(0, 0.08, { v: 0.1, f: 2200, f2: 3000, rate: 90, crinkle: 10 }); for (let i = 0; i < 16; i++) air(0.02 + Math.random() * 0.45, { ft: 'bandpass', f: rnd(2500, 5000), q: rnd(6, 14), a: 0.0005, d: rnd(0.02, 0.08), v: rnd(0.02, 0.05), p0: rnd(-0.8, 0.8), send: 0.1 }); slap(0.45, { v: 0.05, f: 2200 }); } },
 { g: 'dmg', id: 'bCrumple', n: 'Break: crumple', d: 'Balled up and tossed', sp: 'room', p: () => { paper(0, 0.45, 34, { v: 0.09, f: 1300 }); air(0.48, { f: 1000, f2: 2000, d: 0.15, v: 0.05, p0: 0, p1: 0.7 }); slap(0.7, { v: 0.08, f: 900 }); slap(0.84, { v: 0.04, f: 900 }); } },
 { g: 'dmg', id: 'bDust', n: 'Break: dust', d: 'Crumbles into the air', sp: 'hall', p: () => { air(0, { f: 2400, f2: 400, a: 0.1, d: 1.3, v: 0.09, p0: -0.3, p1: 0.6 }); paper(0, 0.3, 10, { v: 0.05, f: 2000 }); } },
 { g: 'dmg', id: 'pRip', n: 'Pack break: rip', d: '', sp: 'room', p: () => { rip(0, 0.4, { v: 0.12, f: 900, f2: 2400, crinkle: 14 }); } },
 { g: 'dmg', id: 'pBurst', n: 'Pack break: burst', d: '', sp: 'room', p: () => { bloom(0, { f: 46, v: 0.2, d: 1 }); air(0, { f: 2500, f2: 400, d: 0.6, v: 0.1, p0: -0.8, p1: 0.8 }); rip(0, 0.12, { v: 0.1, crinkle: 16 }); } },
 { g: 'dmg', id: 'pShred', n: 'Pack break: shred', d: '', sp: 'room', p: () => { for (let i = 0; i < 5; i++) rip(i * 0.09, 0.08, { v: 0.1, f: 1000 + i * 150, f2: 2200, crinkle: 4, pan: rnd(-0.5, 0.5) }); } },
 { g: 'dmg', id: 'pCrush', n: 'Pack break: crush', d: '', sp: 'room', p: () => { paper(0, 0.4, 34, { v: 0.1, f: 1100 }); rip(0.05, 0.3, { v: 0.05, rate: 25, crinkle: 18 }); slap(0.4, { v: 0.12, f: 700 }); } },
 { g: 'dmg', id: 'heal', n: 'Heal (rescue to 50%)', d: 'The mend sweeps across it', sp: 'hall', p: () => { air(0, { f: 400, f2: 3200, a: 0.45, d: 0.6, v: 0.055, p0: -0.7, p1: 0.7 }); pad([50, 57, 62], 0, { a: 0.5, d: 1.2, v: 0.014, cut: 500, cut2: 1800 }); glass(74, 0.6, { v: 0.04 }); glass(81, 0.68, { v: 0.03 }); } },
 { g: 'dmg', id: 'healFull', n: 'Heal (good as new)', d: 'Double or nothing won: back to 0%', sp: 'hall', p: () => { air(0, { f: 300, f2: 4500, a: 0.8, d: 0.8, v: 0.065, p0: -0.8, p1: 0.8 }); pad([50, 57, 62, 66, 69], 0, { a: 0.9, d: 2.2, v: 0.015, cut: 400, cut2: 2800, wide: 1 }); choir([62, 69, 74], 0.8, { a: 0.3, d: 1.8, v: 0.02 }); bloom(0.95, { f: 55, v: 0.18 }); shimmer(1, 1.2, 10, { v: 0.018 }); } },
 { g: 'dmg', id: 'remove', n: 'Remove copies', d: 'After Confirm Remove', sp: 'room', p: () => { air(0, { f: 1800, f2: 300, d: 0.4, v: 0.07, p0: 0, p1: 0.8 }); flick(0.02, { v: 0.06 }); } },
 { g: 'dmg', id: 'levelUp', n: 'Level Up', d: 'After Confirm Level Up', sp: 'hall', p: () => { riser(0, 0.5, { v: 0.09, n0: 50, n1: 62 }); bloom(0.52, { f: 62, v: 0.18 }); choir([62, 66, 69, 74], 0.5, { a: 0.1, d: 1.8, v: 0.022 }); glass(81, 0.55, { v: 0.045 }); glass(86, 0.62, { v: 0.035 }); shimmer(0.6, 1, 10, { v: 0.018 }); } },
 { g: 'dmg', id: 'topReward', n: 'Top of the ladder', d: 'A random card or pack you don’t have', sp: 'hall', p: () => { riser(0, 0.9, { v: 0.11, n0: 43, n1: 62, f2: 5000 }); bloom(0.9, { f: 46, v: 0.28, d: 2.2 }); choir([50, 57, 62, 66, 69], 0.85, { a: 0.2, d: 2.8, v: 0.022 }); pad([38, 50, 57, 62, 68], 0.9, { a: 0.1, d: 3, v: 0.013, cut: 700, cut2: 3000, wide: 1 }); [74, 81, 86].forEach((n, i) => glass(n, 0.95 + i * 0.09, { v: 0.045 })); shimmer(1, 1.8, 18, { v: 0.018, hi: 92 }); } },
 { g: 'dmg', id: 'seed', n: 'Randomize Seed', d: 'A new roll of the damage', p: () => { paper(0, 0.15, 7, { v: 0.06 }); tap(0.02, { f: 600, v: 0.05 }); } },
 { g: 'dmg', id: 'shieldPreview', n: 'Shield preview', d: 'Shield On in the Library', sp: 'room', p: () => { tap(0, { f: 640, v: 0.06 }); air(0, { f: 1500, f2: 3500, a: 0.1, d: 0.3, v: 0.03, q: 3 }); } },

 // ---- Egg Card Clash: the battle, built from the same instruments ----
 { g: 'battle', id: 'cPlay', n: 'Card played', sp: 'room', p: () => { air(0, { f: 700, f2: 2200, a: 0.01, d: 0.12, v: 0.06, p0: 0.3, p1: -0.2, send: 0.1 }); slap(0.08, { v: 0.1, f: 1300 }); } },
 { g: 'battle', id: 'cOpp', n: 'Opponent card lands', sp: 'room', p: () => { air(0, { f: 600, f2: 1600, a: 0.01, d: 0.1, v: 0.05, p0: -0.3, p1: 0.2, send: 0.1 }); slap(0.07, { v: 0.08, f: 1100 }); } },
 { g: 'battle', id: 'cFlip', n: 'Card turns face up', sp: 'room', p: () => { air(0, { f: 800, f2: 2100, a: 0.012, d: 0.11, v: 0.06, send: 0.12 }); glass(76, 0.05, { v: 0.018, d: 0.5, i: 0.5 }); } },
 { g: 'battle', id: 'cDraw', n: 'Card drawn', sp: 'room', p: () => air(0, { f: 900, f2: 1800, a: 0.01, d: 0.09, v: 0.045, p0: 0.5, p1: 0, send: 0.08 }) },
 { g: 'battle', id: 'cBuff', n: 'Power up', sp: 'room', p: () => { glass(74, 0, { v: 0.035, d: 0.8, i: 0.6 }); glass(81, 0.06, { v: 0.03, d: 0.9, i: 0.6 }); air(0, { f: 1400, f2: 3400, a: 0.03, d: 0.2, v: 0.025, q: 3 }); } },
 { g: 'battle', id: 'cBigBuff', n: 'Big power up', sp: 'hall', p: () => { riser(0, 0.25, { v: 0.05, n0: 57, n1: 69 }); shimmer(0.2, 0.35, 6, { up: true, v: 0.03, lo: 74, hi: 88 }); bloom(0.24, { f: 74, v: 0.08, d: 0.8, noPuff: true }); } },
 { g: 'battle', id: 'cDebuff', n: 'Power down', sp: 'room', p: () => { glass(69, 0, { v: 0.03, d: 0.6, i: 0.9, r: 2.1 }); glass(62, 0.07, { v: 0.03, d: 0.7, i: 0.9, r: 2.1 }); air(0, { f: 1600, f2: 400, a: 0.01, d: 0.25, v: 0.04 }); } },
 { g: 'battle', id: 'cBurn', n: 'Burn', sp: 'room', p: () => { paper(0, 0.35, 14, { v: 0.05, f: 2600 }); air(0, { ft: 'lowpass', f: 1400, f2: 500, a: 0.05, d: 0.45, v: 0.06 }); bloom(0, { f: 50, v: 0.06, d: 0.6, noPuff: true }); } },
 { g: 'battle', id: 'cLock', n: 'Lock', sp: 'room', p: () => { thump(0, { f: 220, v: 0.12 }); tap(0.03, { f: 380, v: 0.08 }); glass(57, 0.05, { v: 0.03, d: 0.7, r: 4.2 }); } },
 { g: 'battle', id: 'cDrain', n: 'Energy drained', sp: 'room', p: () => { air(0, { f: 2600, f2: 300, a: 0.02, d: 0.4, v: 0.05, p0: -0.6, p1: 0.6 }); bloom(0.2, { f: 45, v: 0.08, d: 0.6, noPuff: true }); } },
 { g: 'battle', id: 'cGain', n: 'Energy gained', sp: 'room', p: () => { shimmer(0, 0.25, 5, { up: true, v: 0.025, lo: 76, hi: 90 }); air(0, { f: 600, f2: 2600, a: 0.05, d: 0.2, v: 0.03 }); } },
 { g: 'battle', id: 'cCost', n: 'Cheaper', sp: 'room', p: () => { tap(0, { f: 800, v: 0.05 }); glass(86, 0.03, { v: 0.02, d: 0.5, i: 0.4 }); } },
 { g: 'battle', id: 'cShield', n: 'Shield', sp: 'hall', p: () => { glass(69, 0, { v: 0.03, d: 1.4, i: 0.4 }); glass(76, 0, { v: 0.025, d: 1.4, i: 0.4 }); air(0, { f: 1200, f2: 2600, a: 0.15, d: 0.5, v: 0.025, q: 4 }); } },
 { g: 'battle', id: 'cTick', n: 'Score tick', p: () => tap(0, { f: 900 + Math.random() * 200, v: 0.025 }) },
 { g: 'battle', id: 'cTurnWin', n: 'Turn won', sp: 'room', p: () => { tap(0, { f: 600, v: 0.06, d: 0.05 }); glass(78, 0.02, { v: 0.045, d: 1, i: 0.7 }); glass(85, 0.09, { v: 0.035, d: 1, i: 0.7 }); } },
 { g: 'battle', id: 'cTurnLose', n: 'Turn lost', sp: 'room', p: () => { tap(0, { f: 300, v: 0.08, d: 0.12 }); air(0.02, { f: 900, f2: 250, d: 0.3, v: 0.05 }); } },
 { g: 'battle', id: 'cRoundWin', n: 'Round won', sp: 'hall', p: () => { air(0, { f: 600, f2: 3000, a: 0.2, d: 0.3, v: 0.04 }); bloom(0.2, { f: 62, v: 0.14 }); choir([62, 66, 69], 0.2, { a: 0.08, d: 1.4, v: 0.02 }); glass(81, 0.22, { v: 0.045, d: 1.4 }); shimmer(0.3, 0.5, 6, { up: true, v: 0.025 }); } },
 { g: 'battle', id: 'cRoundLose', n: 'Round lost', sp: 'hall', p: () => { air(0, { f: 1600, f2: 300, a: 0.05, d: 0.6, v: 0.05 }); pad([50, 53, 57], 0.05, { a: 0.2, d: 1.2, v: 0.016, cut: 400, cut2: 700 }); bloom(0.05, { f: 41, v: 0.12, d: 1 }); } },
 { g: 'battle', id: 'cWin', n: 'Battle won', sp: 'hall', p: () => { riser(0, 0.9, { v: 0.11, n0: 43, n1: 62, f2: 5000 }); bloom(0.9, { f: 46, v: 0.28, d: 2.2 }); choir([50, 57, 62, 66, 69], 0.85, { a: 0.12, d: 2.4, v: 0.024 }); shimmer(0.9, 1.2, 16, { up: true, v: 0.03 }); glass(86, 0.95, { v: 0.05, d: 2 }); } },
 { g: 'battle', id: 'cLose', n: 'Battle lost', sp: 'hall', p: () => { air(0, { f: 1400, f2: 200, a: 0.1, d: 1, v: 0.06 }); pad([45, 48, 52], 0.1, { a: 0.4, d: 2, v: 0.018, cut: 350, cut2: 600 }); bloom(0.1, { f: 36, v: 0.16, d: 1.8 }); } },
 { g: 'battle', id: 'aDragon', n: 'Dragon arena', sp: 'hall', p: () => { bloom(0, { f: 41, v: 0.14, d: 1.2 }); paper(0.05, 0.5, 16, { v: 0.035, f: 2200 }); pad([50, 57], 0, { a: 0.1, d: 1, v: 0.014, cut: 500, cut2: 1200 }); } },
 { g: 'battle', id: 'aWarp', n: 'Warp arena', sp: 'hall', p: () => { air(0, { f: 300, f2: 3600, a: 0.08, d: 0.5, v: 0.06, p0: -0.8, p1: 0.8 }); glass(78, 0.25, { v: 0.03, d: 1 }); } },
 { g: 'battle', id: 'aMystic', n: 'Mystic arena', sp: 'hall', p: () => { shimmer(0, 0.6, 9, { v: 0.028 }); choir([66, 69, 74], 0.1, { a: 0.2, d: 1.2, v: 0.016 }); } },
 { g: 'battle', id: 'aVoid', n: 'Void arena', sp: 'hall', p: () => { bloom(0, { f: 33, v: 0.16, d: 1.8 }); choir([45, 52], 0.05, { a: 0.3, d: 1.4, v: 0.02, vow: 0.8 }); air(0.1, { f: 400, f2: 160, a: 0.2, d: 0.8, v: 0.04 }); } },
];
const byId = Object.fromEntries(S.map(x => [x.id, x]));
function ensureTear() {                                            // a rip that's always ready: its loudness and teeth follow how fast you tear
  if (tearV || !on || !ac) return; SP = SPACE.room; const T = now(), s2 = ac.createBufferSource(), f = ac.createBiquadFilter(); s2.buffer = noiseBuf; s2.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = 900;
  const g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); l.type = 'square'; l.frequency.value = 46; g.gain.value = 0.55; lg.gain.value = 0.45; l.connect(lg); lg.connect(g.gain);
  const out = ac.createGain(); out.gain.value = 0; s2.connect(f); f.connect(g); g.connect(out); outp(out, 0, 0.18); const body = ac.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 380; const bg = ac.createGain(); bg.gain.value = 0; s2.connect(body); body.connect(bg); outp(bg, 0, 0.05);
  const cb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), cd = cb.getChannelData(0); let at = 0;   // slow tearing: soft, uneven fibres popping, not a buzz
  while (at < cd.length - 400) { const len = Math.floor(rnd(40, 180)), a = rnd(0.2, 1) ** 2; for (let i = 0; i < len; i++) cd[at + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (len / 3)); at += Math.floor(ac.sampleRate * rnd(0.008, 0.045)); }
  const cs = ac.createBufferSource(), cf = ac.createBiquadFilter(), cl = ac.createBiquadFilter(), cg = ac.createGain(); cs.buffer = cb; cs.loop = true; cf.type = 'bandpass'; cf.frequency.value = 1500; cf.Q.value = 0.7; cl.type = 'lowpass'; cl.frequency.value = 3200; cg.gain.value = 0;
  cs.connect(cf); cf.connect(cl); cl.connect(cg); outp(cg, 0, 0.12); cs.start(T);
  s2.start(T); l.start(T); tearV = { f, l, out, bg, cs, cg };
}
// each kind of pack hums differently: its rarity sets the chord and mood, its finish adds a colour on top
const HUMR = [
  { ns: [50, 57], w: 'triangle', m: 0.8, trem: 2.6, gl: [2.6, 4.2], hi: 10 },                       // Common: a soft, plain fifth
  { ns: [50, 57, 62], w: 'triangle', m: 0.9, trem: 2.8, gl: [2, 3.4], hi: 11 },                      // Uncommon
  { ns: [50, 57, 62, 66], w: 'sawtooth', m: 1, trem: 3, gl: [1.6, 2.8], hi: 12 },                    // Rare: a full, bright chord
  { ns: [50, 57, 64, 68], w: 'sawtooth', m: 1.05, trem: 3.4, gl: [1.2, 2.2], hi: 14 },               // Epic: dreamier, more sparkle
  { ns: [50, 57, 62, 66, 69], w: 'sawtooth', m: 1.1, trem: 3.6, gl: [0.9, 1.7], hi: 15, top: [74, 78] },        // Legendary: golden, with a high halo
  { ns: [38, 45, 50, 57, 62], w: 'sawtooth', m: 1.15, trem: 1.6, gl: [1.4, 2.4], hi: 12, cut: 0.7 },             // Relic: deep and ancient
  { ns: [38, 50, 57, 62, 66, 69], w: 'sawtooth', m: 1.25, trem: 4.6, gl: [0.5, 1.1], hi: 16, top: [74, 78, 81] }, // Godly: huge, wide and alive
  { ns: [50, 53, 57], w: 'triangle', m: 0.85, trem: 1.2, gl: [0, 0], hi: 0, sag: 1 },               // Unlucky: a wobbly, sagging chord
];
let humKey = '';
function killHum() { if (!hum) return; const h = hum, T = ac.currentTime; hum = null; h.out.gain.setTargetAtTime(0, T, 0.05); setTimeout(() => h.srcs.forEach(o => { try { o.stop(); } catch (e) {} }), 400); }
function ensureHum(pf) {                                           // a low magical hum, and a glow that opens up as the pack tears
  if (!on || !ac) return; const key = [pf.r, pf.s, pf.n, pf.f, pf.t, pf.w].join('|'); if (hum && key === humKey) return; A(); killHum(); humKey = key;
  const R = HUMR[pf.r || 0], T = now(), sp0 = SP; SP = SPACE.room; const srcs = [];
  const out = ac.createGain(); out.gain.value = 1; const outP = outp(out, 0, 0.8);
  const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2; f.frequency.value = 400; const g = ac.createGain(); g.gain.value = 0; f.connect(g); g.connect(out);
  const trem = ac.createOscillator(), tg = ac.createGain(); trem.frequency.value = R.trem; tg.gain.value = 0; trem.connect(tg); tg.connect(g.gain); trem.start(); srcs.push(trem);
  let sag = null; if (R.sag) { sag = ac.createOscillator(); sag.frequency.value = 0.35; const sgg = ac.createGain(); sgg.gain.value = 28; sag.connect(sgg); sag.start(); srcs.push(sag); R._sag = sgg; }
  R.ns.forEach((n, k) => [-7, 7].forEach(dc => { const o = ac.createOscillator(); o.type = k < 2 ? R.w : 'triangle'; o.frequency.value = M(n); o.detune.value = dc; if (sag) R._sag.connect(o.detune); o.connect(f); o.start(T); srcs.push(o); }));
  if (R.top) R.top.forEach(n => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = M(n); const og = ac.createGain(); og.gain.value = 0.25; o.connect(og); og.connect(g); o.start(T); srcs.push(o); });   // a halo above the filter
  const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.Q.value = 1; nf.frequency.value = 1500; const ng = ac.createGain(); ng.gain.value = 0; const ns = ac.createBufferSource(); ns.buffer = noiseBuf; ns.loop = true; ns.connect(nf); nf.connect(ng); ng.connect(out); ns.start(); srcs.push(ns);
  // the finish colour
  let fin = null;
  if (pf.s) { const s2 = ac.createBufferSource(), bf = ac.createBiquadFilter(), fg = ac.createGain(), am2 = ac.createGain(), pan = ac.createStereoPanner(); s2.buffer = noiseBuf; s2.loop = true; bf.type = 'bandpass'; bf.Q.value = pf.s === 'Foil' ? 7 : 5; bf.frequency.value = 3000; fg.gain.value = 0; am2.gain.value = 1;
    s2.connect(bf); bf.connect(am2); am2.connect(pan); pan.connect(fg); fg.connect(out); s2.start(); srcs.push(s2);
    if (pf.s !== 'Foil') { const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = pf.s === 'Holo' ? 8 : 5; wg.gain.value = 0.45; am2.gain.value = 0.55; w.connect(wg); wg.connect(am2.gain); w.start(); srcs.push(w); }   // Holo / Poly shimmer
    if (pf.s === 'Poly') { const pl = ac.createOscillator(), pg2 = ac.createGain(); pl.frequency.value = 0.3; pg2.gain.value = 0.85; pl.connect(pg2); pg2.connect(pan.pan); pl.start(); srcs.push(pl);   // the rainbow drifts across the speakers
      const fl = ac.createOscillator(), flg = ac.createGain(); fl.frequency.value = 0.22; flg.gain.value = 1500; fl.connect(flg); flg.connect(bf.frequency); fl.start(); srcs.push(fl); }
    if (pf.s === 'Holo') { const fl = ac.createOscillator(), flg = ac.createGain(); fl.frequency.value = 0.4; flg.gain.value = 800; fl.connect(flg); flg.connect(bf.frequency); fl.start(); srcs.push(fl); }
    fin = { fg, bf }; }
  let neg = null; if (pf.n) { const nl = ac.createOscillator(), nlg = ac.createGain(); nl.type = 'sawtooth'; nl.frequency.value = 0.55; nlg.gain.value = 0.4; out.gain.value = 0.7; nl.connect(nlg); nlg.connect(out.gain); nl.start(); srcs.push(nl); neg = 1; }   // Negative: it keeps swelling in backwards
  let fa = null; if (pf.f) { const fg = ac.createGain(); fg.gain.value = 0; fg.connect(out); [62, 69, 74].forEach((n, k) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = M(n); o.detune.value = rnd(-6, 6); [[720, 7, 1], [1150, 8, 0.6]].forEach(([fr, q, a]) => { const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = fr * 1.05; b.Q.value = q; const bg = ac.createGain(); bg.gain.value = a * 3; o.connect(b); b.connect(bg); bg.connect(fg); }); o.start(); srcs.push(o); }); fa = fg; }   // Full Art: faint voices inside
  // the pack's type, very lightly
  let tyg = null; const ty = pf.t ?? -1;
  if (ty === 0) { const cb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), cd = cb.getChannelData(0); let a0 = 0; while (a0 < cd.length - 300) { const len = Math.floor(rnd(30, 120)), a = rnd(0.2, 1) ** 2; for (let i = 0; i < len; i++) cd[a0 + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / (len / 3)); a0 += Math.floor(ac.sampleRate * rnd(0.03, 0.14)); }
    const cs = ac.createBufferSource(), lp = ac.createBiquadFilter(); cs.buffer = cb; cs.loop = true; lp.type = 'lowpass'; lp.frequency.value = 2200; tyg = ac.createGain(); tyg.gain.value = 0; cs.connect(lp); lp.connect(tyg); tyg.connect(out); cs.start(); srcs.push(cs); }   // Dragon: embers crackling inside
  if (ty === 1) { const w = ac.createOscillator(), wg = ac.createGain(); w.frequency.value = 0.55; wg.gain.value = 32; w.connect(wg); srcs.forEach(o => { if (o instanceof OscillatorNode && o.type !== 'sine' && o.frequency.value > 60) wg.connect(o.detune); }); w.start(); srcs.push(w); }   // Warp: the chord gently bends
  if (ty === 2) { tyg = ac.createGain(); tyg.gain.value = 0; [69, 76].forEach((n, k) => { const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = M(n); const t2 = ac.createOscillator(), t2g = ac.createGain(), og = ac.createGain(); t2.frequency.value = 0.4 + k * 0.23; t2g.gain.value = 0.5; og.gain.value = 0.5; t2.connect(t2g); t2g.connect(og.gain); o.connect(og); og.connect(tyg); o.start(); t2.start(); srcs.push(o, t2); }); tyg.connect(out); }   // Mystic: faint starlight above
  if (ty === 3) { const o = ac.createOscillator(), lp = ac.createBiquadFilter(), br = ac.createOscillator(), brg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = M(38); lp.type = 'lowpass'; lp.frequency.value = 260; br.frequency.value = 0.25; brg.gain.value = 140; br.connect(brg); brg.connect(lp.frequency); tyg = ac.createGain(); tyg.gain.value = 0; o.connect(lp); lp.connect(tyg); tyg.connect(out); o.start(); br.start(); srcs.push(o, br); }   // Void: a hollow sub underneath
  if (pf.w) { const sw2 = ac.createOscillator(), swg = ac.createGain(); sw2.frequency.value = 0.22; swg.gain.value = 0.8; sw2.connect(swg); swg.connect(outP.pan); sw2.start(); srcs.push(sw2); }   // Swapped: it sways side to side, mirrored
  hum = { f, g, tg, nf, ng, out, srcs, R, fin, fa, foil: pf.s === 'Foil', tyg, ty }; SP = sp0;
}

let hum = null, tearV = null;

// ---- the game's side: what plays when, and the Sound switch and volume
const live = () => { A(); return ac.state === 'running'; };   // a paused audio clock would save sounds up and play them all at once later: skip instead
function play(id) { if (window.__sfxLog) window.__sfxLog.push(id); if (!on || document.hidden) return; const x = byId[id]; if (!x) return; if (!live()) return; SP = SPACE[x.sp || 'dry']; try { x.p(); } catch (e) { console.error(e); } SP = SPACE.room; claimT = performance.now(); }
let claimT = 0;
const HAS = !!(window.AudioContext || window.webkitAudioContext);
const saveSet = () => { try { localStorage.setItem('clashSound', JSON.stringify({ on, vol })); } catch (_) {} };
function setOn(v) { on = !!v; if (master) master.gain.setTargetAtTime(on ? vol : 0, ac.currentTime, 0.02); if (!on) { killHum(); stopTear(); } saveSet(); }
function setVol(v) { vol = Math.max(0, Math.min(1, v)); if (master) master.gain.setTargetAtTime(on ? vol : 0, ac.currentTime, 0.02); saveSet(); }
const FINS = ['', 'Foil', 'Holo', 'Poly'];
const finParts = f => f < 0 ? { s: '', n: false, a: false } : { s: FINS[(f >> 1) & 3], n: !!(f & 1), a: f >= 8 };
function run(fn) { if (!on || document.hidden) return; if (!live()) return; const sp0 = SP; try { fn(); } catch (e) { console.error(e); } SP = sp0; TS = 0; LV = 1; PANFLIP = false; claimT = performance.now(); }
// the audio can only start after a click or key press: wake it on the first one
const wake = () => { if (on && HAS) try { A(); } catch (_) {} };
document.addEventListener('pointerdown', wake, true); document.addEventListener('keydown', wake, true);

// a pack: clicking it plays the rip, and the moment it opens plays the burst, its finish, its type, then its rarity once
function packRip() { run(() => { SP = SPACE.room; const r1 = rnd(0.17, 0.23), r2 = rnd(0.07, 0.11); riser(0, 0.22, { v: 0.05, f: 500, f2: rnd(1600, 2000), n0: 50, n1: 57 }); rip(0.05, r1, { v: 0.14, f: rnd(620, 780), f2: rnd(1300, 1500), rate: rnd(40, 52), crinkle: 6, pan: rnd(-0.15, 0.15) }); rip(0.05 + r1 - 0.01, r2, { v: 0.13, f: rnd(1000, 1200), f2: rnd(1800, 2000), rate: rnd(64, 80), crinkle: 4 }); }); }
function packOpened(o) {      // o: { ri, fin, type, sw, auto, fast }
  stopTear();
  run(() => side(o.sw, () => { SP = SPACE.room; const T0 = o.auto ? 0 : 0.07; const fp = finParts(o.fin);
    if (!o.auto) rip(0, rnd(0.07, 0.11), { v: 0.13, f: rnd(1000, 1200), f2: rnd(1800, 2000), rate: rnd(64, 80), crinkle: 4 });   // the last of a hand tear
    packBurst(T0); packFin(T0, fp.s, fp.n, fp.a); SP = SPACE.room; tint(T0, o.type, o.sw, 1); if (!o.fast || o.ri >= 4) at(T0 + 0.3, 1, 'reveal' + RAR[o.ri]); }));   // speedrunning: only Legendary and up keep their reveal
  killHum();
}
// one card turning over: the flip, then its own finishes timed to its burst, its type, then New or Duplicate
function cardReveal(c, isNew, bt) {
  run(() => side(!!c.w, () => { const fp = finParts(c.f), n = (fp.s ? 1 : 0) + (fp.n ? 1 : 0) + (fp.a ? 1 : 0), lv = [1, 1, 0.85, 0.75][n];
    at(0, 1, 'flipCard');
    if (fp.n) { const st = Math.max(0, bt - 0.6); SP = SPACE.room; negC(st, Math.max(0.2, bt - st), lv); }
    let t = bt;
    if (fp.s) { at(t, lv, 'fin' + fp.s); t += fp.s === 'Poly' ? 0.35 : 0.22; }
    if (fp.a) { at(t, 1, 'finFA'); t += 0.25; }
    if (n === 3) { TS += t + 0.05; SP = SPACE.hall; shimmer(0, 0.5, 7, { v: 0.016, up: 1, lo: 81, hi: 93 }); TS -= t + 0.05; }
    SP = SPACE.room; tint(bt, c.s, !!c.w, 0.9);
    at(n ? t + 0.15 : bt + 0.1, 1, isNew ? 'newCard' : 'dupe'); }));
}
// speedrunning: every card turns at once, so one swish, the best shine among them, and New if any is new
function speedCards(list) {
  run(() => { const fps = list.map(c => finParts(c.f)), si = Math.max(...fps.map(f => FINS.indexOf(f.s))), neg = fps.some(f => f.n), fa = fps.some(f => f.a);
    at(0.12, 1, 'flipCard'); let t = 0.2;
    if (neg) { SP = SPACE.room; negC(0, 0.2, 0.7); }
    if (si > 0) { at(t, 0.8, 'fin' + FINS[si]); t += 0.2; }
    if (fa) { at(t, 0.9, 'finFA'); t += 0.2; }
    at(t, 1, list.some(c => c.n) ? 'newCard' : 'dupe'); });
}
function anticipate(dur) { run(() => { SP = SPACE.room; paper(0, dur, Math.round(4 + dur * 10), { v: 0.035, f: 1500 }); air(0, { f: 400, f2: 1400, a: dur * 0.8, d: 0.15, v: 0.03, q: 1.5 }); }); }
// a Godly pack: the wobble, and each rarer pack found inside
function godlyWobble() { run(() => { SP = SPACE.room; paper(0, 0.5, 8, { v: 0.04, f: 1200 }); thump(0.1, { v: 0.06, f: 220, d: 0.12 }); thump(0.4, { v: 0.07, f: 220, d: 0.12 }); }); }
function godlyStage(i) { run(() => { SP = SPACE.hall; const k = Math.min(1, i / 31); air(0, { f: 600, f2: 3200, a: 0.12, d: 0.3, v: 0.05 }); glass(LY[Math.min(15, 4 + Math.floor(k * 11))], 0.08, { v: 0.05, d: 1.4 }); glass(LY[Math.min(15, 4 + Math.floor(k * 11))] + 12, 0.1, { v: 0.025, d: 1.2 }); thump(0.06, { v: 0.08, f: 260, d: 0.14 }); }); }

// the pack you're looking at hums, and a hand tear rips as fast as you pull
let lastP = 0, tSpeed = 0, tDir = 1, tLive = 0;
function stopTear() { if (!tearV) return; const t = tearV; tearV = null; const T = ac.currentTime; [t.out, t.bg, t.cg].forEach(g => g.gain.setTargetAtTime(0, T, 0.03)); setTimeout(() => { try { t.cs.stop(); t.l.stop(); } catch (_) {} }, 300); }
function packTick() { requestAnimationFrame(packTick); try { packTick0(); } catch (_) {} }
function packTick0() {
  if (!ac || !on || ac.state !== 'running') return;
  const live = typeof pk !== 'undefined' && view === 'pack' && !document.hidden && (pk.state === 'pack' || pk.state === 'tearing') && document.getElementById('pkhold');
  if (!live) { if (hum) killHum(); if (tearV) stopTear(); lastP = 0; return; }
  const p = pk.p || 0, dp = p - lastP; lastP = p;
  if (pk.state === 'pack' && Math.abs(dp) > 0.0015) { tSpeed = Math.min(1, tSpeed * 0.5 + Math.abs(dp) * 30); tDir = dp > 0 ? 1 : -1; tLive = performance.now(); if (!tearV) ensureTear(); }
  const hov = !!pk.hover || !!pk.focus || p > 0.003 || pk.state === 'tearing';
  const ri = RAR.indexOf(pk.rar.n), fp = finParts(pk.fin), pf = { r: ri < 0 ? 0 : ri, s: fp.s, n: fp.n, f: fp.a, t: pk.type, w: !!pk.sw };
  if (hov || hum) ensureHum(pf);
  if (hum) { const T = now(), lvl = hov ? 1 : 0, R = hum.R;
    hum.g.gain.setTargetAtTime(lvl * (0.006 + p * 0.01) * R.m, T, 0.15); hum.tg.gain.setTargetAtTime(lvl * (0.002 + p * 0.003) * R.m, T, 0.2);
    hum.f.frequency.setTargetAtTime((380 + p * p * 3200 + tSpeed * 900) * (R.cut || 1), T, 0.08);
    hum.ng.gain.setTargetAtTime(lvl * p * 0.008, T, 0.08); hum.nf.frequency.setTargetAtTime(900 + p * 3500, T, 0.08);
    if (hum.fin) hum.fin.fg.gain.setTargetAtTime(lvl * (0.004 + p * 0.012), T, 0.12);
    if (hum.fa) hum.fa.gain.setTargetAtTime(lvl * (0.0016 + p * 0.004), T, 0.2);
    if (hum.tyg) hum.tyg.gain.setTargetAtTime(lvl * [0.03 + p * 0.05, 0, 0.0025 + p * 0.003, 0.03 + p * 0.03][hum.ty], T, 0.15);
    if (lvl && R.hi && T > glintAt) { const fq = hum.foil ? 0.55 : 1; glintAt = T + rnd(R.gl[0], R.gl[1]) * fq - p * 0.6; SP = SPACE.room;
      glass(hum.foil && Math.random() < 0.5 ? LY[Math.floor(rnd(12, 16))] : LY[Math.floor(rnd(6, Math.min(16, R.hi + p * 2)))], 0, { v: (0.006 + p * 0.008) * Math.min(1.2, R.m), d: 1.2, i: 0.5 }); } }
  if (tearV) { const T = now(), sp = performance.now() - tLive < 90 ? tSpeed : 0, fw = tDir > 0, fast = Math.max(0, Math.min(1, (sp - 0.35) / 0.4));
    tearV.out.gain.setTargetAtTime(fw ? sp * 0.17 * fast : sp * 0.05, T, 0.025); tearV.bg.gain.setTargetAtTime(sp * (fw ? 0.07 : 0.02), T, 0.03);
    tearV.cg.gain.setTargetAtTime(fw ? Math.min(1, sp * 5) * (0.12 - fast * 0.06) : 0, T, 0.03); tearV.cs.playbackRate.setTargetAtTime(0.6 + sp * 1.2, T, 0.05);
    tearV.f.frequency.setTargetAtTime(fw ? 700 + p * 700 + sp * 500 : 450 + p * 300, T, 0.04); tearV.l.frequency.setTargetAtTime(fw ? 40 + sp * 34 : 28, T, 0.04); }
  tSpeed *= 0.86;
}
let glintAt = 0;
if (HAS) requestAnimationFrame(packTick);

// turning a card or pack by hand: a soft whoosh that follows its speed
let wh = null, whV = 0, whAng = 0, whSeen = 0;
const lastRy = new WeakMap(); let flickT = 0;
function spinFeed(S) {
  if (!S || !on || !ac || ac.state !== 'running') return;
  const r0 = lastRy.get(S), ry = S.ry; lastRy.set(S, ry); if (r0 === undefined) return;
  const d = Math.abs(ry - r0); if (d > 120) return;
  if (d > whV) { whV = d; whAng = ry; } whSeen = performance.now();
}
function whTick() { requestAnimationFrame(whTick); try { whTick0(); } catch (_) {} }
function whTick0() {
  if (!ac) return;
  if (performance.now() - whSeen > 120) whV = 0;
  if (!wh && whV > 0.5 && on) { const s2 = ac.createBufferSource(); s2.buffer = noiseBuf; s2.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.value = 500; const g = ac.createGain(); g.gain.value = 0; s2.connect(f); f.connect(g); SP = SPACE.dry; const p2 = outp(g, 0, 0.5); s2.start(); wh = { s2, f, g, p: p2 }; }
  if (wh) { const sp = on ? Math.min(1, whV / 22) : 0, T = ac.currentTime; wh.g.gain.setTargetAtTime(sp * sp * 0.06, T, 0.08); wh.f.frequency.setTargetAtTime(250 + sp * 1800 + Math.abs(Math.sin(whAng * Math.PI / 180)) * 500, T, 0.05); wh.p.pan.setTargetAtTime(Math.sin(whAng * Math.PI / 180) * 0.5 * (PANFLIP ? -1 : 1), T, 0.05); }
  whV *= 0.9;
}
if (HAS) requestAnimationFrame(whTick);

// the Library's damage preview: each step up tears a little harder; sliding back down reseals it
let wLast = 0;
function prv(v) { const k = v / 100, up = v > wLast; wLast = v; run(() => { SP = SPACE.dry;
  if (up) { rip(0, 0.05 + k * 0.12, { v: 0.05 + k * 0.07, f: 1300 - k * 500, f2: 1700 - k * 300, rate: 32 + k * 30, crinkle: 2 + Math.round(k * 6) }); paper(0.01, 0.04 + k * 0.08, 1 + Math.round(k * 5), { v: 0.03 + k * 0.04, f: 1800 - k * 600 }); if (v === 100) { rip(0.1, 0.12, { v: 0.12, f: 900, f2: 1600, rate: 60, crinkle: 6 }); thump(0.2, { v: 0.14, f: 220, d: 0.2 }); } }
  else air(0, { f: 450 + k * 300, f2: 700 + k * 300, a: 0.02, d: 0.12, v: 0.035, q: 1.5, send: 0.05 }); }); }

// a break or a heal on the flip stage
function brk(it) {
  if (it.kind === 'heal') { if (it.to > 0) play('heal'); else { play('healFull'); if (it.shield) setTimeout(() => play('shieldGain'), 900); } return; }
  play({ tear: 'bTear', shatter: 'bShatter', crumple: 'bCrumple', dust: 'bDust', rip: 'pRip', burst: 'pBurst', shred: 'pShred', crush: 'pCrush' }[it.kind]);
}

// holding something to bring it into focus, keeping it, and letting it go
let focusSt = '';
function hintSaid(txt, HOLD, KEPT) {
  if (txt === HOLD && focusSt !== 'hold') { focusSt = 'hold'; play('hold'); }
  else if (txt === KEPT && focusSt !== 'kept') { focusSt = 'kept'; play('keep'); }
  else if (!txt && focusSt) { focusSt = ''; play('letGo'); }
  else if (txt !== HOLD && txt !== KEPT) focusSt = '';
}

// everything else that's clicked: a chip, a card snap for tabs, a pair of chips for a switch
document.addEventListener('click', e => {
  if (!HAS || performance.now() - claimT < 120) return;                       // a sound of its own already played for this
  const b = e.target.closest && e.target.closest('button, [role=switch], summary'); if (!b || b.disabled) return;
  if (b.closest('#pkhold, .pslot, .pflat, #zoom-view .zcard, #fcoinbox, #pbtn') || b.classList.contains('card') || b.classList.contains('pcard')) return;
  const tog = () => setTimeout(() => { const st = b.getAttribute('aria-checked') ?? b.getAttribute('aria-pressed') ?? b.getAttribute('aria-expanded'); play(st === 'false' ? 'toggleOff' : 'toggleOn'); }, 0);
  if (b.getAttribute('role') === 'switch') { tog(); return; }
  if (b.closest('#views, .subtabs, .ftabs, [role=tablist]')) { play('tab'); return; }
  if (b.hasAttribute('aria-pressed') || b.hasAttribute('aria-expanded')) {
    setTimeout(() => { const st = b.getAttribute('aria-checked') ?? b.getAttribute('aria-pressed') ?? b.getAttribute('aria-expanded'); play(st === 'false' ? 'toggleOff' : 'toggleOn'); }, 0); return; }
  play('click');
});
document.addEventListener('change', e => { const t = e.target; if (HAS && t && t.tagName === 'SELECT' && performance.now() - claimT > 120) play('select'); });

const safe = f => (...a) => { if (!HAS) return; try { return f(...a); } catch (e) { console.warn('sound', e); } };   // a sound problem never gets in the way of the game
const api = { play, setOn, setVol, packRip, packOpened, cardReveal, speedCards, anticipate, godlyWobble, godlyStage, spinFeed, prv, brk, hintSaid, claim: () => { claimT = performance.now(); } };
for (const k in api) api[k] = safe(api[k]);
Object.defineProperty(api, 'on', { get: () => on }); Object.defineProperty(api, 'vol', { get: () => vol });
return api;

})();
