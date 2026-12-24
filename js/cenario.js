/* Salão, letras, poço e piso molhado. A luz indireta vem calculada em três grupos (feixe, frio, fundo)
   guardados em R, G e B: cada um acende, apaga e muda de cor em tempo real. */
import * as THREE from 'three';
import { malha, textura, url } from './carga.js';
export const POCO_Z = -76, LETRAS_Y = 0;
const COMUM = /* glsl */`
#include <packing>
uniform sampler2D uSombra; uniform mat4 uSombraM; uniform vec3 uFeixe, uFeixeCor; uniform vec4 uFeixeP; /* raio no chão, altura da fonte, sombra ligada, borda */ uniform vec2 uInc; /* quanto o feixe pende por metro de altura */ uniform vec4 uLamp; uniform vec3 uLampCor; /* lanterna: onde, força */
vec3 lanterna(vec3 p, vec3 n){ vec3 d = uLamp.xyz-p; float r = dot(d, d); return uLampCor*uLamp.w*(.25+.75*max(dot(n, d*inversesqrt(r+1e-4)), 0.))/(1.+r); }
float sombra(vec3 p){ if (uFeixeP.z < .5) return 1.; vec4 c = uSombraM*vec4(p, 1.); c.xyz /= c.w; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.; float s = 0.;
  for (int i = 0; i < 9; i++) { vec2 o = vec2(float(i%3)-1., float(i/3)-1.)*1.3/1024.; s += step(c.z-.0012, unpackRGBAToDepth(texture2D(uSombra, c.xy+o))); } return s/9.; }
float cone(vec3 p){ float h = uFeixe.y+uFeixeP.y-p.y, R = uFeixeP.x*h/uFeixeP.y; return h <= 0. ? 0. : 1.-smoothstep(uFeixeP.w, 1., length(p.xz-uFeixe.xz-uInc*p.y)/R); }`;
const LUZ = /* glsl */`uniform sampler2D uLuz; uniform vec3 uEsc, uG0, uG1, uG2;`;
export async function criarCenario(aviso) {
  const [gs, go, gl, ge, gp, gpl, luz, tc, tn, tm] = await Promise.all([malha('salao'), malha('objetos'), malha('letras'), malha('emissores'), malha('poco'), malha('poco-luz'), fetch(url('modelos/luz.json')).then(r => r.json()), textura('img/concreto.webp'), textura('img/concreto-n.webp'), textura('img/metal.webp')].map(p => Promise.resolve(p).then(v => (aviso?.(), v))));
  { const p = ge.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < -32) p.setY(i, -9); }   // o ponto de luz atrás da porta só serviu para assar o vão
  const nomes = ['salao', 'objetos', 'letras', 'piso', 'poco', 'poco-piso'], lms = {}; await Promise.all(nomes.map(async n => { const t = await textura('img/luz-' + n + '.webp', { repete: false, aniso: 2, mip: false }); t.flipY = true; lms[n] = t; aviso?.(); }));
  const U = {   // compartilhados
    uSombra: { value: null }, uSombraM: { value: new THREE.Matrix4() }, uFeixe: { value: new THREE.Vector3() }, uFeixeCor: { value: new THREE.Color(1, .03, .02) }, uFeixeP: { value: new THREE.Vector4(3.4, 40, 1, .82) }, uInc: { value: new THREE.Vector2() }, uLamp: { value: new THREE.Vector4(0, 0, 0, 0) }, uLampCor: { value: new THREE.Color(1, .20, .08) }, uAgua: { value: 0 }, uChuva: { value: 0 },
    uG0: { value: new THREE.Color() }, uG1: { value: new THREE.Color() }, uG2: { value: new THREE.Color() }, uTc: { value: tc }, uTn: { value: tn }, uSonda: { value: new THREE.Vector3() }, uTempo: { value: 0 },
    uGobo: { value: null }, uGoboP: { value: new THREE.Vector4(0, 13, 20, 10) }, uGoboCor: { value: new THREE.Color(0, 0, 0) }, uCam: { value: new THREE.Vector3() },
  };
  const VS = /* glsl */`attribute float mt; varying vec3 vP, vW, vN; varying vec2 vU; varying float vM; varying vec3 vNL; uniform vec3 uSonda;
    void main(){ vP = position; vNL = normal; vN = normalize(mat3(modelMatrix)*normal); vU = uv; vM = mt; vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz+uSonda; gl_Position = projectionMatrix*viewMatrix*w; }`;
  const concreto = (lm, extra = {}) => new THREE.ShaderMaterial({
    uniforms: { ...U, uLuz: { value: lms[lm] }, uEsc: { value: new THREE.Vector3(...luz[lm]) }, uD0: { value: new THREE.Vector3(0, -.7, .4) }, uD1: { value: new THREE.Vector3(-.5, .75, .55) }, uD2: { value: new THREE.Vector3(0, -.2, -.6) }, uTom: { value: 1 }, ...extra },
    vertexShader: VS, fragmentShader: COMUM + LUZ + /* glsl */`uniform sampler2D uTc, uTn, uGobo; uniform vec4 uGoboP; uniform vec3 uGoboCor, uD0, uD1, uD2, uCam; uniform float uTom; varying vec3 vP, vW, vN, vNL; varying vec2 vU; varying float vM;
    void main(){
      vec3 N = normalize(vN), n = normalize(vNL), w = pow(abs(n), vec3(8.)); w /= w.x+w.y+w.z; vec2 a = vec2(vP.z, vP.y)/4., b = vec2(vP.x, vP.z)/4., c = vec2(vP.x, vP.y)/4.;
      /* segunda leitura, maior e deslocada, para o ladrilho não aparecer */
      vec3 t = texture2D(uTc, a).xyz*w.x+texture2D(uTc, b).xyz*w.y+texture2D(uTc, c+vec2(.37, .5)).xyz*w.z; vec3 g = texture2D(uTc, a*.17+.21).xyz*w.x+texture2D(uTc, b*.17).xyz*w.y+texture2D(uTc, c*.17+.63).xyz*w.z;
      vec2 na = texture2D(uTn, a).xy*2.-1., nb = texture2D(uTn, b).xy*2.-1., nc = texture2D(uTn, c+vec2(.37, .5)).xy*2.-1.;
      vec3 dl = vec3(0., na.y, na.x)*w.x+vec3(nb.x, 0., nb.y)*w.y+vec3(nc.x, nc.y, 0.)*w.z; float conc = 1.-step(.5, vM); vec3 Np = normalize(N+dl*.62*conc);
      float tx = mix(t.x, .56*t.z+.04, .55); vec3 alb = vec3(tx*mix(.58, 1.36, g.x*g.x*1.9)); alb = pow(alb, vec3(1.5))*vec3(.62, .61, .60); alb *= uTom; float rug = t.y;
      if (vM > .5) { alb = vec3(.085, .088, .094)*(.7+.6*g.y); rug = .5; } if (vM > 1.5 && vM < 2.5) alb = vec3(.36, .010, .010)*(.6+.7*g.x); if (vM > 2.5) alb = vec3(.13, .125, .12);
      vec3 l = texture2D(uLuz, vU).xyz; l = l*l*uEsc; vec3 r = clamp((vec3(dot(Np, normalize(uD0)), dot(Np, normalize(uD1)), dot(Np, normalize(uD2)))+.55)/(vec3(dot(N, normalize(uD0)), dot(N, normalize(uD1)), dot(N, normalize(uD2)))+.55), .25, 1.9);
      vec3 I = uG0*l.x*r.x+uG1*l.y*r.y+uG2*l.z*r.z; vec3 V = normalize(uCam-vW);
      vec3 up = normalize(vec3(uFeixe.x+uInc.x*uFeixeP.y, uFeixe.y+uFeixeP.y, uFeixe.z+uInc.y*uFeixeP.y)-vW); if (uLamp.w > 0.) I += lanterna(vW, Np); float k = cone(vW); if (k > 0.) I += uFeixeCor*k*max(dot(Np, up), 0.)*sombra(vW+N*.03);
      if (uGoboCor.r+uGoboCor.g > 0.) { vec2 q = (vW.xy-uGoboP.xy)/uGoboP.zw+.5; if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1. && vW.z < -13.) I += uGoboCor*texture2D(uGobo, q).x*clamp(Np.z*.9+.1, 0., 1.); }
      vec3 col = alb*I; vec3 H = normalize(V+normalize(uD1)); float sp = pow(max(dot(Np, H), 0.), mix(60., 8., rug))*(1.-rug)*.6; col += uG1*l.y*sp; col += (uG0*l.x+uG2*l.z)*pow(1.-max(dot(V, Np), 0.), 4.)*.10;
      gl_FragColor = vec4(col, 1.); }` });
  const emissor = () => new THREE.ShaderMaterial({ uniforms: { uSonda: U.uSonda, uTempo: U.uTempo, uC0: { value: new THREE.Color() }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() } }, vertexShader: VS, fragmentShader: `varying float vM; varying vec3 vP, vN, vW; uniform float uTempo; uniform vec3 uC0, uC1, uC2; void main(){ vec3 c = vM < .5 ? uC0 : vM < 1.5 ? uC1*(.10+.10*step(.5, fract(vW.y*44.))+1.6*smoothstep(.016, .0, abs(fract(vW.y*2.2+.1)-.5-.16*sin(vW.x*31.+uTempo*2.)*sin(vW.x*7.+uTempo*.7)))+.35*step(.82, fract(sin(floor(vW.y*21.)*78.2)*43758.5))*step(fract(vW.x*3.1+vW.z*2.3), .6)) : uC2; gl_FragColor = vec4(c, 1.); }` });
  const salao = new THREE.Group(), poco = new THREE.Group(); const mS = concreto('salao'), mO = concreto('objetos'), mL = concreto('letras', { uD1: { value: new THREE.Vector3(-.35, .6, .75) }, uTom: { value: 1.12 } }), mP = concreto('poco', { uD0: { value: new THREE.Vector3(0, -.8, -.4) }, uD1: { value: new THREE.Vector3(0, 1, -.3) }, uD2: { value: new THREE.Vector3(0, 0, .6) } });
  const eS = emissor(), eP = emissor(), letras = new THREE.Group(); letras.add(new THREE.Mesh(gl, mL));
  // hastes que seguram as letras no teto
  const h = new THREE.CylinderGeometry(.055, .055, 26, 8), hm = new THREE.InstancedMesh(h, new THREE.MeshBasicMaterial({ color: 0x050506 }), 10), M = new THREE.Matrix4(); [-1, 1].forEach((s, j) => { for (let i = 0; i < 5; i++) hm.setMatrixAt(j * 5 + i, M.makeTranslation((i - 2) * 4.35 + s * 1.15, 17.3 + 13, -13)); }); hm.frustumCulled = false; letras.add(hm);
  salao.add(new THREE.Mesh(gs, mS), new THREE.Mesh(go, mO), new THREE.Mesh(ge, eS), letras);
  const gomos = []; for (let k = 0; k < 12; k++) { const q = new THREE.Group(); q.rotation.y = -k * Math.PI / 6; q.add(new THREE.Mesh(gp, mP), new THREE.Mesh(gpl, eP)); gomos.push(q); poco.add(q); }
  const ceu = new THREE.Mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); ceu.rotation.x = Math.PI / 2; ceu.position.y = 56.4; poco.add(ceu); poco.position.z = POCO_Z;
  // piso molhado: difuso + reflexo da cena espelhada, borrado pela aspereza
  const piso = (lm, retang, liso) => { const m = new THREE.ShaderMaterial({ uniforms: { ...U, uLuz: { value: lms[lm] }, uEsc: { value: new THREE.Vector3(...luz[lm]) }, uRef: { value: null }, uRefM: { value: new THREE.Matrix4() }, uRet: { value: new THREE.Vector4(...retang) }, uLiso: { value: liso }, uRefF: { value: 1 } },
    vertexShader: `varying vec3 vW; varying vec4 vR; uniform mat4 uRefM; uniform vec3 uSonda; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz+uSonda; vR = uRefM*w; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: COMUM + LUZ + /* glsl */`uniform sampler2D uTc, uTn, uRef; uniform vec4 uRet; uniform float uLiso, uTempo, uRefF, uAgua, uChuva; uniform vec3 uCam; varying vec3 vW; varying vec4 vR;
    float hh(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
    /* anéis das gotas: uma por célula, cada uma no seu tempo */
    vec2 gotas(vec2 p){ vec2 s = vec2(0.); for (int l = 0; l < 3; l++) { vec2 g = p*(1.1+float(l)*.55)+float(l)*7.3, c = floor(g), u = fract(g)-.5; float t = uTempo*(.9+.2*float(l))+hh(c)*9., k = fract(t); vec2 o = vec2(hh(c+floor(t)*1.7), hh(c+floor(t)*2.9+5.))-.5, d = u-o*.55; float r = length(d), a = r-k*.42; s += d/max(r, 1e-3)*sin(a*70.)*smoothstep(.07, 0., abs(a))*(1.-k)*step(r, .45); } return s; }
    void main(){ vec2 p = vW.xz; vec3 t = texture2D(uTc, p.yx/7.+.13).xyz, g = texture2D(uTc, p/31.+.4).xyz, g2 = texture2D(uTc, p.yx/13.7).xyz; vec2 n = texture2D(uTn, p.yx/7.+.13).yx*2.-1.;
      float poca = smoothstep(.52, .66, g.x*.62+g2.y*.42+uLiso*.4), rug = mix(clamp(.30+(t.y-.7)*1.1+(1.-t.z)*.5, .12, 1.), .015, poca); vec2 mv = (vec2(sin(p.x*3.1+uTempo*.9)+sin(p.y*4.3-uTempo*1.1+p.x), sin(p.y*3.4+uTempo)+sin(p.x*4.7+uTempo*.8-p.y)))*.0016*uLiso*(1.+2.6*uAgua); if (uChuva > 0.) mv += gotas(p)*.016*uChuva*uLiso; if (uLiso > .5) { poca = mix(poca, 1., uAgua); rug = mix(rug, .02, uAgua); }
      vec2 d = n*mix(.030, .004, poca)+mv; vec2 q = vR.xy/vR.w; float lod = rug*6.5; vec3 R = vec3(0.); R += textureLod(uRef, q+d, lod).xyz*.4; float e = rug*.02+.001; R += (textureLod(uRef, q+d+vec2(e, e*2.), lod).xyz+textureLod(uRef, q+d+vec2(-e, e), lod).xyz+textureLod(uRef, q+d+vec2(0., -e*2.), lod).xyz)*.2;
      vec3 V = normalize(uCam-vW); float F = .045+.955*pow(1.-max(V.y, 0.), 5.); F = mix(F*.72, F*1.25+.03, poca)*mix(1., .6, rug);
      vec3 l = texture2D(uLuz, vec2((p.x-uRet.x)/(uRet.y-uRet.x), (p.y-uRet.z)/(uRet.w-uRet.z))).xyz; l = l*l*uEsc; vec3 I = uG0*l.x+uG1*l.y+uG2*l.z; float k = cone(vW); if (k > 0.) I += uFeixeCor*k*sombra(vW+vec3(0., .02, 0.)); if (uLamp.w > 0.) I += lanterna(vW, vec3(0., 1., 0.))*1.6;
      vec3 alb = vec3(pow(t.x*(.55+.8*g.x), 1.6))*.42*mix(1., .30, poca)*mix(1., .35, uLiso)*mix(1., .30, uAgua*uLiso); gl_FragColor = vec4(alb*I*(1.+n.y*.5)+R*F*uRefF, 1.); }` }); return m; };
  const pS = new THREE.Mesh(new THREE.PlaneGeometry(30, 72).rotateX(-Math.PI / 2), piso('piso', [-15, 15, -30, 36], 0)); pS.position.z = 0; salao.add(pS);
  const pP = new THREE.Mesh(new THREE.CircleGeometry(16, 64).rotateX(-Math.PI / 2), piso('poco-piso', [-18, 18, POCO_Z - 18, POCO_Z + 18], 1)); poco.add(pP);
  /* chuva: riscos que caem pela claraboia e somem debaixo do telhado */
  const NC = 1500, cp = new Float32Array(NC * 6), cf = new Float32Array(NC * 4); for (let i = 0; i < NC; i++) { const r = Math.sqrt((i + .5) / NC) * 11.2, a = i * 2.39996, f = i * .7548777 % 1, v = i * .5698403 % 1; for (let k = 0; k < 2; k++) { cp.set([Math.cos(a) * r, k, Math.sin(a) * r], (i * 2 + k) * 3); cf.set([f, v], (i * 2 + k) * 2); } }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setAttribute('fase', new THREE.BufferAttribute(cf, 2)); const mC = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTempo: U.uTempo, uChuva: U.uChuva, uCor: { value: new THREE.Color() }, uTeto: { value: new THREE.Vector4(1, 0, 0, 0) } },
    vertexShader: `attribute vec2 fase; uniform float uTempo; varying vec3 vL; varying float vA; void main(){ vec3 p = position; float v = 17.+7.*fase.y, y = fract(fase.x-uTempo*v/26.)*26.; p.y = y+position.y*(.55+.5*fase.y); vL = p; vA = (.35+.65*fase.y)*(1.-position.y*.85); gl_Position = projectionMatrix*modelViewMatrix*vec4(p, 1.); }`,
    fragmentShader: `uniform float uChuva; uniform vec3 uCor; uniform vec4 uTeto; /* cos, sen, escala, ligado */ varying vec3 vL; varying float vA; void main(){ if (uTeto.w > .5) { vec2 q = vec2(vL.x*uTeto.x-vL.z*uTeto.y, vL.x*uTeto.y+vL.z*uTeto.x)/uTeto.z; float h = vL.y/uTeto.z; if (abs(q.y) < 4.8 && q.x*q.x/29.+h*h/36. < 1.) discard; } gl_FragColor = vec4(uCor*vA*uChuva, 1.); }` });
  const chuva = new THREE.LineSegments(cg, mC); chuva.frustumCulled = false; chuva.visible = false; poco.add(chuva);
  return { U, chuva, salao, poco, letras, gomos, ceu, pisos: [pS, pP], eS, eP, mL, mS, mP, metalTex: tm };
}

/* Espelho plano, em y = h (a água sobe) */
export class Espelho {
  constructor(w, h) { this.cam = new THREE.PerspectiveCamera(); this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 }); this.m = new THREE.Matrix4(); this.a = new THREE.Vector3(); this.b = new THREE.Vector3(); this.r = new THREE.Matrix4(); }
  tamanho(w, h) { this.rt.setSize(Math.max(2, w | 0), Math.max(2, h | 0)); }
  render(R, cena, cam, pisos, h = 0) {
    const v = this.cam, p = this.a.setFromMatrixPosition(cam.matrixWorld); this.r.extractRotation(cam.matrixWorld); const alvo = this.b.set(0, 0, -1).applyMatrix4(this.r).add(p); v.position.set(p.x, 2 * h - p.y, p.z); v.up.set(0, 1, 0).applyMatrix4(this.r); v.up.y *= -1; v.up.negate(); alvo.y = 2 * h - alvo.y; v.lookAt(alvo);
    v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    this.m.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    if (h > .02) {   // plano de corte na água: o que está submerso não aparece no reflexo
      const e = v.projectionMatrix.elements, c = this.c ||= new THREE.Vector4(), pl = (this.pl ||= new THREE.Plane()).set(this.b.set(0, 1, 0), -h).applyMatrix4(v.matrixWorldInverse); c.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
      c.multiplyScalar(2 / (c.x * (Math.sign(c.x) + e[8]) / e[0] + c.y * (Math.sign(c.y) + e[9]) / e[5] - c.z + c.w * (1 + e[10]) / e[14])); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1 - .003; e[14] = c.w;
    }
    const vis = pisos.map(q => q.visible); pisos.forEach(q => { q.visible = false; q.material.uniforms.uRefM.value.copy(this.m); q.material.uniforms.uRef.value = this.rt.texture; });
    const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.clear(); R.render(cena, v); R.setRenderTarget(null); R.shadowMap.autoUpdate = au; pisos.forEach((q, i) => q.visible = vis[i]);
  }
}
