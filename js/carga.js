import * as THREE from 'three';
const RAIZ = new URL('../', import.meta.url).href;
export const url = c => RAIZ + c;
async function abrir(nome) {
  const r = await fetch(url('modelos/' + nome + '.bin.gz')); if (!r.ok) throw new Error('modelo ' + nome + ' ' + r.status);
  let b = new Uint8Array(await r.arrayBuffer());
  if (b[0] === 0x1f && b[1] === 0x8b) b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return b;
}
const oct = (x, y, o) => { let z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; } const l = Math.hypot(x, y, z) || 1; o[0] = x / l; o[1] = y / l; o[2] = z / l; };

/* Peça feita de fragmentos: devolve posições, normais, oclusão e curvatura por canto de triângulo. */
export async function peca(nome) {
  const b = await abrir(nome), dv = new DataView(b.buffer, b.byteOffset); const nv = dv.getUint32(4, true), nt = dv.getUint32(8, true);
  const c = [12, 16, 20].map(o => dv.getFloat32(o, true)), m = dv.getFloat32(24, true); let o = 28;
  const planos = k => { const a = new Int16Array(nv * k), n = nv * k; for (let j = 0; j < k; j++) { let s = 0; for (let i = 0; i < nv; i++) { const q = j * nv + i; s = (s + (b[o + q] | b[o + n + q] << 8)) & 65535; a[i * k + j] = s << 16 >> 16; } } o += n * 2; return a; };
  const P = planos(3), O = planos(2);
  const bytes = () => { const a = new Uint8Array(nv); let s = 0; for (let i = 0; i < nv; i++) a[i] = s = (s + b[o + i]) & 255; o += nv; return a; };
  const A = bytes(), K = bytes(), n = nt * 3, I = new Uint32Array(n); let teto = 0;
  for (let i = 0; i < n; i++) { const v = teto - (b[o + i] | b[o + n + i] << 8 | b[o + 2 * n + i] << 16); I[i] = v; if (v === teto) teto++; }
  const pos = new Float32Array(n * 3), ex = new Uint32Array(n), nrm = new Float32Array(n * 3), t = [0, 0, 0], e = m / 32767;
  for (let i = 0; i < n; i++) {
    const v = I[i]; for (let j = 0; j < 3; j++) pos[i * 3 + j] = P[v * 3 + j] * e + c[j];
    oct(O[v * 2] / 32767, O[v * 2 + 1] / 32767, t); nrm.set(t, i * 3); ex[i] = empacotar(O[v * 2] / 32767, O[v * 2 + 1] / 32767, A[v] / 255, K[v] / 255);
  }
  return { nome, nt, pos, nrm, ex, centro: c, meia: m };
}
/* normal octaédrica 11+11 bits, oclusão 5, curvatura 5 */
export const empacotar = (x, y, a, k) => (Math.round((x * .5 + .5) * 2047) | Math.round((y * .5 + .5) * 2047) << 11 | Math.round(a * 31) << 22 | Math.round(k * 31) << 27) >>> 0;
export const octa = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); y = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; } return [x, y]; };

/* Malha fixa do cenário */
export async function malha(nome) {
  const b = await abrir(nome), dv = new DataView(b.buffer, b.byteOffset), nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), c = [12, 16, 20].map(o => dv.getFloat32(o, true)), m = dv.getFloat32(24, true); let o = 28;
  const f = (T, n) => { const a = new T(b.slice(o, o + n * T.BYTES_PER_ELEMENT).buffer); o += n * T.BYTES_PER_ELEMENT; return a; };
  const P = f(Int16Array, nv * 3), U = f(Uint16Array, nv * 2), N = f(Int8Array, nv * 4), I = f(Uint32Array, ni), g = new THREE.BufferGeometry(), p = new Float32Array(nv * 3), nn = new Float32Array(nv * 3), mt = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 3 + j] * m / 32767 + c[j]; nn[i * 3 + j] = N[i * 4 + j] / 127; } mt[i] = N[i * 4 + 3]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setAttribute('mt', new THREE.BufferAttribute(mt, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
export function textura(c, { repete = true, aniso = 8, mip = true } = {}) {
  return new Promise((ok, ruim) => new THREE.TextureLoader().load(url(c), t => {
    t.wrapS = t.wrapT = repete ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = aniso; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; ok(t);
  }, undefined, () => ruim(new Error('imagem ' + c))));
}
