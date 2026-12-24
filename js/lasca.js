/* Uma lasca por dentro. O triângulo fica no plano XY, ponta para baixo, raio inscrito .812.
   u = rolagem dentro do mergulho, em alturas de tela: tampas > antena > ímãs > anéis > núcleo com o mapa da forma. */
import * as THREE from 'three';
import { clamp, lerp, suave, amort, trilha, sorteio } from './util.js';
import { matAco, geometria } from './metal.js';
export const DURA = 8.8;
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), PI = Math.PI, R0 = .812;

/* percurso da câmera, medido a partir do centro da lasca. A linha 0 repete a câmera de fora em x = 7 (js/roteiro.js): se uma mudar, a outra muda junto, senão a entrada dá um corte */
//   u      câmera               alvo              fov  feixe frio  fundo raio foco  lado  perto(raio do que está em foco)
const C = [
  [0.00,   0, 0, 6.1,           0, 0, 0,          34,  .30, 1.00, 1.30, 3.0, 2.6, 0,    .2],
  [0.70,   .9, .45, 4.9,        0, -.04, 0,       36,  .35, 1.00, .95, 2.1, 1.6,  .60,  .2],
  [1.25,   1.7, 1.0, 4.3,       0, -.05, .1,      38,  .40, 1.00, .75, 1.7, .8,   1.0,  .4],
  [1.95,   1.2, 1.35, 4.2,      0, -.05, .1,      38,  .60, .85,  .60, 1.7, .8,   1.0,  .4],
  [2.60,  -.85, 1.75, 3.40,     0, .02, 0,        40,  1.25, .50, .35, 1.6, .9,   -1.2, .6],
  [3.35,  -1.70, 1.50, 3.05,    0, .02, 0,        40,  1.25, .50, .35, 1.6, .9,   -1.2, .6],
  [4.05,   .30, .45, 5.2,       .62, -.16, 0,     40,  .50, 1.00, .70, 2.8, .7,   0,    .2],
  [5.00,   1.05, .30, 4.7,      .52, -.16, 0,     40,  .50, 1.00, .70, 2.8, .7,   0,    .2],
  [5.65,  -.55, .52, 1.55,      0, 0, 0,          46,  .75, .95,  .75, 1.5, 1.1,  .95,  .36],
  [6.45,   .80, .40, 1.38,      0, 0, 0,          46,  .75, .95,  .75, 1.5, 1.1,  .95,  .36],
  [7.15,   .16, .16, .86,       0, .01, 0,        42,  .90, .85,  .55, 1.3, 1.0,  -.95, .12],
  [7.95,  -.09, .07, .56,       0, .01, 0,        40,  .90, .85,  .45, 1.3, 1.0,  -.95, .05],
  [8.45,   0, 0, .115,          0, 0, 0,          40,  .90, .80,  .40, 1.3, .8,   0,    0],
  [8.57,   0, 0, .042,          0, 0, 0,          40,  .90, .80,  .40, 1.3, .8,   0,    0],
  [8.68,   0, 0, .016,          0, 0, 0,          40,  .90, .80,  .40, 1.3, .8,   0,    0],
  [8.80,   0, 0, .006,          0, 0, 0,          40,  .90, .80,  .40, 1.3, .8,   0,    0],
];
const N = [null, 'cx', 'cy', 'cz', 'ax', 'ay', 'az', 'fov', 'feixe', 'frio', 'fundo', 'raio', 'foco', 'lado', 'perto'], T = N.map((_, i) => i ? trilha(C.map(c => c[0]), C.map(c => c[i])) : null);
export function rumo(u, o) { for (let i = 1; i < N.length; i++) o[N[i]] = T[i](u); return o; }

const VERM = 'vec3(1., .032, .02)', rz = a => new M4().makeRotationZ(a), tr = (x, y, z) => new M4().makeTranslation(x, y, z), CANTO = [0, 1, 2].map(s => -PI / 2 + s * PI * 2 / 3);
/* seis tampas: três na frente e, com meia volta, três atrás */
const FACE = [0, 1, 2, 3, 4, 5].map(j => (j < 3 ? new M4() : new M4().makeRotationY(PI)).multiply(rz(j % 3 * PI * 2 / 3)));
/* ímãs: um em cada ponta, com o polo na boca */
const PONTA = CANTO.map(a => rz(a - PI / 2).multiply(tr(0, .293, 0)).multiply(new M4().makeScale(.78, .78, .78)));
/* lados em que as vizinhas encostam; a primeira fica do lado oposto ao texto */
const LADO = [-PI / 6, PI / 2, PI * 7 / 6].map(a => new V3(Math.cos(a), Math.sin(a), 0));

export function criarLasca(P, vulto, tex) {
  const g = new THREE.Group(), tempo = { value: 0 }, carga = { value: 0 }, fresta = { value: 0 }, mats = [];
  const aco = o => { const m = matAco(tex, { ...o, U: { uTempo: tempo, uCarga: carga, uFresta: fresta }, dados: 'uniform float uTempo, uCarga, uFresta;' }); mats.push(m); return m; };
  const inst = (p, n, m) => { const o = new THREE.InstancedMesh(geometria(p, n), m, n); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  /* antes de abrir, a luz de dentro vaza pela emenda das tampas */
  const tampas = inst(P.tampa, 15, aco({ escala: 1.0, extra: `float em = abs(vL.x)*.5-vL.y*.86603; brasa = ${VERM}*vLiga*uFresta*(2.4*smoothstep(-.013, -.004, em)+.10*smoothstep(-.16, 0., em));` }));
  const aros = inst(P.aro, 4, aco({ escala: 1.1, claro: [.46, .455, .45], escuro: [.24, .243, .255], rug: .06 }));
  const imas = inst(P.ima, 12, aco({ escala: 2.2, extra: `float rq = length(vL.xz), fio = step(.150, rq)*step(.561, vL.y)*step(vL.y, .803)*step(rq, .2115); cor = mix(cor, vec3(.36, .010, .012)*(.7+.6*tm.z), fio); rugo -= .05*fio; float base = 1.-step(.545, vL.y); cor *= mix(1., .5, base);
    brasa = ${VERM}*(fio*vLiga*(.30+.22*sin(vL.y*46.-uTempo*7.))*(.15+.85*smoothstep(.190, .211, rq))+vLiga*1.2*smoothstep(.004, .0, abs(rq-.068)-.0045)*step(.90, vL.y));` }));
  const antena = inst(P.antena, 1, aco({ escala: 1.6, extra: `float an = atan(vL.x, vL.z), gr = step(abs(mod(an, .62832)-.31416), .040/.80); float fioA = 1.-gr; cor = mix(cor*.55, vec3(.42, .012, .013)*(.7+.6*tm.z), fioA); rugo -= .04*fioA;
    float cheio = smoothstep(0., .08, uCarga*3.5-abs(an)), on = 0.; for (int i = 0; i < 3; i++) { float q = mod(an/6.28318-uTempo*.23+float(i)/3., 1.); on += exp(-pow((q-.5)*11., 2.)); } brasa = ${VERM}*fioA*cheio*uCarga*(.05+.75*on)*(.35+.65*smoothstep(.040, .062, length(vec2(length(vL.xz)-.80, vL.y))));` }));
  const aneis = inst(P.anel, 3, aco({ escala: 1.8, claro: [.72, .71, .70], escuro: [.46, .465, .48], rug: -.04, extra: `float massa = step(.355, abs(vL.x))*step(abs(vL.z), .092); cor = mix(cor, vec3(.40, .012, .013)*(.75+.5*tm.z), massa);` }));
  const petalas = inst(P.petala, 6, aco({ escala: 5, claro: [.66, .65, .64], escuro: [.44, .445, .46] }));

  /* luz presa no núcleo: aparece pelas frestas antes de ele abrir */
  const miolo = new THREE.Mesh(new THREE.SphereGeometry(.132, 40, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .13, .08), toneMapped: false })); g.add(miolo);

  /* o mapa: a figura velada em miniatura. De perto, ela é feita de lascas; uma delas, vermelha, é esta */
  const nm = vulto.nt > 30000 ? 7000 : 4200, pris = new THREE.CylinderGeometry(1, .9, .42, 3).toNonIndexed(); pris.computeVertexNormals();
  const mb = new THREE.MeshStandardMaterial({ metalness: 1, roughness: .3, color: 0xcfccc8 }), mapa = new THREE.InstancedMesh(pris, mb, nm), ESC = .0122, c = new V3(), n = new V3(), melhor = { d: 1e9, p: new V3() }, r0 = sorteio(5), W = new M4(), p = new V3(), q = new Q4(), q2 = new Q4(), s = new V3(); mats.push(mb); mapa.frustumCulled = false; mapa.castShadow = true;
  for (let i = 0; i < nm; i++) {
    const k = Math.floor(i * vulto.nt / nm) * 9, a = vulto.pos, b = vulto.nrm; c.set((a[k] + a[k + 3] + a[k + 6]) / 3, (a[k + 1] + a[k + 4] + a[k + 7]) / 3, (a[k + 2] + a[k + 5] + a[k + 8]) / 3); n.set(b[k], b[k + 1], b[k + 2]).normalize();
    const d = Math.abs(c.x - .1) + Math.abs(c.y - 12.4) * .8 - c.z * .9, w = c.multiplyScalar(ESC); w.y -= 9.4 * ESC; const e = (.0026 + r0() * .0014) * (nm < 6000 ? 1.3 : 1);
    q.setFromUnitVectors(Y, n).multiply(q2.setFromAxisAngle(Y, r0() * 6.283)); mapa.setMatrixAt(i, W.compose(w, q, s.setScalar(e))); if (d < melhor.d) { melhor.d = d; melhor.p.copy(w); }
  }
  g.add(mapa); const mini = new THREE.Mesh(geometria(vulto), aco({ escala: .16, claro: [.80, .79, .77], escuro: [.56, .565, .58], rug: .06 })); mini.scale.setScalar(ESC); mini.position.y = -9.4 * ESC; mini.castShadow = mini.receiveShadow = true; g.add(mini);
  const ponto = new THREE.Mesh(pris, new THREE.MeshStandardMaterial({ color: 0xff2018, metalness: .5, roughness: .28, emissive: new THREE.Color(1.5, .02, .012) })); ponto.rotation.set(PI / 2, 0, 0); ponto.position.copy(melhor.p).z += .003; g.add(ponto);

  /* limalha que desenha o campo dos dois ímãs da junta */
  const NL = 14, NB = 24, limalha = new THREE.InstancedMesh(new THREE.CylinderGeometry(.55, .55, 2.6, 3), mb, NL * NB * 2); limalha.frustumCulled = false; g.add(limalha);

  const qx = new Q4(), giro = [0, 0, 0], prontoQ = new Q4(), G = new Q4(), eu = new THREE.Euler(), A = new M4(), B = new M4(), V = new M4(), deita = new Q4().setFromAxisAngle(X, PI / 2), nada = new M4().makeScale(1e-4, 1e-4, 1e-4); let vel = 0, ant = -1; const eventos = [];
  const pose = (a, b, d) => prontoQ.setFromEuler(eu.set(a, b, d));
  /* tampa j girada em torno da dobradiça */
  const tampa = (o, i, base, j, solta, ang, voa) => { A.copy(base).multiply(FACE[j]); if (solta || ang || voa) A.multiply(B.makeTranslation(0, .690 + voa * 2.6, .214 + solta * .05 + voa * 1.5)).multiply(B.makeRotationX(-ang)).multiply(B.makeTranslation(0, -.690, -.214)); o.setMatrixAt(i, A); };
  return {
    grupo: g, mats, alvoFinal: ponto.position, get vel() { return vel; }, eventos,
    /* devolve os acontecimentos que pedem som. x: posição na régua de fora, para a chegada */
    quadro(u, x, tt, dt, px, py, calmo) {
      tempo.value = tt; eventos.length = 0; const passou = v => ant >= 0 && (ant < v) !== (u < v); for (const [v, nome] of [[.78, 'abre'], [2.35, 'carga'], [4.36, 'encaixa'], [4.66, 'encaixa'], [4.98, 'solta'], [6.85, 'nucleo']]) if (passou(v)) eventos.push(nome); ant = u;
      const vai = calmo ? 0 : 1;
      /* postura: chega girando e só assenta já no mergulho, para o movimento não parar na entrada; deita para receber o feixe, fica de pé para as vizinhas */
      const xc = x + Math.min(u, 1), ch = 1 - suave(6.15, 7.5, xc), e1 = suave(1.95, 2.6, u), e2 = suave(3.45, 4.05, u), e3 = suave(5.1, 5.6, u), e4 = suave(6.5, 7.0, u);
      G.copy(pose(-.06 + py * .22 - .42 * ch, -.30 + Math.sin(tt * .32) * .10 * vai + px * .35 + (-1.1 + (xc - 5.8) * 1.35) * ch, .04 + .30 * ch));
      G.slerp(pose(-1.12 + Math.sin(tt * .4) * .03 * vai, .10, .12 + tt * .02 * vai), e1); G.slerp(pose(.02, -.16 + Math.sin(tt * .3) * .03 * vai, PI / 6), e2); G.slerp(pose(tt * .05 * vai, tt * .09 * vai, 0), e3); G.slerp(prontoQ.identity(), e4); g.quaternion.copy(G);
      const abreI = suave(5.05, 5.65, u), some = suave(6.6, 7.2, u), corpo = 1 + abreI * 1.25 + some;

      /* tampas: a emenda acende, elas destravam, viram na dobradiça e saem */
      fresta.value = suave(.10, .62, u) * (1 - suave(1.25, 1.75, u)) * (calmo ? 1 : .8 + .2 * Math.sin(tt * 5)); const lt = tampas.geometry.attributes.liga;
      W.identity(); for (let j = 0; j < 6; j++) { const at = (j < 3 ? 0 : .26) + (j % 3) * .07, d = suave(.70 + at * .5, .90 + at * .5, u), a = suave(.86 + at, 1.62 + at, u), b = suave(1.98 + at * .5, 2.85 + at * .5, u); lt.array[j] = 1; if (b >= 1) tampas.setMatrixAt(j, nada); else tampa(tampas, j, W, j, d, a * (j < 3 ? 2.05 : 1.75), b * b); } lt.needsUpdate = true;

      /* três vizinhas: chegam, encaixam os dentes, soltam */
      const on = u > 3.5 && u < 5.6, campo = suave(3.95, 4.25, u) * (1 - suave(4.9, 5.02, u)), sai = suave(4.98, 5.5, u), li = imas.geometry.attributes.liga;
      for (let v = 0; v < 3; v++) {
        const i0 = 6 + v * 3, viz = v ? suave(3.95 + v * .08, 4.58 + v * .08, u) : suave(3.55, 4.36, u), dist = 2 * R0 + 5.2 * (1 - viz * viz * (2 - viz)) + sai * sai * 6, tomba = (1 - suave(0, .8, viz)) * (v % 2 ? -.9 : .9) + sai * .7;
        if (on) { V.makeTranslation(LADO[v].x * dist, LADO[v].y * dist, 0).multiply(B.makeRotationAxis(LADO[v], tomba)).multiply(B.makeRotationZ(PI)); aros.setMatrixAt(1 + v, V); }
        for (let j = 0; j < 3; j++) { /* o verso nunca aparece */ lt.array[i0 + j] = 0; if (on) tampa(tampas, i0 + j, V, j, 0, 0, 0); } for (let k = 0; k < 3; k++) { li.array[3 + v * 3 + k] = campo * viz; if (on) imas.setMatrixAt(3 + v * 3 + k, A.copy(V).multiply(PONTA[k])); }
      }
      aros.count = on ? 4 : 1; tampas.count = on ? 15 : 6; imas.count = on ? 12 : 3; tampas.instanceMatrix.needsUpdate = true;

      /* moldura, ímãs e antena se afastam para dar passagem à câmera */
      B.makeScale(corpo, corpo, corpo); aros.setMatrixAt(0, B); aros.instanceMatrix.needsUpdate = true; carga.value = suave(2.25, 3.0, u) * (1 - .55 * suave(3.4, 3.8, u));
      for (let k = 0; k < 3; k++) { imas.setMatrixAt(k, A.copy(B).multiply(PONTA[k])); li.array[k] = Math.max(campo, suave(2.85 + k * .1, 3.0 + k * .1, u) * (1 - suave(3.5, 3.7, u)) * .55); } li.needsUpdate = imas.instanceMatrix.needsUpdate = true;
      const ergue = suave(2.10, 2.75, u) * (1 - suave(3.45, 3.95, u)), ea = .70 * corpo * (1 + .10 * ergue); antena.setMatrixAt(0, W.compose(p.set(0, 0, .50 * ergue), deita, s.setScalar(ea))); antena.instanceMatrix.needsUpdate = true;

      /* anéis: guardados no plano da lasca; soltos, giram um dentro do outro */
      vel = amort(vel, calmo ? .1 : 5.2 * suave(5.35, 5.9, u) * (1 - suave(6.4, 6.9, u)), 2.4, dt || .016); const para = suave(6.6, 7.0, u), arma = suave(5.1, 5.6, u); for (let i = 0; i < 3; i++) { giro[i] = arma <= 0 ? 0 : giro[i] + dt * vel * [1, -1.37, 1.81][i]; if (para > 0) giro[i] = lerp(giro[i], Math.round(giro[i] / PI) * PI, Math.min(1, para * dt * 5)); }
      const ab = 1 + suave(6.35, 7.0, u) * 3.6; q.copy(deita); for (let i = 0; i < 3; i++) { if (i) q.multiply(qx.setFromAxisAngle(Y, PI / 2)); q.multiply(qx.setFromAxisAngle(Z, giro[i] + arma * ([.9, -.8, .7][i] + (u - 5.6) * [.5, -.7, .9][i]) * (1 - para) + para * [.42, -.3, .2][i])); aneis.setMatrixAt(i, W.compose(p.set(0, 0, 0), q, s.setScalar([1, .81, .656][i] * ab))); } aneis.instanceMatrix.needsUpdate = true;

      /* núcleo */
      const flor = suave(6.85, 7.55, u); for (let i = 0; i < 6; i++) { const at = clamp(flor * 1.35 - i * .07), a = at * at * (3 - 2 * at) * 1.95; q.setFromAxisAngle(Y, i * PI / 3 + PI / 6); qx.setFromAxisAngle(X, a); p.set(0, .15, -.02).applyQuaternion(qx).add(s.set(0, -.15, .02 + at * .05)).applyQuaternion(q); q.multiply(qx); petalas.setMatrixAt(i, W.compose(p, q, s.setScalar(1))); } petalas.instanceMatrix.needsUpdate = true;
      miolo.visible = u > .1 && flor < .5; miolo.scale.setScalar(lerp(1, .05, suave(0, .45, flor))); mini.visible = ponto.visible = u > 6.7; mapa.visible = u > 7.75; mapa.scale.setScalar(lerp(.985, 1, suave(7.75, 8.1, u))); ponto.scale.setScalar(.0062 * lerp(.4, 1, suave(7.2, 7.6, u)) * (u < 8.2 && !calmo ? .85 + .15 * Math.sin(tt * 3.1) : 1));

      /* linhas de força nas duas pontas da junta */
      limalha.visible = campo > .01 && u > 3.6; if (limalha.visible) { let id = 0; for (const k of [0, 1]) for (let a = 0; a < NL; a++) for (let b = 0; b < NB; b++) {
        const L = a % 2 ? .52 : .84, f = Math.floor(a / 2) / (NL / 2) * 6.2832 + (a % 2) * .3, th = lerp(.33, PI - .33, ((b + tt * 1.6 * vai) % NB) / NB), sn = Math.sin(th), cs = Math.cos(th), r = L * sn * sn;
        p.set(r * sn * Math.cos(f), r * cs + .90, r * sn * Math.sin(f)); n.set(3 * sn * cs * Math.cos(f), 3 * cs * cs - 1, 3 * sn * cs * Math.sin(f)).normalize(); q.setFromAxisAngle(Z, CANTO[k] - PI / 2); p.applyQuaternion(q); n.applyQuaternion(q);
        limalha.setMatrixAt(id++, W.compose(p, qx.setFromUnitVectors(Y, n), s.setScalar(.0098 * campo * Math.sin((th - .33) / (PI - .66) * PI) ** .5 * (.7 + .5 * ((a * 7 + b * 13) % 5) / 5) + 1e-5))); } limalha.instanceMatrix.needsUpdate = true; }
      tampas.visible = u < 5.6; aros.visible = u < 7.6; antena.visible = u > .6 && u < 7.4; imas.visible = u < 7.3; aneis.visible = petalas.visible = u > .6; return eventos;
    },
  };
}
