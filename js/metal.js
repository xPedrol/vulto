/* O metal. Cada fragmento é um triângulo real da superfície: em repouso faz parte da pele da peça;
   solto, ganha espessura, gira e viaja até virar um triângulo da peça seguinte. */
import * as THREE from 'three';
import { empacotar, octa } from './carga.js';
import { sorteio } from './util.js';
import { PEGADA } from './toque.js';
const LARG = 512, AMOSTRA = 1500;

export function forma(p, extra = {}) {   // peça -> textura de inteiros (3 cantos por fragmento)
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.nt * 9; i++) { const v = p.pos[i], k = i % 3; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const alt = Math.ceil(p.nt / LARG), u = new Uint32Array(LARG * 3 * alt * 4), f = new Float32Array(u.buffer);
  for (let i = 0; i < p.nt * 3; i++) { f[i * 4] = p.pos[i * 3]; f[i * 4 + 1] = p.pos[i * 3 + 1]; f[i * 4 + 2] = p.pos[i * 3 + 2]; u[i * 4 + 3] = p.ex[i]; }
  const t = new THREE.DataTexture(u, LARG * 3, alt, THREE.RGBAIntegerFormat, THREE.UnsignedIntType); t.internalFormat = 'RGBA32UI'; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  const am = new Float32Array(AMOSTRA * 3); for (let i = 0; i < AMOSTRA; i++) { const j = Math.floor((i + .5) * p.nt / AMOSTRA) * 9; for (let e = 0; e < 3; e++) am[i * 3 + e] = (p.pos[j + e] + p.pos[j + 3 + e] + p.pos[j + 6 + e]) / 3; }   // centros de algumas lascas, para as contas feitas fora da placa de vídeo
  return { nome: p.nome, tex: t, nt: p.nt, solto: 0, m: new THREE.Matrix4(), escala: 1, lo, hi, am, ...extra };
}
/* Depois de solta, a peça parece fechada antes de uRompe chegar a zero, e quanto antes depende da peça e do ponto tocado.
   Repete a conta do rompimento do shader (`re`, em metal()) na amostra e devolve o uRompe em que a última lasca encaixa: sobra só `resto` do que estava aberto (0: nada chegou a abrir). */
export function fechaEm(f, U, r0, resto = .0007) {
  const c = U.uRompeC.value, k = .60 / U.uEstouro.value, n = f.am.length / 3, r = sorteio(3), v = new THREE.Vector3(), L = [], { sin, cos } = Math, fim = U.uT.value > .5;
  const mancha = ({ x, y, z }) => fim ? (sin(z * 1.71 + 4) + cos(x * .99 + 3)) * .25 + (sin(x * 3.84 - .9) + cos(y * 3.36 + 1)) * .1 : (sin(y * 1.53 + 3) + cos(z * 1.17 - 2.1)) * .25 + (sin(z * 4.94 + 7.2) + cos(x * 2.86 + 5.4)) * .11;
  for (let i = 0; i < n; i++) { const w = r(), y = r(); v.fromArray(f.am, i * 3).applyMatrix4(f.m); L.push([1.35 + .35 * (w + mancha(v)), v.distanceTo(c) * k + y * .26, .15 + w]); }
  const aberto = R => { let s = 0; for (const [a, b, p] of L) { const q = Math.min(1, Math.max(0, (R * a - b) / .75)); s += q * q * (3 - 2 * q) * p; } return s / n; };
  const tudo = aberto(r0), alvo = tudo * resto; if (tudo < .0003) return 0; let a = 0, b = r0; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (aberto(m) > alvo) b = m; else a = m; } return b;
}
/* Formas sem superfície (nuvem, hélice): lascas espalhadas por uma função */
export function enxame(nome, nt, fn, lado = .05) {
  const r = sorteio(7), pos = new Float32Array(nt * 9), ex = new Uint32Array(nt * 3), nrm = [0, 0, 0];
  for (let i = 0; i < nt; i++) {
    const c = fn(i / nt, r); const a = r() * 6.283, z = r() * 2 - 1, q = Math.sqrt(1 - z * z); nrm[0] = q * Math.cos(a); nrm[1] = q * Math.sin(a); nrm[2] = z;
    const t = Math.abs(nrm[1]) < .9 ? [nrm[2], 0, -nrm[0]] : [0, -nrm[2], nrm[1]], l = Math.hypot(...t); t.forEach((v, j) => t[j] = v / l); const b = [nrm[1] * t[2] - nrm[2] * t[1], nrm[2] * t[0] - nrm[0] * t[2], nrm[0] * t[1] - nrm[1] * t[0]], o = octa(...nrm), g = r() * 6.283;
    for (let k = 0; k < 3; k++) { const w = g + k * 2.094 + (r() - .5) * .9, x = Math.cos(w) * lado, y = Math.sin(w) * lado, j = i * 9 + k * 3; for (let e = 0; e < 3; e++) pos[j + e] = c[e] + t[e] * x + b[e] * y; ex[i * 3 + k] = empacotar(o[0], o[1], 1, .5); }
  }
  return forma({ nome, nt, pos, ex }, { solto: 1 });
}

const VERT_DECL = /* glsl */`
uniform highp usampler2D uTA, uTB; uniform mat4 uMA, uMB; uniform vec4 uN; /* nA, nB, total, - */
uniform float uT, uTempo, uLasca, uFluxo, uFreq, uGiro, uAbre, uExplode, uQueda, uSolto, uEstouro, uTremor, uBuraco, uRompe;
uniform vec2 uSoltos, uOrdem; uniform vec3 uVento, uCentro, uEixoA, uEixoB, uCentroB, uBuracoC, uRompeC; uniform vec4 uFaixa; uniform vec3 uRaioC; uniform sampler2D uPegada; uniform mat4 uTela; uniform vec2 uTelaC; /* marca do cursor, câmera principal, centro da peça na tela */
uniform float uAltura, uOnda, uEscA, uEscB, uBate; uniform vec4 uLente;
attribute vec4 canto; /* indice do canto, 0 topo 1 fundo, face (0 topo, 1 fundo, 2..4 lados), - */
attribute vec3 bari;
varying vec3 vRest, vBari, vRestN; varying vec4 vInfo; /* solto, oclusão, curvatura, calor */ varying vec2 vLado; flat varying vec3 vPlano; varying float vH;
vec4 h41(float p){ vec4 q = fract(vec4(p) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }
vec3 fluxo(vec3 p, float t){ return vec3(sin(p.y*1.7+t)+cos(p.z*1.3-t*.7), sin(p.z*1.9+t*.8)+cos(p.x*1.1+t*.6), sin(p.x*1.6-t*.9)+cos(p.y*1.4+t))*.5; }
vec3 girar(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v*c + cross(k, v)*s + k*dot(k, v)*(1.-c); }
vec3 deoct(uint u){ vec2 f = vec2(float(u & 2047u), float((u >> 11) & 2047u))/2047.*2.-1.; vec3 n = vec3(f, 1.-abs(f.x)-abs(f.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }
void ler(highp usampler2D tx, float n, mat4 M, float bate, out vec3 a, out vec3 b, out vec3 c, out vec3 nl, out vec3 ng, out vec2 ak, out vec3 local){
  int id = int(uint(gl_InstanceID)*uint(n)/uint(uN.z)) /* inteiro: em float, 24 bits não bastam e sobra buraco */, x = (id % 512)*3, y = id/512, k = int(canto.x);
  uvec4 A = texelFetch(tx, ivec2(x, y), 0), B = texelFetch(tx, ivec2(x+1, y), 0), C = texelFetch(tx, ivec2(x+2, y), 0), Q = k == 0 ? A : k == 1 ? B : C;
  a = uintBitsToFloat(A.xyz); b = uintBitsToFloat(B.xyz); c = uintBitsToFloat(C.xyz); local = uintBitsToFloat(Q.xyz); nl = deoct(Q.w);
  if (bate != 0.) { a += deoct(A.w)*bate*(.6+.4*sin(a.y*.4)); b += deoct(B.w)*bate*(.6+.4*sin(b.y*.4)); c += deoct(C.w)*bate*(.6+.4*sin(c.y*.4)); }
  a = (M*vec4(a, 1.)).xyz; b = (M*vec4(b, 1.)).xyz; c = (M*vec4(c, 1.)).xyz; ng = normalize(mat3(M)*nl); ak = vec2(float((Q.w >> 22) & 31u), float((Q.w >> 27) & 31u))/31.; }
void metal(out vec3 P, out vec3 N){
  vec4 h = h41(float(gl_InstanceID)+.5); vec3 a0, b0, c0, a1, b1, c1, nlA, nlB, nA, nB, lA, lB; vec2 kA, kB;
  ler(uTA, uN.x, uMA, uBate, a0, b0, c0, nlA, nA, kA, lA); ler(uTB, uN.y, uMB, 0., a1, b1, c1, nlB, nB, kB, lB);
  vec3 gA = (a0+b0+c0)/3., gB = (a1+b1+c1)/3.;
  float mancha = fluxo(gA*.9, 3.).x*.5+fluxo(gA*2.6, 9.).y*.22, manchaB = fluxo(gB*.9, 5.).y*.5+fluxo(gB*2.4, 1.).z*.2;
  float dA = clamp(mix(h.x, (dot(gA, uEixoA)-uFaixa.x)/(uFaixa.y-uFaixa.x)+mancha*.22+(h.x-.5)*.10, uOrdem.x), 0., 1.);
  float dB = clamp(mix(h.y, (dot(gB, uEixoB)-uFaixa.z)/(uFaixa.w-uFaixa.z)+manchaB*.14+(h.y-.5)*.12, uOrdem.y), 0., 1.);
  float t = clamp((uT-.46*dA)/(.54+.46*dB-.46*dA), 0., 1.);
  float sobe = mix(smoothstep(0., .20, t), 1., uSoltos.x), desce = mix(smoothstep(1., .76, t), 1., uSoltos.y), e = sobe*desce;
  float m = t*t*(3.-2.*t); m = mix(m, m*m*(3.-2.*m), .35);
  vec3 c = mix(gA, gB, m); float te = uTempo*.22;
  /* deslocamentos de voo; somem nas pontas soltas (nuvem, hélice) para emendar uma passagem na outra */
  float mo = e*(1.-uSoltos.y*m)*(1.-uSoltos.x*(1.-m));
  vec3 rel = c-mix(uCentro, uCentroB, m); float ang = mo*uGiro*(.55+.45*h.y)*(1.-.35*smoothstep(0., 6., length(rel.xz)));
  rel.xz = mat2(cos(ang), sin(ang), -sin(ang), cos(ang))*rel.xz*(1.+mo*uAbre*(.3+h.z)); c = mix(uCentro, uCentroB, m)+rel;
  c += mo*normalize(gA-uCentro+1e-4)*uExplode*(.15+h.w*h.w*1.4);
  c += mo*uVento*(.25+.75*h.z);
  c += e*uFluxo*(fluxo(c*uFreq, te)+.45*fluxo(c*uFreq*2.7+4., te*1.7))*(.45+.8*h.y);
  if (uQueda > 0.) { float r = sqrt(h.x)*4.6, w = h.y*6.2832; vec3 mt = vec3(uCentro.x+cos(w)*r, .06+.85+h.z*h.z*1.5*max(0., 1.-r/4.8), uCentro.z+sin(w)*r); if (r > 3.05) mt.y -= .55; if (r > 4.0) mt.y -= .24; c = mix(c, mt, uQueda*mo); }
  c += e*uTremor*(vec3(h.x, h.y, h.z)-.5)*sin(uTempo*31.+h.w*40.);
  /* nada gruda na lente */
  { vec3 v = c-uLente.xyz; float d = length(v); float k = smoothstep(uLente.w, uLente.w*.25, d)*e; vec3 pl = v-uRaioC*dot(v, uRaioC); c += normalize(pl+(h.xyz-.5)*.1)*k*uLente.w*1.1; }
  /* toque do cursor: a pele se abre em escamas onde ele passou (js/toque.js) */
  vec3 g = mix(gA, gB, step(.5, m)), nn = mix(nA, nB, step(.5, m)); float l = 0.;
  { vec4 s = uTela*vec4(g, 1.); if (s.w > 0.) l = textureLod(uPegada, (s.xy/s.w-uTelaC)/${(2 * PEGADA).toFixed(1)}+.5, 0.).r; }
  float onda = fract(uOnda), fx = mix((dot(gA, uEixoA)-uFaixa.x)/(uFaixa.y-uFaixa.x)+mancha*.12, (dot(gB, uEixoB)-uFaixa.z)/(uFaixa.w-uFaixa.z)+manchaB*.12, step(.5, m)); l = max(l, exp(-pow((fx-onda*2.2+.5)*16., 2.))*.13*step(.5, uOnda)*(1.-e));
  /* rompimento: segurar abre tudo a partir do ponto tocado */
  float re = uRompe*(1.35+.35*h.w)-length(g-uRompeC)*.60/uEstouro-h.y*.26+mix(mancha, manchaB, step(.5, m))*.35*uRompe; re = smoothstep(0., .75, re); /* a direção sai da face inteira: com a normal de cada canto, a lasca estica */
  vec3 nt = m < .5 ? cross(b0-a0, c0-a0) : cross(b1-a1, c1-a1); nt /= max(length(nt), 1e-9); vec3 rc = g-mix(uCentro, uCentroB, step(.5, m)), fo = normalize(vec3(rc.x, rc.y*.22, rc.z)+nt*.55+1e-5);
  float miudo = 1.; if (re > 0.) { /* a figura se afrouxa no lugar; uma parte sobe em espiral pela luz */
    float sobem = step(.64, h.z), ph = fract(h.x+uTempo*.045), volta = re*(.25+.5*h.y+sobem*ph*3.4+uTempo*.05), longe = (.02+.13*h.w+.9*pow(h.w, 7.))*uEstouro; miudo = mix(1., .50*mix(1., smoothstep(0., .10, ph)*smoothstep(1., .55, ph), sobem), re);
    vec3 d = rc+fo*longe*re*1.3+vec3(0., (h.y-.4)*.30*uEstouro*re, 0.)+fluxo(g*.8, te*2.4)*.13*uEstouro*re; d.xz *= 1.+sobem*ph*(.5-ph)*re; d.y += sobem*ph*uEstouro*4.4*re*re;
    d.xz = mat2(cos(volta), sin(volta), -sin(volta), cos(volta))*d.xz; c += d-rc; c.y = max(c.y, .05);
    vec3 v = c-uLente.xyz; float k = smoothstep(uLente.w*1.3, uLente.w*.3, length(v))*re; vec3 pl = v-uRaioC*dot(v, uRaioC); c += normalize(pl+(h.xyz-.5)*.1)*k*uLente.w*1.2; } l = max(l*(1.-re), 0.);
  /* porta: o vão se abre de dentro para fora */
  if (uBuraco > 0.) { vec2 q = c.xy-uBuracoC.xy; q.y *= .62; float d = length(q), k = smoothstep(uBuraco+.5, uBuraco-.9, d+h.x*.8)*(1.-m); c.xy += normalize(q+.001)*k*(uBuraco-d+.9+h.y*1.6)*vec2(1., 1.2); c.z += k*(h.z-.35)*2.4; e = max(e, k); }
  float s = max(max(e, re), min(l*1.15, 1.)*.75);
  c += nn*l*(.10+.55*h.w)*uAltura*(1.-e);
  /* corpo da lasca */
  vec3 A = mix(a0, a1, m)-mix(gA, gB, m), B = mix(b0, b1, m)-mix(gA, gB, m), C = mix(c0, c1, m)-mix(gA, gB, m); float k3 = max(e, re);
  if (k3 > .001) { float tam = miudo*uLasca*(.34+.5*h.z+1.7*pow(h.w, 8.)); A = mix(A, normalize(A+1e-6)*tam, k3); B = mix(B, normalize(B+1e-6)*tam, k3); C = mix(C, normalize(C+1e-6)*tam, k3); }
  vec3 fn = cross(B-A, C-A); float ar = length(fn); fn = ar > 1e-12 ? fn/ar : nn; if (dot(fn, nn) < 0. && k3 < .5) fn = -fn;
  float lado = sqrt(max(ar, 1e-12)), esp = s*lado*(.22+.75*h.x*h.x+.1);
  vec3 L = canto.x < .5 ? A : canto.x < 1.5 ? B : C; float fundo = canto.y; vec3 p = L*(1.-.22*fundo*s)-fn*esp*fundo;
  vec3 nf = fn; if (canto.z > .5) { if (canto.z < 1.5) nf = -fn; else { vec3 u = canto.z < 2.5 ? B-A : canto.z < 3.5 ? C-B : A-C; nf = normalize(cross(u, fn)+1e-7); if (dot(nf, L) < 0.) nf = -nf; } }
  vec3 al = normalize(nf+normalize(L+1e-7)*(.55-.75*fundo*.4)); vec3 lis = mix(nA, nB, step(.5, m));
  vec3 no = canto.z < .5 ? normalize(mix(lis, al, smoothstep(0., .3, s))) : al;
  vec3 ex = normalize(h.xyz-.5); float gi = k3*((h.w-.5)*13.+uTempo*(h.x-.5)*1.5)+(1.-k3)*l*(h.w-.5)*2.6; p = girar(p, ex, gi); no = girar(no, ex, gi); vPlano = (viewMatrix*vec4(girar(nf, ex, gi), 0.)).xyz;
  P = c+p; N = no; float q = step(.5, m); vRest = mix(lA*uEscA, lB*uEscB, q); vRestN = mix(nlA, nlB, q); vBari = bari; vLado = vec2(canto.z, lado); vH = h.y;
  vInfo = vec4(s, mix(mix(kA.x, kB.x, q), 1., k3), mix(kA.y, kB.y, q), sobe*(1.-smoothstep(.06, .42, t))*(1.-uSoltos.x)*desce+re*(1.-re)*2.5+l*.35);
}`;
const FRAG_DECL = /* glsl */`
uniform sampler2D uMetal; uniform float uCalor, uEscT, uSujo, uBrasa; uniform vec3 uCalorCor;
varying vec3 vRest, vBari, vRestN; varying vec4 vInfo; varying vec2 vLado; flat varying vec3 vPlano; varying float vH;
vec3 tri(vec3 p, vec3 n, float e){ vec3 w = pow(abs(n), vec3(5.)); w /= w.x+w.y+w.z; p *= e; return texture2D(uMetal, p.zy).xyz*w.x+texture2D(uMetal, p.xz).xyz*w.y+texture2D(uMetal, p.xy).xyz*w.z; }`;

export function criarMetal(N, texMetal, opc = {}) {
  const g = new THREE.InstancedBufferGeometry(), c = [], b = [], ix = [];
  for (const fundo of [0, 1]) { const i = c.length / 4; for (let k = 0; k < 3; k++) { c.push(k, fundo, fundo, 0); b.push(k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0); } fundo ? ix.push(i, i + 2, i + 1) : ix.push(i, i + 1, i + 2); }
  for (let l = 0; l < 3; l++) { const i = c.length / 4, p = l, q = (l + 1) % 3; [[p, 0], [q, 0], [q, 1], [p, 1]].forEach(([k, f], j) => { c.push(k, f, l + 2, 0); b.push(j === 0 || j === 3 ? 0 : 1, j < 2 ? 0 : 1, .5); }); ix.push(i, i + 2, i + 1, i, i + 3, i + 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(c.length / 4 * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(c.length / 4 * 3).fill(1), 3));
  g.setAttribute('canto', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('bari', new THREE.Float32BufferAttribute(b, 3)); g.setIndex(ix); g.instanceCount = N;
  const V3 = THREE.Vector3, U = {
    uTA: { value: null }, uTB: { value: null }, uMA: { value: new THREE.Matrix4() }, uMB: { value: new THREE.Matrix4() }, uN: { value: new THREE.Vector4(1, 1, N, 0) },
    uSoltos: { value: new THREE.Vector2() }, uOrdem: { value: new THREE.Vector2(.8, .8) }, uVento: { value: new V3() }, uCentro: { value: new V3() }, uCentroB: { value: new V3() }, uEixoA: { value: new V3(0, 1, 0) }, uEixoB: { value: new V3(0, 1, 0) }, uFaixa: { value: new THREE.Vector4(0, 6, 0, 6) },
    uRaioC: { value: new V3(0, 0, 1) }, uLente: { value: new THREE.Vector4(0, 0, 0, 1.9) }, uPegada: { value: null }, uTela: { value: new THREE.Matrix4() }, uTelaC: { value: new THREE.Vector2() }, uBuracoC: { value: new V3() }, uRompeC: { value: new V3() },
    uMetal: { value: texMetal }, uCalorCor: { value: new THREE.Color(1, .035, .02) },
  };
  for (const [k, v] of Object.entries({ uT: 0, uTempo: 0, uLasca: .07, uFluxo: 1, uFreq: .5, uGiro: 0, uAbre: 0, uExplode: 0, uQueda: 0, uSolto: 0, uEstouro: 1, uTremor: 0, uBuraco: 0, uRompe: 0, uAltura: 1, uOnda: 0, uEscA: 1, uEscB: 1, uBate: 0, uCalor: 1, uBrasa: 0, uEscT: .55, uSujo: 1, uSemSombra: 0 })) U[k] = { value: v };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .4, side: THREE.FrontSide }); mat.envMapIntensity = 1;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_DECL)
      .replace('#include <beginnormal_vertex>', 'vec3 mP, mN; metal(mP, mN); vec3 objectNormal = mN;').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = (viewMatrix*vec4(mN, 0.)).xyz;')
      .replace('#include <begin_vertex>', 'vec3 transformed = mP;').replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix*vec4(transformed, 1.); gl_Position = projectionMatrix*mvPosition;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(transformed, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_DECL)
      .replace('#include <color_fragment>', `vec3 tm = tri(vRest, vRestN, uEscT), tf = tri(vRest+.37, vRestN, uEscT*3.7); float topo = 1.-step(.5, vLado.x), solto = vInfo.x;
        float borda = min(vBari.x, min(vBari.y, vBari.z)); float quina = topo > .5 ? 1.-smoothstep(.02, .13, borda) : 1.-smoothstep(.0, .16, min(min(vBari.x, 1.-vBari.x), min(vBari.y, 1.-vBari.y))); quina *= smoothstep(.05, .5, solto);
        float cur = vInfo.z*2.-1., aresta = smoothstep(.10, .8, cur)*topo*(1.-solto), fresta = smoothstep(.05, .8, -cur)*topo*(1.-solto);
        vec3 aco = mix(vec3(.30, .305, .32), vec3(.50, .495, .49), tm.z*.75+.1)*(.90+.2*vH*solto); aco = mix(aco, vec3(.78, .77, .75), max(aresta*.8, quina*.6)); aco *= mix(1., .38, fresta*uSujo); aco *= mix(1., .72, uSujo*smoothstep(.55, .85, tm.z)*topo);
        aco = mix(aco, vec3(.66, .655, .65), (1.-topo)*.8); diffuseColor.rgb = aco;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(.27+.46*(tm.z-.32)+.26*(tf.z-.5)+fresta*.25-aresta*.16-quina*.12, .17, .95); roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor*.8+.02, .13, .7), solto);`)
      .replace('#include <normal_fragment_begin>', `vec3 nonPerturbedNormal = normalize(vNormal); vec3 normal = normalize(mix(vNormal, vPlano, smoothstep(.15, .6, solto)*(1.-quina)));
        { vec3 T = normalize(cross(normal, abs(normal.y) < .95 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), Bt = cross(normal, T); vec2 d = (tm.xy-.5)*1.5+(tf.xy-.5)*1.3; normal = normalize(normal+(T*d.x+Bt*d.y)*(topo > .5 ? 1. : 1.4)); }`)
      .replace('#include <normal_fragment_maps>', '')
      .replace('#include <aomap_fragment>', `float oc = mix(1., vInfo.y, .92); reflectedLight.indirectDiffuse *= oc; reflectedLight.indirectSpecular *= mix(oc, 1., .12)*mix(1., .5, fresta); reflectedLight.directSpecular *= mix(1., oc, .5);`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += uCalorCor*uCalor*vInfo.w*(quina*1.0+(1.-topo)*.55+.05);
        if (uBrasa > 0.) { float bs = pow(vH, 7.); totalEmissiveRadiance += vec3(1., .022, .012)*uBrasa*solto*(.035+1.5*bs)*(.18+quina+(1.-topo)*.6); }   /* no escuro, algumas lascas vão em brasa */`);
  };
  const prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  /* uSemSombra apaga a sombra lasca por lasca, para ela não sumir de uma vez */
  prof.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uSemSombra;\n' + VERT_DECL).replace('#include <begin_vertex>', 'vec3 mP, mN; metal(mP, mN); vec3 transformed = mP;').replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix*vec4(transformed, 1.); gl_Position = projectionMatrix*mvPosition; if (vH < uSemSombra) gl_Position = vec4(2., 2., 2., 1.);'); };
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = prof;
  return { mesh, U, mat, prof, N };
}

const TRI = /* glsl */`vec3 tri(vec3 p, vec3 n, float e){ vec3 w = pow(abs(n), vec3(5.)); w /= w.x+w.y+w.z; p *= e; return texture2D(uMetal, p.zy).xyz*w.x+texture2D(uMetal, p.xz).xyz*w.y+texture2D(uMetal, p.xy).xyz*w.z; }`;

/* Aço das peças mecânicas. "extra" entra depois da cor: pode mudar cor, rugosidade (rugo) e luz própria (brasa). "relevo" entra depois da normal. */
export function matAco(tex, { escala = 1, claro = [.60, .59, .58], escuro = [.40, .405, .42], rug = 0, dados = '', extra = '', relevo = '', U = {} } = {}) {
  const m = new THREE.MeshStandardMaterial({ metalness: 1, roughness: .35 }), un = { uMetal: { value: tex }, ...U }, v = a => 'vec3(' + a.map(x => x.toFixed(3)).join(',') + ')';
  m.customProgramCacheKey = () => [escala, claro, escuro, rug, extra].join('|');   // sem isto o three reaproveita o mesmo programa para todas
  m.onBeforeCompile = s => { Object.assign(s.uniforms, un);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 ak; attribute float liga; varying vec2 vAk; varying vec3 vL, vNL; varying float vLiga;').replace('#include <begin_vertex>', 'vec3 transformed = position; vAk = ak; vL = position; vNL = normal; vLiga = liga;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uMetal; varying vec2 vAk; varying vec3 vL, vNL; varying float vLiga;\n' + TRI + '\n' + dados)
      .replace('#include <color_fragment>', `vec3 tm = tri(vL, vNL, ${(escala * .7).toFixed(3)}), tf = tri(vL+.3, vNL, ${(escala * 2.7).toFixed(3)}); float cu = vAk.y*2.-1., ar = smoothstep(.12, .7, cu), fr = smoothstep(.1, .8, -cu), rugo = 0.; vec3 brasa = vec3(0.);
        vec3 cor = mix(mix(${v(escuro)}, ${v(claro)}, tm.z), vec3(.86, .85, .83), ar*.75)*mix(1., .30, fr)*mix(1., .8, smoothstep(.6, .9, tf.z)); ${extra} diffuseColor.rgb = cor;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(${(.15 + rug).toFixed(3)}+.40*tm.z+.22*(tf.z-.5)-ar*.1+fr*.25+rugo, .09, .9);`)
      .replace('#include <normal_fragment_maps>', '{ vec3 T = normalize(cross(normal, abs(normal.y) < .95 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), Bt = cross(normal, T); vec2 d = (tm.xy-.5)*.8+(tf.xy-.5)*.7; normal = normalize(normal+T*d.x+Bt*d.y); }' + relevo)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += brasa;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vAk.x; reflectedLight.indirectSpecular *= mix(vAk.x, 1., .06); reflectedLight.directSpecular *= mix(1., vAk.x, .6);'); };
  return m;
}
/* Peça exportada do Blender -> malha comum, com oclusão e curvatura por vértice */
export function geometria(p, n = 0) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(p.nt * 6); for (let i = 0; i < p.nt * 3; i++) { a[i * 2] = (p.ex[i] >>> 22 & 31) / 31; a[i * 2 + 1] = (p.ex[i] >>> 27 & 31) / 31; }
  g.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(p.nrm, 3)); g.setAttribute('ak', new THREE.BufferAttribute(a, 2)); g.setAttribute('liga', n ? new THREE.InstancedBufferAttribute(new Float32Array(n), 1) : new THREE.BufferAttribute(new Float32Array(p.nt * 3), 1)); return g;
}
