/* O final: a hora escolhida decide a forma. Começa na hora de quem está vendo e anda com o relógio até a pessoa mexer. */
import { $ } from './util.js';
import { formaDaHora } from './roteiro.js';
const agora = () => { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h < 6 ? h + 24 : h; };
/* 21.67 -> "21h40" */
export const escrita = h => { const m = Math.round(h * 60) % 1440, a = Math.floor(m / 60), b = m % 60; return a + 'h' + (b ? String(b).padStart(2, '0') : ''); };
export const HORA = { v: agora(), solta: false, tocada: false };   // solta: a pessoa está arrastando
const FIM = 30 - 1 / 60;   // 5h59: às 6h já é manhã de novo
let ligada = false;
export function ligarHora() {
  if (ligada) return; ligada = true;
  const barra = $('#hora'), quando = $('#quando'), que = $('#que'), porque = $('#porque'), volta = $('#voltar-agora');
  const por = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  function mostrar() {
    const t = escrita(HORA.v), f = formaDaHora(HORA.v), uma = /^[01]h/.test(t);
    por(quando, HORA.tocada ? `${uma ? 'À' : 'Às'} ${t},` : `Agora ${uma ? 'é' : 'são'} ${t}.`); por(que, `${HORA.tocada ? 'ele é' : 'Ele é'} ${f.diz}.`); por(porque, f.porque);
    barra.style.setProperty('--h', ((HORA.v - 6) / 24).toFixed(4)); barra.setAttribute('aria-valuetext', `${t}, ${f.nome}`); if (!HORA.tocada) barra.value = HORA.v; volta.hidden = !HORA.tocada;
  }
  barra.addEventListener('input', () => { HORA.v = Math.min(FIM, +barra.value); HORA.tocada = true; mostrar(); });
  barra.addEventListener('pointerdown', () => { HORA.solta = true; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { HORA.solta = false; });
  barra.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 6, PageDown: -6 }[e.key]; if (!d) return; e.preventDefault(); HORA.v = Math.min(FIM, Math.max(6, (d > 0 ? Math.floor(HORA.v) : Math.ceil(HORA.v)) + d)); HORA.tocada = true; barra.value = HORA.v; mostrar(); });
  volta.addEventListener('click', () => { HORA.tocada = false; HORA.v = agora(); mostrar(); barra.focus({ preventScroll: true }); });
  setInterval(() => { if (!HORA.tocada) { HORA.v = agora(); mostrar(); } }, 15000); mostrar();
}
