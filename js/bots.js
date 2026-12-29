'use strict';
// Inteligência dos bots: percepção, tática de equipe, navegação, mira e compras.
{
const near = (a, b, d) => S.dist2(a, b) < d;
const jitter = (pos, r) => { const n = S.nav.near([pos[0] + S.rand(-r, r), pos[1], pos[2] + S.rand(-r, r)]); return n ? [n.x, n.y, n.z] : pos.slice(); };

S.botRound = function () {
  const g = S.g, att = S.alive('M'), def = S.alive('F');
  const site = Math.random() < .5 ? 'A' : 'B', split = Math.random() < .45;
  g.plan = { site, plant: S.pick(S.map.plants[site]) };
  const routes = S.map.routes[site], main = Math.floor(Math.random() * routes.length);
  att.forEach((p, i) => { if (p.human) return; newAI(p); p.ai.route = (split && i % 2 ? routes[(main + 1) % routes.length] : routes[main]).map(w => jitter(w, 1)); p.ai.delay = g.bomb.carrier === p ? 1.6 : i * .35; });
  const zones = S.shuffle(['A', 'B', 'mid', S.pick(['A', 'B']), S.pick(['A', 'B', 'mid'])].slice(0, 2)).concat(['mid', S.pick(['A', 'B']), S.pick(['A', 'B'])]), used = new Set();
  def.forEach((p, i) => { if (p.human) return; newAI(p); p.ai.zone = zones[i % zones.length]; p.ai.hold = pickHold(p.ai.zone, used); });
  for (const p of g.players) if (p.ai && !p.human) shop(p);
};
S.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function pickHold(zone, used) { const l = S.map.holds[zone], f = l.filter(h => !used.has(h)), h = S.pick(f.length ? f : l); used.add(h); return h; }
function newAI(p) { p.ai = { tick: Math.random() * .1, mem: {}, target: null, path: null, pi: 0, goal: null, step: 0, delay: 0, errT: 0, err: [0, 0], errTo: [0, 0], burst: 0, pause: 0, strafe: 0, strafeT: 0, stuckT: 0, stuckPos: p.pos.slice(), hopT: 0, sweep: Math.random() * 6, hunt: null, nadeAt: 0, aim: null, guard: null, throwing: null, wait: 0 }; }

function shop(p) {
  const d = S.shuffle(['sucuri', 'jaguatirica']), rich = p.money, first = S.g.round === 1 || S.g.round === S.g.opt.win;
  if (first) { S.buy(p, Math.random() < .6 ? 'vest' : 'cascavel'); if (p.money >= 200) S.buy(p, 'flash'); return; }
  const poor = !p.inv[1] && rich < 1900; if (poor && Math.random() < .65) return;
  if (!p.inv[1]) {
    if (rich >= 5600 && Math.random() < .22) S.buy(p, 'carcara');
    else if (rich >= 3400) { if (S.buy(p, d[0])) S.buy(p, d[1]); }
    else S.buy(p, Math.random() < .7 ? 'marimbondo' : 'trovoada');
  }
  if (S.buy(p, 'helmet')) S.buy(p, 'vest');
  if (p.side === 'F' && p.money > 700) S.buy(p, 'kit');
  for (const k of S.shuffle(['he', 'flash', 'smoke'])) if (p.money > 600 && Math.random() < .7) S.buy(p, k);
}

S.botHurt = function (p, att) {
  const a = p.ai; if (!a || a.target) return;
  a.alert = { pos: att.pos.slice(), t: S.g.time };
};
// Barulhos chegam aos bots inimigos próximos
function noise(p, radius) {
  const g = S.g; if (!g || g.phase !== 'live') return; const k = S.DIFF[g.opt.diff].hear;
  for (const b of g.players) if (b.alive && b.ai && b.side !== p.side && !b.ai.target && S.dist(b.pos, p.pos) < radius * k) b.ai.alert = { pos: [p.pos[0] + S.rand(-1.5, 1.5), p.pos[1], p.pos[2] + S.rand(-1.5, 1.5)], t: g.time };
}
S.on('shot', e => noise(e.p, 26)); S.on('step', e => noise(e.p, 11));

function perceive(p) {
  const g = S.g, a = p.ai, D = S.DIFF[g.opt.diff], eye = S.eye(p), now = g.time, blind = p.flashUntil > now + .5; let best = null, bd = 1e9;
  for (const e of g.players) {
    if (!e.alive || e.side === p.side) { if (a.mem[e.id]) a.mem[e.id].vis = false; continue; }
    const he = S.eye(e), d = S.dist(eye, he), off = Math.abs(S.angDiff(S.yawTo(eye, he), p.yaw)); let vis = false;
    if (!blind && (off < 1.05 || (d < 2.5 && off < 2.2)) && !S.inSmoke(eye, he)) vis = S.clearLine(eye, he) || S.clearLine(eye, [e.pos[0], e.pos[1] + .8, e.pos[2]]);
    let m = a.mem[e.id];
    if (vis) {
      if (!m || !m.vis) { const recent = m && now - m.last < 1.2; m = a.mem[e.id] = { since: now, react: D.react * S.rand(.8, 1.35) * (recent ? .45 : 1) * (off > .6 ? 1.3 : 1) * (p.side === 'F' && Math.hypot(p.vel[0], p.vel[2]) < 1 ? .5 : 1) + d * .003 }; }
      m.vis = true; m.last = now; m.pos = e.pos.slice(); const l = g.intel[p.side], old = l.find(i => i.id === e.id); if (old) { old.pos = m.pos; old.t = now; } else l.push({ id: e.id, pos: m.pos, t: now });
      const sc = d - (a.target === e ? 4 : 0); if (sc < bd) { bd = sc; best = e; }
    } else if (m) m.vis = false;
  }
  if (a.target && !best) {
    const m = a.mem[a.target.id];
    if (a.target.alive && m) { a.alert = { pos: m.pos, t: now }; if (!a.hunt && Math.random() < (p.side === 'M' ? .5 : .3) && g.bomb.carrier !== p) a.hunt = { pos: m.pos, until: now + 5 }; }
    a.nadeAt = now + .3;
  }
  if (best) a.hunt = null;
  a.target = best;
}

function decide(p) {
  const g = S.g, a = p.ai, b = g.bomb, now = g.time, set = (key, pos, look, act) => { if (!a.goal || a.goal.key !== key) { a.goal = { key, pos, look, act }; a.path = null; } else { a.goal.pos = pos; a.goal.look = look; a.goal.act = act; } };
  if (g.phase === 'end') { set('fim', p.pos.slice(), null); return; }
  if (b.state === 'planted') {
    const left = b.boom - now;
    if (p.side === 'F') {
      const def = S.alive('F'), byNow = b.by; let who = byNow || def.filter(q => !q.human).sort((x, y) => S.dist(x.pos, b.pos) - S.dist(y.pos, b.pos))[0];
      const need = (p.kit ? S.RULES.defuseKit : S.RULES.defuse) * (byNow === p ? 1 - b.prog : 1) + Math.max(0, S.dist2(p.pos, b.pos) - 1) / 5;
      if (left < need && (byNow !== p) && !(byNow && byNow !== p)) { set('fuga', S.map.spawns.F[p.id % 5], null); return; }
      if (who === p) { set('desarme', b.pos, null, 'use'); return; }
    } else if (left < 4.5) { set('fuga', S.map.spawns.M[p.id % 5], null); return; }
    if (a.hunt && now < a.hunt.until) { set('caça' + a.hunt.until, a.hunt.pos, null); return; }
    if (!a.guard) { a.guard = b.pos; for (let i = 0; i < 30; i++) { const an = Math.random() * 6.28, r = S.rand(3.5, 9), n = S.nav.near([b.pos[0] + Math.cos(an) * r, 0, b.pos[2] + Math.sin(an) * r]); if (n && S.clearLine([n.x, n.y + 1.5, n.z], [b.pos[0], b.pos[1] + .6, b.pos[2]])) { a.guard = [n.x, n.y, n.z]; break; } } }
    set('guarda', a.guard, b.pos); return;
  }
  if (p.side === 'M') {
    if (b.state === 'dropped') { const who = S.alive('M').filter(q => !q.human).sort((x, y) => S.dist(x.pos, b.pos) - S.dist(y.pos, b.pos))[0]; if (who === p) { set('buscar' + Math.round(b.pos[0]) + '_' + Math.round(b.pos[2]), b.pos, null); return; } }
    if (a.hunt && now < a.hunt.until && b.carrier !== p) { set('caça' + a.hunt.until, a.hunt.pos, null); return; }
    const rush = g.phaseEnd - now < 38;
    if (a.step < a.route.length && !rush) {
      const w = a.route[a.step], last = a.step === a.route.length - 1; set('rota' + a.step, w, null);
      if (near(p.pos, w, 1.2)) {
        // Espera os companheiros antes de entrar
        if (last && !a.wait) a.wait = now + 4;
        const mates = S.alive('M').filter(q => q !== p && !q.human && near(q.pos, p.pos, 7)).length;
        if (!last || now > a.wait || mates >= Math.min(2, S.alive('M').length - 1)) a.step++;
      }
      return;
    }
    if (b.carrier === p) { set('plantar', g.plan.plant, null, 'use'); return; }
    if (!a.hold) { a.hold = { pos: jitter(S.pick(S.map.plants[g.plan.site]), 2.5) }; a.holdLook = g.plan.site === 'A' ? [26, 0, 10] : [54, 0, 10]; }
    set('ocupar', a.hold.pos, a.holdLook); return;
  }
  // Farol: segura posição e reforça o local atacado
  if (a.hunt && now < a.hunt.until) { set('caça' + a.hunt.until, a.hunt.pos, null); return; }
  const seen = { A: 0, B: 0 }; for (const i of g.intel.F) seen[i.pos[0] < 32 ? 'A' : i.pos[0] > 48 ? 'B' : 'mid']++;
  for (const s of ['A', 'B']) if (seen[s] >= 2 && a.zone !== s && !a.rotAt) a.rotAt = { t: now + S.rand(.6, 3), s, go: Math.random() < .75 };
  if (a.rotAt && now > a.rotAt.t) { if (a.rotAt.go) { a.zone = a.rotAt.s; a.hold = pickHold(a.zone, new Set()); a.rotAt = null; } else if (now > a.rotAt.t + 8) a.rotAt = null; }
  set('posto' + a.hold.pos[0] + '_' + a.hold.pos[2], a.hold.pos, a.hold.look);
}

// Ângulo de arremesso para cair no alvo (arco baixo)
function lob(from, to) { const d = S.dist2(from, to), y = to[1] - from[1], v2 = S.NADE_V ** 2, q = v2 * v2 - S.NADE_G * (S.NADE_G * d * d + 2 * y * v2); return q < 0 ? null : Math.atan2(v2 - Math.sqrt(q), S.NADE_G * d) - .12; }

function turn(p, yaw, pitch, rate, dt) {
  const k = 1 - Math.exp(-rate * dt), max = rate * 1.1 * dt, dy = S.clamp(S.angDiff(yaw, p.yaw) * k, -max, max), dp = S.clamp((pitch - p.pitch) * k, -max, max); p.yaw += dy; p.pitch = S.clamp(p.pitch + dp, -1.4, 1.4);
}
function walkTo(p, pos, dt) {
  const a = p.ai, c = p.cmd;
  if (!a.path) { if (S.g.time < (a.noPath || 0)) return null; a.path = S.nav.path(p.pos, pos); a.pi = 0; a.smooth = 0; if (!a.path) { a.noPath = S.g.time + 1; return null; } }
  a.smooth -= dt;
  if (a.smooth <= 0) { a.smooth = .12; for (let i = Math.min(a.path.length - 1, a.pi + 26); i > a.pi; i -= 2) if (S.nav.walkable(p.pos, a.path[i])) { a.pi = i; break; } }
  let t = a.path[a.pi]; while (a.pi < a.path.length - 1 && near(p.pos, t, .3)) t = a.path[++a.pi];
  const dx = t[0] - p.pos[0], dz = t[2] - p.pos[2], l = Math.hypot(dx, dz); if (l < .15) return null;
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); c.f = (-sy * dx - cy * dz) / l; c.s = (cy * dx - sy * dz) / l;
  // Destrava se ficar parado querendo andar
  a.stuckT += dt; if (a.stuckT > .8) { if (S.dist2(a.stuckPos, p.pos) < .3) { a.path = null; a.hopT = .45; a.hopS = Math.random() < .5 ? -1 : 1; } a.stuckT = 0; a.stuckPos = p.pos.slice(); }
  return t;
}

S.botThink = function (p, dt) {
  const g = S.g, a = p.ai, c = p.cmd, now = g.time, D = S.DIFF[g.opt.diff];
  c.f = c.s = 0; c.jump = c.duck = c.walk = c.fire = c.use = false;
  if (g.phase === 'freeze') { turn(p, (p.side === 'M' ? 0 : Math.PI) + Math.sin(now * .7 + a.sweep) * .5, 0, 3, dt); return; }
  a.tick -= dt; if (a.tick <= 0) { a.tick = .1; perceive(p); decide(p); }
  // Erro de mira que passeia devagar
  a.errT -= dt; if (a.errT <= 0) { a.errT = S.rand(.18, .45); a.errTo = [S.rand(-1, 1), S.rand(-1, 1) * .7]; }
  a.err[0] += (a.errTo[0] - a.err[0]) * Math.min(1, dt * 6); a.err[1] += (a.errTo[1] - a.err[1]) * Math.min(1, dt * 6);
  const eye = S.eye(p), gun = p.inv[p.slot], w = S.weapon(p), goal = a.goal, dead = g.phase !== 'live';

  if (a.target && a.target.alive && !dead) {
    const e = a.target, m = a.mem[e.id], he = S.eye(e), d = S.dist(eye, he); a.throwing = null;
    if (a.aimFor !== e.id) { a.aimFor = e.id; a.headshot = Math.random() < D.head; }
    // Desarmando sob pressão: solta só se houver tempo
    if (p.busy === 'defuse' && g.bomb.boom - now < (1 - g.bomb.prog) * (p.kit ? 4 : 8) + 1.5) { c.use = true; return; }
    if (p.slot === 4 || p.slot === 3) S.select(p, p.inv[1] && p.inv[1].clip + p.inv[1].res ? 1 : p.inv[2] ? 2 : 3);
    if (gun && p.slot < 3 && gun.clip === 0) { const o = p.inv[2]; if (p.slot === 1 && o && o.clip > 0 && d < 16) S.select(p, 2); else if (gun.res > 0) S.reload(p); else if (o && p.slot === 1) S.select(p, 2); else S.select(p, 3); }
    const aim = a.headshot && !w.scope ? he : [e.pos[0], e.pos[1] + S.lerp(1.1, .75, e.duck), e.pos[2]], held = now - m.since - m.react;
    const err = D.err * S.DEG * (held > 0 ? Math.max(.35, 1 - held * D.track) : 1.4) * (1 + S.clamp(Math.hypot(e.vel[0], e.vel[2]) / 9, 0, .6)) * (d < 5 ? 1.5 : 1);
    turn(p, S.yawTo(eye, aim) + a.err[0] * err - p.punch[0] * D.recoil, S.pitchTo(eye, aim) + a.err[1] * err - p.punch[1] * D.recoil, held > -.12 ? D.turn * 1.6 : D.turn * .5, dt);
    const off = Math.hypot(S.angDiff(S.yawTo(eye, aim), p.yaw), S.pitchTo(eye, aim) - p.pitch), ok = off < Math.atan(.45 / d) + .035;
    if (w.scope && d > 9 && !p.zoom && !p.reloadEnd && now > p.nextFire) { p.zoom = 1; a.zoomAt = now; }
    a.pause -= dt;
    if (w.melee) { if (d < 1.8) c.fire = true; else walkTo(p, e.pos, dt); if (!a.repath || now > a.repath) { a.path = null; a.repath = now + .5; } return; }
    if (held > 0 && ok && a.pause <= 0 && (!w.scope || d <= 9 || now - (a.zoomAt || 0) > .35)) {
      if (w.auto) { c.fire = true; a.burst += dt; if (a.burst > (d > 22 ? .28 : d > 11 ? .5 : 1.1)) { a.burst = 0; a.pause = d > 11 ? S.rand(.22, .42) : .1; } }
      else if (!p.latch) { c.fire = true; a.pause = S.rand(.12, .26) + (d > 15 ? .12 : 0); }
    }
    // Movimento em combate: alterna passo lateral e parada para atirar
    a.strafeT -= dt; if (a.strafeT <= 0) { if (a.strafe) { a.strafe = 0; a.strafeT = S.rand(.45, 1); c.duck = false; a.low = d > 10 && Math.random() < .25; } else { a.strafe = Math.random() < .5 ? -1 : 1; a.strafeT = S.rand(.25, .5); a.low = false; } }
    c.s = a.strafe * (w.scope && p.zoom ? 0 : 1); c.duck = !!a.low;
    if (w.id === 'trovoada' && d > 7) c.f = 1;
    a.path = null; return;
  }

  // Sem inimigo à vista
  a.aimFor = -1; a.burst = 0; a.low = false; if (p.zoom && !(goal && goal.key.startsWith('posto'))) p.zoom = 0; p.zoomBack = 0;
  if (p.slot === 4 && !a.throwing) S.select(p, p.inv[1] ? 1 : 2);
  if (p.slot !== 1 && p.slot !== 4 && p.inv[1] && p.inv[1].clip + p.inv[1].res > 0) S.select(p, 1);
  if (p.slot === 3 && p.inv[2] && p.inv[2].clip + p.inv[2].res > 0) S.select(p, 2);
  const lastSeen = Math.max(0, ...Object.values(a.mem).map(m => m.last || 0));
  if (gun && p.slot < 3 && gun.clip < w.clip * .45 && now - lastSeen > 1.4) S.reload(p);
  if (!goal || dead) return;
  // Granada na última posição conhecida
  if (!a.throwing && a.nadeAt && now > a.nadeAt && a.alert && now - a.alert.t < 3) {
    a.nadeAt = 0; const d = S.dist2(p.pos, a.alert.pos), k = p.nades.he ? 'he' : p.nades.flash ? 'flash' : null;
    if (k && d > 9 && d < 17 && Math.random() < .6 && !S.alive(p.side).some(q => q !== p && near(q.pos, a.alert.pos, 6))) { const pt = lob(eye, a.alert.pos); if (pt !== null) { p.nadeSel = k; S.select(p, 4); a.throwing = { yaw: S.yawTo(eye, a.alert.pos), pitch: pt, until: now + 2 }; } }
  }
  if (!a.throwing && p.nades.smoke && p.side === 'M' && goal.key.startsWith('rota') && a.step === a.route.length - 1 && !a.smoked) {
    const to = g.plan.site === 'A' ? [22, 0, 12] : [59, 0, 12], d = S.dist2(p.pos, to); if (d < 16 && d > 7) { a.smoked = true; const pt = lob(eye, to); if (pt !== null && S.clearLine(eye, [to[0], 2, to[2]])) { p.nadeSel = 'smoke'; S.select(p, 4); a.throwing = { yaw: S.yawTo(eye, to), pitch: pt, until: now + 2 }; } }
  }
  if (a.throwing) {
    const t = a.throwing; turn(p, t.yaw, t.pitch, 12, dt);
    if (p.slot !== 4 || now > t.until) a.throwing = null; else if (now > p.readyAt && Math.abs(S.angDiff(t.yaw, p.yaw)) < .04 && Math.abs(t.pitch - p.pitch) < .04) c.fire = !p.latch;
    return;
  }
  if (a.delay > 0) { a.delay -= dt; return; }
  const reach = goal.act === 'use' ? .7 : .6, there = near(p.pos, goal.pos, reach) && Math.abs(p.pos[1] - goal.pos[1]) < 1.2;
  let next = null;
  if (there) { a.path = null; if (goal.act === 'use') { c.use = true; } else if (goal.key === 'guarda' || goal.key.startsWith('posto')) c.duck = a.sweep > 4.2; if (goal.key.startsWith('caça')) a.hunt = null; }
  else next = walkTo(p, goal.pos, dt);
  if (a.hopT > 0) { a.hopT -= dt; c.s = a.hopS; c.jump = a.hopT > .3; }
  // Para onde olhar
  let yaw = p.yaw, pitch = 0, rate = 5;
  if (a.alert && now - a.alert.t < 2.6) { const t = [a.alert.pos[0], a.alert.pos[1] + 1.4, a.alert.pos[2]]; yaw = S.yawTo(eye, t); pitch = S.pitchTo(eye, t); rate = D.turn; }
  else if (next) { let t = next; if (a.path) for (let i = a.pi; i < a.path.length && S.dist2(t, p.pos) < 3; i++) t = a.path[i]; if (S.dist2(t, p.pos) > .5) yaw = S.yawTo(p.pos, t) + Math.sin(now * 1.3 + a.sweep) * .16; }
  else if (goal.look) { const t = [goal.look[0], goal.look[1] + 1.4, goal.look[2]]; yaw = S.yawTo(eye, t) + Math.sin(now * .8 + a.sweep) * .28; pitch = S.clamp(S.pitchTo(eye, t), -.5, .3); if (goal.key === 'guarda') yaw = S.yawTo(eye, t) + Math.sin(now * .55 + a.sweep) * 1.4; }
  else yaw += Math.sin(now + a.sweep) * .3;
  turn(p, yaw, pitch, rate, dt);
};
}
