/* Palavra digitada -> letras maciças cortadas em triângulos, no mesmo formato das outras peças. */
import * as THREE from 'three';
import { empacotar, octa } from './carga.js';
import { sorteio } from './util.js';
const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
function contornos(txt) {
  const H = 260, pad = 12; cv.width = 8; cv.height = 8; const fonte = `900 ${H}px Anybody`; cx.font = fonte; if ('fontStretch' in cx) cx.fontStretch = 'ultra-expanded'; const mt = cx.measureText(txt), w = Math.ceil(mt.width) + pad * 2, asc = Math.ceil(mt.actualBoundingBoxAscent), des = Math.ceil(mt.actualBoundingBoxDescent), h = asc + des + pad * 2;
  cv.width = w; cv.height = h; cx.font = fonte; if ('fontStretch' in cx) cx.fontStretch = 'ultra-expanded'; cx.fillStyle = '#fff'; cx.fillText(txt, pad, pad + asc); const d = cx.getImageData(0, 0, w, h).data, v = (x, y) => d[(y * w + x) * 4 + 3] / 255;
  // marching squares com interpolação; segmentos ligados pela aresta da grade
  const seg = new Map(), ch = (a, b) => a + '|' + b, P = new Map(); const pt = (x0, y0, x1, y1) => { const k = ch(y0 * w + x0, y1 * w + x1); if (!P.has(k)) { const a = v(x0, y0), b = v(x1, y1), t = (.5 - a) / (b - a || 1e-6); P.set(k, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]); } return k; };
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
    const a = v(x, y) > .5, b = v(x + 1, y) > .5, c = v(x + 1, y + 1) > .5, e = v(x, y + 1) > .5, k = a * 1 + b * 2 + c * 4 + e * 8; if (k === 0 || k === 15) continue;
    const T = () => pt(x, y, x + 1, y), R = () => pt(x + 1, y, x + 1, y + 1), B = () => pt(x, y + 1, x + 1, y + 1), L = () => pt(x, y, x, y + 1), l = (p, q) => seg.set(p, q);
    // sentido fixo: cheio à direita de quem anda
    switch (k) { case 1: l(T(), L()); break; case 2: l(R(), T()); break; case 3: l(R(), L()); break; case 4: l(B(), R()); break; case 5: l(T(), L()); l(B(), R()); break; case 6: l(B(), T()); break; case 7: l(B(), L()); break; case 8: l(L(), B()); break; case 9: l(T(), B()); break; case 10: l(R(), T()); l(L(), B()); break; case 11: l(R(), B()); break; case 12: l(L(), R()); break; case 13: l(T(), R()); break; case 14: l(L(), T()); break; }
  }
  const laços = []; while (seg.size) { const ini = seg.keys().next().value; let k = ini; const a = []; while (seg.has(k)) { a.push(P.get(k)); const n = seg.get(k); seg.delete(k); k = n; } if (a.length > 8) laços.push(a); }
  // simplifica: Douglas-Peucker em laço fechado
  const dp = (p, tol) => { const f = p.length, m = new Uint8Array(f); let far = 0, md = 0; for (let i = 0; i < f; i++) { const q = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (q > md) { md = q; far = i; } } m[0] = m[far] = 1; const pilha = [[0, far], [far, f]]; while (pilha.length) { const [i, j] = pilha.pop(), a = p[i], b = p[j % f], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; let best = tol, bi = -1; for (let q = i + 1; q < j; q++) { const e = Math.abs((p[q][0] - a[0]) * dy - (p[q][1] - a[1]) * dx) / l; if (e > best) { best = e; bi = q; } } if (bi > 0) { m[bi] = 1; pilha.push([i, bi], [bi, j]); } } return p.filter((_, i) => m[i]); };
  return { laços: laços.map(l => dp(l, .7).map(q => new THREE.Vector2(q[0] - w / 2, h / 2 - q[1]))), w: w - pad * 2, h: asc + des };
}
export function palavra(txt, N, largMax, altMax) {
  const { laços, w, h } = contornos(txt); if (!laços.length) return null; const e = Math.min(largMax / w, altMax / h), prof = Math.min(1.05, h * e * .42), rnd = sorteio(txt.length * 31 + txt.charCodeAt(0));
  const area = l => THREE.ShapeUtils.area(l); const maior = laços.reduce((a, l) => Math.abs(area(l)) > Math.abs(area(a)) ? l : a), sinal = Math.sign(area(maior)), fora = laços.filter(l => Math.sign(area(l)) === sinal), dentro = laços.filter(l => Math.sign(area(l)) !== sinal);
  const contem = (l, p) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i].y > p.y) !== (l[j].y > p.y) && p.x < (l[j].x - l[i].x) * (p.y - l[i].y) / (l[j].y - l[i].y) + l[i].x) c = !c; return c; };
  const V = [], T = [];   // T: a, b, c, tipo (0 frente, 1 lado)
  for (const f0 of fora) {
    const f = area(f0) < 0 ? f0.slice().reverse() : f0, fu = dentro.filter(b => contem(f, b[0])).map(b => area(b) > 0 ? b.slice().reverse() : b), base = V.length, todos = [f, ...fu].flat(); todos.forEach(p => V.push([p.x * e, p.y * e, prof / 2]));
    for (const t of THREE.ShapeUtils.triangulateShape(f, fu)) T.push([base + t[0], base + t[1], base + t[2], 0]);
    let o = 0; for (const l of [f, ...fu]) { const n = l.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = V.length, p = l[i], q = l[j]; V.push([p.x * e, p.y * e, prof / 2], [q.x * e, q.y * e, prof / 2], [p.x * e, p.y * e, -prof / 2], [q.x * e, q.y * e, -prof / 2]); T.push([a, a + 2, a + 1, 1], [a + 1, a + 2, a + 3, 1]); } o += n; }
  }
  // corte pela aresta mais longa até chegar perto de N (a face de trás é cópia da frente)
  const len = (a, b) => Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1], V[a][2] - V[b][2]); let ar = 0; for (const t of T) { const [a, b, c] = t.map(i => V[i]); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; ar += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 * (t[3] ? 1 : 2); }
  /* nenhum triângulo pode sobrar: se passar de N, recomeça com aresta maior */
  let lim = Math.sqrt(ar / N * 2.31) * 1.42, F, L; const V0 = V.length;
  for (let tent = 0; tent < 6; tent++) { V.length = V0; F = T;
  for (let it = 0; it < 30; it++) {
    const meio = new Map(), k = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a, marca = new Set(); const longa = F.map(t => { const l = [len(t[0], t[1]), len(t[1], t[2]), len(t[2], t[0])], i = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2; if (l[i] > lim) marca.add(k(t[i], t[(i + 1) % 3])); return i; });
    if (!marca.size) break; for (let mud = true; mud;) { mud = false; F.forEach((t, j) => { const q = k(t[longa[j]], t[(longa[j] + 1) % 3]); if (!marca.has(q) && (marca.has(k(t[0], t[1])) || marca.has(k(t[1], t[2])) || marca.has(k(t[2], t[0])))) { marca.add(q); mud = true; } }); }
    const md = (a, b) => { const q = k(a, b); if (!marca.has(q)) return -1; if (!meio.has(q)) { const w = .4 + rnd() * .2, A = V[Math.min(a, b)], B = V[Math.max(a, b)]; meio.set(q, V.length); V.push([A[0] * w + B[0] * (1 - w), A[1] * w + B[1] * (1 - w), A[2] * w + B[2] * (1 - w)]); } return meio.get(q); };
    const nv = []; F.forEach((t, j) => { const i = longa[j], a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], p = md(a, b); if (p < 0) { nv.push(t); return; } const q = md(b, c), r = md(c, a), s = t[3]; r >= 0 ? nv.push([a, p, r, s], [r, p, c, s]) : nv.push([a, p, c, s]); q >= 0 ? nv.push([p, b, q, s], [p, q, c, s]) : nv.push([p, b, c, s]); }); F = nv;
  }
  L = []; for (const t of F) { L.push([V[t[0]], V[t[1]], V[t[2]]]); if (!t[3]) { const z = i => [V[i][0], V[i][1], -prof / 2]; L.push([z(t[0]), z(t[2]), z(t[1])]); } }
  if (L.length <= N) break; lim *= Math.sqrt(L.length / N) * 1.04; }
  // ordem: da esquerda para a direita em faixas, para o enxame chegar junto
  const c = L.map(t => (t[0][0] + t[1][0] + t[2][0]) / 3 * 1.0 + (t[0][1] + t[1][1] + t[2][1]) / 3 * .25), id = L.map((_, i) => i).sort((a, b) => c[a] - c[b]), nt = Math.min(N, L.length), pos = new Float32Array(nt * 9), ex = new Uint32Array(nt * 3);
  for (let n = 0; n < nt; n++) { const t = L[id[n]], u = t[1].map((x, i) => x - t[0][i]), v = t[2].map((x, i) => x - t[0][i]), o = octa(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); for (let k = 0; k < 3; k++) { pos.set(t[k], n * 9 + k * 3); ex[n * 3 + k] = empacotar(o[0], o[1], 1, .5); } }
  return { nome: 'palavra', nt, pos, ex, larg: w * e, alt: h * e };
}
