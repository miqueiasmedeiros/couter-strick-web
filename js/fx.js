'use strict';
// Efeitos visuais: partículas, rastros, marcas de tiro, luzes e tremor de câmera.
{
const F = S.fx = { parts: [], tracers: [], marks: [], lights: [], shells: [], shake: 0 };
const M = S.M;
const part = o => { if (F.parts.length < 900) F.parts.push(Object.assign({ age: 0, vel: [0, 0, 0], grow: 0, alpha: 1, a0: 1, grav: 0, drag: 0, rot: Math.random() * 6.28, spin: 0 }, o, { a0: o.alpha === undefined ? 1 : o.alpha })); };
const light = (pos, color, range, life) => F.lights.push({ pos: pos.slice(), color, range, life, age: 0 });
F.clear = () => { F.parts = []; F.tracers = []; F.marks = []; F.lights = []; F.shells = []; F.shake = 0; };
S.on('round', F.clear);
S.on('shot', e => {
  const p = e.p, mine = S.view && S.view.p === p, mz = p.gunM && S.muzzle ? S.muzzle(p.gunM, e.w.id) : e.o;
  light(mz, [2.6, 1.6, .7], 7, .06);
  part({ pos: mz, size: mine ? .10 : .20, life: .045, color: [1, .72, .36], glow: true, alpha: 1.1 }); part({ pos: mz, size: .10, grow: .6, life: .3, color: [.8, .74, .7], alpha: .16, vel: [0, .4, 0] });
  e.ends.forEach((q, i) => { if (e.w.pellets && i % 3) return; const l = S.dist(mz, q); if (l > 3) F.tracers.push({ a: mz, b: q, l, age: 0, life: Math.min(.09, l / 420 + .02) }); });
  if (p.gunM && F.shells.length < 60) { const r = [p.gunM[0], p.gunM[1], p.gunM[2]], o = M.point(p.gunM, [.03, .04, 0]); F.shells.push({ pos: o, vel: [r[0] * 1.8 + p.vel[0], 1.8 + Math.random(), r[2] * 1.8 + p.vel[2]], age: 0, r: Math.random() * 6, mine }); }
});
S.on('impact', e => {
  const n = e.n, m = e.box ? e.box.mat : 1, col = m === 3 ? [.95, .7, .4] : m === 2 ? [.55, .38, .24] : m === 8 ? [1, .95, .93] : [.78, .68, .60], pos = e.pos.map((v, k) => v + n[k] * .03);
  for (let i = 0; i < 4; i++) part({ pos, vel: [n[0] * 1.6 + S.rand(-1, 1), n[1] * 1.6 + S.rand(-.3, 1.5), n[2] * 1.6 + S.rand(-1, 1)], size: S.rand(.015, .035), life: S.rand(.25, .5), color: col, grav: 7, glow: m === 3 });
  part({ pos, vel: [n[0] * .6, .3, n[2] * .6], size: .07, grow: .7, life: .45, color: col, alpha: .35 });
  F.marks.push({ pos: e.pos.map((v, k) => v + n[k] * .004), n, s: S.rand(.045, .07) }); if (F.marks.length > 160) F.marks.shift();
});
S.on('blood', e => { for (let i = 0; i < 7; i++) part({ pos: e.pos, vel: [e.d[0] * S.rand(-.5, 1.6) + S.rand(-.9, .9), S.rand(0, 1.8), e.d[2] * S.rand(-.5, 1.6) + S.rand(-.9, .9)], size: S.rand(.02, .05), life: S.rand(.25, .5), color: [.50, .06, .07], grav: 8, alpha: .9 }); part({ pos: e.pos, size: .08, grow: .6, life: .22, color: [.55, .08, .09], alpha: .45 }); });
S.on('explode', e => {
  const k = e.big ? 3 : 1, pos = [e.pos[0], e.pos[1] + .4, e.pos[2]]; light(pos, [5, 2.6, 1.1], 12 * k, .35 * k);
  for (let i = 0; i < 16 * k; i++) part({ pos: pos.map(v => v + S.rand(-.3, .3) * k), vel: [S.rand(-4, 4) * k, S.rand(.5, 5) * k, S.rand(-4, 4) * k], drag: 3, size: S.rand(.3, .7) * k, grow: .8, life: S.rand(.2, .5) * (e.big ? 1.6 : 1), color: [1, S.rand(.35, .7), .16], glow: true, alpha: .8 });
  for (let i = 0; i < 14 * k; i++) part({ pos, vel: [S.rand(-3, 3) * k, S.rand(.6, 3.5) * k, S.rand(-3, 3) * k], drag: 2.2, size: S.rand(.4, .8) * k, grow: .9, life: S.rand(.9, 2.2) * (e.big ? 1.5 : 1), color: [.30, .26, .25], alpha: .5, spin: S.rand(-.6, .6) });
  if (S.view) F.shake = Math.max(F.shake, S.clamp(1.4 * k - S.dist(S.view.pos, e.pos) / 16, 0, 2));
});
S.on('flash', e => { light(e.pos, [7, 7, 7], 22, .25); part({ pos: e.pos, size: 1.6, life: .14, color: [1, 1, 1], glow: true, alpha: 1.2 }); });
S.on('land', e => { if (S.view && S.view.p === e.p) F.dip = Math.min(.14, e.v * .013); if (e.v > 5) for (let i = 0; i < 4; i++) part({ pos: [e.p.pos[0], e.p.pos[1] + .05, e.p.pos[2]], vel: [S.rand(-1, 1), .3, S.rand(-1, 1)], size: .1, grow: .5, life: .4, color: [.85, .76, .70], alpha: .28 }); });

F.update = function (dt) {
  for (const p of F.parts) { p.age += dt; p.vel[1] -= p.grav * dt; const k = p.drag ? Math.exp(-p.drag * dt) : 1; for (let i = 0; i < 3; i++) { p.vel[i] *= k; if (i === 0) p.pos = p.pos.slice(); p.pos[i] += p.vel[i] * dt; } if (p.pos[1] < .01) { p.pos[1] = .01; p.vel = [0, 0, 0]; } p.size += p.grow * dt; p.rot += p.spin * dt; p.alpha = p.a0 * (1 - p.age / p.life); }
  F.parts = F.parts.filter(p => p.age < p.life);
  for (const l of [F.tracers, F.lights]) for (const t of l) t.age += dt; F.tracers = F.tracers.filter(t => t.age < t.life); F.lights = F.lights.filter(t => t.age < t.life);
  for (const s of F.shells) { s.age += dt; if (!s.rest) { s.vel[1] -= 12 * dt; for (let i = 0; i < 3; i++) s.pos[i] += s.vel[i] * dt; const f = S.floorAt(s.pos[0], s.pos[2], .01, s.pos[1] + .2) + .012; if (s.pos[1] < f) { s.pos[1] = f; if (s.vel[1] < -1.5) { s.vel[1] *= -.35; s.vel[0] *= .5; s.vel[2] *= .5; } else s.rest = true; } s.r += dt * 14; } }
  F.shells = F.shells.filter(s => s.age < 6); F.shake = Math.max(0, F.shake - dt * 1.7); F.dip = (F.dip || 0) * Math.exp(-9 * dt);
};
// Envia para o renderizador; devolve partículas (inclui as nuvens de fumaça)
F.submit = function (time) {
  const R = S.R, g = S.g;
  for (const t of F.tracers) { const k = t.age / t.life, a = Math.min(1, k * 1.1), b = Math.min(1, a + Math.min(.5, 5 / t.l)), P = q => t.a.map((v, i) => S.lerp(v, t.b[i], q)); if (b > a) R.add('fx', 'box', M.limb(P(a), P(b), .014, .014), [1, .78, .45], 6); }
  for (const m of F.marks) { const s = [m.s, m.s, m.s]; s[m.n.findIndex(v => v)] = .006; R.add('fx', 'box', M.box(m.pos, s), [.13, .10, .09]); }
  for (const s of F.shells) R.add('fx', 'cylz', M.mul(M.mul(M.trans(...s.pos), M.rotY(s.r)), M.box([0, 0, 0], [.012, .012, .035])), [.86, .62, .26]);
  const wm = S.map.windmill, hub = M.mul(M.mul(M.trans(...wm), M.rotY(-.5)), M.rotZ(time * .45)); for (let i = 0; i < 4; i++) { const b = M.mul(hub, M.rotZ(i * Math.PI / 2)); R.add('fx', 'box', M.mul(b, M.box([0, 3.4, 0], [.16, 6.8, .16])), [.42, .28, .2]); R.add('fx', 'box', M.mul(b, M.box([.62, 3.9, 0], [1.1, 5.4, .06])), [.95, .89, .84]); }
  for (const it of g.items) { const up = it.type === 'weapon' ? .03 : 0, m = M.mul(M.trans(it.pos[0], it.pos[1] - .05 + up, it.pos[2]), M.rotY(it.yaw)); S.drawGun('world', it.type === 'weapon' ? M.mul(m, M.rotZ(1.5)) : m, it.type === 'weapon' ? it.gun.id : it.type === 'bomb' ? 'carga' : 'kit'); }
  for (const n of g.nades) S.drawGun('world', M.mul(M.mul(M.trans(...n.pos), M.rotY(n.spin)), M.rotX(n.spin * 1.4)), n.type);
  const b = g.bomb; if (b.state === 'planted') { S.drawGun('world', M.trans(...b.pos), 'carga'); if (b.nextBeep - g.time > S.clamp((b.boom - g.time) / 32, .11, 1.1) - .1) R.add('fx', 'sph', M.box([b.pos[0], b.pos[1] + .32, b.pos[2]], [.07, .07, .07]), [1, .16, .1], 6); }
  let out = F.parts;
  if (g.smokes.length) { out = out.slice(); for (const s of g.smokes) { const age = g.time - s.t, k = Math.min(1, age / .9), f = age > 13 ? Math.max(0, 1 - (age - 13) / 2.6) : 1, e = 1 - (1 - k) ** 3; for (let i = 0; i < 46; i++) { const a = i * 2.39996, y = (i + .5) / 46, r = Math.sqrt(1 - (y * .9) ** 2) * 2.5 * (.35 + .65 * S.hash(i, 7)); out.push({ pos: [s.pos[0] + Math.cos(a + age * .05) * r * e, Math.max(.3, s.pos[1] + y * 2.7 * e), s.pos[2] + Math.sin(a + age * .05) * r * e], size: (.75 + .6 * S.hash(i, 3)) * (.3 + .7 * e), color: [.74 + .12 * y, .69 + .12 * y, .68 + .12 * y], alpha: .82 * f, rot: a + age * .12 * (i % 2 ? 1 : -1) }); } } }
  return out;
};
}
