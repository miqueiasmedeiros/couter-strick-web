'use strict';
// Base compartilhada: eventos e matemática. Tudo vive no objeto global S.
var S = { listeners: {} };
S.on = (type, fn) => { (S.listeners[type] || (S.listeners[type] = [])).push(fn); };
S.emit = (type, data) => { const l = S.listeners[type]; if (l) for (const f of l) f(data); };

S.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
S.lerp = (a, b, t) => a + (b - a) * t;
S.rand = (a, b) => a + Math.random() * (b - a);
S.pick = arr => arr[Math.floor(Math.random() * arr.length)];
S.angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
S.dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
S.dist2 = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
S.hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// yaw 0 olha para -Z; pitch positivo olha para cima
S.dir = (yaw, pitch) => { const c = Math.cos(pitch); return [-Math.sin(yaw) * c, Math.sin(pitch), -Math.cos(yaw) * c]; };
S.yawTo = (a, b) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
S.pitchTo = (a, b) => Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]));
S.DEG = Math.PI / 180;

// Matrizes 4x4 em ordem de colunas
S.M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  trans: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  // caixa unitária centrada em p com tamanho s
  box: (p, s) => [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, p[0], p[1], p[2], 1],
  // forma unitária (eixo Y) esticada do ponto a ao ponto b
  limb(a, b, tx, tz) {
    let y = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(y[0], y[1], y[2]) || 1e-4;
    y = [y[0] / len, y[1] / len, y[2] / len];
    const ref = Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let x = [y[1] * ref[2] - y[2] * ref[1], y[2] * ref[0] - y[0] * ref[2], y[0] * ref[1] - y[1] * ref[0]];
    const xl = Math.hypot(x[0], x[1], x[2]); x = [x[0] / xl, x[1] / xl, x[2] / xl];
    const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return [x[0] * tx, x[1] * tx, x[2] * tx, 0, y[0] * len, y[1] * len, y[2] * len, 0, z[0] * tz, z[1] * tz, z[2] * tz, 0,
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1];
  },
  persp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  ortho: (l, r, b, t, n, f) => [2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, 0, 0, -2 / (f - n), 0, -(r + l) / (r - l), -(t + b) / (t - b), -(f + n) / (f - n), 1],
  // inversa de matriz rígida (rotação + translação)
  invRigid(m) {
    return [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0,
      -(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]), -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]), -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14]), 1];
  },
  point: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]
};
