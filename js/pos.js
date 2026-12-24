/* Pós-processamento próprio: feixe volumétrico com sombra dos fragmentos, brilho, foco, cor e grão. */
import * as THREE from 'three';
const VS = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const passe = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vU;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false });
const V = (x, y, z, w) => ({ value: w !== undefined ? new THREE.Vector4(x, y, z, w) : z !== undefined ? new THREE.Vector3(x, y, z) : new THREE.Vector2(x, y) });
export class Pos {
  constructor(R, q) {
    this.R = R; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.tela = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.tela.frustumCulled = false; this.cena = new THREE.Scene(); this.cena.add(this.tela);
    const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.msaa, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.vol = rt(); this.vol2 = rt(); this.mips = Array.from({ length: 6 }, () => rt()); this.ups = Array.from({ length: 5 }, () => rt());
    this.mVol = passe(/* glsl */`#include <packing>
      uniform sampler2D uProf, uSombra; uniform mat4 uInv, uSombraM; uniform vec3 uCam, uFeixe, uFeixeCor, uNeblina; uniform vec4 uFeixeP; uniform vec4 uPt[4]; uniform vec3 uPtC[4]; uniform float uTempo, uDens, uSemente, uTeto; uniform vec2 uRes, uInc;
      float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float rd(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 e = vec2(0., 1.); return mix(mix(mix(h31(i), h31(i+e.yxx), f.x), mix(h31(i+e.xyx), h31(i+e.yyx), f.x), f.y), mix(mix(h31(i+e.xxy), h31(i+e.yxy), f.x), mix(h31(i+e.xyy), h31(i+e.yyy), f.x), f.y), f.z); }
      void main(){
        float z = texture2D(uProf, vU).x; vec4 w = uInv*vec4(vU*2.-1., z*2.-1., 1.); vec3 P = w.xyz/w.w, rd_ = P-uCam; float D = min(length(rd_), 120.); vec3 d = rd_/max(length(rd_), 1e-4), ac = vec3(0.);
        float T = exp(-D*uDens); ac += uNeblina*(1.-T);
        for (int i = 0; i < 4; i++) { if (uPt[i].w <= 0.) continue; vec3 q = uCam-uPt[i].xyz; float b = dot(q, d), c = dot(q, q)-b*b, s = inversesqrt(max(c, .02)+uPt[i].w*uPt[i].w); ac += uPtC[i]*(atan((D+b)*s)-atan(b*s))*s; }
        /* feixe: cilindro, marcha com sombra. Inclinado, vira vertical num espaço cisalhado */
        vec2 o = uCam.xz-uFeixe.xz-uInc*uCam.y, dx = d.xz-uInc*d.y; float Rm = uFeixeP.x*1.02, a = dot(dx, dx), b = dot(o, dx), c = dot(o, o)-Rm*Rm, k = b*b-a*c;
        if (k > 0. && a > 1e-5 && uFeixeCor.r+uFeixeCor.b > 0.) { k = sqrt(k); float t0 = max((-b-k)/a, 0.), t1 = min((-b+k)/a, D); if (d.y > .001) t1 = min(t1, (uTeto-uCam.y)/d.y);
          if (t1 > t0) { float st = (t1-t0)/float(PASSOS), j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))+uSemente), s = 0.;
            for (int i = 0; i < PASSOS; i++) { vec3 p = uCam+d*(t0+st*(float(i)+j)); if (p.y < 0.) break; float h = uFeixe.y+uFeixeP.y-p.y, r = length(p.xz-uFeixe.xz-uInc*p.y)/(uFeixeP.x*h/uFeixeP.y); if (r > 1.) continue;
              float n = rd(vec3(p.x*.9, p.y*.16+uTempo*.22, p.z*.9))*.75+rd(vec3(p.xz*2.6, p.y*.5+uTempo*.5).xzy)*.45; n = .035+n*n*n*n*4.2; float bo = 1.-smoothstep(.55, 1., r); vec4 sc = uSombraM*vec4(p, 1.); sc.xyz /= sc.w; float lz = 1.;
              if (uFeixeP.z > .5 && sc.x > 0. && sc.x < 1. && sc.y > 0. && sc.y < 1. && sc.z < 1.) lz = step(sc.z-.002, unpackRGBAToDepth(textureLod(uSombra, sc.xy, 0.)));
              s += lz*bo*n*mix(.42, 1.7, clamp(p.y/20., 0., 1.)); }
            ac += uFeixeCor*s*st*.0120; } }
        gl_FragColor = vec4(ac, T); }`, { uProf: { value: null }, uSombra: { value: null }, uInv: { value: new THREE.Matrix4() }, uSombraM: { value: new THREE.Matrix4() }, uCam: V(0, 0, 0), uFeixe: V(0, 0, 0), uFeixeCor: V(0, 0, 0), uNeblina: V(0, 0, 0), uFeixeP: V(3, 40, 1, .8), uPt: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uPtC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uTempo: { value: 0 }, uDens: { value: .01 }, uSemente: { value: 0 }, uTeto: { value: 32 }, uRes: V(1, 1), uInc: V(0, 0) }); this.mVol.defines = { PASSOS: q.passos };
    this.mBor = passe(`uniform sampler2D uA; uniform vec2 uPx; void main(){ vec4 s = vec4(0.); for (int x = -2; x < 3; x++) for (int y = -2; y < 3; y++) s += texture2D(uA, vU+vec2(float(x), float(y))*uPx); gl_FragColor = s/25.; }`, { uA: { value: null }, uPx: V(0, 0) });
    this.mDesce = passe(`uniform sampler2D uA, uVol; uniform vec2 uPx; uniform float uPrim; vec3 L(vec2 o){ vec2 u = vU+o*uPx; vec3 c = texture2D(uA, u).xyz; if (uPrim > .5) { vec4 v = texture2D(uVol, u); c = min(c, vec3(60.))*v.w+v.xyz; c /= 1.+max(c.r, max(c.g, c.b))*.05; } return c; }
      void main(){ vec3 a = L(vec2(-1., -1.))+L(vec2(1., -1.))+L(vec2(-1., 1.))+L(vec2(1., 1.)), b = L(vec2(-2., 0.))+L(vec2(2., 0.))+L(vec2(0., -2.))+L(vec2(0., 2.)); gl_FragColor = vec4(a*.17+b*.06+L(vec2(0.))*.08, 1.); }`, { uA: { value: null }, uVol: { value: null }, uPx: V(0, 0), uPrim: { value: 0 } });
    this.mSobe = passe(`uniform sampler2D uA, uB; uniform vec2 uPx; uniform float uK; void main(){ vec3 s = texture2D(uA, vU).xyz*4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(float(i%2)*2.-1., float(i/2)*2.-1.); s += texture2D(uA, vU+o*uPx).xyz*1.+texture2D(uA, vU+vec2(i == 0 ? 1. : i == 1 ? -1. : 0., i == 2 ? 1. : i == 3 ? -1. : 0.)*uPx).xyz*2.; } gl_FragColor = vec4(mix(texture2D(uB, vU).xyz, s/16., uK), 1.); }`, { uA: { value: null }, uB: { value: null }, uPx: V(0, 0), uK: { value: .62 } });
    this.mFim = passe(/* glsl */`#include <packing>
      uniform sampler2D uA, uVol, uBrilho, uFoco1, uFoco2, uProf; uniform float uExp, uTempo, uBr, uNear, uFar, uFocoD, uFocoF, uAberr, uEscuro, uVinh, uGrao, uVeu; uniform vec3 uClarao; uniform vec4 uChoque; uniform vec2 uRes;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
      vec3 cena(vec2 u){ vec4 v = texture2D(uVol, u); vec3 c = min(texture2D(uA, u).xyz, vec3(60.))*v.w+v.xyz;
        if (uFocoF > 0.) { float z = -perspectiveDepthToViewZ(texture2D(uProf, u).x, uNear, uFar); float k = clamp(abs(z-uFocoD)/z*uFocoF, 0., 1.); if (k > .02) { vec3 a = texture2D(uFoco1, u).xyz, b = texture2D(uFoco2, u).xyz; c = k < .5 ? mix(c, a, k*2.) : mix(a, b, k*2.-1.); } } return c; }
      void main(){ vec2 u = vU, m = u-.5; float asp = uRes.x/uRes.y; if (uChoque.w > 0.) { vec2 q = (u-uChoque.xy)*vec2(asp, 1.); float r = length(q), f = (r-uChoque.z)/.16; u += normalize(q+1e-5)/vec2(asp, 1.)*exp(-f*f)*uChoque.w*.05*sin(f*2.4); }
        float ab = uAberr*(.0012+dot(m, m)*.010); vec2 dir = m*ab*2.; vec3 c = vec3(cena(u+dir).r, cena(u).g, cena(u-dir).b);
        vec3 br = texture2D(uBrilho, u).xyz; c = mix(c, br, uBr); c *= uExp; c *= 1.-uVinh*smoothstep(.18, .95, dot(m*vec2(mix(1., asp, .35), 1.), m*vec2(mix(1., asp, .35), 1.))*2.6); c = mix(c, vec3(1.5, .05, .03), uVeu); /* véu: tampa a cena com o vermelho do ponto do mapa, para trocar de lugar por trás */ c += uClarao*(.30+.9*exp(-dot(m, m)*7.));
        c = aces(c); float L = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, c*vec3(.93, 1.0, 1.06), (1.-smoothstep(0., .35, L))*.5*(1.-smoothstep(.0, .12, c.r-c.b))); c = pow(c, vec3(1./2.2)); c = mix(c, c*c*(3.-2.*c), .22);
        float g = h(gl_FragCoord.xy+fract(uTempo*7.13)*411.)-.5; c += g*uGrao*(1.1-.7*L); c *= 1.-uEscuro; gl_FragColor = vec4(c+(h(gl_FragCoord.xy*1.7)-.5)/255., 1.); }`,
      { uA: { value: null }, uVol: { value: null }, uBrilho: { value: null }, uFoco1: { value: null }, uFoco2: { value: null }, uProf: { value: null }, uExp: { value: 1 }, uTempo: { value: 0 }, uBr: { value: .09 }, uNear: { value: .1 }, uFar: { value: 200 }, uFocoD: { value: 10 }, uFocoF: { value: 0 }, uAberr: { value: 1 }, uEscuro: { value: 0 }, uVinh: { value: .75 }, uGrao: { value: .032 }, uVeu: { value: 0 }, uClarao: V(0, 0, 0), uChoque: V(.5, .5, 0, 0), uRes: V(1, 1) });
  }
  tamanho(w, h) { this.w = w; this.h = h; this.rt.setSize(w, h); const v = this.q.volDiv; this.vol.setSize(w / v | 0, h / v | 0); this.vol2.setSize(w / v | 0, h / v | 0); let a = w, b = h; this.mips.forEach((m, i) => { a = Math.max(2, a / 2 | 0); b = Math.max(2, b / 2 | 0); m.setSize(a, b); if (i < 5) this.ups[i].setSize(a, b); }); this.mFim.uniforms.uRes.value.set(w, h); }
  passar(m, alvo) { this.tela.material = m; this.R.setRenderTarget(alvo); this.R.render(this.cena, this.cam); }
  render(cena, cam, t, quadro) {
    const R = this.R; R.setRenderTarget(this.rt); R.clear(); R.render(cena, cam);
    const v = this.mVol.uniforms; v.uProf.value = this.rt.depthTexture; v.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); v.uCam.value.setFromMatrixPosition(cam.matrixWorld); v.uTempo.value = t; v.uSemente.value = quadro * .618 % 1; this.passar(this.mVol, this.vol);
    const b = this.mBor.uniforms; b.uA.value = this.vol.texture; b.uPx.value.set(1 / this.vol.width, 1 / this.vol.height); this.passar(this.mBor, this.vol2);
    const d = this.mDesce.uniforms; let src = this.rt; d.uVol.value = this.vol2.texture; this.mips.forEach((m, i) => { d.uPrim.value = i ? 0 : 1; d.uA.value = src.texture; d.uPx.value.set(1 / src.width, 1 / src.height); this.passar(this.mDesce, m); src = m; });
    const s = this.mSobe.uniforms; for (let i = 4; i >= 0; i--) { s.uA.value = i === 4 ? this.mips[5].texture : this.ups[i + 1].texture; s.uB.value = this.mips[i].texture; s.uPx.value.set(1.2 / this.mips[i + 1].width, 1.2 / this.mips[i + 1].height); this.passar(this.mSobe, this.ups[i]); }
    const f = this.mFim.uniforms; f.uA.value = this.rt.texture; f.uVol.value = this.vol2.texture; f.uBrilho.value = this.ups[0].texture; f.uFoco1.value = this.mips[1].texture; f.uFoco2.value = this.mips[2].texture; f.uProf.value = this.rt.depthTexture; f.uTempo.value = t; f.uNear.value = cam.near; f.uFar.value = cam.far; this.passar(this.mFim, null);
  }
}
