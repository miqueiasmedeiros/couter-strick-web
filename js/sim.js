'use strict';
// Regras do jogo: jogadores, armas, economia, rounds e a carga. Não depende da tela.

// spread/move em graus; kick = recuo vertical por tiro; pen = quanto passa do colete
S.WEAPONS = {
  peixeira: { name: 'Peixeira', slot: 3, price: 0, dmg: 42, rpm: 110, melee: true, auto: true, speed: 1.08, pen: .8, reward: 900, spread: 0, move: 0, bloom: 0, kick: 0, kickY: 0 },
  grilo: { name: 'Grilo', slot: 2, price: 0, dmg: 25, rpm: 380, clip: 14, res: 56, reload: 2.0, spread: .55, move: 1.6, bloom: .35, kick: .7, kickY: .15, pen: .55, fall: .82, speed: 1.04, reward: 300, note: 'Pistola inicial' },
  cascavel: { name: 'Cascavel', slot: 2, price: 700, dmg: 49, rpm: 210, clip: 7, res: 35, reload: 2.3, spread: .5, move: 3.2, bloom: 1.3, kick: 2.3, kickY: .4, pen: .8, fall: .88, speed: 1.02, reward: 300, note: 'Pistola pesada' },
  marimbondo: { name: 'Marimbondo', slot: 1, price: 1200, dmg: 22, rpm: 860, clip: 32, res: 128, reload: 2.2, auto: true, spread: .9, move: 1.1, bloom: .16, kick: .48, kickY: .34, pen: .55, fall: .78, speed: 1.0, reward: 500, note: 'Leve, boa correndo' },
  trovoada: { name: 'Trovoada', slot: 1, price: 1450, dmg: 14, rpm: 74, clip: 7, res: 28, reload: 2.8, pellets: 9, spread: 2.9, move: .8, bloom: 0, kick: 3.2, kickY: .5, pen: .5, fall: .52, speed: .97, reward: 700, note: 'Devastadora de perto' },
  jaguatirica: { name: 'Jaguatirica', slot: 1, price: 2850, dmg: 30, rpm: 690, clip: 30, res: 90, reload: 2.7, auto: true, spread: .32, move: 3.4, bloom: .2, kick: .62, kickY: .42, pen: .76, fall: .95, speed: .94, reward: 300, note: 'Fuzil preciso' },
  sucuri: { name: 'Sucuri', slot: 1, price: 2600, dmg: 36, rpm: 590, clip: 28, res: 84, reload: 2.6, auto: true, spread: .42, move: 3.9, bloom: .27, kick: .9, kickY: .6, pen: .82, fall: .95, speed: .92, reward: 300, note: 'Fuzil pesado, muito recuo' },
  carcara: { name: 'Carcará', slot: 1, price: 4500, dmg: 112, rpm: 42, clip: 5, res: 20, reload: 3.4, spread: 3.2, scoped: .04, move: 5, bloom: 0, kick: 4, kickY: .6, pen: .95, fall: .99, speed: .84, reward: 150, scope: [30, 12], note: 'Longo alcance, com luneta' },
  he: { name: 'Granada', slot: 4, price: 300, speed: 1.02, reward: 300 }, flash: { name: 'Clarão', slot: 4, price: 200, speed: 1.02, reward: 300 }, smoke: { name: 'Fumaça', slot: 4, price: 300, speed: 1.02, reward: 300 },
  carga: { name: 'Carga', slot: 0, reward: 0 }
};
for (const id in S.WEAPONS) S.WEAPONS[id].id = id;

S.SHOP = [
  { id: 'cascavel' }, { id: 'marimbondo' }, { id: 'trovoada' }, { id: 'sucuri' }, { id: 'jaguatirica' }, { id: 'carcara' },
  { id: 'vest', name: 'Colete', price: 650, note: 'Protege o tronco' }, { id: 'helmet', name: 'Colete + capacete', price: 1000, note: 'Protege também a cabeça' },
  { id: 'he', note: 'Explosão em área' }, { id: 'flash', note: 'Cega por instantes (até 2)' }, { id: 'smoke', note: 'Bloqueia a visão' }, { id: 'kit', name: 'Kit de desarme', price: 350, note: 'Desarma em 4 s', side: 'F' }
];
S.shopItem = it => { const w = S.WEAPONS[it.id]; return { id: it.id, name: it.name || w.name, price: it.price || w.price, note: it.note || (w && w.note), side: it.side }; };

S.RULES = { freeze: 7, buy: 20, round: 110, fuse: 40, plant: 3, defuse: 8, defuseKit: 4, end: 5, startMoney: 900, maxMoney: 14000, win: 3100, lossBase: 1500, lossStep: 450, lossMax: 3300, plantBonus: 700, objective: 300 };
S.SIDE = { M: 'Maré', F: 'Farol' };
S.DIFF = {
  facil: { react: .62, err: 3.1, turn: 4.5, track: .5, head: .05, recoil: .25, hear: .6 },
  normal: { react: .4, err: 2.0, turn: 7, track: .75, head: .16, recoil: .55, hear: 1 },
  dificil: { react: .22, err: .95, turn: 11, track: 1.1, head: .32, recoil: .8, hear: 1.3 }
};
const BOT_NAMES = ['Siri', 'Tainha', 'Baiacu', 'Garoupa', 'Robalo', 'Ostra', 'Corvina', 'Sargo', 'Pitu', 'Cavala', 'Arraia', 'Mexilhão'];
const HW = .33, STAND = 1.8, DUCK = 1.3, GRAV = 19, JUMP = 6.5, RUN = 5.2;

S.newMatch = function (o) {
  const g = S.g = { opt: o, time: 0, phase: 'freeze', phaseEnd: 0, round: 0, score: [0, 0], streak: [0, 0], players: [], items: [], nades: [], smokes: [], bomb: null, intel: { M: [], F: [] }, nextItem: 1, half: false, over: false };
  const names = BOT_NAMES.slice().sort(() => Math.random() - .5);
  for (let sq = 0; sq < 2; sq++) for (let i = 0; i < o.size; i++) {
    const human = sq === 0 && i === 0 && !o.demo, side = sq === 0 ? o.side : (o.side === 'M' ? 'F' : 'M');
    g.players.push({
      id: g.players.length, name: human ? 'Você' : names.pop(), human, squad: sq, side, pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, pitch: 0, duck: 0, hp: 100, armor: 0, helmet: false, kit: false, money: S.RULES.startMoney,
      inv: {}, nades: { he: 0, flash: 0, smoke: 0 }, slot: 2, last: 2, nadeSel: 'he', alive: false, kills: 0, deaths: 0, assists: 0, dmgBy: {},
      nextFire: 0, reloadEnd: 0, readyAt: 0, shots: 0, bloom: 0, punch: [0, 0], lastShot: -9, latch: false, zoom: 0, flashUntil: 0, flashAmt: 0, ground: true, stepOff: 0, stride: 0, busy: null,
      cmd: { f: 0, s: 0, jump: false, duck: false, walk: false, fire: false, use: false }, ai: null
    });
  }
  g.human = g.players.find(p => p.human) || null;
  S.startRound();
  return g;
};

S.weapon = p => p.slot === 4 ? S.WEAPONS[p.nadeSel] : S.WEAPONS[(p.inv[p.slot] || p.inv[3]).id];
S.eye = p => [p.pos[0], p.pos[1] + S.lerp(1.62, 1.12, p.duck) + p.stepOff, p.pos[2]];
S.alive = side => S.g.players.filter(p => p.alive && p.side === side);
S.give = (p, id) => { const w = S.WEAPONS[id]; p.inv[w.slot] = { id, clip: w.clip || 0, res: w.res || 0 }; };
S.resetGear = p => { p.inv = {}; S.give(p, 'peixeira'); S.give(p, 'grilo'); p.nades = { he: 0, flash: 0, smoke: 0 }; p.armor = 0; p.helmet = false; p.kit = false; };

S.startRound = function () {
  const g = S.g, R = S.RULES; g.round++;
  const half = !g.half && g.round > 1 && g.round === g.opt.win;
  if (half) {
    g.half = true; g.streak = [0, 0];
    for (const p of g.players) { p.side = p.side === 'M' ? 'F' : 'M'; p.money = R.startMoney; p.alive = false; }
    S.emit('half');
  }
  g.phase = 'freeze'; g.phaseEnd = g.time + R.freeze; g.items = []; g.nades = []; g.smokes = []; g.intel = { M: [], F: [] }; g.winner = null; g.ticked = 0; g.planter = null;
  const n = { M: 0, F: 0 };
  for (const p of g.players) {
    if (!p.alive || !p.inv[3]) S.resetGear(p);
    const sp = S.map.spawns[p.side][n[p.side]++];
    p.pos = sp.slice(); p.vel = [0, 0, 0]; p.yaw = p.side === 'M' ? 0 : Math.PI; p.pitch = 0; p.hp = 100; p.alive = true; p.duck = 0; p.dmgBy = {}; p.punch = [0, 0]; p.bloom = p.shots = 0; p.zoom = 0; p.flashUntil = 0; p.busy = null; p.reloadEnd = 0; p.stepOff = 0; p.killer = null; p.latch = true;
    if (p.side === 'M') p.kit = false;
    for (const k of [1, 2]) if (p.inv[k]) { const w = S.WEAPONS[p.inv[k].id]; p.inv[k].clip = w.clip; p.inv[k].res = w.res; }
    p.slot = p.inv[1] ? 1 : 2; p.last = p.inv[1] ? 2 : 3;
  }
  const carriers = S.alive('M'), hum = carriers.find(p => p.human), who = hum && Math.random() < .3 ? hum : (carriers.filter(p => !p.human)[0] ? S.pick(carriers.filter(p => !p.human)) : carriers[0]);
  g.bomb = { state: 'carried', carrier: who, pos: [0, 0, 0], prog: 0, by: null };
  S.botRound();
  S.emit('round', { half });
};

S.addMoney = (p, v) => { p.money = S.clamp(p.money + v, 0, S.RULES.maxMoney); };
S.endRound = function (side, reason) {
  const g = S.g, R = S.RULES; if (g.phase !== 'live') return;
  g.phase = 'end'; g.phaseEnd = g.time + R.end; g.winner = side; g.reason = reason;
  const sq = g.players.find(p => p.side === side).squad; g.score[sq]++;
  g.streak[sq] = 0; g.streak[1 - sq]++;
  const loss = Math.min(R.lossMax, R.lossBase + R.lossStep * (g.streak[1 - sq] - 1));
  for (const p of g.players) S.addMoney(p, p.squad === sq ? R.win : loss + (p.side === 'M' && g.planter ? R.plantBonus : 0));
  if (g.score[sq] >= g.opt.win) g.over = true;
  S.emit('roundEnd', { side, reason, over: g.over, squad: sq });
};

S.canBuy = p => { const g = S.g; return p.alive && (g.phase === 'freeze' || (g.phase === 'live' && g.time < g.liveAt + S.RULES.buy)) && S.inRect(p.pos, S.map.buyZones[p.side]); };
S.buy = function (p, id) {
  const base = S.SHOP.find(i => i.id === id); if (!base) return 'Item inexistente';
  const it = S.shopItem(base), w = S.WEAPONS[id];
  if (!S.canBuy(p)) return 'Fora da área ou do tempo de compra';
  if (it.side && it.side !== p.side) return 'Só a equipe Farol usa este item';
  if (id === 'vest' && p.armor >= 100) return 'Você já tem colete';
  if (id === 'helmet' && p.armor >= 100 && p.helmet) return 'Você já tem colete e capacete';
  if (id === 'kit' && p.kit) return 'Você já tem o kit';
  if (w && w.slot === 4 && p.nades[id] >= (id === 'flash' ? 2 : 1)) return 'Limite deste item atingido';
  if (w && w.slot < 3 && p.inv[w.slot] && p.inv[w.slot].id === id) return 'Você já tem esta arma';
  if (p.money < it.price) return 'Dinheiro insuficiente';
  p.money -= it.price;
  if (id === 'vest') p.armor = 100; else if (id === 'helmet') { p.armor = 100; p.helmet = true; } else if (id === 'kit') p.kit = true;
  else if (w.slot === 4) { p.nades[id]++; if (!S.hasNade(p, p.nadeSel)) p.nadeSel = id; }
  else { if (p.inv[w.slot] && p.inv[w.slot].id !== 'grilo') S.dropWeapon(p, w.slot); S.give(p, id); S.select(p, w.slot, true); }
  S.emit('buy', { p, id });
  return null;
};
S.hasNade = (p, k) => p.nades[k] > 0;

// ---------- Itens no chão ----------
S.dropItem = function (type, pos, vel, data) { const it = Object.assign({ n: S.g.nextItem++, type, pos: pos.slice(), vel: vel.slice(), yaw: Math.random() * 6, rest: false }, data); S.g.items.push(it); return it; };
S.dropWeapon = function (p, slot) {
  const it = p.inv[slot]; if (!it || slot > 2) return false;
  const d = S.dir(p.yaw, .2), e = S.eye(p); delete p.inv[slot];
  S.dropItem('weapon', [e[0], e[1] - .3, e[2]], [d[0] * 4 + p.vel[0] * .5, 2, d[2] * 4 + p.vel[2] * .5], { gun: it, by: p.id, at: S.g.time });
  if (p.slot === slot) S.select(p, p.inv[1] ? 1 : p.inv[2] ? 2 : 3, true);
  return true;
};
S.dropBomb = function (p) {
  const g = S.g, b = g.bomb; if (b.state !== 'carried' || b.carrier !== p) return;
  const d = S.dir(p.yaw, 0), e = S.eye(p); b.state = 'dropped'; b.carrier = null; b.at = g.time; b.by0 = p.id;
  b.item = S.dropItem('bomb', [e[0], e[1] - .4, e[2]], p.alive ? [d[0] * 4, 2, d[2] * 4] : [0, 1, 0], {}); b.pos = b.item.pos;
  S.emit('bombDrop', { p });
};
function pickup(p, it) {
  const g = S.g;
  if (it.type === 'bomb') { if (p.side !== 'M') return false; g.bomb.state = 'carried'; g.bomb.carrier = p; g.bomb.item = null; S.emit('bombPick', { p }); }
  else if (it.type === 'kit') { if (p.side !== 'F' || p.kit) return false; p.kit = true; }
  else { const s = S.WEAPONS[it.gun.id].slot; if (p.inv[s]) S.dropWeapon(p, s); p.inv[s] = it.gun; S.select(p, s, true); }
  g.items.splice(g.items.indexOf(it), 1); S.emit('pickup', { p, it }); return true;
}

// ---------- Dano ----------
S.damage = function (v, amt, att, wid, part) {
  const g = S.g; if (!v.alive || g.phase === 'freeze') return 0;
  if (att && att !== v && att.side === v.side) return 0;
  const w = S.WEAPONS[wid];
  if (v.armor > 0 && part !== 'leg' && (part !== 'head' || v.helmet)) { const thru = amt * (w.pen || .6); v.armor = Math.max(0, v.armor - (amt - thru) * .8 - 2); amt = thru; }
  amt = Math.max(1, Math.round(amt)); const real = Math.min(v.hp, amt); v.hp -= real;
  if (att && att !== v) v.dmgBy[att.id] = (v.dmgBy[att.id] || 0) + real;
  S.emit('hurt', { v, att, amt: real, part });
  if (v.ai && att && att !== v) S.botHurt(v, att);
  if (v.hp <= 0) kill(v, att, wid, part === 'head');
  return real;
};
function kill(v, att, wid, head) {
  const g = S.g; v.alive = false; v.hp = 0; v.deaths++; v.diedAt = g.time; v.killer = att; v.zoom = 0; v.busy = null;
  v.fallYaw = att && att !== v ? S.yawTo(v.pos, att.pos) : v.yaw;
  if (att && att !== v) { att.kills++; S.addMoney(att, S.WEAPONS[wid].reward || 0); }
  for (const id in v.dmgBy) { const a = g.players[id]; if (a !== att && v.dmgBy[id] >= 40) a.assists++; }
  S.dropBomb(v);
  if (v.inv[1]) S.dropWeapon(v, 1); else if (v.inv[2] && v.inv[2].id !== 'grilo') S.dropWeapon(v, 2);
  if (v.kit) S.dropItem('kit', [v.pos[0], v.pos[1] + .8, v.pos[2]], [1, 1, 0], {});
  S.emit('kill', { v, att, wid, head });
}

// Raio contra jogadores: cabeça (esfera) e corpo (caixas)
S.hitPlayer = function (o, d, p, maxT) {
  const h = S.lerp(STAND, DUCK, p.duck), x = p.pos[0], y = p.pos[1], z = p.pos[2], hc = [x, y + h - .17, z];
  const m = [o[0] - hc[0], o[1] - hc[1], o[2] - hc[2]], b = m[0] * d[0] + m[1] * d[1] + m[2] * d[2], c = m[0] * m[0] + m[1] * m[1] + m[2] * m[2] - .17 * .17, q = b * b - c;
  let best = maxT, part = null;
  if (q > 0 && c > 0) { const t = -b - Math.sqrt(q); if (t > 0 && t < best) { best = t; part = 'head'; } }
  const slab = (r, y0, y1, name) => {
    let t0 = 0, t1 = best; const mn = [x - r, y + y0, z - r], mx = [x + r, y + y1, z + r];
    for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-9) { if (o[k] < mn[k] || o[k] > mx[k]) return; continue; } let a = (mn[k] - o[k]) / d[k], e = (mx[k] - o[k]) / d[k]; if (a > e) { const s = a; a = e; e = s; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) return; }
    if (t0 < best) { best = t0; part = name; }
  };
  slab(.27, h * .45, h - .33, 'body'); slab(.23, 0, h * .45, 'leg');
  return part ? { t: best, part } : null;
};

// ---------- Armas ----------
S.select = function (p, slot, force) {
  if (slot === 4) { const ks = ['he', 'flash', 'smoke'].filter(k => p.nades[k] > 0); if (!ks.length) return; if (p.slot === 4) p.nadeSel = ks[(ks.indexOf(p.nadeSel) + 1) % ks.length]; else if (!ks.includes(p.nadeSel)) p.nadeSel = ks[0]; }
  else if (!p.inv[slot] || (p.slot === slot && !force)) return;
  if (p.slot !== slot && (p.inv[p.slot] || p.slot === 4)) p.last = p.slot;
  p.slot = slot; p.zoom = 0; p.reloadEnd = 0; p.readyAt = S.g.time + .45; p.drawAt = S.g.time; p.shots = p.bloom = 0; p.latch = true; S.emit('draw', { p });
};
S.reload = function (p) {
  const a = p.inv[p.slot], w = S.weapon(p), g = S.g;
  if (p.slot > 2 || !a || p.reloadEnd || a.clip >= w.clip || a.res <= 0 || p.busy) return;
  p.zoom = 0; p.reloadEnd = g.time + w.reload; p.reloadAt = g.time; S.emit('reload', { p, w });
};
// Abertura atual da mira, em graus
S.spreadOf = function (p) {
  const w = S.weapon(p); if (w.melee || w.slot === 4) return .4;
  let s = p.zoom && w.scoped ? w.scoped : w.spread; const sp = Math.hypot(p.vel[0], p.vel[2]);
  s += w.move * Math.max(0, sp / RUN - .25) + (p.ground ? 0 : 5) + p.bloom;
  return s * (1 - .3 * p.duck);
};
function throwNade(p) {
  const g = S.g, k = p.nadeSel, d = S.dir(p.yaw, p.pitch + .12), e = S.eye(p); if (!p.nades[k]) return;
  p.nades[k]--; g.nades.push({ type: k, by: p, pos: [e[0] + d[0] * .3, e[1] - .05, e[2] + d[2] * .3], vel: [d[0] * S.NADE_V + p.vel[0] * .4, d[1] * S.NADE_V, d[2] * S.NADE_V + p.vel[2] * .4], fuse: g.time + (k === 'smoke' ? 1.9 : 1.7), spin: 0 });
  S.emit('throw', { p, k }); S.select(p, p.inv[1] ? 1 : 2, true);
}
S.NADE_V = 15; S.NADE_G = 13;
function fire(p) {
  const g = S.g, w = S.weapon(p), a = p.inv[p.slot], now = g.time;
  if (p.slot === 4) { p.latch = true; throwNade(p); return; }
  if (w.melee) {
    p.nextFire = now + 60 / w.rpm; p.lastShot = now; const o = S.eye(p), d = S.dir(p.yaw, p.pitch); let best = null, bt = 1.7;
    for (const v of g.players) if (v.alive && v.side !== p.side) { const dx = S.dist(v.pos, p.pos), ang = Math.abs(S.angDiff(S.yawTo(p.pos, v.pos), p.yaw)); if (dx < bt && ang < .75 && S.clearLine(o, S.eye(v))) { best = v; bt = dx; } }
    S.emit('slash', { p, hit: !!best });
    if (best) { const back = Math.abs(S.angDiff(best.yaw, p.yaw)) < .9; S.damage(best, w.dmg * (back ? 3 : 1), p, w.id, 'body'); S.emit('blood', { pos: [best.pos[0], best.pos[1] + 1.2, best.pos[2]], d }); }
    else { const h = S.raycast(o, d, 1.5); if (h) S.emit('impact', { pos: o.map((v, k) => v + d[k] * h.t), n: h.normal, box: h.box }); }
    return;
  }
  if (a.clip <= 0) { p.latch = true; S.emit('empty', { p }); if (a.res > 0) S.reload(p); return; }
  a.clip--; p.nextFire = now + 60 / w.rpm; p.lastShot = now;
  const o = S.eye(p), spread = S.spreadOf(p) * S.DEG, tr = [];
  for (let i = 0; i < (w.pellets || 1); i++) {
    const r = Math.sqrt(Math.random()) * spread, th = Math.random() * 6.283, d = S.dir(p.yaw + p.punch[0] + Math.cos(th) * r / Math.max(.2, Math.cos(p.pitch)), p.pitch + p.punch[1] + Math.sin(th) * r);
    const wall = S.raycast(o, d, 120); let T = wall ? wall.t : 120, hit = null, who = null;
    for (const v of g.players) if (v.alive && v !== p && v.side !== p.side) { const h = S.hitPlayer(o, d, v, T); if (h) { T = h.t; hit = h; who = v; } }
    const end = [o[0] + d[0] * T, o[1] + d[1] * T, o[2] + d[2] * T]; tr.push(end);
    if (who) { const mult = hit.part === 'head' ? 3.7 : hit.part === 'leg' ? .75 : 1; S.emit('blood', { pos: end, d, head: hit.part === 'head' }); S.damage(who, w.dmg * Math.pow(w.fall, T / 12) * mult, p, w.id, hit.part); }
    else if (wall) S.emit('impact', { pos: end, n: wall.normal, box: wall.box });
  }
  // Recuo: sobe forte no começo e depois varre para os lados
  p.punch[1] += w.kick * S.DEG * (p.shots < 8 ? 1 : .35) * (1 - .25 * p.duck); p.punch[0] += w.kickY * S.DEG * Math.sin(p.shots * .62 + 1) * Math.min(1, p.shots / 4) + (Math.random() - .5) * w.kickY * .4 * S.DEG;
  p.shots++; p.bloom = Math.min(3.5, p.bloom + w.bloom);
  if (w.scope) { p.zoomBack = p.zoom; p.zoom = 0; }
  S.emit('shot', { p, w, o, ends: tr });
}
function weapons(p, dt) {
  const g = S.g, w = S.weapon(p), c = p.cmd, now = g.time, idle = now - p.lastShot > Math.max(.13, 70 / (w.rpm || 600));
  if (idle) { const k = Math.exp(-7 * dt); p.punch[0] *= k; p.punch[1] *= k; p.shots = Math.max(0, p.shots - dt * 14); p.bloom = Math.max(0, p.bloom - dt * 6); }
  if (p.reloadEnd && now >= p.reloadEnd) { const a = p.inv[p.slot], n = Math.min(w.clip - a.clip, a.res); a.clip += n; a.res -= n; p.reloadEnd = 0; p.shots = 0; }
  if (!c.fire) p.latch = false;
  if (p.zoomBack && now > p.nextFire && !p.reloadEnd) { p.zoom = p.zoomBack; p.zoomBack = 0; }
  if (c.fire && g.phase !== 'freeze' && !p.busy && now >= p.nextFire && now >= p.readyAt && !p.reloadEnd && !(p.latch)) { fire(p); if (!w.auto) p.latch = true; }
}

// ---------- Movimento ----------
const box = (p, x, y, z, h) => S.overlap(x - HW, y + .001, z - HW, x + HW, y + h, z + HW);
function move(p, dt) {
  const g = S.g, c = p.cmd, w = S.weapon(p); let f = c.f, s = c.s;
  if (g.phase === 'freeze' || p.busy) { f = s = 0; }
  const wantDuck = c.duck || !!p.busy;
  if (wantDuck) p.duck = Math.min(1, p.duck + dt * 7); else if (p.duck > 0 && !box(p, p.pos[0], p.pos[1], p.pos[2], STAND)) p.duck = Math.max(0, p.duck - dt * 7);
  const h = S.lerp(STAND, DUCK, p.duck), fl = Math.hypot(f, s); if (fl > 1) { f /= fl; s /= fl; }
  const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw); let wx = -sy * f + cy * s, wz = -cy * f - sy * s;
  let max = RUN * (w.speed || 1) * (p.zoom ? .45 : 1) * S.lerp(1, .4, p.duck); if (c.walk) max *= .5;
  const len = Math.hypot(wx, wz), wish = len * max; if (len > 0) { wx /= len; wz /= len; }
  if (p.ground) {
    const sp = Math.hypot(p.vel[0], p.vel[2]); if (sp > 0) { const k = Math.max(0, sp - Math.max(sp, 1.6) * 7.5 * dt) / sp; p.vel[0] *= k; p.vel[2] *= k; }
    const add = wish - (p.vel[0] * wx + p.vel[2] * wz); if (add > 0) { const a = Math.min(add, 11 * max * dt); p.vel[0] += wx * a; p.vel[2] += wz * a; }
    if (c.jump && !p.jumpLatch && g.phase !== 'freeze' && !p.busy) { p.vel[1] = JUMP; p.ground = false; p.jumpLatch = true; S.emit('jump', { p }); }
  } else {
    const add = Math.min(wish, .9) - (p.vel[0] * wx + p.vel[2] * wz); if (add > 0) { const a = Math.min(add, 14 * max * dt); p.vel[0] += wx * a; p.vel[2] += wz * a; }
  }
  if (!c.jump) p.jumpLatch = false;
  // Afasta jogadores sobrepostos
  let px = 0, pz = 0;
  for (const o of g.players) if (o !== p && o.alive && Math.abs(o.pos[1] - p.pos[1]) < 1.5) { const dx = p.pos[0] - o.pos[0], dz = p.pos[2] - o.pos[2], d = Math.hypot(dx, dz); if (d < .62) { const k = (.62 - d) * 5; px += (d > .01 ? dx / d : 1) * k; pz += (d > .01 ? dz / d : 0) * k; } }
  const wasGround = p.ground;
  if (!p.ground) p.vel[1] -= GRAV * dt;
  for (const ax of [0, 2]) {
    const d = (p.vel[ax] + (ax ? pz : px)) * dt; if (!d) continue;
    const n = p.pos.slice(); n[ax] += d; const b = box(p, n[0], n[1], n[2], h);
    if (!b) { p.pos[ax] = n[ax]; continue; }
    if (wasGround) { const fy = S.floorAt(n[0], n[2], HW, p.pos[1] + .5); if (fy > p.pos[1] && !box(p, n[0], fy, n[2], h)) { p.stepOff = Math.max(-.6, p.stepOff - (fy - p.pos[1])); p.pos[ax] = n[ax]; p.pos[1] = fy; continue; } }
    p.pos[ax] = d > 0 ? Math.max(p.pos[ax], b.min[ax] - HW - .001) : Math.min(p.pos[ax], b.max[ax] + HW + .001); p.vel[ax] = 0;
  }
  if (p.ground) {
    const fy = S.floorAt(p.pos[0], p.pos[2], HW, p.pos[1] + .02);
    if (p.pos[1] - fy > .5) p.ground = false; else if (fy !== p.pos[1]) { p.stepOff = Math.min(.6, p.stepOff + p.pos[1] - fy); p.pos[1] = fy; }
  } else {
    const ny = p.pos[1] + p.vel[1] * dt;
    if (p.vel[1] <= 0) { const fy = S.floorAt(p.pos[0], p.pos[2], HW, p.pos[1] + .02); if (ny <= fy) { const v = -p.vel[1]; p.pos[1] = fy; p.vel[1] = 0; p.ground = true; S.emit('land', { p, v }); if (v > 12) S.damage(p, (v - 12) * 9, null, 'carga', 'leg'); } else p.pos[1] = ny; }
    else { const b = box(p, p.pos[0], ny, p.pos[2], h); if (b) p.vel[1] = 0; else p.pos[1] = ny; }
  }
  p.stepOff *= Math.exp(-14 * dt);
  const sp = Math.hypot(p.vel[0], p.vel[2]);
  if (p.ground && sp > .5) { p.stride += sp * dt; if (p.stride > 1.9) { p.stride -= 1.9; if (sp > 3.1) S.emit('step', { p }); } }
}

// ---------- Tecla de ação: plantar, desarmar, pegar ----------
S.usable = p => S.g.items.filter(i => i.rest && S.dist(i.pos, p.pos) < 1.7 && (i.type === 'weapon' || (i.type === 'bomb' && p.side === 'M') || (i.type === 'kit' && p.side === 'F' && !p.kit))).sort((a, b) => S.dist(a.pos, p.pos) - S.dist(b.pos, p.pos))[0];
S.siteAt = pos => { for (const k in S.map.sites) if (S.inRect(pos, S.map.sites[k])) return k; return null; };
function use(p, dt) {
  const g = S.g, b = g.bomb, R = S.RULES, c = p.cmd, was = p.busy; p.busy = null;
  if (c.use && g.phase === 'live' && p.ground) {
    if (b.state === 'planted' && p.side === 'F' && S.dist(p.pos, b.pos) < 1.5 && (!b.by || b.by === p)) {
      if (was !== 'defuse') { b.prog = 0; S.emit('defuseStart', { p }); }
      p.busy = 'defuse'; b.by = p; b.prog += dt / (p.kit ? R.defuseKit : R.defuse);
      if (b.prog >= 1) { b.state = 'defused'; p.busy = null; S.addMoney(p, R.objective); S.emit('defused', { p }); S.endRound('F', 'Carga desarmada'); }
    } else if (b.state === 'carried' && b.carrier === p && S.siteAt(p.pos)) {
      if (was !== 'plant') { b.prog = 0; S.emit('plantStart', { p }); }
      p.busy = 'plant'; b.prog += dt / R.plant;
      if (b.prog >= 1) { b.state = 'planted'; b.site = S.siteAt(p.pos); b.pos = p.pos.slice(); b.carrier = null; b.by = null; b.prog = 0; b.boom = g.time + R.fuse; b.nextBeep = g.time; p.busy = null; g.planter = p; S.addMoney(p, R.objective); S.emit('planted', { p, site: b.site }); }
    }
  }
  if (!p.busy && was) { if (b.by === p) b.by = null; if (b.state === 'planted' || b.state === 'carried') b.prog = 0; }
  if (p.busy) { p.reloadEnd = 0; p.zoom = 0; }
  if (c.use && !p.useLatch && !p.busy) { const it = S.usable(p); if (it) pickup(p, it); }
  p.useLatch = c.use;
  // Recolhe sozinho o que faltar
  for (const it of g.items) if (it.rest && S.dist(it.pos, p.pos) < 1 && !(it.by === p.id && g.time - it.at < 2)) {
    if (it.type === 'bomb' ? p.side === 'M' && !(b.by0 === p.id && g.time - b.at < 2) : it.type === 'kit' ? p.side === 'F' && !p.kit : !p.inv[S.WEAPONS[it.gun.id].slot]) { pickup(p, it); break; }
  }
}

// ---------- Granadas ----------
S.inSmoke = function (a, b) {
  for (const s of S.g.smokes) {
    const age = S.g.time - s.t; if (age < .4 || age > 14.5) continue;
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, t = l2 ? S.clamp(((s.pos[0] - a[0]) * d[0] + (s.pos[1] + 1.2 - a[1]) * d[1] + (s.pos[2] - a[2]) * d[2]) / l2, 0, 1) : 0;
    if (Math.hypot(a[0] + d[0] * t - s.pos[0], a[1] + d[1] * t - s.pos[1] - 1.2, a[2] + d[2] * t - s.pos[2]) < 2.7) return true;
  }
  return false;
};
S.blast = function (pos, radius, dmg, by, wid) {
  for (const v of S.g.players) if (v.alive) { const c = [v.pos[0], v.pos[1] + 1, v.pos[2]], d = S.dist(pos, c); if (d < radius && (wid === 'carga' || S.clearLine([pos[0], pos[1] + .25, pos[2]], c) || S.clearLine([pos[0], pos[1] + .25, pos[2]], S.eye(v)))) S.damage(v, dmg * (1 - d / radius) ** 1.2, by, wid, 'body'); }
};
function detonate(n) {
  const g = S.g;
  if (n.type === 'he') { S.emit('explode', { pos: n.pos, big: false }); S.blast(n.pos, 7.5, 105, n.by, 'he'); }
  else if (n.type === 'smoke') { g.smokes.push({ pos: n.pos.slice(), t: g.time }); S.emit('smoke', { pos: n.pos }); }
  else {
    S.emit('flash', { pos: n.pos });
    for (const v of g.players) if (v.alive) {
      const e = S.eye(v), d = S.dist(e, n.pos); if (d > 24 || !S.clearLine(e, [n.pos[0], n.pos[1] + .1, n.pos[2]])) continue;
      const l = S.dir(v.yaw, v.pitch), k = (l[0] * (n.pos[0] - e[0]) + l[1] * (n.pos[1] - e[1]) + l[2] * (n.pos[2] - e[2])) / Math.max(.1, d);
      const amt = S.clamp((1.25 - d / 24) * (k > .5 ? 1 : k > 0 ? .6 : .22), 0, 1); v.flashAt = g.time; v.flashAmt = amt; v.flashUntil = Math.max(v.flashUntil, g.time + amt * 3.4); S.emit('flashed', { v, amt });
    }
  }
}
function bounce(o, dt, grav, keep) {
  o.vel[1] -= grav * dt; const l = Math.hypot(o.vel[0], o.vel[1], o.vel[2]); if (l < 1e-4) return false;
  const d = [o.vel[0] / l, o.vel[1] / l, o.vel[2] / l], h = S.raycast(o.pos, d, l * dt + .06);
  if (!h) { for (let k = 0; k < 3; k++) o.pos[k] += o.vel[k] * dt; return false; }
  const t = Math.max(0, h.t - .06); for (let k = 0; k < 3; k++) o.pos[k] += d[k] * t;
  const dot = o.vel[0] * h.normal[0] + o.vel[1] * h.normal[1] + o.vel[2] * h.normal[2];
  for (let k = 0; k < 3; k++) o.vel[k] = (o.vel[k] - 2 * dot * h.normal[k]) * keep;
  return h.normal[1] > .5 ? 'floor' : 'wall';
}

// ---------- Passo da simulação ----------
S.step = function (dt) {
  const g = S.g, R = S.RULES; g.time += dt;
  if (g.phase === 'freeze' && g.time >= g.phaseEnd) { g.phase = 'live'; g.liveAt = g.time; g.phaseEnd = g.time + R.round; S.emit('live'); }
  else if (g.phase === 'end' && g.time >= g.phaseEnd) { if (g.over) { g.phase = 'over'; S.emit('over'); } else S.startRound(); }
  if (g.phase === 'over') return;
  for (const p of g.players) if (p.alive) { if (!p.human) S.botThink(p, dt); }
  for (const p of g.players) if (p.alive) { use(p, dt); move(p, dt); if (p.alive) weapons(p, dt); }
  for (const it of g.items) if (!it.rest) { if (bounce(it, dt, 14, .3) === 'floor' && Math.abs(it.vel[1]) < 1.2) it.rest = true; }
  for (let i = g.nades.length - 1; i >= 0; i--) {
    const n = g.nades[i]; n.spin += dt * 9; const v = Math.hypot(...n.vel);
    if (v > .3 && bounce(n, dt, S.NADE_G, .48) && v > 2) S.emit('bounce', { pos: n.pos });
    if (g.time >= n.fuse) { g.nades.splice(i, 1); detonate(n); }
  }
  g.smokes = g.smokes.filter(s => g.time - s.t < 16);
  for (const k of ['M', 'F']) g.intel[k] = g.intel[k].filter(i => g.time - i.t < 6);
  const b = g.bomb;
  if (b.state === 'planted') {
    if (g.time >= b.nextBeep) { S.emit('beep', { pos: b.pos }); b.nextBeep = g.time + S.clamp((b.boom - g.time) / 32, .11, 1.1); }
    if (g.time >= b.boom) { b.state = 'exploded'; if (b.by) { b.by.busy = null; b.by = null; } S.emit('explode', { pos: b.pos, big: true }); S.endRound('M', 'A carga explodiu'); S.blast(b.pos, 22, 380, null, 'carga'); }
  }
  if (g.phase === 'live') {
    const m = S.alive('M').length, f = S.alive('F').length;
    if (!f) S.endRound('M', 'Farol eliminado');
    else if (!m && b.state !== 'planted') S.endRound('F', 'Maré eliminada');
    else if (g.time >= g.phaseEnd && b.state !== 'planted') S.endRound('F', 'O tempo acabou');
  }
};
