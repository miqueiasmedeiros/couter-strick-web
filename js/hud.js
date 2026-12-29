'use strict';
// Painéis e indicadores na tela.
{
const $ = id => document.getElementById(id), H = S.hud = {}, cache = {};
const text = (id, v) => { if (cache[id] !== v) { cache[id] = v; $(id).textContent = v; } };
const show = (id, on) => { const e = $(id); if (e.hidden === on) e.hidden = !on; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const money = v => '$ ' + v.toLocaleString('pt-BR');
H.show = show;
let bannerEnd = 0, hitEnd = 0, dmgEnd = 0, dmgFrom = null, mapImg = null;
const playing = () => S.game && S.game.state !== 'menu';

H.banner = (t, sub, secs) => { const b = $('banner'); b.replaceChildren(document.createTextNode(t)); if (sub) b.append(el('span', '', sub)); b.classList.add('on'); bannerEnd = performance.now() + secs * 1000; };
H.reset = () => { $('feed').replaceChildren(); $('banner').classList.remove('on'); hitEnd = dmgEnd = 0; };
S.on('kill', e => {
  if (!playing()) return; const d = el('div', (e.att && e.att.human) || e.v.human ? 'me' : ''), w = S.WEAPONS[e.wid];
  if (e.att && e.att !== e.v) d.append(el('span', e.att.side, e.att.name)); d.append(el('em', '', (e.att === e.v || !e.att ? 'caiu: ' : '') + w.name + (e.head ? ', na cabeça' : ''))); d.append(el('span', e.v.side, e.v.name));
  $('feed').append(d); while ($('feed').children.length > 6) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 6500);
});
S.on('hurt', e => { if (!playing()) return; if (e.att && e.att.human && e.v !== e.att) { hitEnd = performance.now() + 160; $('hitmark').className = e.part === 'head' ? 'head' : ''; } if (e.v.human && e.att && e.att !== e.v) { dmgEnd = performance.now() + 900; dmgFrom = e.att.pos.slice(); } });
S.on('round', e => { if (!playing()) return; H.reset(); const h = S.g.human; H.banner(e.half ? 'Troca de lados' : 'Round ' + S.g.round, 'Você joga pela ' + (h.side === 'M' ? 'Maré: plante a carga em A ou B' : 'defesa do Farol: proteja A e B'), 4.5); });
S.on('planted', e => { if (playing()) H.banner('Carga plantada em ' + e.site, S.g.human.side === 'F' ? 'Desarme antes da explosão' : 'Proteja a carga', 3.5); });
S.on('bombDrop', e => { if (playing() && S.g.human.side === 'M') H.banner('A carga caiu', '', 2); });
S.on('roundEnd', e => { if (playing()) H.banner(e.side === 'M' ? 'Maré vence o round' : 'Farol vence o round', e.reason, 4.6); });

// ---------- Radar ----------
function radar() {
  const c = $('radar'), x = c.getContext('2d'), m = S.map, k = 4, g = S.g, h = S.view.p;
  if (!mapImg) {
    mapImg = document.createElement('canvas'); mapImg.width = 320; mapImg.height = 240; const q = mapImg.getContext('2d');
    for (let r = 0; r < m.rows; r++) for (let i = 0; i < m.cols; i++) { const ch = m.at(i, r); if (ch === '#') continue; q.fillStyle = ch === 'c' || ch === 'C' ? '#6f9a99' : ch === 'R' ? '#a9b7b3' : ch === '2' || ch === '^' ? '#efe2d6' : '#d8ccc2'; q.fillRect(i * 8, r * 8, 8, 8); }
    q.font = '800 34px "Barlow Condensed",sans-serif'; q.textAlign = 'center'; q.fillStyle = '#c23a2a'; for (const s in m.sites) q.fillText(s, m.sites[s].center[0] * k, m.sites[s].center[2] * k + 12);
  }
  x.clearRect(0, 0, 320, 240); x.globalAlpha = .82; x.drawImage(mapImg, 0, 0); x.globalAlpha = 1;
  const side = g.human.side, dot = (p, col, r) => { x.fillStyle = col; x.strokeStyle = '#0c2f33'; x.lineWidth = 2; x.beginPath(); x.arc(p[0] * k, p[2] * k, r, 0, 7); x.fill(); x.stroke(); };
  for (const p of g.players) if (p.alive && p.side === side) { const d = S.dir(p.yaw, 0), a = p.pos[0] * k, b = p.pos[2] * k; x.strokeStyle = '#0c2f33'; x.lineWidth = 4; x.beginPath(); x.moveTo(a, b); x.lineTo(a + d[0] * 13, b + d[2] * 13); x.stroke(); dot(p.pos, p === h ? '#ffb000' : side === 'M' ? '#ff7a63' : '#1fa3a0', p === h ? 7 : 6); }
  for (const i of g.intel[side]) if (g.time - i.t < 1.5 && g.players[i.id].alive) dot(i.pos, '#d3121f', 6);
  const b = g.bomb; if (b.state === 'planted' || (side === 'M' && b.state !== 'defused' && b.state !== 'exploded')) { const p = b.carrier ? b.carrier.pos : b.pos; x.fillStyle = '#d3121f'; x.fillRect(p[0] * k - 4, p[2] * k - 4, 8, 8); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.strokeRect(p[0] * k - 4, p[2] * k - 4, 8, 8); }
}

// O humano também informa o radar sobre inimigos que enxerga
let spotT = 0;
function spot() {
  const g = S.g, h = g.human; if (g.time < spotT && g.time > spotT - 1) return; spotT = g.time + .15; if (!h.alive) return; const e = S.eye(h);
  for (const v of g.players) if (v.alive && v.side !== h.side) { const q = S.eye(v); if (Math.abs(S.angDiff(S.yawTo(e, q), h.yaw)) < .75 && !S.inSmoke(e, q) && S.clearLine(e, q)) { const l = g.intel[h.side], o = l.find(i => i.id === v.id); if (o) { o.pos = v.pos.slice(); o.t = g.time; } else l.push({ id: v.id, pos: v.pos.slice(), t: g.time }); } }
}

H.update = function (view, fovV) {
  const g = S.g, h = g.human, p = view.p, now = performance.now(), b = g.bomb; spot();
  const sq = s => g.players.find(q => q.side === s).squad;
  text('sM', String(g.score[sq('M')])); text('sF', String(g.score[sq('F')])); text('aM', S.alive('M').length + ' vivos'); text('aF', S.alive('F').length + ' vivos');
  const left = b.state === 'planted' ? b.boom - g.time : Math.max(0, g.phaseEnd - g.time), s = Math.ceil(left), hot = b.state === 'planted' || (g.phase === 'live' && left < 15);
  text('clock', g.phase === 'live' && b.state === 'planted' ? 'Carga' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); $('clock').className = hot ? 'hot' : '';
  text('hp', String(Math.ceil(p.hp))); $('hp').className = p.hp <= 30 ? 'low' : ''; text('ar', String(Math.round(p.armor))); text('arl', p.helmet ? 'Colete + capacete' : 'Colete');
  text('extra', [b.carrier === p && 'Você leva a carga', p.kit && 'Kit de desarme'].filter(Boolean).join(' · ').replace('Você leva', p.human ? 'Você leva' : 'Leva'));
  text('money', money(h.money));
  const w = S.weapon(p), a = p.inv[p.slot]; text('wname', p.reloadEnd ? 'Recarregando' : w.name); text('clip', p.slot < 3 && a ? String(a.clip) : p.slot === 4 ? String(p.nades[p.nadeSel]) : '–'); text('res', p.slot < 3 && a ? '/ ' + a.res : '');
  const n = p.nades; text('slots', [n.he && 'Granada', n.flash && 'Clarão' + (n.flash > 1 ? ' x2' : ''), n.smoke && 'Fumaça'].filter(Boolean).join(' · '));
  // Mira
  const zoom = p.zoom > 0, sc = w.scope && !zoom; show('scope', zoom); show('cross', p.alive && !zoom && !sc && !p.busy);
  const gap = Math.max(3, Math.tan(S.spreadOf(p) * S.DEG) / Math.tan(fovV / 2) * innerHeight / 2), c = $('cross').children; c[0].style.left = -gap - 9 + 'px'; c[1].style.left = gap + 'px'; c[2].style.top = -gap - 9 + 'px'; c[3].style.top = gap + 'px';
  $('hitmark').style.opacity = now < hitEnd ? 1 : 0;
  if (now < dmgEnd && dmgFrom) { const d = $('dmg'); d.style.opacity = (dmgEnd - now) / 900; d.style.transform = 'rotate(' + -S.angDiff(S.yawTo(view.pos, dmgFrom), view.yaw) + 'rad)'; } else $('dmg').style.opacity = 0;
  const fl = p.flashUntil - g.time; $('flash').style.opacity = p.alive && fl > 0 ? S.clamp(fl / 1.4, 0, 1) * Math.min(1, p.flashAmt * 1.5) : 0;
  if (now > bannerEnd) $('banner').classList.remove('on');
  // Progresso e dicas
  show('prog', !!p.busy); if (p.busy) { $('prog').firstElementChild.textContent = p.busy === 'plant' ? 'Plantando a carga' : 'Desarmando' + (p.kit ? ' com kit' : ''); $('prog').querySelector('i').style.width = b.prog * 100 + '%'; }
  let hint = '';
  if (h.alive && !h.busy) {
    const it = S.usable(h);
    if (g.phase === 'live' && b.carrier === h && S.siteAt(h.pos)) hint = 'Segure E para plantar a carga';
    else if (b.state === 'planted' && h.side === 'F' && S.dist(h.pos, b.pos) < 1.5) hint = 'Segure E para desarmar';
    else if (it && it.type === 'weapon') hint = 'E: pegar ' + S.WEAPONS[it.gun.id].name;
    else if (S.canBuy(h) && S.game.state === 'play') hint = 'B: comprar' + (g.phase === 'freeze' ? '' : ' (' + Math.ceil(g.liveAt + S.RULES.buy - g.time) + ' s)');
    else if (h.slot < 3 && h.inv[h.slot] && !h.inv[h.slot].clip && !h.inv[h.slot].res) hint = 'Sem munição';
  }
  if (S.game.free && S.game.state === 'play' && h.alive && !hint) hint = S.game.freeHint;
  text('hint', hint);
  show('spec', p !== h || !h.alive); if (p !== h) text('spec', 'Assistindo ' + p.name + ' · clique para trocar'); else if (!h.alive) text('spec', h.killer ? 'Eliminado por ' + h.killer.name : 'Você caiu');
  for (const id of ['vital', 'ammo']) show(id, p.alive); radar();
  if (!$('score').hidden && now - (H.sc || 0) > 300) { H.sc = now; H.table($('score')); } if (!$('buy').hidden) H.shop();
};

H.table = function (root) {
  const g = S.g, box = el('div', 'two');
  for (const s of [g.human.side, g.human.side === 'M' ? 'F' : 'M']) {
    const t = el('table'), ps = g.players.filter(p => p.side === s).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths), cap = el('caption', s, S.SIDE[s] + ' · ' + g.score[ps[0].squad]), hd = el('thead'), tr = el('tr'), bd = el('tbody');
    for (const x of ['Jogador', 'Abates', 'Assist.', 'Mortes']) tr.append(el('th', '', x)); hd.append(tr);
    for (const p of ps) { const r = el('tr', (p.human ? 'me ' : '') + (p.alive ? '' : 'dead')); for (const v of [p.name, p.kills, p.assists, p.deaths]) r.append(el('td', '', String(v))); bd.append(r); }
    t.append(cap, hd, bd); box.append(t);
  }
  root.replaceChildren(box);
};

// ---------- Loja ----------
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='], CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
let btns = null;
H.shop = function () {
  const h = S.g.human; if (!btns) { btns = S.SHOP.map((raw, i) => { const it = S.shopItem(raw), b = el('button'); b.type = 'button'; b.append(el('kbd', '', KEYS[i]), el('b', '', it.name), el('i', '', money(it.price)), el('small', '', it.note)); b.onclick = () => H.buy(i); $('shop').append(b); return [b, it]; }); }
  for (const [b, it] of btns) { const off = h.money < it.price || (it.side && it.side !== h.side); if (b.disabled !== !!off) b.disabled = !!off; }
  text('bmoney', money(h.money)); if (!S.canBuy(h)) S.game.closeBuy();
};
H.buy = i => { const e = S.buy(S.g.human, S.SHOP[i].id); text('bmsg', e || S.shopItem(S.SHOP[i]).name + ' comprado'); };
H.buyCode = c => { const i = CODES.indexOf(c); if (i >= 0) H.buy(i); return i >= 0; };

const list = [['W A S D', 'andar'], ['Mouse', 'mirar'], ['Botão esq.', 'atirar'], ['Botão dir.', 'luneta'], ['Espaço', 'pular'], ['C', 'agachar'], ['Shift', 'andar em silêncio'], ['R', 'recarregar'], ['1 2 3 4', 'trocar arma'], ['Q', 'arma anterior'], ['E', 'plantar, desarmar, pegar'], ['G', 'largar arma'], ['B', 'comprar'], ['Tab', 'placar'], ['Esc', 'pausar']];
for (const [k, v] of list) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); $('keys').append(d); }
}
