'use strict';
// Todos os sons são gerados por código com WebAudio.
{
const A = S.audio = { vol: .7, on: false }; let ctx, master, rev, noise;
A.start = function () {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); const cp = ctx.createDynamicsCompressor(); master = ctx.createGain(); master.connect(cp); cp.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.1, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 4); }
      rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = .28; rev.connect(rg); rg.connect(master);
      // Vento do mar ao fundo
      const w = ctx.createBufferSource(); w.buffer = noise; w.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; const g = ctx.createGain(); g.gain.value = .035; const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .13; lg.gain.value = .018; lfo.connect(lg); lg.connect(g.gain); w.connect(f); f.connect(g); g.connect(master); w.start(); lfo.start();
    }
    if (ctx.state === 'suspended') ctx.resume(); A.on = true; A.setVol(A.vol);
  } catch (e) { A.on = false; }
};
A.setVol = v => { A.vol = v; if (master) master.gain.value = A.mute ? 0 : v; };
A.setMute = m => { A.mute = m; A.setVol(A.vol); };
A.listen = function (pos, yaw, pitch) {
  if (!A.on) return; const l = ctx.listener, d = S.dir(yaw, pitch);
  if (l.positionX) { l.positionX.value = pos[0]; l.positionY.value = pos[1]; l.positionZ.value = pos[2]; l.forwardX.value = d[0]; l.forwardY.value = d[1]; l.forwardZ.value = d[2]; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(...pos); l.setOrientation(...d, 0, 1, 0); }
};
// Saída: espacial quando há posição, direta quando não há
function out(pos, gain, ref = 5, wet = true) {
  const g = ctx.createGain(); g.gain.value = gain;
  if (pos) { const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.25; if (p.positionX) { p.positionX.value = pos[0]; p.positionY.value = pos[1]; p.positionZ.value = pos[2]; } else p.setPosition(...pos); g.connect(p); p.connect(master); if (wet) p.connect(rev); } else { g.connect(master); if (wet) g.connect(rev); }
  return g;
}
function hiss(dst, t, dur, gain, type, freq, q = .7, end) { const s = ctx.createBufferSource(); s.buffer = noise; const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (end) f.frequency.exponentialRampToValueAtTime(end, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f); f.connect(g); g.connect(dst); s.start(t, Math.random() * 1.2); s.stop(t + dur + .02); }
function tone(dst, t, dur, gain, type, f0, f1) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + .02); }
const click = (dst, t, f = 2400, g = .3) => { hiss(dst, t, .035, g, 'bandpass', f, 3); tone(dst, t, .02, g * .3, 'square', f * .4); };
const GUN = { grilo: [.13, 3000, 210, .5], cascavel: [.24, 2100, 150, .85], marimbondo: [.09, 3600, 230, .42], trovoada: [.34, 1500, 110, 1.05], sucuri: [.18, 2100, 140, .72], jaguatirica: [.15, 2900, 175, .62], carcara: [.5, 1700, 95, 1.15] };
const mine = p => S.view && S.view.p === p, at = p => mine(p) ? null : S.eye(p), ready = () => A.on && !A.mute;
const on = (n, f) => S.on(n, e => { if (ready()) f(e, ctx.currentTime); });
on('shot', (e, t) => { const [d, f, th, g] = GUN[e.w.id], o = out(at(e.p), g * (mine(e.p) ? .55 : 1.1), 7); hiss(o, t, d, 1, 'lowpass', f * 2.2, .5, f * .25); hiss(o, t, .03, .8, 'highpass', 3200); tone(o, t, d * .8, .9, 'sine', th, 45); if (e.w.id === 'trovoada' || e.w.scope) { click(o, t + .42, 1500, .35); click(o, t + .56, 2100, .35); } });
on('slash', (e, t) => { const o = out(at(e.p), .4, 2); hiss(o, t, .16, .7, 'bandpass', 900, 1.5, 2600); if (e.hit) tone(o, t + .05, .12, .8, 'sine', 160, 60); });
on('empty', (e, t) => click(out(at(e.p), .4, 2, false), t, 1800)); on('draw', (e, t) => { if (S.g.phase !== 'freeze' || mine(e.p)) click(out(at(e.p), .22, 2, false), t + .08, 1700); });
on('reload', (e, t) => { const o = out(at(e.p), .42, 2.5, false), r = e.w.reload; click(o, t + r * .16, 1300); click(o, t + r * .62, 1700, .4); click(o, t + r * .86, 2600, .35); });
on('step', (e, t) => { const o = out(mine(e.p) ? null : e.p.pos, mine(e.p) ? .10 : .55, 2.6, false); hiss(o, t, .07, .9, 'lowpass', 900 + Math.random() * 500, .8, 200); hiss(o, t + .02, .05, .25, 'highpass', 4200); });
on('jump', (e, t) => hiss(out(at(e.p), .16, 2, false), t, .09, .7, 'lowpass', 700)); on('land', (e, t) => { if (e.v > 3) { const o = out(at(e.p), .35, 3, false); hiss(o, t, .11, .8, 'lowpass', 500); tone(o, t, .09, .5, 'sine', 110, 50); } });
on('impact', (e, t) => { if (S.view && S.dist(S.view.pos, e.pos) < 26) { const m = e.box && e.box.mat, o = out(e.pos, .22, 2.5, false); hiss(o, t, .05, .8, 'bandpass', m === 3 ? 3400 : m === 2 ? 900 : 1900, 2); if (m === 3) tone(o, t, .16, .25, 'triangle', 1250 + Math.random() * 700, 620); } });
on('hurt', (e, t) => { if (mine(e.v)) { const o = out(null, .5, 1, false); tone(o, t, .13, .7, 'sine', 150, 55); hiss(o, t, .07, .4, 'lowpass', 900); } else if (mine(e.att)) { const o = out(null, .28, 1, false); if (e.part === 'head') { tone(o, t, .11, .6, 'triangle', 1750, 1250); tone(o, t, .07, .3, 'sine', 2600); } else tone(o, t, .05, .5, 'sine', 420, 260); } });
on('explode', (e, t) => { const k = e.big ? 2 : 1, o = out(e.pos, 1.5 * k, 12); hiss(o, t, .9 * k, 1, 'lowpass', 1800, .5, 70); tone(o, t, .7 * k, 1, 'sine', 95, 26); });
on('flash', (e, t) => { const o = out(e.pos, 1.1, 9); hiss(o, t, .28, 1, 'highpass', 1500); }); on('flashed', (e, t) => { if (mine(e.v) && e.amt > .35) tone(out(null, .10, 1, false), t, 1.8, .5, 'sine', 3150); });
on('smoke', (e, t) => hiss(out(e.pos, .5, 5), t, 1.6, .7, 'bandpass', 3000, .6, 900)); on('throw', (e, t) => hiss(out(at(e.p), .3, 2, false), t, .16, .6, 'bandpass', 700, 1, 1700)); on('bounce', (e, t) => click(out(e.pos, .5, 3), t, 1500));
on('beep', (e, t) => { const o = out([e.pos[0], e.pos[1] + .3, e.pos[2]], .7, 6); tone(o, t, .075, .5, 'triangle', 1320); tone(o, t, .06, .2, 'sine', 1980); });
on('plantStart', (e, t) => { const o = out(at(e.p), .3, 3); for (let i = 0; i < 6; i++) tone(o, t + i * .42, .06, .5, 'square', 620 + (i % 3) * 110); }); on('defuseStart', (e, t) => { const o = out(at(e.p), .5, 4); click(o, t, 1100); click(o, t + .3, 1500); });
const chord = (t, fs, step, type = 'triangle', g = .16) => { const o = out(null, g); fs.forEach((f, i) => tone(o, t + i * step, .55, .7, type, f)); };
on('planted', (e, t) => chord(t, [392, 370, 392, 311], .13, 'sawtooth', .07)); on('live', (e, t) => chord(t, [330, 494], .10)); on('buy', (e, t) => { if (mine(e.p)) click(out(null, .4, 1, false), t, 2000); }); on('pickup', (e, t) => { if (mine(e.p)) click(out(null, .3, 1, false), t, 1500); });
on('roundEnd', (e, t) => { const h = S.g.human; if (h && h.side === e.side) chord(t + .3, [294, 370, 440, 587], .12); else chord(t + .3, [330, 294, 247, 196], .16); });
}
