'use strict';
// Renderizador WebGL2: mundo estático, objetos instanciados, sombras, céu e partículas.
{
const COMMON = `#version 300 es
precision highp float; precision highp sampler2DShadow;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2;}
uniform vec3 uSun; uniform float uTime;
vec3 sky(vec3 d){
  float y=max(d.y,0.); vec3 c=mix(vec3(1.0,.66,.50),vec3(.80,.62,.64),smoothstep(0.,.16,y)); c=mix(c,vec3(.22,.45,.58),smoothstep(.08,.62,y));
  float s=max(dot(d,uSun),0.); c+=vec3(1.,.62,.32)*(pow(s,8.)*.28+pow(s,90.)*.5); return c; }
vec3 tone(vec3 c){c*=.92;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}`;
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aM;
layout(location=4) in vec4 i0; layout(location=5) in vec4 i1; layout(location=6) in vec4 i2; layout(location=7) in vec4 i3; layout(location=8) in vec4 iC;
uniform mat4 uVP; out vec3 wp,nr,co; flat out float mt;
void main(){ mat4 m=mat4(i0,i1,i2,i3); vec4 w=m*vec4(aP,1); wp=w.xyz; vec3 s=vec3(dot(i0.xyz,i0.xyz),dot(i1.xyz,i1.xyz),dot(i2.xyz,i2.xyz));
  nr=normalize(mat3(m)*(aN/s)); co=aC*iC.rgb; mt=iC.a<0.?aM:iC.a; gl_Position=uVP*w; }`;
const FS = COMMON + `
in vec3 wp,nr,co; flat in float mt; out vec4 o;
uniform vec3 uEye; uniform mat4 uLVP; uniform sampler2DShadow uSh; uniform sampler2D uAO; uniform vec2 uMap; uniform vec4 uLP[8]; uniform vec3 uLC[8];
float shadow(vec3 p,vec3 n){ vec4 q=uLVP*vec4(p+n*.06,1); vec3 c=q.xyz*.5+.5; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.)return 1.; float s=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture(uSh,vec3(c.xy+vec2(x,y)*.00055,c.z-.0009)); return s/9.; }
void main(){
  vec3 n=normalize(nr),c=co,v=normalize(uEye-wp); int m=int(mt+.5); float spec=0.,gl=0.; vec3 T=abs(n.x)>.5?vec3(0,0,1):vec3(1,0,0);
  vec2 uv=abs(n.y)>.5?wp.xz:vec2(abs(n.x)>.5?wp.z:wp.x,wp.y);
  if(m==6){ o=vec4(tone(c*2.6),1); return; }
  if(m==0){ float f=fbm(uv*.9),g=fbm(uv*3.7+20.); c*=.86+.26*f; c*=1.-.28*smoothstep(1.3,0.,wp.y)*(.5+g);
    float b=smoothstep(.66,.70,fbm(uv*.55+40.)+.06*g); vec2 q=uv*vec2(3.2,8.); q.x+=.5*mod(floor(q.y),2.); vec2 e=fract(q); float mo=step(.05,e.x)*step(.12,e.y);
    c=mix(c,mix(vec3(.66,.58,.52),vec3(.58,.27,.20)*(.8+.4*h21(floor(q))),mo),b); }
  else if(m==1){ float f=fbm(wp.xz*.22),g=fbm(wp.xz*2.4); vec3 e=mix(vec3(.58,.44,.36),vec3(.70,.56,.47),g); c=mix(e,vec3(.95,.89,.87),smoothstep(.44,.66,f+.12*g)); vec2 q=fract(wp.xz*.5+.02*g); float j=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); c*=mix(.82,1.,smoothstep(.0,.018,j)); c*=.93+.12*h21(floor(wp.xz*22.)); }
  else if(m==2){ vec2 q=uv*vec2(1.,4.5); float id=floor(q.y); c*=.78+.34*h21(vec2(id,3.))*.8+.22*vn(vec2(uv.x*3.+id*9.,uv.y*46.)); c*=smoothstep(0.,.07,fract(q.y))*.5+.5; }
  else if(m==3){ float w=uv.x*21.; n=normalize(n+T*cos(w)*.42*step(abs(n.y),.5)); float r=fbm(uv*1.3+9.); c=mix(c,vec3(.45,.22,.14),smoothstep(.60,.74,r)*.75); c*=.86+.2*vn(uv*7.); spec=.35; }
  else if(m==4){ c*=.80+.30*fbm(uv*2.2)+.08*h21(floor(uv*30.)); }
  else if(m==5){ float a=vn(wp.xz*2.+uTime*.35),b=vn(wp.xz*2.7-uTime*.28+9.); n=normalize(vec3((a-.5)*.16,1.,(b-.5)*.16)); vec3 r=reflect(-v,n); float f=.16+.7*pow(1.-max(dot(n,v),0.),4.); c=mix(c*.75,sky(r),f); gl=.45; spec=1.4; }
  else if(m==8){ c*=.90+.14*fbm(uv*3.); spec=.15*step(.985,h21(floor(uv*60.))); }
  if(m!=5)c=pow(c,vec3(1.75));
  vec2 hm=texture(uAO,(wp.xz+n.xz*.7)/uMap).rg; float inside=step(0.,wp.x)*step(0.,wp.z)*step(wp.x,uMap.x)*step(wp.z,uMap.y);
  float occ=clamp(hm.r*4.6-wp.y*.95,0.,3.)/3.*inside,ro=hm.g*step(wp.y,3.05)*inside,ao=(1.-.62*occ)*(1.-.62*ro);
  float nl=max(dot(n,uSun),0.),sh=nl>0.?shadow(wp,nr):0.;
  vec3 amb=mix(vec3(.46,.33,.29),vec3(.46,.55,.66),n.y*.5+.5)*ao; if(m==7)amb*=1.12;
  vec3 L=amb*1.15+vec3(2.35,1.68,1.14)*nl*sh;
  for(int i=0;i<8;i++){ if(uLP[i].w<=0.)continue; vec3 d=uLP[i].xyz-wp; float q=length(d); if(q>uLP[i].w)continue; float at=1.-q/uLP[i].w; L+=uLC[i]*at*at*(max(dot(n,d/q),0.)*.8+.2); }
  vec3 h=normalize(uSun+v); vec3 r=c*mix(L,vec3(1.),gl)+vec3(1.,.75,.5)*spec*pow(max(dot(n,h),0.),48.)*sh;
  if(m==7)r+=c*pow(1.-max(dot(n,v),0.),3.)*.35*ao;
  float dist=length(uEye-wp); r=mix(r,sky(normalize(wp-uEye+vec3(0,dist*.03,0))),1.-exp(-pow(dist*.0075,1.5)));
  o=vec4(tone(r),1); }`;
const SKYV = `#version 300 es
out vec2 q; void main(){ q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.; gl_Position=vec4(q,.99999,1); }`;
const SKYF = COMMON + `
in vec2 q; out vec4 o; uniform mat4 uCam; uniform vec2 uTan;
void main(){ vec3 d=normalize(mat3(uCam)*vec3(q*uTan,-1.)); vec3 c=sky(d); if(d.y>.01){ vec2 p=d.xz/(d.y+.12)*1.1+uTime*.006; float k=smoothstep(.50,.78,fbm(p*vec2(.8,2.1)+3.)); c=mix(c,mix(vec3(1.,.80,.70),vec3(1.05,.93,.88),smoothstep(0.,.5,d.y)),k*smoothstep(.01,.2,d.y)*.75); }
  c+=vec3(1.,.85,.6)*smoothstep(.9992,.9996,dot(d,uSun))*3.; o=vec4(tone(c),1); }`;
const PV = `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 c; layout(location=2) in float r; uniform mat4 uVP; uniform vec3 uR,uU; out vec2 q; out vec4 k; flat out float s;
void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; q=p; k=c; s=r; float x=cos(r),y=sin(r); p=mat2(x,y,-y,x)*p*a.w; gl_Position=uVP*vec4(a.xyz+uR*p.x+uU*p.y,1); }`;
const PF = COMMON + `
in vec2 q; in vec4 k; flat in float s; out vec4 o; void main(){ float d=length(q); if(d>1.)discard; float f=smoothstep(1.,.25,d)*(k.a>0.?.55+.75*vn(q*2.6+s*17.):1.); f=min(f,1.); o=vec4(pow(k.rgb,vec3(1./2.2))*f*(k.a>0.?k.a:1.),k.a*f); }`;
const DV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=4) in vec4 i0; layout(location=5) in vec4 i1; layout(location=6) in vec4 i2; layout(location=7) in vec4 i3; uniform mat4 uVP; void main(){ gl_Position=uVP*mat4(i0,i1,i2,i3)*vec4(aP,1); }`;
const DF = `#version 300 es
precision mediump float; void main(){}`;

const SH = 2048, STRIDE = 20;
const R = S.R = { scale: 1 };
let gl, prog, skyP, partP, depP, stat, sets, shTex, shFbo, aoTex, partVao, partBuf, partData, lvp;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Programa: ' + gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, n); }
  return { p, u };
}
// ---------- Geometria ----------
const FACES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function boxVerts(out, a, b, c, m) {
  for (const n of FACES) {
    const k = n.findIndex(v => v), u = (k + 1) % 3, w = (k + 2) % 3, q = (i, j) => { const p = [0, 0, 0]; p[k] = n[k] > 0 ? b[k] : a[k]; p[u] = i ? b[u] : a[u]; p[w] = j ? b[w] : a[w]; return p; };
    const v = n[k] > 0 ? [q(0, 0), q(1, 0), q(1, 1), q(0, 0), q(1, 1), q(0, 1)] : [q(0, 0), q(1, 1), q(1, 0), q(0, 0), q(0, 1), q(1, 1)];
    for (const p of v) out.push(...p, ...n, ...c, m);
  }
}
function cylVerts(out, x, z, y0, y1, r0, r1, seg, c, m) {
  const sl = (r0 - r1) / (y1 - y0), P = (i, r, y) => { const a = i / seg * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }, Nn = i => { const a = i / seg * Math.PI * 2, l = Math.hypot(1, sl); return [Math.cos(a) / l, sl / l, Math.sin(a) / l]; };
  for (let i = 0; i < seg; i++) {
    const q = [[P(i, r0, y0), Nn(i)], [P(i, r1, y1), Nn(i)], [P(i + 1, r1, y1), Nn(i + 1)], [P(i, r0, y0), Nn(i)], [P(i + 1, r1, y1), Nn(i + 1)], [P(i + 1, r0, y0), Nn(i + 1)]];
    for (const [p, n] of q) out.push(...p, ...n, ...c, m);
    if (r1 > 0) for (const p of [[x, y1, z], P(i + 1, r1, y1), P(i, r1, y1)]) out.push(...p, 0, 1, 0, ...c, m);
    if (r0 > 0) for (const p of [[x, y0, z], P(i, r0, y0), P(i + 1, r0, y0)]) out.push(...p, 0, -1, 0, ...c, m);
  }
}
function sphVerts(out, seg, rings) {
  const P = (i, j) => { const a = i / seg * Math.PI * 2, b = j / rings * Math.PI; return [Math.cos(a) * Math.sin(b) * .5, Math.cos(b) * .5, Math.sin(a) * Math.sin(b) * .5]; };
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) for (const p of [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j), P(i + 1, j + 1), P(i, j + 1)]) { const l = 2; out.push(...p, p[0] * l, p[1] * l, p[2] * l, 1, 1, 1, 7); }
}
function bindGeo(verts) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
  return { vao, n: verts.length / 10 };
}
function instanced(verts, max) {
  const g = bindGeo(verts); g.buf = gl.createBuffer(); g.max = max; g.data = new Float32Array(max * STRIDE); g.count = 0;
  gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); gl.bufferData(gl.ARRAY_BUFFER, g.data.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(4 + i, 1); }
  return g;
}

R.init = function (canvas) {
  R.canvas = canvas; gl = R.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  prog = program(VS, FS); skyP = program(SKYV, SKYF); partP = program(PV, PF); depP = program(DV, DF);
  const sv = [], map = S.map; for (const b of map.visual) boxVerts(sv, b.min, b.max, b.color, b.mat);
  for (const c of map.cyls) cylVerts(sv, c.x, c.z, c.y0, c.y1, c.r0, c.r1, c.seg, c.color, c.mat);
  boxVerts(sv, [-160, -.5, -160], [240, 0, 220], [1, 1, 1], S.MAT.GROUND);
  stat = bindGeo(sv);
  const bx = [], cy = [], cz = [], sp = []; boxVerts(bx, [-.5, -.5, -.5], [.5, .5, .5], [1, 1, 1], 7); cylVerts(cy, 0, 0, -.5, .5, .5, .5, 12, [1, 1, 1], 7); sphVerts(sp, 14, 9);
  for (let i = 0; i < cy.length; i += 10) { const v = cy.slice(i, i + 10);[v[1], v[2]] = [-v[2], v[1]];[v[4], v[5]] = [-v[5], v[4]]; cz.push(...v); }
  sets = {}; for (const [n, m] of [['world', 1600], ['fx', 700], ['view', 220]]) sets[n] = { box: instanced(bx, m), cyl: instanced(cy, 300), cylz: instanced(cz, 400), sph: instanced(sp, 200) };
  // Mapa de sombra
  shTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  shFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  aoTexture();
  partVao = gl.createVertexArray(); gl.bindVertexArray(partVao); partBuf = gl.createBuffer(); partData = new Float32Array(1400 * 9); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf); gl.bufferData(gl.ARRAY_BUFFER, partData.byteLength, gl.DYNAMIC_DRAW);
  [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); gl.vertexAttribDivisor(l, 1); });
  gl.bindVertexArray(null);
  const s = [-.52, .60, .46], l = Math.hypot(...s); R.sun = s.map(v => v / l);
  // Câmera da luz: base ortonormal olhando do sol para o centro do mapa
  const z = R.sun, xl = Math.hypot(z[2], z[0]), x = [z[2] / xl, 0, -z[0] / xl], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], c = [map.w / 2 + z[0] * 70, z[1] * 70, map.h / 2 + z[2] * 70];
  lvp = S.M.mul(S.M.ortho(-51, 51, -38, 38, 1, 150), S.M.invRigid([...x, 0, ...y, 0, ...z, 0, ...c, 1]));
  return true;
};
// Oclusão ambiente a partir do mapa de alturas (R) e das coberturas (G)
function aoTexture() {
  const m = S.map, w = m.w * 2, h = m.h * 2; let a = new Float32Array(w * h), b = new Float32Array(w * h);
  for (const s of m.solids) { const roof = s.min[1] > 2 && s.min[1] < 3.2; if (s.min[1] > 0 && !roof) continue; for (let j = Math.floor(s.min[2] * 2); j < s.max[2] * 2; j++) for (let i = Math.floor(s.min[0] * 2); i < s.max[0] * 2; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; if (roof) b[j * w + i] = 1; else a[j * w + i] = Math.max(a[j * w + i], Math.min(1, s.max[1] / 4.6)); } }
  const blur = (s, r) => { for (const [dx, dy] of [[1, 0], [0, 1]]) { const o = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let t = 0; for (let k = -r; k <= r; k++) t += s[S.clamp(j + dy * k, 0, h - 1) * w + S.clamp(i + dx * k, 0, w - 1)]; o[j * w + i] = t / (2 * r + 1); } s = o; } return s; };
  a = blur(blur(a, 2), 1); b = blur(b, 2);
  const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = a[i] * 255; d[i * 4 + 1] = b[i] * 255; d[i * 4 + 3] = 255; }
  aoTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, aoTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}

R.begin = () => { for (const k in sets) for (const s in sets[k]) sets[k][s].count = 0; };
// Enfileira uma forma: conjunto, forma, matriz, cor, material
R.add = function (set, shape, m, c, mat = 7) {
  const g = sets[set][shape]; if (g.count >= g.max) return; const o = g.count++ * STRIDE, d = g.data;
  for (let i = 0; i < 16; i++) d[o + i] = m[i]; d[o + 16] = c[0]; d[o + 17] = c[1]; d[o + 18] = c[2]; d[o + 19] = mat;
};
function upload(set) { for (const s in sets[set]) { const g = sets[set][s]; if (g.count) { gl.bindBuffer(gl.ARRAY_BUFFER, g.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.data, 0, g.count * STRIDE); } } }
function drawSet(set) { for (const s in sets[set]) { const g = sets[set][s]; if (g.count) { gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, g.n, g.count); } } }
function drawStatic() { gl.bindVertexArray(stat.vao); gl.vertexAttrib4f(4, 1, 0, 0, 0); gl.vertexAttrib4f(5, 0, 1, 0, 0); gl.vertexAttrib4f(6, 0, 0, 1, 0); gl.vertexAttrib4f(7, 0, 0, 0, 1); gl.vertexAttrib4f(8, 1, 1, 1, -1); gl.drawArrays(gl.TRIANGLES, 0, stat.n); }

R.resize = function () {
  const c = R.canvas, k = Math.min(window.devicePixelRatio || 1, 2) * R.scale, w = Math.max(2, Math.round(c.clientWidth * k)), h = Math.max(2, Math.round(c.clientHeight * k));
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
};
// cam: { pos, yaw, pitch, roll, fov }; lights: [{pos,color,range}]; parts: lista de partículas
R.draw = function (cam, time, lights, parts) {
  const M = S.M; R.resize(); const W = R.canvas.width, H = R.canvas.height, asp = W / H;
  const cm = R.camMatrix = M.mul(M.mul(M.mul(M.trans(...cam.pos), M.rotY(cam.yaw)), M.rotX(cam.pitch)), M.rotZ(cam.roll || 0)), view = M.invRigid(cm), vp = R.vp = M.mul(M.persp(cam.fov, asp, .05, 400), view);
  upload('world'); upload('fx'); upload('view');
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shFbo); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(depP.p); gl.uniformMatrix4fv(depP.u.uVP, false, lvp); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); drawStatic(); drawSet('world'); gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
  gl.useProgram(prog.p); const u = prog.u; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uLVP, false, lvp); gl.uniform3fv(u.uEye, cam.pos); gl.uniform3fv(u.uSun, R.sun); gl.uniform1f(u.uTime, time % 1000); gl.uniform2f(u.uMap, S.map.w, S.map.h);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shTex); gl.uniform1i(u.uSh, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, aoTex); gl.uniform1i(u.uAO, 1);
  const lp = new Float32Array(32), lc = new Float32Array(24); lights.slice(0, 8).forEach((l, i) => { lp.set([...l.pos, l.range], i * 4); lc.set(l.color, i * 3); }); gl.uniform4fv(u.uLP, lp); gl.uniform3fv(u.uLC, lc);
  drawStatic(); drawSet('world'); drawSet('fx');
  gl.depthFunc(gl.LEQUAL); gl.useProgram(skyP.p); gl.uniform3fv(skyP.u.uSun, R.sun); gl.uniform1f(skyP.u.uTime, time % 1000); gl.uniformMatrix4fv(skyP.u.uCam, false, cm); gl.uniform2f(skyP.u.uTan, Math.tan(cam.fov / 2) * asp, Math.tan(cam.fov / 2)); gl.bindVertexArray(partVao0()); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LESS);
  if (parts.length) {
    const f = [-cm[8], -cm[9], -cm[10]], key = p => (p.pos[0] - cam.pos[0]) * f[0] + (p.pos[1] - cam.pos[1]) * f[1] + (p.pos[2] - cam.pos[2]) * f[2];
    const l = parts.map(p => [key(p), p]).filter(k => k[0] > .15).sort((a, b) => b[0] - a[0]).slice(-1400); let i = 0;
    for (const [z, p] of l) { const near = Math.min(1, z / 1.2), a = p.alpha * (p.size > .6 ? near : 1); partData.set([p.pos[0], p.pos[1], p.pos[2], p.size, p.color[0] * (p.glow ? a : 1), p.color[1] * (p.glow ? a : 1), p.color[2] * (p.glow ? a : 1), p.glow ? 0 : a, p.rot || 0], i); i += 9; }
    gl.bindBuffer(gl.ARRAY_BUFFER, partBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, partData, 0, i); gl.useProgram(partP.p); gl.uniformMatrix4fv(partP.u.uVP, false, vp); gl.uniform3f(partP.u.uR, cm[0], cm[1], cm[2]); gl.uniform3f(partP.u.uU, cm[4], cm[5], cm[6]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(partVao); if (l.length) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.length); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  // Arma em primeira pessoa: projeção própria, por cima do mundo
  gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(prog.p); gl.uniformMatrix4fv(u.uVP, false, M.mul(M.persp(58 * S.DEG, asp, .01, 20), view)); drawSet('view'); gl.bindVertexArray(null);
};
let vao0; const partVao0 = () => vao0 || (vao0 = gl.createVertexArray());
}
