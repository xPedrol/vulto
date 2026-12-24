/* A marca do cursor na pele do metal. É um mapa de calor visto da câmera: o cursor pinta o caminho inteiro entre um quadro e outro,
   e cada ponto sobe e esfria no próprio tempo. Assim, por mais rápido que o mouse passe, a pele sempre assenta aos poucos.
   O mapa anda junto com a peça (é centrado nela), para a marca não escorregar quando a câmera respira. */
import * as THREE from 'three';
const L = 160, A = 96, VAO = 1.5, SOBE = 18, ESFRIA = 2.4;   // células; quanto da tela cobre para cada lado do centro da peça; por segundo
export class Toque {
  constructor() {
    this.alvo = new Float32Array(L * A); this.pele = new Float32Array(L * A); this.meio = new Uint16Array(L * A); this.antes = null; this.quieto = true;
    this.tex = new THREE.DataTexture(this.meio, L, A, THREE.RedFormat, THREE.HalfFloatType); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; this.tex.needsUpdate = true;
  }
  /* x, y: cursor em relação ao centro da peça, em -1..1 da tela; raio em meias alturas de tela; força 0 = sem cursor */
  quadro(dt, x, y, forca, raio, aspecto) {
    if (forca <= 0) this.antes = null; if (forca <= 0 && this.quieto) return;
    const { alvo, pele, meio } = this, esfria = Math.exp(-ESFRIA * dt), sobe = 1 - Math.exp(-SOBE * dt); let maior = 0;
    for (let i = 0; i < alvo.length; i++) alvo[i] *= esfria;
    if (forca > 0) {
      const p = this.antes || [x, y], ax = p[0] * aspecto, ay = p[1], bx = x * aspecto - ax, by = y - ay, bb = bx * bx + by * by || 1e-9, m = raio * 2.4, r2 = raio * raio;
      const col = v => (v / VAO + 1) * .5 * L - .5, lin = v => (v / VAO + 1) * .5 * A - .5;
      const i0 = Math.max(1, Math.floor(col(Math.min(p[0], x) - m / aspecto))), i1 = Math.min(L - 2, Math.ceil(col(Math.max(p[0], x) + m / aspecto))), j0 = Math.max(1, Math.floor(lin(Math.min(p[1], y) - m))), j1 = Math.min(A - 2, Math.ceil(lin(Math.max(p[1], y) + m)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const qx = ((i + .5) / L * 2 - 1) * VAO * aspecto - ax, qy = ((j + .5) / A * 2 - 1) * VAO - ay, k = Math.min(1, Math.max(0, (qx * bx + qy * by) / bb)), dx = qx - bx * k, dy = qy - by * k, v = forca * Math.exp(-(dx * dx + dy * dy) / r2), n = j * L + i;
        if (v > alvo[n]) alvo[n] = v;
      }
      this.antes = [x, y];
    }
    for (let i = 0; i < pele.length; i++) { const v = pele[i] += (alvo[i] - pele[i]) * sobe; if (v > maior) maior = v; }
    this.quieto = maior < .002; if (this.quieto) { alvo.fill(0); pele.fill(0); meio.fill(0); } else for (let i = 0; i < pele.length; i++) meio[i] = pele[i] < 1e-4 ? 0 : THREE.DataUtils.toHalfFloat(pele[i]);
    this.tex.needsUpdate = true;
  }
}
export const PEGADA = VAO;
