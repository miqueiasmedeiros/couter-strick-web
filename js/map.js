'use strict';
// Mapa "Salina": desenhado em células de 2 m. Norte = linha 0.
// # parede   . chão   c caixa baixa (dá para pular)   C contêiner alto
// R passagem coberta   2 plataforma   ^ escada que sobe para o norte
S.MAP_ROWS = [
  '########################################',
  '############................############',
  '############................############',
  '#######....................c....########',
  '#######..c......................########',
  '#####......####..........####......#####',
  '#..........#####...c....#####..........#',
  '#..c.......#####........#####.......C..#',
  '#......C...#####........#####..c.......#',
  '#.222......#####...CC...#####......cc..#',
  '#.222......RRRRR...CC...RRRRR..........#',
  '#.222..C...RRRRR........RRRRR...Cc.....#',
  '#.^^^......#####........#####...C......#',
  '#......cc..######......######.......C..#',
  '#..........######.c....######..c.......#',
  '###....##########......#########....####',
  '###....########..........#######RRRR####',
  '###.c..########....CC....#######RRRR####',
  '###................CC....RRRRRRRRRRR####',
  '###......................RRRRRRRRRRR####',
  '###....########..........#######RRRR####',
  '###..c.########..c....c..#######RRcR####',
  '###....##########......#########....####',
  '###....##########......#########....####',
  '###....########..........#######.c..####',
  '###......####..............####.....####',
  '###.................................####',
  '###..c..........................c...####',
  '#######..........................#######',
  '########################################'
];
S.CELL = 2;
S.MAT = { PLASTER: 0, GROUND: 1, WOOD: 2, METAL: 3, CONCRETE: 4, WATER: 5, GLOW: 6, PLAIN: 7, SALT: 8 };

S.buildMap = function () {
  const rows = S.MAP_ROWS, C = S.CELL, H = rows.length, W = rows[0].length, T = S.MAT;
  for (const r of rows) if (r.length !== W) throw new Error('Linha do mapa com largura errada: ' + r);
  const map = S.map = { w: W * C, h: H * C, cols: W, rows: H, solids: [], visual: [], cyls: [], lights: [] };
  const at = (c, r) => (r < 0 || c < 0 || r >= H || c >= W) ? '#' : rows[r][c];
  map.at = at;
  const add = (min, max, mat, color, solid = true) => {
    const b = { min, max, mat, color };
    map.visual.push(b); if (solid) map.solids.push(b); return b;
  };
  const deco = (min, max, mat, color) => add(min, max, mat, color, false);

  // Paredes: junta células vizinhas em retângulos
  const paints = [[.86, .52, .38], [.93, .88, .80], [.90, .66, .42], [.80, .44, .36], [.90, .83, .72], [.46, .66, .64]];
  const used = new Set(), wallH = {};
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (at(c, r) !== '#' || used.has(r * W + c)) continue;
    let w = 1; while (c + w < W && w < 9 && at(c + w, r) === '#' && !used.has(r * W + c + w)) w++;
    let h = 1;
    grow: while (r + h < H && h < 8) { for (let i = 0; i < w; i++) if (at(c + i, r + h) !== '#' || used.has((r + h) * W + c + i)) break grow; h++; }
    const k = S.hash(c * 7 + 3, r * 13 + 5), top = 4.8 + Math.floor(k * 5) * 0.6;
    const col = paints[Math.floor(S.hash(c + 11, r * 3 + 1) * paints.length)];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { used.add((r + j) * W + c + i); wallH[(r + j) * W + c + i] = top; }
    const x0 = c * C, z0 = r * C, x1 = (c + w) * C, z1 = (r + h) * C;
    add([x0, 0, z0], [x1, top, z1], T.PLASTER, col);
    deco([x0 - .12, top - .02, z0 - .12], [x1 + .12, top + .22, z1 + .12], T.CONCRETE, [.82, .76, .70]);
    deco([x0 - .05, 0, z0 - .05], [x1 + .05, .45, z1 + .05], T.CONCRETE, [.50, .43, .42]);
  }

  // Janelas, portas falsas e canos nas fachadas
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (at(c, r) !== '#') continue;
    const top = wallH[r * W + c];
    sides.forEach(([dx, dz], si) => {
      const n = at(c + dx, r + dz);
      if (n === '#' || n === 'R' || c + dx < 0 || c + dx >= W || r + dz < 0 || r + dz >= H) return;
      const k = S.hash(c * 31 + si * 7, r * 17 + si), cx = (c + .5 + dx * .5) * C, cz = (r + .5 + dz * .5) * C;
      // caixa colada na fachada: u = ao longo da parede, d = para fora
      const plate = (u0, u1, y0, y1, d, mat, col) => {
        const a = [cx + (dx ? (dx > 0 ? -.02 : -d) : u0), y0, cz + (dz ? (dz > 0 ? -.02 : -d) : u0)];
        const b = [cx + (dx ? (dx > 0 ? d : .02) : u1), y1, cz + (dz ? (dz > 0 ? d : .02) : u1)];
        deco(a, b, mat, col);
      };
      if (k < .34 && top > 4.6) {
        plate(-.56, .56, 2.35, 3.75, .05, T.CONCRETE, [.93, .90, .85]);
        plate(-.44, .44, 2.47, 3.63, .07, T.PLAIN, [.10, .16, .19]);
        plate(-.95, -.50, 2.40, 3.70, .10, T.WOOD, [.18, .48, .48]);
        plate(.50, .95, 2.40, 3.70, .10, T.WOOD, [.18, .48, .48]);
        plate(-.70, .70, 2.25, 2.36, .20, T.CONCRETE, [.86, .81, .75]);
      } else if (k < .42) {
        plate(-.68, .68, 0, 2.35, .06, T.CONCRETE, [.90, .86, .80]);
        plate(-.54, .54, 0, 2.20, .09, T.WOOD, [.55, .27, .20]);
      } else if (k < .50) {
        plate(-.08, .08, 0, top, .16, T.METAL, [.60, .36, .28]);
      }
    });
  }

  // Objetos dentro do mapa
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const ch = at(c, r), x = c * C, z = r * C, k = S.hash(c * 5 + 1, r * 9 + 2);
    if (ch === 'c' || rows[r][c] === 'c') {
      if (k < .5) {
        add([x, 0, z], [x + 2, 1, z + 2], T.WOOD, [.74, .54, .36]);
        for (const e of [0, 1.86]) { deco([x + e - .02, 0, z - .03], [x + e + .16, 1.03, z + 2.03], T.WOOD, [.55, .37, .24]); }
      } else {
        add([x, 0, z], [x + 2, 1, z + 2], T.SALT, [.96, .90, .90]);
        deco([x - .02, .44, z - .02], [x + 2.02, .56, z + 2.02], T.PLAIN, [.88, .36, .32]);
      }
    } else if (ch === 'C') {
      const col = k < .5 ? [.13, .47, .48] : [.86, .37, .31];
      add([x, 0, z], [x + 2, 2.3, z + 2], T.METAL, col);
      deco([x - .03, 2.2, z - .03], [x + 2.03, 2.34, z + 2.03], T.PLAIN, col.map(v => v * .7));
      deco([x - .03, 0, z - .03], [x + 2.03, .14, z + 2.03], T.PLAIN, col.map(v => v * .6));
    } else if (ch === '2') {
      add([x, 0, z], [x + 2, 1.5, z + 2], T.CONCRETE, [.78, .70, .66]);
    } else if (ch === '^') {
      for (let i = 0; i < 4; i++) add([x, 0, z + 1.5 - i * .5], [x + 2, .375 * (i + 1), z + 2 - i * .5], T.CONCRETE, [.84, .77, .72]);
    } else if (ch === 'R') {
      add([x, 3, z], [x + 2, 3.45, z + 2], T.CONCRETE, [.62, .50, .46]);
      if ((c + r) % 2 === 0) deco([x, 2.82, z + .85], [x + 2, 3.02, z + 1.15], T.WOOD, [.44, .29, .21]);
    }
  }
  // Mureta da plataforma do ponto A
  add([4, 1.5, 18], [4.2, 2.3, 24], T.CONCRETE, [.88, .82, .77]);
  add([4, 1.5, 18], [10, 2.3, 18.2], T.CONCRETE, [.88, .82, .77]);

  // Esteira suspensa cruzando o meio e pórtico do ponto B
  add([32, 4.1, 25], [48, 4.5, 26.6], T.METAL, [.20, .45, .46]);
  deco([32, 4.5, 25.2], [48, 4.62, 26.4], T.SALT, [.97, .91, .91]);
  for (const x of [36, 40, 44]) deco([x, 3.9, 24.9], [x + .3, 4.12, 26.7], T.METAL, [.70, .33, .28]);
  for (const z of [17, 23]) add([58, 5.0, z], [78, 5.4, z + .5], T.METAL, [.84, .38, .32]);
  add([66, 4.6, 16.6], [67, 5.6, 23.9], T.METAL, [.22, .45, .46]);
  deco([66.4, 3.2, 20.2], [66.5, 4.7, 20.3], T.PLAIN, [.15, .15, .17]);
  deco([66.1, 2.9, 19.9], [66.8, 3.25, 20.6], T.METAL, [.86, .66, .30]);

  // Tanques de evaporação rosados (só visuais, rentes ao chão)
  const pool = (x0, z0, x1, z1) => {
    deco([x0 - .2, 0, z0 - .2], [x1 + .2, .025, z1 + .2], T.SALT, [1, .97, .96]);
    deco([x0, 0, z0], [x1, .04, z1], T.WATER, [.93, .42, .47]);
  };
  pool(16.6, 12.6, 21.2, 16.6); pool(16.6, 19, 21.2, 24.4); pool(3, 27.6, 12, 29.2);
  pool(26, 3, 32, 5.2); pool(48, 3, 54, 5.2); pool(31, 40.8, 33.4, 43.4); pool(66, 25.8, 71, 28.8);

  // Bandeirinhas do cais
  const flags = [[.90, .36, .31], [.95, .90, .84], [.16, .50, .51], [.94, .68, .36]];
  for (const z of [33, 46.5]) for (let i = 0; i < 24; i++) {
    const x = 34.3 + i * .5, y = 4.3 - Math.sin((i + .5) / 24 * Math.PI) * .7;
    deco([x, y - .32, z], [x + .3, y, z + .02], T.PLAIN, flags[i % 4]);
    deco([x - .1, y, z], [x + .42, y + .02, z + .02], T.PLAIN, [.25, .2, .2]);
  }

  // Letras em pixels para as placas
  const font = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111']
  };
  const sign = (txt, x, y, z, s, axis, sgn, col) => {
    [...txt].forEach((ch, i) => font[ch].forEach((row, ry) => [...row].forEach((bit, rx) => {
      if (bit !== '1') return;
      const u = (i * 6 + rx) * s * sgn, yy = y - ry * s, u0 = Math.min(u, u + s * sgn), u1 = Math.max(u, u + s * sgn);
      if (axis === 'x') deco([x + u0, yy - s, z - .05], [x + u1, yy, z + .05], T.PLAIN, col);
      else deco([x - .05, yy - s, z + u0], [x + .05, yy, z + u1], T.PLAIN, col);
    })));
  };
  const coral = [.86, .25, .22], teal = [.08, .36, .38];
  sign('A', 2, 4.4, 14.6, .26, 'z', -1, coral);
  sign('B', 78, 4.4, 20, .26, 'z', 1, coral);
  sign('SAL', 36.6, 4.4, 2, .3, 'x', 1, teal);
  sign('A', 6.4, 4.2, 30, .16, 'x', -1, coral);
  sign('B', 67.2, 2.92, 44.02, .1, 'x', 1, coral);

  // Horizonte: montes de sal, chaminés, farol e catavento
  const cyl = (x, z, y0, y1, r0, r1, seg, mat, color) => map.cyls.push({ x, z, y0, y1, r0, r1, seg, mat, color });
  cyl(-12, 26, 0, 13, 15, 0, 20, T.SALT, [1, .95, .94]); cyl(94, 38, 0, 15, 17, 0, 20, T.SALT, [1, .95, .94]);
  cyl(60, -14, 0, 11, 14, 0, 18, T.SALT, [1, .95, .94]); cyl(20, 74, 0, 12, 15, 0, 18, T.SALT, [1, .95, .94]);
  cyl(89, 12, 0, 15, 2.6, 2.6, 18, T.METAL, [.18, .47, .48]); cyl(95, 16, 0, 12, 2.6, 2.6, 18, T.METAL, [.88, .42, .35]);
  cyl(-9, 50, 0, 19, 1.5, 1.0, 14, T.PLASTER, [.80, .42, .34]); cyl(-13, 54, 0, 16, 1.4, 1.0, 14, T.PLASTER, [.80, .42, .34]);
  for (let i = 0; i < 6; i++) cyl(28, -16, i * 4, (i + 1) * 4, 3.4 - i * .25, 3.15 - i * .25, 20, T.PLASTER, i % 2 ? [.86, .33, .29] : [.96, .93, .89]);
  cyl(28, -16, 24, 24.4, 2.9, 2.9, 20, T.CONCRETE, [.3, .3, .32]); cyl(28, -16, 24.4, 26.6, 1.4, 1.4, 14, T.GLOW, [1, .82, .5]); cyl(28, -16, 26.6, 28.4, 1.9, 0, 14, T.PLAIN, [.7, .22, .2]);
  cyl(88, 56, 0, 17, 1.6, .9, 10, T.WOOD, [.88, .82, .76]);
  map.windmill = [86.6, 17, 55];

  // Lâmpadas das passagens cobertas
  for (const [x, z] of [[27, 22], [53, 22], [57, 38], [68, 34], [68, 41]]) {
    map.lights.push({ pos: [x, 2.6, z], color: [1.0, .62, .32], range: 9 });
    deco([x - .3, 2.74, z - .1], [x + .3, 2.84, z + .1], T.GLOW, [1, .78, .48]);
  }

  // Locais do jogo
  const cc = (c, r) => [(c + .5) * C, 0, (r + .5) * C];
  map.sites = { A: { x0: 10, z0: 13, x1: 21, z1: 24, center: cc(6, 9) }, B: { x0: 62, z0: 16, x1: 74, z1: 25, center: cc(33, 9) } };
  map.spawns = { F: [], M: [] };
  for (let i = 0; i < 5; i++) { const x = 40 + [0, -3.4, 3.4, -6.4, 6.4][i]; map.spawns.F.push([x, 0, i % 2 ? 4.2 : 6]); map.spawns.M.push([x, 0, i % 2 ? 56 : 53.6]); }
  map.buyZones = { F: { x0: 24, z0: 2, x1: 56, z1: 10 }, M: { x0: 14, z0: 49, x1: 66, z1: 58 } };
  const h = (c, r, lc, lr) => ({ pos: cc(c, r), look: cc(lc, lr) });
  map.holds = {
    A: [h(3, 10, 6, 15), h(9, 6, 5, 15), h(2, 14, 5, 17), h(9, 9, 5, 15), h(5, 7, 13, 10)],
    B: [h(37, 8, 33, 15), h(30, 7, 34, 15), h(37, 11, 33, 15), h(30, 13, 34, 15), h(34, 6, 26, 10)],
    mid: [h(17, 9, 19, 15), h(22, 7, 20, 15), h(18, 8, 20, 16)]
  };
  // Rotas de ataque: pontos intermediários até cada local
  map.routes = {
    A: [[cc(5, 25), cc(5, 17)], [cc(20, 22), cc(17, 19), cc(8, 18), cc(5, 16)], [cc(19, 22), cc(20, 14), cc(13, 10)]],
    B: [[cc(34, 25), cc(33, 18)], [cc(21, 22), cc(23, 18), cc(32, 18), cc(34, 16)], [cc(20, 22), cc(21, 14), cc(26, 10)]]
  };
  map.plants = { A: [cc(6, 9), cc(5, 8), cc(8, 10), cc(6, 11)], B: [cc(33, 9), cc(32, 10), cc(34, 10), cc(34, 11)] };

  // Grade espacial para colisão
  const G = map.gridSize = 4, gw = Math.ceil(map.w / G), gh = Math.ceil(map.h / G);
  map.grid = Array.from({ length: gw * gh }, () => []); map.gw = gw; map.gh = gh;
  for (const b of map.solids) {
    for (let j = Math.max(0, Math.floor(b.min[2] / G)); j <= Math.min(gh - 1, Math.floor((b.max[2] - 1e-6) / G)); j++)
      for (let i = Math.max(0, Math.floor(b.min[0] / G)); i <= Math.min(gw - 1, Math.floor((b.max[0] - 1e-6) / G)); i++) map.grid[j * gw + i].push(b);
  }
  return map;
};

// ---------- Colisão ----------
// Primeira caixa sólida que toca o volume (ou null)
S.overlap = function (x0, y0, z0, x1, y1, z1) {
  const m = S.map, G = m.gridSize;
  const i0 = Math.max(0, Math.floor(x0 / G)), i1 = Math.min(m.gw - 1, Math.floor(x1 / G)), j0 = Math.max(0, Math.floor(z0 / G)), j1 = Math.min(m.gh - 1, Math.floor(z1 / G));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of m.grid[j * m.gw + i])
    if (x0 < b.max[0] && x1 > b.min[0] && y0 < b.max[1] && y1 > b.min[1] && z0 < b.max[2] && z1 > b.min[2]) return b;
  return null;
};
// Altura do piso mais alto sob a pegada, até o limite dado
S.floorAt = function (x, z, hw, limit) {
  const m = S.map, G = m.gridSize; let best = 0;
  const x0 = x - hw, x1 = x + hw, z0 = z - hw, z1 = z + hw;
  const i0 = Math.max(0, Math.floor(x0 / G)), i1 = Math.min(m.gw - 1, Math.floor(x1 / G)), j0 = Math.max(0, Math.floor(z0 / G)), j1 = Math.min(m.gh - 1, Math.floor(z1 / G));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const b of m.grid[j * m.gw + i])
    if (x0 < b.max[0] && x1 > b.min[0] && z0 < b.max[2] && z1 > b.min[2] && b.max[1] <= limit && b.max[1] > best) best = b.max[1];
  return best;
};
// Raio contra o mundo: { t, normal, box } ou null
S.raycast = function (o, d, maxT) {
  let best = maxT, axis = -1, hit = null;
  const inv = [1 / d[0], 1 / d[1], 1 / d[2]];
  for (const b of S.map.solids) {
    let t0 = 0, t1 = best, ax = -1, miss = false;
    for (let k = 0; k < 3; k++) {
      if (d[k] === 0) { if (o[k] < b.min[k] || o[k] > b.max[k]) { miss = true; break; } continue; }
      let a = (b.min[k] - o[k]) * inv[k], c = (b.max[k] - o[k]) * inv[k];
      if (a > c) { const s = a; a = c; c = s; }
      if (a > t0) { t0 = a; ax = k; }
      if (c < t1) t1 = c;
      if (t0 > t1) { miss = true; break; }
    }
    if (!miss && ax >= 0 && t0 < best) { best = t0; axis = ax; hit = b; }
  }
  if (d[1] < 0) { const t = -o[1] * inv[1]; if (t >= 0 && t < best) return { t, normal: [0, 1, 0], box: null }; }
  if (!hit) return null;
  const n = [0, 0, 0]; n[axis] = d[axis] > 0 ? -1 : 1;
  return { t: best, normal: n, box: hit };
};
// Há linha livre entre dois pontos?
S.clearLine = function (a, b) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
  if (l < 1e-3) return true;
  return !S.raycast(a, [d[0] / l, d[1] / l, d[2] / l], l - .02);
};
S.inRect = (p, r) => p[0] > r.x0 && p[0] < r.x1 && p[2] > r.z0 && p[2] < r.z1;

// ---------- Navegação dos bots ----------
S.buildNav = function () {
  const m = S.map, N = .5, w = Math.round(m.w / N), h = Math.round(m.h / N), HW = .37;
  const cells = Array.from({ length: w * h }, () => []), nodes = [];
  const free = (x, y, z) => !S.overlap(x - HW, y + .02, z - HW, x + HW, y + 1.78, z + HW);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) * N, z = (j + .5) * N, hs = new Set([0]);
    for (const b of m.solids) if (b.max[1] < 3 && x + HW > b.min[0] && x - HW < b.max[0] && z + HW > b.min[2] && z - HW < b.max[2]) hs.add(b.max[1]);
    for (const y of hs) if (free(x, y, z)) { const n = { id: 0, i, j, x, y, z, adj: [], cost: 1, ok: false }; cells[j * w + i].push(n); nodes.push(n); }
  }
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
  const link = (a, i, j) => {
    if (i < 0 || j < 0 || i >= w || j >= h) return null;
    for (const b of cells[j * w + i]) {
      const dy = b.y - a.y;
      if (dy <= .5 && dy >= -1.9 && free((a.x + b.x) / 2, Math.max(a.y, b.y), (a.z + b.z) / 2)) return b;
    }
    return null;
  };
  for (const a of nodes) {
    const straight = dirs.slice(0, 4).map(([dx, dz]) => link(a, a.i + dx, a.j + dz));
    dirs.forEach(([dx, dz], k) => {
      let b = straight[k];
      if (k >= 4) { b = straight[dx > 0 ? 0 : 2] && straight[dz > 0 ? 1 : 3] ? link(a, a.i + dx, a.j + dz) : null; if (b && Math.abs(b.y - a.y) > .5) b = null; }
      if (b) a.adj.push([b, (k < 4 ? N : N * 1.414) + (a.y - b.y > .5 ? 2 : 0)]);
    });
    a.cost = 1 + (8 - a.adj.length) * .12;
  }
  // Mantém só o que se alcança a partir das bases
  const near = (p, okOnly) => {
    const ci = Math.floor(p[0] / N), cj = Math.floor(p[2] / N); let best = null, bd = 1e9;
    for (let r = 0; r < 9; r++) {
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= w || j >= h) continue;
        for (const n of cells[j * w + i]) { if (okOnly && !n.ok) continue; const d = Math.hypot(n.x - p[0], (n.y - p[1]) * 2, n.z - p[2]); if (d < bd) { bd = d; best = n; } }
      }
      if (best && bd < (r + 1) * N) break;
    }
    return best;
  };
  const stack = [near(m.spawns.M[2], false)]; stack[0].ok = true;
  while (stack.length) for (const [b] of stack.pop().adj) if (!b.ok) { b.ok = true; stack.push(b); }
  const good = nodes.filter(n => n.ok); good.forEach((n, i) => { n.id = i; });

  const gs = new Float64Array(good.length), stamp = new Int32Array(good.length), closed = new Int32Array(good.length), from = new Array(good.length); let run = 0;
  function path(a, b) {
    const s = near(a, true), e = near(b, true); if (!s || !e) return null;
    run++; const heap = [];
    const push = (f, n) => { let i = heap.length; heap.push([f, n]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; const t = heap[p]; heap[p] = heap[i]; heap[i] = t; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let l = i * 2 + 1; if (l >= heap.length) break; if (l + 1 < heap.length && heap[l + 1][0] < heap[l][0]) l++; if (heap[i][0] <= heap[l][0]) break; const t = heap[l]; heap[l] = heap[i]; heap[i] = t; i = l; } } return top[1]; };
    gs[s.id] = 0; stamp[s.id] = run; from[s.id] = null; push(0, s);
    while (heap.length) {
      const n = pop();
      if (n === e) { const out = []; for (let c = e; c; c = from[c.id]) out.push([c.x, c.y, c.z]); return out.reverse(); }
      if (closed[n.id] === run) continue; closed[n.id] = run;
      for (const [q, d] of n.adj) {
        const g = gs[n.id] + d * q.cost;
        if (stamp[q.id] !== run || g < gs[q.id]) { stamp[q.id] = run; gs[q.id] = g; from[q.id] = n; push(g + Math.hypot(q.x - e.x, q.z - e.z), q); }
      }
    }
    return null;
  }
  // Dá para andar em linha reta entre os dois pontos?
  function walkable(a, b) {
    const d = Math.hypot(b[0] - a[0], b[2] - a[2]), steps = Math.ceil(d / .2); let y = a[1];
    for (let k = 1; k <= steps; k++) {
      const x = S.lerp(a[0], b[0], k / steps), z = S.lerp(a[2], b[2], k / steps), i = Math.floor(x / N), j = Math.floor(z / N);
      if (i < 0 || j < 0 || i >= w || j >= h) return false;
      let ok = false; for (const n of cells[j * w + i]) if (n.ok && Math.abs(n.y - y) <= .5) { y = n.y; ok = true; break; }
      if (!ok) return false;
    }
    return true;
  }
  S.nav = { nodes: good, near: p => near(p, true), path, walkable };
  return S.nav;
};
