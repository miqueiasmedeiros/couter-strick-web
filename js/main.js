'use strict';
// Entrada do jogador, estados da partida, câmera e laço principal.
{
const $ = id => document.getElementById(id), canvas = $('view'), H = S.hud, A = S.audio;
const cfg = { side: 'M', diff: 'normal', size: '5', win: '8', sens: 2, fov: 90, vol: 70, qual: 'auto' };
try { const o = JSON.parse(localStorage.getItem('salitre.cfg') || '{}'); for (const k in cfg) if (typeof o[k] === typeof cfg[k]) cfg[k] = o[k]; } catch (e) { /* sem armazenamento: usa o padrão */ }
const save = () => { try { localStorage.setItem('salitre.cfg', JSON.stringify(cfg)); } catch (e) { /* ignora */ } };
const G = S.game = { state: 'menu', free: false, freeHint: 'Mouse livre: use também as setas para girar' };
S.view = { p: null, pos: [40, 14, 30], yaw: 0, pitch: 0 };
const keys = new Set(), taps = new Set(); let fire = false, click = false, specIdx = 0, wheel = 0, auto = 1; const aq = { t: 0, n: 0, before: 0, from: 1, off: false };

function fatal(msg) { $('fatal').hidden = false; $('fatal').textContent = msg; }

// ---------- Estados ----------
const demo = () => S.newMatch({ size: 5, diff: 'normal', win: 8, side: 'M', demo: true });
function lock() {
  canvas.focus({ preventScroll: true }); if (!canvas.requestPointerLock) { G.free = true; return; }
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => { if (document.pointerLockElement !== canvas) G.free = true; }); } catch (e) { G.free = true; }
}
const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
function setState(s) {
  G.state = s; keys.clear(); taps.clear(); fire = click = false;
  H.show('menu', s === 'menu'); H.show('hud', s !== 'menu'); H.show('pause', s === 'pause'); H.show('buy', s === 'buy'); H.show('over', s === 'over'); H.show('score', false); H.show('settings', s === 'menu' || s === 'pause');
  if (s === 'menu') $('menu').append($('settings')); if (s === 'pause') $('pause').append($('settings'));
  canvas.style.cursor = s === 'play' ? 'none' : 'default'; if (s !== 'play') unlock(); A.setMute(s === 'menu' || s === 'pause'); if (s === 'menu') $('flash').style.opacity = 0;
}
G.start = function () { A.start(); setState('play'); S.newMatch({ size: +cfg.size, diff: cfg.diff, win: +cfg.win, side: cfg.side }); lock(); };
G.menu = function () { setState('menu'); demo(); };
G.resume = () => { setState('play'); lock(); };
G.openBuy = () => { if (S.canBuy(S.g.human)) { setState('buy'); H.shop(); $('bmsg').textContent = 'Clique ou use a tecla indicada.'; } };
G.closeBuy = () => { if (G.state === 'buy') G.resume(); };
S.on('over', () => {
  if (G.state === 'menu') { demo(); return; } const g = S.g, me = g.human.squad;
  setState('over'); $('otitle').textContent = (g.score[me] > g.score[1 - me] ? 'Vitória' : 'Derrota') + ' por ' + g.score[me] + ' a ' + g.score[1 - me]; H.table($('otable'));
});

// ---------- Menu e ajustes ----------
for (const s of document.querySelectorAll('.seg')) { const k = s.dataset.k, paint = () => { for (const b of s.children) b.setAttribute('aria-pressed', String(b.dataset.v === cfg[k])); }; s.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cfg[k] = b.dataset.v; paint(); save(); } }); if (![...s.children].some(b => b.dataset.v === cfg[k])) cfg[k] = s.children[0].dataset.v; paint(); }
const applyCfg = () => { $('osens').textContent = cfg.sens.toFixed(1).replace('.', ','); $('ofov').textContent = cfg.fov + '°'; $('ovol').textContent = cfg.vol + '%'; A.setVol(cfg.vol / 100); S.R.scale = cfg.qual === 'auto' ? auto : +cfg.qual; };
for (const k of ['sens', 'fov', 'vol']) { $(k).value = cfg[k]; $(k).addEventListener('input', () => { cfg[k] = +$(k).value; applyCfg(); save(); }); }
$('qual').value = cfg.qual; if (!$('qual').value) $('qual').value = cfg.qual = 'auto'; $('qual').addEventListener('change', () => { cfg.qual = $('qual').value; auto = 1; aq.t = aq.n = aq.before = 0; aq.off = false; applyCfg(); save(); });
$('opts').addEventListener('submit', e => { e.preventDefault(); G.start(); });
$('resume').onclick = G.resume; $('quit').onclick = $('omenu').onclick = G.menu; $('again').onclick = G.start; $('bclose').onclick = G.closeBuy;
$('full').onclick = () => { const d = document; try { const r = d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* recusado pelo navegador */ } };
if (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) $('touch').hidden = false;

// ---------- Entrada ----------
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) G.free = false; else if (G.state === 'play' && !G.free) setState('pause'); });
document.addEventListener('pointerlockerror', () => { if (G.state === 'play') G.free = true; });
document.addEventListener('visibilitychange', () => { if (document.hidden && (G.state === 'play' || G.state === 'buy')) setState('pause'); });
addEventListener('blur', () => { keys.clear(); taps.clear(); fire = click = false; });
addEventListener('contextmenu', e => { if (G.state !== 'menu') e.preventDefault(); });
const look = (dx, dy) => { const h = S.g.human; if (!h || !h.alive) return; const k = cfg.sens * .00055 * (h.zoom ? S.weapon(h).scope[h.zoom - 1] / cfg.fov : 1); h.yaw -= dx * k; h.pitch = S.clamp(h.pitch - dy * k, -1.54, 1.54); };
addEventListener('mousemove', e => { if (G.state === 'play' && (G.free || document.pointerLockElement === canvas)) look(S.clamp(e.movementX, -400, 400), S.clamp(e.movementY, -400, 400)); });
canvas.addEventListener('mousedown', e => {
  if (G.state !== 'play') return; if (document.pointerLockElement !== canvas) lock(); const h = S.g.human;
  if (!h.alive) { specIdx++; return; } if (e.button === 0) fire = click = true;
  if (e.button === 2) { const w = S.weapon(h); if (w.scope && !h.reloadEnd && S.g.time > h.nextFire) { h.zoom = (h.zoom + 1) % (w.scope.length + 1); h.zoomBack = 0; } }
});
addEventListener('mouseup', e => { if (e.button === 0) fire = false; });
addEventListener('wheel', e => { if (G.state !== 'play') return; const h = S.g.human; if (!h.alive || S.g.time < wheel) return; wheel = S.g.time + .12; const av = [1, 2, 3, 4].filter(s => s === 4 ? h.nades.he + h.nades.flash + h.nades.smoke : h.inv[s]); S.select(h, av[(av.indexOf(h.slot) + (e.deltaY > 0 ? 1 : -1) + av.length) % av.length]); }, { passive: true });
addEventListener('keydown', e => {
  const st = G.state; if (st === 'menu' || st === 'over') return;
  if (st === 'pause') { if (e.code === 'Escape' && !e.repeat) G.resume(); return; }
  if (['Tab', 'Space', 'Quote', 'Slash', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.ctrlKey && ['KeyS', 'KeyD', 'KeyR', 'KeyG'].includes(e.code))) e.preventDefault();
  if (e.code === 'Tab') { H.sc = 0; H.show('score', true); return; }
  if (st === 'buy') { if (e.repeat) return; if (e.code === 'KeyB' || e.code === 'Escape') G.closeBuy(); else H.buyCode(e.code); return; }
  if (e.repeat) return; if (e.code === 'Escape') { setState('pause'); return; } keys.add(e.code); taps.add(e.code);
  const h = S.g.human; if (!h.alive) return;
  if (/^Digit[1-4]$/.test(e.code)) S.select(h, +e.code[5]); else if (e.code === 'KeyQ') S.select(h, h.last === 4 || h.inv[h.last] ? h.last : 3); else if (e.code === 'KeyR') S.reload(h); else if (e.code === 'KeyB') G.openBuy(); else if (e.code === 'KeyG' && !h.busy) { if (h.slot < 3) S.dropWeapon(h, h.slot); else S.dropBomb(h); }
});
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Tab') H.show('score', false); });
function input(dt) {
  const h = S.g.human; if (!h) return; const c = h.cmd, k = x => keys.has(x) || taps.has(x) ? 1 : 0, on = G.state === 'play';
  c.f = on ? k('KeyW') - k('KeyS') : 0; c.s = on ? k('KeyD') - k('KeyA') : 0; c.jump = on && !!k('Space'); c.duck = on && !!k('KeyC'); c.walk = on && !!(k('ShiftLeft') || k('ShiftRight')); c.use = on && !!k('KeyE'); c.fire = on && (fire || click);
  const t = k('ArrowLeft') - k('ArrowRight'), u = k('ArrowUp') - k('ArrowDown'); if (t || u) { h.yaw += t * dt * 2.4; h.pitch = S.clamp(h.pitch + u * dt * 1.6, -1.54, 1.54); }
  // Toques mais curtos que um quadro valem por um quadro
  taps.clear(); click = false;
}

// ---------- Câmera ----------
const hToV = deg => 2 * Math.atan(Math.tan(deg * S.DEG / 2) / (16 / 9));
function camera(time) {
  const g = S.g, V = S.view, h = g.human, F = S.fx;
  if (G.state === 'menu') { V.p = null; const a = time * .05 + 2.2; V.pos = [40 + Math.cos(a) * 25, 12.5, 31 + Math.sin(a) * 19]; V.yaw = S.yawTo(V.pos, [40, 0, 28]); V.pitch = -.42; return { pos: V.pos, yaw: V.yaw, pitch: V.pitch, fov: hToV(84) }; }
  let p = h, roll = 0;
  if (!h.alive) {
    const dead = g.time - h.diedAt, l = S.alive(h.side), al = l.length ? l : g.players.filter(q => q.alive);
    if (dead > 2 && al.length) p = al[specIdx % al.length];
    else { const k = Math.min(1, dead / .5); V.p = h; V.pos = [h.pos[0], h.pos[1] + 1.6 - k * 1.2, h.pos[2]]; V.yaw = h.yaw; V.pitch = h.pitch * (1 - k * .5); return { pos: V.pos, yaw: V.yaw, pitch: V.pitch, roll: k * .5, fov: hToV(cfg.fov) }; }
  }
  const e = S.eye(p), w = S.weapon(p); e[1] -= F.dip || 0; V.p = p; V.pos = e; V.yaw = p.yaw + p.punch[0]; V.pitch = S.clamp(p.pitch + p.punch[1], -1.55, 1.55);
  if (F.shake > 0) { const s = F.shake * F.shake * .025; V.yaw += S.rand(-s, s); V.pitch += S.rand(-s, s); roll = S.rand(-s, s); }
  return { pos: V.pos, yaw: V.yaw, pitch: V.pitch, roll, fov: hToV(p.zoom ? w.scope[p.zoom - 1] : cfg.fov) };
}

// ---------- Laço ----------
let prev = 0, clock = 0, broken = false;
G.frame = function (dt) {
  const paused = G.state === 'pause' || G.state === 'over'; if (!paused) clock += dt;
  if (!paused) { input(dt); const n = Math.max(1, Math.ceil(dt * 60 - .01)); for (let i = 0; i < n; i++) S.step(dt / n); S.fx.update(dt); }
  const cam = camera(clock), V = S.view; S.R.begin();
  for (const p of S.g.players) if (V.p !== p && (p.alive || S.g.time - p.diedAt < 40)) S.drawChar(p, clock);
  if (V.p && V.p.alive) S.drawView(V.p, cam, paused ? 0 : dt, clock);
  const parts = S.fx.submit(clock), dyn = S.fx.lights.slice(-3).map(l => ({ pos: l.pos, range: l.range, color: l.color.map(v => v * (1 - l.age / l.life)) }));
  S.R.draw(cam, clock, dyn.concat(S.map.lights), parts); A.listen(V.pos, V.yaw, V.pitch);
  if (G.state !== 'menu') H.update(V, cam.fov);
};
function loop(t) {
  if (broken) return; requestAnimationFrame(loop); const raw = (t - prev) / 1000; prev = t; if (raw <= 0) return;
  // Qualidade automática: a cada 2 s, baixa a resolução se estiver lento; se não adiantar, volta atrás e desiste
  if (cfg.qual === 'auto' && !aq.off && raw < .5 && !document.hidden) {
    aq.t += raw; aq.n++;
    if (aq.t > 2) {
      const ms = aq.t / aq.n; aq.t = aq.n = 0;
      if (aq.before && ms > aq.before * .9) { auto = aq.from; aq.off = true; }
      else if (ms > 1 / 45 && auto > .55) { aq.from = auto; aq.before = ms; auto -= .15; } else aq.before = 0;
      S.R.scale = auto;
    }
  }
  try { G.frame(Math.min(raw, .05)); } catch (e) { broken = true; unlock(); console.error(e); fatal('O jogo encontrou um erro e parou. Recarregue a página para continuar. Detalhe: ' + e.message); }
}
try {
  S.buildMap(); S.buildNav();
  if (!S.R.init(canvas)) fatal('Este navegador não oferece WebGL 2, necessário para o jogo. Atualize o navegador ou ative a aceleração de hardware.');
  else { canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); broken = true; fatal('A placa de vídeo reiniciou. Recarregue a página para continuar.'); }); applyCfg(); G.menu(); requestAnimationFrame(t => { prev = t; loop(t + 1); }); }
} catch (e) { console.error(e); fatal('Não foi possível iniciar o jogo: ' + e.message); }
}
