'use strict';
// Modelos feitos de formas simples: armas, personagens, carga e objetos soltos.
{
const M = S.M, K = [.09, .10, .11], G = [.40, .43, .45], T = [.10, .33, .34], B = [.82, .75, .66], O = [.86, .34, .26], W = [.48, .27, .17], Y = [.92, .66, .28];
// [forma, posição, tamanho, cor, rotação X, material]; o cano aponta para -Z
const GUNS = {
  grilo: [['box', [0, .035, -.07], [.032, .04, .21], G], ['box', [0, .005, -.06], [.028, .03, .17], T], ['box', [0, -.055, .015], [.03, .11, .045], K, .22], ['cylz', [0, .038, -.19], [.018, .018, .05], K], ['box', [0, .06, -.16], [.006, .012, .01], O], ['box', [0, .06, .02], [.02, .012, .01], K], ['box', [0, -.02, -.055], [.008, .03, .05], K]],
  cascavel: [['box', [0, .045, -.10], [.04, .055, .28], B], ['box', [0, .005, -.07], [.034, .035, .2], K], ['box', [0, -.06, .02], [.036, .12, .05], W, .25], ['cylz', [0, .045, -.26], [.026, .026, .06], K], ['box', [0, .078, -.08], [.014, .012, .22], G], ['box', [.021, .045, -.13], [.004, .02, .10], O], ['box', [-.021, .045, -.13], [.004, .02, .10], O], ['box', [0, -.025, -.06], [.008, .035, .06], K]],
  marimbondo: [['cylz', [0, .03, -.12], [.07, .07, .34], Y], ['cylz', [0, .03, -.05], [.073, .073, .04], K], ['cylz', [0, .03, -.13], [.073, .073, .04], K], ['cylz', [0, .03, -.21], [.073, .073, .04], K], ['cylz', [0, .03, -.34], [.026, .026, .12], G], ['box', [0, -.08, -.15], [.032, .18, .05], K, -.12], ['box', [0, -.06, .02], [.034, .11, .045], T, .25], ['box', [0, .02, .16], [.022, .03, .24], K], ['box', [0, -.015, .27], [.03, .11, .025], K], ['box', [0, .078, -.12], [.014, .02, .2], K]],
  trovoada: [['box', [0, .02, -.04], [.055, .075, .24], T], ['cylz', [0, .04, -.38], [.034, .034, .50], G], ['cylz', [0, .0, -.36], [.034, .034, .44], K], ['cylz', [0, .0, -.32], [.058, .058, .18], W], ['box', [0, -.055, .06], [.036, .10, .05], W, .35], ['box', [0, -.03, .22], [.042, .085, .28], W, .13], ['box', [0, -.05, .365], [.046, .13, .02], O], ['box', [0, .066, -.6], [.008, .014, .012], O]],
  sucuri: [['box', [0, .025, -.06], [.052, .075, .30], T], ['cylz', [0, .04, -.42], [.024, .024, .44], G], ['cylz', [0, .04, -.63], [.038, .038, .07], K], ['box', [0, .03, -.29], [.056, .06, .20], W], ['cyl', [0, -.09, -.10], [.13, .05, .13], K, Math.PI / 2], ['box', [0, -.03, -.10], [.035, .06, .06], G], ['box', [0, -.065, .06], [.034, .11, .045], K, .3], ['box', [0, -.01, .22], [.04, .08, .24], W, .1], ['box', [0, -.02, .345], [.044, .12, .02], K], ['box', [0, .085, -.18], [.012, .035, .02], K], ['box', [0, .08, .03], [.03, .022, .03], K]],
  jaguatirica: [['box', [0, .03, -.05], [.05, .07, .34], B], ['box', [0, .03, -.29], [.046, .055, .20], O], ['cylz', [0, .035, -.47], [.022, .022, .24], K], ['cylz', [0, .035, -.60], [.032, .032, .06], G], ['box', [0, -.085, -.12], [.03, .17, .065], K, -.18], ['box', [0, -.065, .05], [.034, .11, .045], K, .28], ['box', [0, .01, .2], [.036, .09, .22], B], ['box', [0, -.03, .24], [.034, .05, .14], T], ['box', [0, .105, -.1], [.018, .016, .24], K], ['box', [0, .085, -.21], [.018, .04, .02], K], ['box', [0, .085, .01], [.018, .04, .02], K], ['cylz', [0, .135, -.08], [.036, .036, .09], T], ['box', [.027, .03, -.1], [.004, .018, .12], K]],
  carcara: [['box', [0, .02, -.04], [.05, .065, .32], T], ['cylz', [0, .035, -.52], [.026, .026, .68], G], ['cylz', [0, .035, -.87], [.042, .042, .09], K], ['box', [0, .01, -.28], [.05, .05, .26], W], ['box', [0, -.05, -.07], [.034, .08, .09], K], ['box', [0, -.06, .07], [.034, .11, .045], W, .35], ['box', [0, -.015, .25], [.042, .10, .30], W, .08], ['box', [0, .05, .22], [.036, .03, .14], O], ['cylz', [0, .115, -.05], [.045, .045, .28], K], ['cylz', [0, .115, -.20], [.062, .062, .07], K], ['cylz', [0, .115, .10], [.054, .054, .05], K], ['box', [0, .075, -.12], [.02, .04, .03], G], ['box', [0, .075, .03], [.02, .04, .03], G], ['cyl', [.05, .03, .06], [.012, .07, .012], G, 1.2]],
  peixeira: [['box', [0, .05, -.16], [.006, .05, .26], [.78, .80, .82]], ['box', [0, .035, -.30], [.005, .025, .05], [.78, .80, .82]], ['box', [0, .04, -.025], [.02, .065, .018], K], ['box', [0, .035, .045], [.026, .035, .13], W], ['box', [0, .035, .075], [.028, .037, .015], Y]],
  he: [['sph', [0, .02, -.02], [.085, .10, .085], O], ['cyl', [0, .08, -.02], [.035, .04, .035], G], ['box', [.025, .06, -.02], [.008, .07, .02], G]],
  flash: [['cyl', [0, .02, -.02], [.055, .12, .055], B], ['cyl', [0, .02, -.02], [.058, .03, .058], T], ['cyl', [0, .09, -.02], [.03, .03, .03], G]],
  smoke: [['cyl', [0, .02, -.02], [.065, .14, .065], T], ['cyl', [0, .05, -.02], [.068, .02, .068], B], ['cyl', [0, .10, -.02], [.03, .03, .03], G]],
  carga: [['cyl', [0, .12, 0], [.24, .24, .24], T], ['cyl', [0, .06, 0], [.25, .03, .25], O], ['cyl', [0, .19, 0], [.25, .03, .25], O], ['cyl', [0, .26, 0], [.12, .06, .12], K], ['box', [0, .13, -.125], [.12, .09, .03], K]],
  kit: [['box', [0, .06, 0], [.26, .12, .18], T], ['box', [0, .125, 0], [.1, .02, .04], K], ['box', [0, .06, -.092], [.08, .06, .01], B]]
};
const MUZZLE = { grilo: [0, .04, -.24], cascavel: [0, .045, -.32], marimbondo: [0, .03, -.42], trovoada: [0, .04, -.65], sucuri: [0, .04, -.69], jaguatirica: [0, .035, -.66], carcara: [0, .035, -.94] };
const FORE = { grilo: [-.01, -.07, .0], cascavel: [-.01, -.07, .0], marimbondo: [0, -.04, -.17], trovoada: [0, -.03, -.32], sucuri: [0, -.01, -.28], jaguatirica: [0, -.01, -.28], carcara: [0, -.02, -.28] };
for (const id in GUNS) GUNS[id] = GUNS[id].map(([s, p, z, c, rx, mat]) => ({ s, c, mat: mat === undefined ? 7 : mat, m: M.mul(M.mul(M.trans(...p), M.rotX(rx || 0)), M.box([0, 0, 0], z)) }));

S.drawGun = (set, base, id) => { for (const q of GUNS[id]) S.R.add(set, q.s, M.mul(base, q.m), q.c, q.mat); };
S.muzzle = (base, id) => M.point(base, MUZZLE[id] || [0, 0, -.3]);

const KIT = {
  M: { coat: [.40, .25, .21], legs: [.24, .20, .22], vest: [.68, .27, .22], skin: [.66, .44, .32], glove: [.20, .15, .14], accent: [.92, .40, .31], boot: [.14, .11, .11] },
  F: { coat: [.17, .38, .41], legs: [.19, .26, .31], vest: [.86, .84, .79], skin: [.74, .53, .41], glove: [.12, .16, .18], accent: [.11, .52, .54], boot: [.10, .12, .14] }
};
S.KIT = KIT;
// Personagem completo; devolve a matriz da arma para o clarão do cano
S.drawChar = function (p, time) {
  const R = S.R, c = KIT[p.side], d = p.duck, add = (s, m, col) => R.add('world', s, M.mul(root, m), col), limb = (s, a, b, tx, tz, col) => add(s, M.limb(a, b, tx, tz), col);
  let root = M.mul(M.trans(p.pos[0], p.pos[1] + (p.alive ? p.stepOff : 0), p.pos[2]), M.rotY(p.alive ? p.yaw : p.fallYaw));
  if (!p.alive) { const t = S.clamp((S.g.time - p.diedAt) / .55, 0, 1), k = t * t; root = M.mul(M.mul(root, M.trans(0, .14 * k, 0)), M.rotX(k * 1.5)); }
  const sp = p.alive ? Math.min(1, Math.hypot(p.vel[0], p.vel[2]) / 4) : 0, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), ph = p.stride / 1.9 * Math.PI;
  const mv = sp > .02 ? [(cy * p.vel[0] - sy * p.vel[2]) / (sp * 4), (sy * p.vel[0] + cy * p.vel[2]) / (sp * 4)] : [0, 0], bob = Math.abs(Math.sin(ph)) * .03 * sp;
  const hip = S.lerp(.92, .50, d) + bob, sh = S.lerp(1.42, .95, d) + bob, hd = S.lerp(1.63, 1.13, d) + bob, lean = d * .06;
  for (const s of [-1, 1]) {
    const w = Math.sin(ph + (s > 0 ? Math.PI : 0)), lift = Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0))) * .16 * sp + (p.alive && !p.ground ? .15 : 0), fx = s * .12 + mv[0] * w * .3 * sp, fz = mv[1] * w * .34 * sp + s * d * .16 + (p.alive ? s * .05 : 0);
    const H = [s * .10, hip, lean], F = [fx, .07 + lift, fz], kn = [(H[0] + F[0]) / 2 + s * .02, (H[1] + F[1]) / 2 + .02, (H[2] + F[2]) / 2 - .09 - d * .22];
    limb('cyl', H, kn, .17, .18, c.legs); limb('cyl', kn, F, .13, .14, c.legs); add('box', M.box([F[0], F[1] - .02, F[2] - .05], [.11, .10, .27], c.boot), c.boot); add('sph', M.box(kn, [.16, .15, .16]), c.accent);
  }
  add('box', M.box([0, hip + .02, lean], [.34, .16, .22]), c.legs);
  limb('box', [0, hip + .06, lean], [0, sh + .05, 0], .37, .22, c.coat);
  add('box', M.box([0, (hip + sh) / 2 + .10, lean / 2], [.40, (sh - hip) * .66, .29]), c.vest);
  for (const x of [-.12, 0, .12]) add('box', M.box([x, hip + .20, -.16 + lean], [.09, .12, .05]), c.accent);
  add('cyl', M.box([0, sh + .08, 0], [.12, .12, .12]), c.skin); add('sph', M.box([0, hd, 0], [.23, .28, .25]), c.skin);
  if (p.side === 'F') {
    add('sph', M.box([0, hd + .05, .01], [.30, .25, .33]), [.93, .91, .87]); add('box', M.box([0, hd + .05, -.13], [.25, .035, .10]), c.accent); add('box', M.box([0, hd + .0, -.115], [.20, .06, .04]), [.08, .12, .14]);
  } else {
    add('sph', M.box([0, hd + .06, .01], [.26, .20, .28]), c.accent); add('box', M.box([0, hd - .07, -.06], [.20, .11, .16]), [.95, .88, .80]); add('cyl', M.box([0, sh + .09, 0], [.25, .09, .24]), c.accent); limb('box', [.05, hd + .04, .12], [.08, hd - .16, .20], .07, .03, c.accent);
  }
  const b = S.g.bomb; if (b.state === 'carried' && b.carrier === p) S.drawGun('world', M.mul(root, M.trans(0, sh - .34, .28)), 'carga');
  if (!p.alive) { for (const s of [-1, 1]) { limb('cyl', [s * .22, sh, 0], [s * .42, sh - .22, .02], .11, .11, c.coat); limb('cyl', [s * .42, sh - .22, .02], [s * .52, sh - .02, -.02], .09, .09, c.skin); } return null; }
  const w = S.weapon(p), busy = p.busy, kick = Math.max(0, 1 - (S.g.time - p.lastShot) / .09) * .04, rel = p.reloadEnd ? Math.sin(Math.min(1, (S.g.time - p.reloadAt) / w.reload) * Math.PI) * .6 : 0;
  const gun = M.mul(M.mul(M.trans(.10, sh - .09, -.24 + kick), M.rotX(busy ? -.9 : p.pitch - rel)), M.trans(0, 0, w.slot > 1 ? -.18 : -.06));
  const rh = M.point(gun, [0, -.05, .03]), lh = M.point(gun, w.slot >= 3 ? [-.24, -.12, .1] : FORE[w.id] || [0, 0, -.1]);
  for (const [s, h] of [[1, rh], [-1, lh]]) { const S0 = [s * .23, sh, 0], el = [(S0[0] + h[0]) / 2 + s * .08, (S0[1] + h[1]) / 2 - .11, (S0[2] + h[2]) / 2 + .03]; add('sph', M.box(S0, [.16, .15, .17]), c.coat); limb('cyl', S0, el, .12, .12, c.coat); limb('cyl', el, h, .095, .095, c.coat); add('sph', M.box(h, [.10, .10, .10]), c.glove); }
  const gm = M.mul(root, gun); if (!busy) S.drawGun('world', gm, w.id); p.gunM = gm; return gm;
};

// Arma e braços em primeira pessoa
const vm = S.viewState = { bob: 0, sx: 0, sy: 0, kick: 0, ly: 0, lp: 0 };
S.drawView = function (p, cam, dt, time) {
  if (!p.alive || p.zoom || p.busy) return; const g = S.g, w = S.weapon(p), sp = Math.hypot(p.vel[0], p.vel[2]) / 5.2, c = KIT[p.side];
  vm.bob += sp * dt * 9.5 * (p.ground ? 1 : 0); vm.sx += (S.clamp(S.angDiff(p.yaw, vm.ly) * .9, -.05, .05) - vm.sx) * Math.min(1, dt * 12); vm.sy += (S.clamp((p.pitch - vm.lp) * .9, -.05, .05) - vm.sy) * Math.min(1, dt * 12); vm.ly = p.yaw; vm.lp = p.pitch;
  vm.kick = Math.max(0, 1 - (g.time - p.lastShot) / (w.slot === 1 ? .11 : .15));
  const draw = Math.pow(1 - S.clamp((g.time - (p.drawAt || -9)) / .38, 0, 1), 2), rl = p.reloadEnd ? S.clamp((g.time - p.reloadAt) / w.reload, 0, 1) : 0, ra = p.reloadEnd ? Math.min(1, Math.sin(rl * Math.PI) * 1.7) : 0;
  let x = .135 + Math.sin(vm.bob) * .008 * sp + vm.sx, y = -.15 - Math.abs(Math.cos(vm.bob)) * .010 * sp + Math.sin(time * 1.6) * .0015 + vm.sy - draw * .25 - ra * .05, z = -.30 + vm.kick * (w.id === 'trovoada' || w.scope ? .09 : .04), rx = -draw * .8 + vm.kick * (w.slot === 2 ? .16 : .04) - ra * .30, ry = 0, rz = ra * .45;
  if (w.slot === 1) { x += .015; y -= .02; z -= .08; }
  if (w.slot === 2) { x -= .02; z -= .12; y += .02; }
  if (w.melee) { const t = S.clamp((g.time - p.lastShot) / .32, 0, 1), k = t < 1 ? Math.sin(t * Math.PI) : 0; ry = .35 + k * 1.1; rx += .5 - k * .9; x += .05 - k * .16; z -= .06 + k * .16; }
  if (w.slot === 4) { z -= .08; rx += .2; }
  const cm = M.mul(M.mul(M.mul(M.trans(...cam.pos), M.rotY(cam.yaw)), M.rotX(cam.pitch)), M.rotZ(cam.roll || 0)), base = M.mul(M.mul(M.mul(M.mul(cm, M.trans(x, y, z)), M.rotY(ry)), M.rotX(rx)), M.rotZ(rz));
  S.drawGun('view', base, w.id); p.gunM = base;
  const arm = (h, e) => { const a = M.point(base, h), b = M.point(cm, e), mid = a.map((v, i) => S.lerp(v, b[i], .22)); S.R.add('view', 'sph', M.mul(M.trans(...a), M.box([0, 0, 0], [.062, .058, .07])), c.glove); S.R.add('view', 'cyl', M.limb(a, mid, .056, .056), c.glove); S.R.add('view', 'cyl', M.limb(mid, b, .082, .082), c.coat); S.R.add('view', 'cyl', M.limb(mid, mid.map((v, i) => S.lerp(v, b[i], .06)), .09, .09), c.accent); };
  arm([0, -.065, .03], [.27, -.42, .02]);
  if (w.slot < 3) { const f = FORE[w.id], k = Math.sin(rl * Math.PI) * (p.reloadEnd ? 1 : 0); arm([f[0], f[1] - .03 - k * .16, f[2] + k * .12], [-.24, -.42, -.12]); }
};
}
