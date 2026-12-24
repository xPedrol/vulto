/* Os olhos. Só existem no escuro e são a única coisa da página que não obedece à rolagem: abrem, piscam e procuram o cursor no próprio tempo.
   Cada um é uma casca curva por cima da pálpebra fechada da escultura; o contorno repete a linha dos cílios, e a pálpebra de cima sobe a partir dela. */
import * as THREE from 'three';
import { clamp, amort, suave } from './util.js';
const VS = /* glsl */`uniform float uLado; varying vec2 vO; void main(){ vec2 q = position.xy*vec2(1.9, 1.5); vO = vec2(q.x*uLado, q.y); gl_Position = projectionMatrix*modelViewMatrix*vec4(q, sqrt(4.4-dot(q, q)*.62)-2.1, 1.); }`;
const FS = /* glsl */`uniform float uAbre, uForca, uTempo, uPupila; uniform vec2 uOlhar; uniform float uLado; varying vec2 vO; /* x: do canto do nariz para fora */
float h1(float n){ return fract(sin(n*91.7)*43758.5); } float ru(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i), h1(i+1.), f); }
void main(){
  float u = (vO.x+1.5)/3.; if (u <= 0. || u >= 1.) discard;
  float baixo = -.34-.60*sin(3.14159*pow(u, .9))+.34*u, cima = baixo+uAbre*.90*pow(sin(3.14159*pow(u, 1.12)), .66);   /* canto de fora mais alto; pálpebra pesada */
  float fw = fwidth(vO.y), longe = smoothstep(.10, .24, fw), px = fw*1.2+.012, dentro = smoothstep(0., px, vO.y-baixo)*smoothstep(0., px, cima-vO.y); if (dentro <= 0. && longe <= 0.) discard;
  vec2 c = vec2(.02+uOlhar.x*uLado*.46, -.36+uOlhar.y*.16), d = vO-c; float r = length(d), a = atan(d.y, d.x), R = .60;
  float fibra = ru(a*9.+4.)*.55+ru(a*23.+r*3.)*.45, iris = smoothstep(R, R-.16, r), pup = smoothstep(uPupila-.02, uPupila+.05, r), k = clamp((r-uPupila)/(R-uPupila), 0., 1.);
  vec3 cor = mix(vec3(1., .055, .018), vec3(.75, .006, .006), smoothstep(.0, .6, k))*(.45+1.1*fibra)*mix(1.35, .42, k*k)*pup;
  vec3 branco = vec3(.085, .001, .001)*(.15+.85*smoothstep(1.3, .4, length(vO-vec2(.05, -.35))))*(.75+.5*ru(vO.x*5.+vO.y*9.));
  float sombra = smoothstep(0., .34, cima-vO.y)*.75+.25;   /* a pálpebra de cima faz sombra no olho */
  vec3 perto = mix(branco, cor*2.5, iris)*sombra*dentro;
  /* de longe a fresta fica menor que um pixel e o olho sumiria conforme o olhar: vira uma brasa alongada */
  vec2 b = (vO-vec2(c.x*.6, -.3))/vec2(.60, .36); vec3 brasa = vec3(.38, .0053, .0046)*exp(-dot(b, b))*smoothstep(0., .8, uAbre);
  gl_FragColor = vec4(mix(perto, brasa, longe)*uForca, 1.); }`;
export class Olhos {
  /* centro e tamanho no espaço da peça; dx: metade da distância entre os dois */
  constructor({ dx, y, z, escala = 1, forca = 1 }) {
    this.grupo = new THREE.Group(); this.grupo.matrixAutoUpdate = false; this.grupo.visible = false; this.forca = forca; this.centro = new THREE.Vector3(0, y, z); this.largura = 3 * escala; this.aj = new THREE.Matrix4(); const g = new THREE.PlaneGeometry(2, 2, 20, 14);
    this.pares = [-1, 1].map(l => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uLado: { value: l }, uAbre: { value: 0 }, uForca: { value: 1 }, uTempo: { value: 0 }, uPupila: { value: .2 }, uOlhar: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: FS, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.position.set(l * dx, y, z); m.scale.setScalar(escala); m.renderOrder = 9; m.frustumCulled = false; this.grupo.add(m); return m.material.uniforms; });
    this.t = 0; this.abre = 0; this.pisca = 1; this.prox = 2.6; this.gx = this.gy = 0; this.alvo = [0, 0]; this.troca = 0;
  }
  /* devolve 'abre' no instante em que acordam */
  quadro(dt, T, acordado, matriz, { x = 0, y = 0, segue = false, calmo = false, rapido = false, amplia = 1 } = {}) {
    let ev = null; if (acordado) { if (this.t === 0) { ev = 'abre'; this.prox = 2.4; this.pisca = 1; this.alvo = [0, 0]; this.troca = 1.6; } this.t += dt; } else this.t = 0;
    const t = this.t, alvo = !acordado ? 0 : calmo ? 1 : rapido ? suave(0, .16, t) : .15 * suave(0, .22, t) + .85 * suave(.42, .95, t);   // primeiro uma fresta, depois o olho inteiro
    this.abre = acordado ? Math.max(alvo, 0) : Math.max(0, this.abre - dt * 7); this.grupo.visible = this.abre > .002; if (!this.grupo.visible) return ev;
    if (!calmo && acordado) { this.prox -= dt; if (this.prox < -.30) this.prox = 2.2 + Math.random() * 3.4; } const p = this.prox < 0 ? -this.prox / .30 : 0; this.pisca = calmo || !p ? 1 : p < .38 ? 1 - suave(0, .38, p) : suave(.42, 1, p);
    if (segue) { this.alvo = [clamp(x, -1, 1), clamp(y, -1, 1)]; } else if (!calmo && (this.troca -= dt) < 0) { this.troca = .9 + Math.random() * 2.2; const fora = Math.random() < .45; this.alvo = fora ? [(Math.random() * 2 - 1) * .8, (Math.random() - .5) * .6] : [0, 0]; }   // sem cursor, olha em volta e volta para quem está vendo
    this.gx = amort(this.gx, this.alvo[0], 11, dt); this.gy = amort(this.gy, this.alvo[1], 11, dt);
    for (const u of this.pares) { u.uAbre.value = this.abre * this.pisca; u.uForca.value = this.forca * (calmo ? 1 : .94 + .06 * Math.sin(T * 1.7)); u.uTempo.value = T; u.uPupila.value = .19 + (calmo ? 0 : .022 * Math.sin(T * .9)) - .05 * suave(.9, .4, this.abre); u.uOlhar.value.set(this.gx, this.gy); }
    this.grupo.matrix.copy(matriz); if (amplia !== 1) this.grupo.matrix.multiply(this.aj.makeTranslation(this.centro)).multiply(this.aj.makeScale(amplia, amplia, amplia)).multiply(this.aj.makeTranslation(-this.centro.x, -this.centro.y, -this.centro.z)); this.grupo.matrixWorldNeedsUpdate = true; return ev;
  }
  get luz() { return this.abre * this.pisca; }
}
