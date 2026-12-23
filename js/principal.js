import * as THREE from 'three';
import Lenis from '../vendor/lenis.mjs';
import { $, $$, clamp, lerp, suave, amort } from './util.js';
import { peca, textura } from './carga.js';
import { forma, enxame, criarMetal, criarGrao } from './metal.js';
import { criarCenario, Espelho, POCO_Z as Z } from './cenario.js';
import { Pos } from './pos.js';
import { camera, materia, corFeixe, desvio, SECOES, INICIO, DIAS, PASSAGENS } from './roteiro.js';
import { palavra } from './palavra.js';
import { Som } from './som.js';

const Q = new URLSearchParams(location.search), corpo = document.body, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, toque = matchMedia('(hover: none)').matches;
const nucleos = navigator.hardwareConcurrency || 4, nivel = Q.get('q') || (toque || innerWidth < 760 || nucleos <= 4 ? 'leve' : 'alto');
const q = { alto: { suf: '', dpr: 1.5, msaa: 4, volDiv: 3, passos: 26, esp: .5, sombra: 2048, env: 220 }, medio: { suf: '', dpr: 1.2, msaa: 2, volDiv: 4, passos: 18, esp: .4, sombra: 1024, env: 400 }, leve: { suf: '-leve', dpr: 1.5, msaa: 2, volDiv: 4, passos: 13, esp: .34, sombra: 1024, env: 700 } }[nivel];
const som = new Som(); let VH = 1, y0 = 0;
history.scrollRestoration = 'manual';

/* ---------- rolagem ---------- */
const medir = () => { VH = $('.camada').offsetHeight || innerHeight; };
const lenis = calmo ? null : new Lenis({ lerp: .085, wheelMultiplier: .9, touchMultiplier: 1.4 }); lenis?.stop();
const irPara = (x, o = {}) => lenis ? lenis.scrollTo(x * VH, { duration: 2.6, easing: t => t < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, ...o }) : scrollTo(0, x * VH);
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const id = a.getAttribute('href').slice(1); irPara(id === 'ordem' ? INICIO.fim - 1 : INICIO[id], { duration: id === 'salao' ? 2.4 : 4.2, force: true }); const d = document.getElementById(id); d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); }));

/* ---------- falas ---------- */
const FALAS = $$('[data-p],[data-x]').map(el => { const s = el.closest('section').dataset.secao; let [a, b] = (el.dataset.x || el.dataset.p).split(',').map(Number); if (el.dataset.p) { a = INICIO[s] + a * SECOES[s]; b = INICIO[s] + b * SECOES[s]; } return { el, a, b, on: null, ctl: !!el.querySelector('a,button,input') }; });
function falar(x) { for (const f of FALAS) { const v = x >= f.a && x <= f.b; if (v !== f.on) { f.on = v; f.el.classList.toggle('on', v); if (f.ctl) f.el.inert = !v; } } corpo.classList.toggle('no-inicio', x < .5); }

/* ---------- carregamento ---------- */
let feitos = 0; const TOTAL = 27; const barra = $('.fenda'); const avanca = () => { feitos++; const c = clamp(feitos / TOTAL); barra.style.setProperty('--c', c.toFixed(3)); barra.setAttribute('aria-valuenow', Math.round(c * 100)); };
const fora = v => $$('main,#topo,.pular').forEach(e => e.inert = v); fora(true);
function sem3d(e) { if (e) console.warn('Vulto sem 3D:', e.message || e); window.__ligou = true; corpo.classList.remove('carregando'); corpo.classList.add('sem-3d', 'aberto'); lenis?.start(); $$('.fala').forEach(f => f.inert = false); fora(false); $('#pedido').addEventListener('submit', ev => { ev.preventDefault(); const t = $('#palavra').value.trim().toUpperCase(); $('#resposta').textContent = t ? `${t}. Sem 3D neste navegador, ele só consegue escrever.` : 'Falta a palavra.'; }); }
function entrar(comSom) { if (corpo.classList.contains('aberto')) return; if (comSom) alternarSom(true); corpo.classList.remove('carregando'); corpo.classList.add('aberto'); fora(false); lenis?.start(); medir(); abertura = 0; if (som.on) setTimeout(() => som.baque(.9, .8), 350); setTimeout(() => { $('#entrada')?.remove(); }, 2200); }
let abertura = -1; const btSom = $('#som');
function alternarSom(v = !som.on) { try { som.ligar(v); } catch (e) { console.warn('som', e.message); return; } btSom.setAttribute('aria-pressed', v); btSom.setAttribute('aria-label', v ? 'Desligar som' : 'Ligar som'); }
btSom.addEventListener('click', () => alternarSom()); addEventListener('keydown', e => { if (e.key.toLowerCase() === 'm' && !/INPUT/.test(document.activeElement.tagName) && !e.ctrlKey && !e.metaKey) alternarSom(); });
document.addEventListener('visibilitychange', () => { if (som.ctx) document.hidden ? som.ctx.suspend() : som.on && som.ctx.resume(); });

/* ---------- mundo ---------- */
async function montar() {
  const cv = $('#gl'); const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false }); if (!R.capabilities.isWebGL2) throw new Error('sem WebGL 2');
  R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.autoClear = false; R.setClearColor(0x000000, 1); R.info.autoReset = false;
  const nomes = ['vulto', 'bloco', 'cadeira', 'mao', 'coracao', 'porta', 'rosto', 'grao'], [cen, ...pcs] = await Promise.all([criarCenario(avanca), ...nomes.map(n => peca(n + q.suf).then(p => (avanca(), p)))]); await document.fonts.load('900 60px Anybody'); await document.fonts.ready; avanca();
  const F = {}; const V3 = THREE.Vector3; let N = 0; nomes.forEach((n, i) => { if (n !== 'grao') { F[n] = forma(pcs[i]); F[n].nome = n; N = Math.max(N, pcs[i].nt); } });
  F.nuvem = enxame('nuvem', N, (u, r) => { const z = 5 - 32 * Math.pow(r(), .85), a = r() * 6.283, d = 1.5 + 6.5 * Math.pow(r(), .75); return [Math.cos(a) * d * 1.25, Math.max(.3, 6.2 + Math.sin(a) * d * .95), z]; }, .05);
  F.helice = enxame('helice', N, (u, r) => { const h = 3 + 47 * u, a = h * .42 + (r() < .5 ? 0 : Math.PI) + (r() - .5) * .9, d = 7.6 + (r() + r() - 1) * 1.7; return [Math.cos(a) * d, h + (r() - .5) * 2.2, Z + Math.sin(a) * d]; }, .05);
  const pal = t => { const p = palavra(t, N, 15, 4.6); if (!p) return null; const f = forma(p); f.nome = 'palavra'; f.larg = p.larg; f.m.makeTranslation(0, 47.3, Z - 5.5); return f; }; F.palavra = pal('DIGA');

  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .12, 260); cena.add(cen.salao, cen.poco);
  const { mesh, U, mat } = criarMetal(N, cen.metalTex); cena.add(mesh); const grao = criarGrao(pcs[7], cen.metalTex); grao.grupo.scale.setScalar(.052); cena.add(grao.grupo);
  const feixe = new THREE.SpotLight(0xff0000, 1, 0, .1, .4, 0); feixe.castShadow = true; feixe.shadow.mapSize.set(q.sombra, q.sombra); feixe.shadow.bias = -.0006; feixe.shadow.normalBias = .02; feixe.shadow.radius = 1.6; cena.add(feixe, feixe.target);
  const frio = new THREE.DirectionalLight(0xcfe2ff, 1), fundo = new THREE.DirectionalLight(0xff1008, 1), recorte = new THREE.DirectionalLight(0xffffff, 0); frio.position.set(-.55, .7, .6); cena.add(frio, frio.target, fundo, fundo.target, recorte, recorte.target);
  const pos = new Pos(R, q), esp = new Espelho(4, 4), CU = cen.U, VU = pos.mVol.uniforms, FU = pos.mFim.uniforms;

  /* ambiente refletido: o próprio lugar, com três cartões de luz como num estúdio */
  const pm = new THREE.PMREMGenerator(R), cenaA = new THREE.Scene(), cartao = (w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); cenaA.add(m); return m; };
  const k1 = cartao(1.3, 9, -5.5, 2.5, 5), k2 = cartao(1.0, 10, 6.5, 1, -2.5), k3 = cartao(5, .7, 1, 7.5, 1.5), k4 = cartao(.35, 8, 4.2, 1, 5.5), k5 = cartao(9, 5, 0, -6, 0), k6 = cartao(15, 1.5, 0, 2.3, 8), k7 = cartao(3.2, 5, -5, -1.5, 8); let amb = null, ambT = -1e9, ambV = [];
  function ambiente(agora, S, sonda, poco) {
    const v = [S.feixe * 1, S.frio, S.fundo, sonda.x * .06, sonda.y * .06, sonda.z * .06, S.letras * .05, poco ? S.cy > 40 ? 18 : 9 : 0], d = ambV.length ? Math.max(...v.map((a, i) => Math.abs(a - ambV[i]))) : 9; if (d < .10 || agora - ambT < q.env && d < 5) return; ambT = agora; ambV = v;
    const g = poco ? cen.poco : cen.salao, vis = g.visible; g.visible = true; const p0 = g.position.clone(); cenaA.add(g); g.position.sub(sonda); CU.uSonda.value.copy(sonda); const vp = cen.pisos.map(p => p.material.uniforms.uRefF.value); cen.pisos.forEach(p => p.material.uniforms.uRefF.value = 0);
    k1.material.color.setRGB(.86, .95, 1.05).multiplyScalar(3.4 * S.frio); k2.material.color.setRGB(1, .035, .02).multiplyScalar(5.2 * (S.fundo * .55 + .12)); k3.material.color.copy(CU.uFeixeCor.value).multiplyScalar(.9); k4.material.color.setRGB(1, .97, .93).multiplyScalar(1.6 * S.frio); k5.material.color.copy(CU.uFeixeCor.value).multiplyScalar(.05);
    const fr = poco && S.cy > 40 ? 1 : 0; k6.material.color.setRGB(1, .98, .95).multiplyScalar(1.55 * fr); k7.material.color.setRGB(1, .10, .07).multiplyScalar(1.6 * fr); const n = pm.fromScene(cenaA, 0, .1, 140); amb?.dispose(); amb = n; cena.environment = n.texture; cena.add(g); g.position.copy(p0); g.visible = vis; CU.uSonda.value.set(0, 0, 0); cen.pisos.forEach((p, i) => p.material.uniforms.uRefF.value = vp[i]);
  }
  /* número do dia, projetado na parede */
  const gc = document.createElement('canvas'); gc.width = 2048; gc.height = 1024; const gx = gc.getContext('2d'), gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.NoColorSpace; gt.anisotropy = 8; CU.uGobo.value = gt; let diaAtual = 0;
  function projetar(d) { if (d === diaAtual) return; diaAtual = d; gx.fillStyle = '#000'; gx.fillRect(0, 0, 2048, 1024); gx.fillStyle = '#fff'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; if ('fontStretch' in gx) gx.fontStretch = 'ultra-expanded'; let t = 980; gx.font = `900 ${t}px Anybody`; const w = gx.measureText(String(d)).width; if (w > 1900) { t *= 1900 / w; gx.font = `900 ${t}px Anybody`; } gx.filter = 'blur(5px)'; gx.fillText(String(d), 1024, 540); gx.filter = 'none'; gt.needsUpdate = true; }

  /* mira: põe o número no lugar certo da parede para a câmera daquele dia */
  const camM = new THREE.PerspectiveCamera(), miras = new Map(); function mira(d) { const k = d[0] + '|' + cam.aspect.toFixed(2); if (miras.has(k)) return miras.get(k); const s = camera(d[6]), r = clamp(1.28 / cam.aspect, 1, 1.72); camM.fov = 2 * Math.atan(Math.tan(s.fov * Math.PI / 360) * r) * 180 / Math.PI; camM.aspect = cam.aspect; camM.position.set(s.cx, s.cy, s.cz); camM.lookAt(s.ax, s.ay, s.az); camM.updateProjectionMatrix(); camM.updateMatrixWorld(); const ret = cam.aspect < 1, v = new THREE.Vector3(ret ? 0 : d[3], ret ? .55 : d[4], .5).unproject(camM).sub(camM.position).normalize(), z = -27.6, t = (z - s.cz) / v.z, x = clamp(s.cx + v.x * t, -9, 9), y = clamp(s.cy + v.y * t, 4.5, 21), alt = 2 * Math.abs(t) * Math.tan(camM.fov * Math.PI / 360) * d[5] * (ret ? .42 : .62), l = Math.min(alt * 2, 30); const o = [x, y, l, l / 2]; miras.set(k, o); return o; }

  /* ---------- tamanho ---------- */
  let esc = 1, W = 0, H = 0; function tamanho() { medir(); W = cv.clientWidth; H = cv.clientHeight; const d = Math.min(devicePixelRatio || 1, q.dpr) * esc; R.setPixelRatio(d); R.setSize(W, H, false); const w = R.domElement.width, h = R.domElement.height; pos.tamanho(w, h); esp.tamanho(w * q.esp, h * q.esp); cam.aspect = W / H; }
  tamanho(); addEventListener('resize', tamanho);

  /* ---------- cursor e segurar ---------- */
  const pt = { x: 0, y: 0, ax: 0, ay: 0, vel: 0, dentro: false, preso: false }, raio = new THREE.Raycaster(), ndc = new THREE.Vector2(), rastro = [0, 1, 2, 3].map(() => ({ p: new V3(0, 0, 1e4), f: 0 })); let ri = 0, rt_ = 0, rompe = 0, rompeAntes = 0;
  addEventListener('pointermove', e => { const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; pt.vel = Math.min(2.5, pt.vel + Math.hypot(x - pt.x, y - pt.y) * 3); pt.x = x; pt.y = y; pt.dentro = e.pointerType === 'mouse' || pt.preso; }, { passive: true });
  addEventListener('pointerdown', e => { if (e.button || !corpo.classList.contains('aberto') || e.target.closest('a,button,input,label')) return; pt.x = e.clientX / innerWidth * 2 - 1; pt.y = 1 - e.clientY / innerHeight * 2; pt.preso = true; pt.dentro = true; });
  const soltar = e => { if (pt.preso) { pt.preso = false; if (e.pointerType !== 'mouse') pt.dentro = false; } }; addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar); document.addEventListener('pointerleave', () => pt.dentro = false); addEventListener('blur', () => pt.preso = false);
  addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|BUTTON|A/.test(document.activeElement.tagName) && xAtual > INICIO.rosto + .8 && xAtual < INICIO.depois) { e.preventDefault(); if (!pt.preso) { pt.x = pt.y = 0; } pt.preso = true; } }); addEventListener('keyup', e => { if (e.code === 'Space') pt.preso = false; });

  /* ---------- a palavra ---------- */
  const fila = { nova: null, t: 1, ultima: 'DIGA' }, campo = $('#palavra'), resp = $('#resposta'), guardar = $('#guardar');
  const RESP = { VULTO: 'É o nome que nós demos.', NAO: 'Ele não conhece essa ordem.', PARE: 'Tarde.', SAIA: 'Por qual porta?', QUEM: 'Você.', EU: 'Já estava guardado.', AJUDA: 'Ele também pediu.', MORTE: 'Isso ele só imita.', AMOR: 'Dia 41.', NADA: 'Impossível. A matéria fica.', PORTA: 'De novo não.' };
  $('#pedido').addEventListener('submit', e => { e.preventDefault(); const t = campo.value.trim().toUpperCase().slice(0, 10); if (!t) { campo.focus(); resp.textContent = 'Falta a palavra.'; return; } if (fila.t < 1) return; const f = pal(t); if (!f) { resp.textContent = 'Ele não reconheceu esses sinais. Tente letras.'; return; }
    fila.nova = f; fila.t = 0; fila.ultima = t; resp.textContent = ''; som.baque(.6, 1.2); campo.blur(); if (Math.abs(xAtual - (INICIO.fim - 1)) > .05) irPara(INICIO.fim - 1, { duration: 1 }); });
  let querFoto = false; guardar.addEventListener('click', () => querFoto = true);
  function foto() { querFoto = false; const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'vulto-' + fila.ultima.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '') + '.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); resp.textContent = 'Imagem guardada.'; }, 'image/jpeg', .93); }

  /* ---------- quadro ---------- */
  const S = {}, sonda = new V3(), a = new V3(), b = new V3(), rot = new THREE.Euler(), qt = new THREE.Quaternion(), sc = new V3(); let xAtual = 0, T = 0, tAntes = 0, energia = 0, fase = 0, nq = 0, passAntes = null, choque = 0, tremor = 0, px = 0, py = 0; const vermelho = new THREE.Color(1, .028, .018), claro = new THREE.Color(.80, .90, 1.0);
  const lugar = { vulto: [0, .85, 0, .285], bloco: [0, 3.35, 0, 1], cadeira: [0, 2.85, 0, 4.4], mao: [0, 2.91, 0, .165], coracao: [0, 3.35, 0, .24], porta: [0, 0, -27.2, 1.3], rosto: [0, 8.4, Z, .34] };
  function posar(x) {   // onde cada peça está agora
    const gira = { vulto: x < 6 ? lerp(-.25, .12, suave(0, 2.1, x)) : lerp(.55, -.1, suave(16.3, 17.3, x)), bloco: lerp(-.55, .25, suave(8.9, 10.2, x)) + (calmo ? 0 : Math.sin(T * .21) * .05), cadeira: lerp(.85, .25, suave(10.6, 12, x)), mao: lerp(-.75, .35, suave(12.4, 13.8, x)), coracao: lerp(-.5, .5, suave(14.2, 15.8, x)), porta: 0, rosto: lerp(-.12, .10, suave(20.6, 22.9, x)) + (calmo ? 0 : Math.sin(T * .16) * .04) };
    for (const [n, [X, Y, Zz, s]] of Object.entries(lugar)) { const bo = calmo ? 0 : n === 'bloco' ? Math.sin(T * .6) * .07 : n === 'coracao' ? Math.sin(T * .5) * .05 : n === 'rosto' ? Math.sin(T * .35) * .06 : 0; F[n].escala = s; F[n].m.compose(a.set(X, Y + bo, Zz), qt.setFromEuler(rot.set(0, gira[n], 0)), sc.setScalar(s)); }
    if (F.palavra.larg) { const mx = cam.aspect < 1 ? clamp(cam.aspect * 1.02, .40, 1) : Math.min(1, cam.aspect / 1.6); F.palavra.m.makeScale(mx, mx, mx).setPosition(0, cam.aspect < 1 ? 47.4 : 47.3, Z - 5.5); F.palavra.escala = mx; }
  }
  const caixaT = new THREE.Box3(), faixa = (f, e) => { caixaT.min.set(...f.lo); caixaT.max.set(...f.hi); caixaT.applyMatrix4(f.m); let mn = 1e9, mx = -1e9; for (let i = 0; i < 8; i++) { const v = (i & 1 ? caixaT.max.x : caixaT.min.x) * e[0] + (i & 2 ? caixaT.max.y : caixaT.min.y) * e[1] + (i & 4 ? caixaT.max.z : caixaT.min.z) * e[2]; mn = Math.min(mn, v); mx = Math.max(mx, v); } return [mn, mx + 1e-3]; };
  const centro = (f, o) => { caixaT.min.set(...f.lo); caixaT.max.set(...f.hi); return caixaT.applyMatrix4(f.m).getCenter(o); };
  function ligarFormas(A, B, p) { U.uTA.value = A.tex; U.uTB.value = B.tex; U.uN.value.set(A.nt, B.nt, N, 0); U.uMA.value.copy(A.m); U.uMB.value.copy(B.m); U.uEscA.value = A.escala; U.uEscB.value = B.escala; U.uSoltos.value.set(A.solto, B.solto); U.uOrdem.value.set(...p.ordem); U.uEixoA.value.set(...p.eixoA); U.uEixoB.value.set(...p.eixoB); const f1 = faixa(A, p.eixoA), f2 = faixa(B, p.eixoB); U.uFaixa.value.set(f1[0], f1[1], f2[0], f2[1]); centro(A, U.uCentro.value); centro(B, U.uCentroB.value); U.uVento.value.set(...p.vento); for (const [k, u] of [['giro', 'uGiro'], ['abre', 'uAbre'], ['explode', 'uExplode'], ['queda', 'uQueda'], ['fluxo', 'uFluxo'], ['freq', 'uFreq'], ['lasca', 'uLasca'], ['tremor', 'uTremor']]) U[u].value = p[k]; }
  function quadro(dt, x, agora) {
    xAtual = x; T += dt; nq++; camera(x, S); const poco = S.cz < -29.6, noFim = x > 26.6; posar(x);
    /* matéria */
    let { p, t, i } = materia(x), A = F[p.a], B = F[p.b]; if (noFim && t >= 1 && fila.nova) { fila.t = Math.min(1, fila.t + dt / (calmo ? .5 : 3.1)); A = F.palavra; B = fila.nova; B.m.copy(A.m); B.escala = A.escala; p = { ...p, ordem: [.75, .85], eixoA: [1, .3, 0], eixoB: [1, .2, 0], vento: [0, 1.2, 2.6], giro: .5, abre: .4, explode: .6, fluxo: 1.0, freq: .5, lasca: .10 }; t = fila.t; if (fila.t >= 1) { F.palavra.tex.dispose(); F.palavra = fila.nova; fila.nova = null; const k = fila.ultima.normalize('NFD').replace(/[^A-Z0-9]/g, ''); resp.textContent = RESP[k] || 'Feito.'; guardar.hidden = false; som.baque(1, .9); choque = 1; } }
    ligarFormas(A, B, p); U.uT.value = t; U.uTempo.value = T; const chave = p.a + p.b; const dT = chave === passAntes ? Math.abs(t - tAntes) : 0;
    if (chave === passAntes && !fila.nova) { if (tAntes < .955 && t >= .955 && !B.solto) { som.baque(p.b === 'porta' || p.b === 'rosto' ? 1 : .75, { bloco: .8, cadeira: 1.15, mao: 1, coracao: .7, porta: .62, rosto: .72 }[p.b] || 1); tremor = 1; choque = Math.max(choque, .6); } if (tAntes < .05 && t >= .05 && !A.solto) som.baque(.45, 1.5); if (tAntes > .955 && t <= .955 && !B.solto) som.baque(.35, 1.6); }
    passAntes = chave; tAntes = t; energia = amort(energia, dt > 0 ? clamp(dT / dt * 1.7) : 0, dT > 0 ? 9 : 3.2, dt); const sino = A.solto || B.solto ? (A.solto ? 1 - suave(.6, 1, t) : suave(0, .3, t)) * .75 : suave(0, .25, t) * suave(1, .8, t);
    /* coração */
    const vivo = p.a === 'coracao' ? 1 - suave(0, .12, t) : p.b === 'coracao' ? suave(.92, 1, t) : 0; let bate = 0; if (vivo > 0) { const f0 = fase; fase += dt * .92; const f = fase % 1; if (Math.floor(fase) !== Math.floor(f0) || fase === f0) som.batida(vivo); bate = (Math.exp(-((f - .06) ** 2) / .0016) + .55 * Math.exp(-((f - .33) ** 2) / .0022)) * vivo; }
    if (p.a === 'coracao') U.uBate.value = -.30 * bate; else { U.uBate.value = 0; } if (p.b === 'coracao' && vivo) { U.uTA.value = F.coracao.tex; U.uMA.value.copy(F.coracao.m); U.uN.value.set(F.coracao.nt, F.coracao.nt, N, 0); U.uEscA.value = F.coracao.escala; U.uT.value = vivo > .999 ? 0 : t; if (vivo > .999) U.uBate.value = -.30 * bate; else { U.uTA.value = A.tex; U.uMA.value.copy(A.m); U.uN.value.set(A.nt, B.nt, N, 0); U.uEscA.value = A.escala; } }
    /* câmera: percurso, respiração, cursor */
    px = amort(px, toque || calmo ? 0 : pt.x, 2.4, dt); py = amort(py, toque || calmo ? 0 : pt.y, 2.4, dt); pt.vel *= Math.exp(-3.2 * dt); tremor = Math.max(0, tremor - dt * 2.2); choque = Math.max(0, choque - dt * .9); const ret = clamp(1.28 / cam.aspect, 1, 1.72), afa = lerp(1, 1.24, (ret - 1) / .72);
    a.set(S.cx, S.cy, S.cz); b.set(S.ax, S.ay, S.az); const dist = a.distanceTo(b); if (x < 2 || x > 9 && x < 17.6) { const k = x > 8 && x < 18 ? afa * 1.05 : afa; a.sub(b).multiplyScalar(k).add(b); a.y = Math.max(a.y, 1.0); }
    const bal = calmo ? 0 : 1, am = clamp(dist * .05, .06, .55); cam.position.copy(a); cam.fov = 2 * Math.atan(Math.tan(S.fov * Math.PI / 360) * ret) * 180 / Math.PI; cam.up.set(0, 1, 0); cam.lookAt(b); cam.translateX(px * am + Math.sin(T * .31) * .035 * bal); cam.translateY(py * am * .55 + Math.sin(T * .43 + 1) * .03 * bal); if (cam.position.y < .5) cam.position.y = .5; if (!poco) cam.position.x = clamp(cam.position.x, -9.8, 9.8);
    if (cam.aspect < 1 && x > 8.8 && x < 17.6) b.y -= dist * .10; if (cam.aspect < 1 && x > 20.6 && x < 23) b.y -= 1.5; if (cam.aspect > 1.05) { const dv = desvio(x) * dist * .205 * Math.min(1, cam.aspect / 1.6); if (dv > .001) b.addScaledVector(sc.setFromMatrixColumn(cam.matrix, 0), -dv); } cam.lookAt(b); const tr = (tremor * tremor * .012 + rompe * .006 + energia * .0015) * bal; cam.rotation.z += Math.sin(T * 47) * tr * .5 + px * -.006; cam.rotation.x += Math.sin(T * 53 + 2) * tr; cam.rotation.y += Math.sin(T * 41 + 4) * tr; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cen.salao.visible = !poco; cen.poco.visible = S.cz < -29.6; cen.letras.position.y = S.letras; cen.letras.visible = S.letras < 18; cen.gomos[0].visible = S.cz < Z + 12.5; cen.ceu.material.color.setRGB(.80, .90, 1).multiplyScalar(1.5 * S.frio * (1 - .7 * suave(26, 27.2, x)));
    /* cursor sobre a matéria */
    ndc.set(pt.x, pt.y); raio.setFromCamera(ndc, cam); U.uLente.value.set(cam.position.x, cam.position.y, cam.position.z, x > 18.6 && x < 20.4 ? 1.4 : 2.1); cam.getWorldDirection(U.uRaioC.value); U.uRaioO.value.copy(raio.ray.origin); U.uRaioD.value.copy(raio.ray.direction); const alvo = centro(t > .5 ? B : A, sonda); const ds = Math.max(.5, a.copy(alvo).sub(raio.ray.origin).dot(raio.ray.direction)), livre = !(A.solto && t < .5) && !(B.solto && t > .5); const forte = pt.dentro && !toque ? .34 + Math.min(.75, pt.vel * .9) : pt.preso ? .5 : 0; U.uToque.value.x = clamp(ds * .055, .16, .75); U.uToque.value.y = amort(U.uToque.value.y, livre ? forte : 0, 5, dt); U.uToque.value.z = clamp(ds * .09, .16, 1.0);
    rt_ += dt; if (pt.vel > .12 && rt_ > .07 && livre) { rt_ = 0; const r = rastro[ri = (ri + 1) % 4]; r.p.copy(raio.ray.origin).addScaledVector(raio.ray.direction, ds - U.uToque.value.x); r.f = Math.min(.8, pt.vel * .7); } rastro.forEach((r, j) => { r.f *= Math.exp(-1.7 * dt); U.uRastro.value[j].set(r.p.x, r.p.y, r.p.z, r.f); });
    /* segurar para romper */
    const pode = (t === 0 || t === 1) && livre && !fila.nova; rompe = pt.preso && pode ? Math.min(1, rompe + dt / 1.5) : amort(rompe, 0, 3.4, dt); if (rompe < .002) rompe = 0; if (pt.preso && pode && rompeAntes < .02 && rompe >= .02) { U.uRompeC.value.copy(raio.ray.origin).addScaledVector(raio.ray.direction, ds * .9); som.baque(.5, 1.5); } if (rompeAntes > .10 && rompe <= .10 && !pt.preso) { som.baque(1, .85); tremor = 1; choque = 1; } rompeAntes = rompe; U.uRompe.value = rompe; U.uEstouro.value = clamp(alvo.distanceTo(cam.position) * .085, .45, 1.15);
    const seg = $('.segure'); if (seg.classList.contains('on')) { seg.style.setProperty('--r', rompe.toFixed(2)); const s = seg.lastElementChild, tx = rompe > .55 ? s.dataset.preso : s.dataset.solto; if (s.textContent !== tx) s.textContent = tx; }
    /* porta */
    const vao = suave(18.55, 19.5, x) * 5.4; if (p.a === 'porta' || p.b === 'porta' && t >= .999) { U.uBuraco.value = vao; if (vao > 0) U.uBuracoC.value.set(0, 5.2, -27.2); } else U.uBuraco.value = 0; if (p.b === 'porta' && t >= .999) { U.uTA.value = B.tex; U.uMA.value.copy(B.m); U.uN.value.set(B.nt, B.nt, N, 0); U.uEscA.value = B.escala; U.uT.value = 0; }
    U.uOnda.value = calmo ? 0 : 1 + T * .055; 
    /* grão */
    const gv = suave(5.7, 6.5, x) * (1 - suave(7.9, 8.25, x)); grao.grupo.visible = gv > .001; if (gv > .001) { const lado = cam.aspect < 1 ? 0 : .16; grao.grupo.position.set(lado, cam.aspect < 1 ? 7.1 : 7.0, -16.05); grao.grupo.scale.setScalar(.052 * lerp(.2, cam.aspect < 1 ? .82 : 1, gv)); grao.grupo.rotation.set(-.35 + py * .55 + Math.sin(T * .3) * .05 * bal, -.75 + (x - 6) * 1.15 + px * .75, .18 + Math.sin(T * .23) * .04 * bal); }
    /* luzes */
    const cor = corFeixe(x); CU.uFeixeCor.value.copy(vermelho).lerp(claro, cor); const bx = 0, bz = poco ? lerp(Z, Z - 5.5, suave(26.4, 27.2, x)) : 0, alt = poco ? 74 : 44; feixe.color.copy(CU.uFeixeCor.value); const fim = suave(26.6, 27.4, x); feixe.intensity = S.feixe * lerp(4.3, poco ? 2.4 : 3.2, cor) * (1 + 1.6 * fim); feixe.position.set(bx, alt, bz); feixe.target.position.set(bx, 0, bz); feixe.angle = Math.min(1.2, Math.atan(S.raio / alt) * 1.04); feixe.shadow.camera.near = 8; feixe.shadow.camera.far = alt + 1; feixe.target.updateMatrixWorld();
    CU.uFeixe.value.set(bx, 0, bz); CU.uFeixeP.value.set(S.raio, alt, 1, .80); CU.uFeixeCor.value.multiplyScalar(S.feixe * lerp(4.0, poco ? 1.5 : 2.4, cor)); if (poco) CU.uG0.value.copy(vermelho).multiplyScalar(S.fundo * 1.5); else CU.uG0.value.copy(vermelho).lerp(claro, cor).multiplyScalar(S.feixe * lerp(1.15, .7, cor)); CU.uG1.value.setRGB(.74, .87, 1.0).multiplyScalar(S.frio * (poco ? .55 : .42)); CU.uG2.value.copy(poco ? claro : vermelho).multiplyScalar(poco ? S.frio * .55 : S.fundo * 1.25); CU.uTempo.value = T; CU.uCam.value.copy(cam.position);
    frio.intensity = S.frio * .9; fundo.intensity = (poco ? S.fundo * 1.2 : S.fundo * 1.5); fundo.position.set(.45, .25, -1); if (poco) { fundo.position.set(.7, -.35, -.5); frio.position.set(lerp(-.45, -.8, fim), lerp(1, .75, fim), lerp(.5, 1, fim)); frio.intensity *= 1 + 3.2 * fim; } else frio.position.set(-.55, .7, .6);
    for (const [m, g] of [[cen.eS, 0], [cen.eP, 1]]) { const u = m.uniforms; if (!g) { u.uC0.value.setRGB(.75, .88, 1).multiplyScalar(1.4 * S.frio); u.uC1.value.setRGB(.62, .90, 1).multiplyScalar(1.1); u.uC2.value.copy(vermelho).multiplyScalar(9 * S.fundo); } else { u.uC0.value.setRGB(.80, .92, 1).multiplyScalar(5 * S.frio); u.uC2.value.copy(vermelho).multiplyScalar(14 * S.fundo); } }
    /* dia projetado */
    const d = DIAS.find(d => x >= d[1] && x <= d[2]); const gi = d ? S.gobo * suave(d[1], d[1] + .3, x) * (1 - suave(d[2] - .3, d[2], x)) : 0; if (d) { projetar(d[0]); CU.uGoboP.value.fromArray(mira(d)); } CU.uGoboCor.value.setRGB(1, .93, .88).multiplyScalar(gi * (.95 + (calmo ? 0 : .05 * Math.sin(T * 23) * Math.sin(T * 3.1))));
    ambiente(agora, S, alvo.y < 1.5 ? alvo.setY(2) : alvo, poco); mat.envMapIntensity = grao.mat.envMapIntensity = 1.0;
    /* névoa e brilho pontual */
    VU.uSombra.value = CU.uSombra.value = feixe.shadow.map?.texture || null; VU.uSombraM.value = CU.uSombraM.value = feixe.shadow.matrix; VU.uFeixe.value.copy(CU.uFeixe.value); VU.uFeixeCor.value.set(CU.uFeixeCor.value.r, CU.uFeixeCor.value.g, CU.uFeixeCor.value.b).multiplyScalar(lerp(1, .5, cor)); VU.uFeixeP.value.copy(CU.uFeixeP.value); VU.uTeto.value = poco ? 57 : 30; VU.uDens.value = S.nevoa; VU.uNeblina.value.set(.013 * S.frio + .008 * S.fundo, .0155 * S.frio, .0185 * S.frio);
    const P4 = VU.uPt.value, C4 = VU.uPtC.value; if (!poco) { P4[0].set(0, 6, -29, 2.5); C4[0].set(1, .028, .018).multiplyScalar(.20 * S.fundo); P4[1].set(-8.6, 21, 7, 2.5); C4[1].set(.6, .8, 1).multiplyScalar(.16 * S.frio); P4[2].set(0, 1.2, 0, 1.2); C4[2].set(lerp(1, .5, cor), lerp(.028, .56, cor), lerp(.018, .62, cor)).multiplyScalar(.06 * S.feixe); P4[3].set(0, 0, 0, 0); } else { P4[0].set(0, 54, Z, 8); C4[0].set(.6, .8, 1).multiplyScalar(.85 * S.frio); P4[1].set(0, .3, Z, 5); C4[1].set(1, .03, .02).multiplyScalar(.42 * S.fundo); P4[2].w = P4[3].w = 0; }
    /* fecho */
    const foc = gv > .5 ? cam.position.distanceTo(grao.grupo.position) : x > 2.4 && x < 6 ? 6.5 : ds; FU.uFocoD.value = amort(FU.uFocoD.value, foc, 6, dt || 1); FU.uFocoF.value = S.foco * (nivel === 'leve' ? .8 : 1); if (abertura >= 0) abertura += dt; const ab = calmo ? 1 : suave(0, 2.6, abertura); FU.uExp.value = 1.18 * S.exp * lerp(.0, 1, ab); FU.uAberr.value = .5 + energia * .5 + rompe * .7 + choque * .8; FU.uBr.value = .085 + choque * .05; FU.uChoque.value.set(.5, .5, (1 - choque) * 1.1, choque * .8 * bal); const cl = suave(19.35, 19.72, x) * (1 - suave(19.76, 20.3, x)); FU.uClarao.value.set(1.5 * cl, .03 * cl, .02 * cl); FU.uEscuro.value = suave(19.5, 19.74, x) * (1 - suave(19.78, 20.5, x)) * .78;
    /* desenhar */
    R.info.reset(); const pisos = cen.pisos; if (nq % (nivel === 'leve' ? 2 : 1) === 0 || nq < 4) esp.render(R, cena, cam, pisos); pos.render(cena, cam, T, nq); if (querFoto) foto();
    som.quadro({ energia, sino, m: t, rompe, poco: poco ? 1 : 0, porta: suave(18.4, 19.4, x) * (1 - suave(19.7, 20.4, x)), silencio: vivo }); falar(x);
    if (nq % 3 === 0 && som.on) { const n = som.nivel, dd = som.dd ||= new Uint8Array(64); n.getByteFrequencyData(dd); [...btSom.children].forEach((e, j) => e.style.setProperty('--v', (Math.pow(dd[[2, 4, 8, 15, 28][j]] / 255, 1.4)).toFixed(2))); }
  }
  return { quadro, pos, esp, feixe, mesh, R, U, S, cam, cena, cen, F, tamanho, pt, get esc() { return esc; }, qualidade(v) { esc = v; tamanho(); }, info: () => R.info.render, estado: () => ({ x: xAtual, rompe, energia, esc, nivel, N }) };
}

/* ---------- ligar ---------- */
const xDaPagina = () => clamp(scrollY / VH, 0, INICIO.fim - 1);
(async () => {
  if (Q.has('sem3d')) return sem3d();
  try {
    if (!document.createElement('canvas').getContext('webgl2') || typeof DecompressionStream === 'undefined') return sem3d(new Error('navegador sem suporte'));
    const M = await montar(); window.__ligou = true; medir(); falar(0);
    for (const x of [0, 3, 7, 13, 18.8, 21, 27.6]) { M.quadro(.016, x, performance.now()); avanca(); await new Promise(r => setTimeout(r)); } M.quadro(1, 0, performance.now()); barra.style.setProperty('--c', 1); corpo.classList.remove('carregando');
    $('.escolha').hidden = false; $('#com-som').addEventListener('click', () => entrar(true)); $('#sem-som').addEventListener('click', () => entrar(false)); if (Q.has('teste')) { window.__v = M; window.__som = som; window.__entrar = entrar; window.__lenis = lenis; if (Q.has('direto')) entrar(false); } else $('#com-som').focus({ preventScroll: true });
    let ant = performance.now(), soma = 0, n = 0, calor = 0; const manual = Q.has('manual');
    const laco = t => { if (!manual) requestAnimationFrame(laco); const dt = clamp((t - ant) / 1000, 0, .05); const bruto = t - ant; ant = t; if (document.hidden || !corpo.classList.contains('aberto')) return; lenis?.raf(t); M.quadro(dt, xDaPagina(), t);
      if (corpo.classList.contains('aberto') && bruto < 200) { soma += bruto; if (++n === 70) { const m = soma / n; soma = n = 0; if (m > 21 && M.esc > .56 && ++calor > 1) { calor = 0; M.qualidade(M.esc * .84); } } } };
    requestAnimationFrame(laco); window.__laco = laco;
  } catch (e) { sem3d(e); if (Q.has('teste')) window.__erro = e.stack; }
})();
