/* O percurso inteiro numa régua só. x = rolagem em alturas de tela. */
import { trilha, suave } from './util.js';
import { POCO_Z as Z } from './cenario.js';
export const SECOES = { salao: 2.2, materias: 3.8, grao: 2.4, registro: 11, rosto: 3.6, luz: 3, volta: 3.9 };
export const INICIO = (() => { const o = {}; let a = 0; for (const [k, v] of Object.entries(SECOES)) { o[k] = a; a += v; } o.fim = a; return o; })();

//        x      câmera               alvo                 fov  feixe frio fundo raio  névoa exp  foco letras gobo
const C = [
  [0.00,   0, 2.3, 27,           0, 7.4, -8,           44,  1.0, .70, .95, 3.0, .010, 1.12, 0,   0, 0],
  [0.80,  -1.0, 2.2, 18.5,       0, 6.6, -6,           44,  1.1, .55, .95, 3.0, .011, 1.0, 0,   3, 0],
  [1.45,  -1.7, 2.6, 9.6,        0.1, 4.0, 0,          42,  1.3, .50, .8,  3.0, .011, 1.0, .5,  16, 0],
  [2.05,  -1.15, 5.0, 3.9,       0, 5.35, 0,           40,  1.1, .62, .7,  3.0, .009, 1.0, 1.0, 20, 0],
  [2.45,  -1.05, 5.1, 3.7,       0, 5.35, 0,           42,  .95, .70, .7,  3.0, .009, 1.0, .55, 20, 0],
  [3.40,   0.7, 5.6, .5,         0.2, 5.9, -12,        52,  .8, .8,  .9, 3.0, .012, 1.0, .8, 20, 0],
  [4.60,  -0.6, 6.4, -6,         0, 6.6, -22,          52,  .6,  .75, 1.5, 3.0, .016, 1.0, 1.2, 20, 0],
  [5.60,  -0.2, 6.9, -10.5,      0, 7.0, -24,          48,  .4,  .75, 1.6, 3.0, .016, 1.0, 1.6, 20, 0],
  [6.70,   0, 7, -14.4,          0, 7, -20.5,          34,  .3,  1.0, 1.3, 3.0, .014, 1.0, 2.6, 20, 0],
  [7.75,   0, 7, -14.4,          0, 7, -20.5,          34,  .3,  1.0, 1.3, 3.0, .014, 1.0, 2.6, 20, 0],
  [8.35,   0.6, 5.6, -4,         0, 5.6, -18,          48,  .8,  .7,  1.0, 3.0, .012, 1.0, 1.0, 20, 0],
  [9.10,   4.2, 1.7, 9.2,        0, 3.2, -1,           42,  1.0, .62, .45, 3.2, .010, 1.0, .5,  20, 1],
  [9.95,   3.0, 1.9, 9.8,        -.2, 3.4, -1,         42,  1.0, .62, .45, 3.2, .010, 1.0, .5,  20, 1],
  [10.45,  -.6, 1.3, 10.4,       .2, 2.4, 0,           44,  1.2, .55, .5,  3.2, .010, 1.0, .5,  20, .3],
  [10.95, -3.4, 1.35, 9.4,       1.0, 2.6, 0,          40,  1.0, .30, .22,  3.2, .009, 1.0, .6,  20, 1],
  [11.75, -4.3, 1.5, 8.6,        .9, 2.7, 0,           40,  1.0, .30, .22,  3.2, .009, 1.0, .6,  20, 1],
  [12.25, -1.0, 2.0, 9.8,        0, 3.6, 0,            44,  1.5, .5,  .7,  3.0, .011, 1.0, .5,  20, .3],
  [12.75,  1.0, 2.2, 7.6,        1.3, 3.75, 0,         42,  .85, 1.1, .5,  2.7, .009, 1.0, .9,  20, 1],
  [13.55,  1.9, 3.0, 6.6,        1.25, 4.0, 0,         42,  .85, 1.1, .5,  2.7, .009, 1.0, .9,  20, 1],
  [14.05,  1.5, 3.6, 7.6,        0, 3.9, 0,            44,  1.1, .4,  .7,  2.6, .010, 1.0, .7,  20, .3],
  [14.55, -1.0, 3.3, 6.3,        -1.15, 3.95, 0,       42,  1.0, .62, .6,  2.4, .010, 1.0, 1.2, 20, 1],
  [15.45, -1.8, 3.6, 5.8,        -1.10, 4.0, 0,        42,  1.0, .62, .6,  2.4, .010, 1.0, 1.2, 20, 1],
  [15.95, -.6, 2.0, 8.8,         0, 3.6, 0,            44,  1.1, .4,  .6,  2.7, .010, 1.0, .5,  20, .3],
  [16.45,  0, 1.25, 8.7,         0, 4.25, 0,           44,  1.15, .34, .22, 2.5, .010, 1.0, .5,  20, 1],
  [17.25,  0, 1.35, 7.7,         0, 4.4, 0,            44,  1.15, .34, .22, 2.5, .010, 1.0, .5,  20, 1],
  [17.85,  .3, 3.0, 7.6,         0, 5.6, -20,          46,  .9, .5,  .55, 2.8, .010, 1.0, .3,  20, .4],
  [18.45,  0, 3.2, 3.0,          0, 5.9, -28,          46,  .4,  .62, .62, 3.0, .010, 1.0, .3,  20, 1],
  [19.00,  0, 3.4, -9,           0, 5.4, -28,          46,  .3,  .55, .85, 3.0, .011, 1.0, .3,  20, .5],
  [19.55,  0, 4.2, -23.5,        0, 4.6, -40,          50,  .2,  .4,  .9, 3.0, .016, 1.0, .3,  20, 0],
  [19.75,  0, 4.4, -29.5,        0, 4.7, Z,            54,  .2,  .4,  1.2, 5.0, .014, 1.0, .3,  20, 0],
  [20.35, -1.2, 4.9, Z + 13.5,   0, 7.6, Z,            54,  .55, .7,  .8,  5.5, .010, 1.0, .3,  20, 0],
  [20.90, -5.2, 5.4, Z + 10.0,   .1, 8.3, Z,           50,  .75, .8,  .85, 5.5, .009, 1.0, .5,  20, 0],
  [21.80, -3.6, 6.7, Z + 10.4,   0, 8.6, Z,            48,  .75, .8,  .85, 5.5, .009, 1.0, .5,  20, 0],
  [22.80, -1.7, 8.3, Z + 10.6,   0, 8.6, Z,            48,  .75, .8,  .85, 5.5, .009, 1.0, .5,  20, 0],
  /* a luz: no escuro a câmera vai para a frente do rosto e chega devagar, sem ninguém ver */
  [24.20, -1.2, 8.4, Z + 10.2,   0, 8.6, Z,            47,  .75, .8,  .85, 5.5, .009, 1.0, .4,  20, 0],
  [24.55,   0, 8.5, Z + 10.6,    0, 8.45, Z,           44,  .75, .8,  .85, 5.5, .007, 1.0, 0,   20, 0],
  [25.75,   0, 8.4, Z + 8.9,     0, 8.45, Z,           44,  .75, .8,  .85, 5.5, .007, 1.0, 0,   20, 0],
  /* a volta: o rosto se solta em brasas, elas passam, a câmera vira com elas e atravessa a porta no escuro */
  [26.12,  -1.2, 8.3, Z + 10.2,  .2, 8.3, Z,           48,  .9,  .3,  .5,  3.4, .009, 1.0, 0,   20, 0],
  [26.36,  -7.0, 7.9, Z + 12.5,  1, 7.4, Z + 14.5,      54,  .9,  .3,  .5,  3.4, .009, 1.0, 0,   20, 0],
  [26.60,  -3.2, 6.8, Z + 23,    .5, 6.2, Z + 50,     56,  1.1, .3,  .5,  3.2, .010, 1.0, 0,   20, 0],
  [26.88,  -1.0, 5.2, -27,       0, 5.0, 0,            54,  1.3, .35, .6,  3.0, .011, 1.0, 0,   20, 0],
  [27.25,  -7.6, 3.7, -9.5,      0, 4.6, 0,            50,  1.4, .45, .7,  3.0, .011, 1.0, .3,  20, 0],
  [27.65,  -8.4, 3.0, 4.5,       0, 4.2, 0,            46,  1.35, .5, .75, 3.0, .011, 1.0, .4,  20, 0],
  [28.05,  -3.4, 2.5, 13,        0, 4.9, -2,           44,  1.2, .55, .85, 3.0, .011, 1.0, .2,  12, 0],
  /* o último quadro é igual ao primeiro: dali a página recomeça sem corte */
  [28.75,   0, 2.3, 27,          0, 7.4, -8,           44,  1.0, .70, .95, 3.0, .010, 1.12, 0,   0, 0],
];
const col = i => trilha(C.map(c => c[0]), C.map(c => c[i])), T = Array.from({ length: 16 }, (_, i) => i ? col(i) : null);
const NOMES = [null, 'cx', 'cy', 'cz', 'ax', 'ay', 'az', 'fov', 'feixe', 'frio', 'fundo', 'raio', 'nevoa', 'exp', 'foco', 'letras'], gobo = col(16);
/* cor do feixe: 0 vermelho, 1 branco frio */
export const corFeixe = trilha([0, 10.05, 10.7, 11.8, 12.35, 19.6, 20.2, 24.5, 25, 31], [0, 0, 1, 1, 0, 0, 1, 1, 0, 0]);
/* quanto a mira sai para o lado, para o objeto dividir a tela com o texto */
export const desvio = trilha([0, 20.3, 20.9, 24.2, 24.5, 31], [0, 0, 1.15, 1.15, 0, 0]);
export function camera(x, o = {}) { for (let i = 1; i < 16; i++) o[NOMES[i]] = T[i](x); o.gobo = gobo(x); return o; }

/* Quem apaga a luz é a rolagem. As galerias do poço se desligam de cima para baixo, uma por vez, e o feixe vai por último.
   No salão, o feixe volta primeiro, e o resto da sala aparece depois. */
export const APAGA = [23.2, 23.45, 23.7, 23.95, 24.25], ACENDE = 27.0;
const desliga = (x, ...ks) => { let v = 1; APAGA.forEach((a, i) => { v = v + (ks[i] - v) * suave(a, a + .05, x); }); return v; };
export function luzes(x, o = {}) {
  o.frio = x < 26.3 ? desliga(x, .74, .48, .24, .05, 0) : suave(ACENDE + .15, ACENDE + 1, x); o.fundo = x < 26.3 ? desliga(x, .9, .7, .5, .3, 0) : suave(ACENDE + .1, ACENDE + .9, x); o.feixe = x < 26.3 ? desliga(x, 1, 1, 1, 1, 0) : suave(ACENDE, ACENDE + .07, x);
  o.corte = [99, 21, 14, 7, .5, -9][APAGA.filter(a => x > a + .025).length];   /* acima desta altura, nenhuma lâmpada acesa */ o.escuro = 1 - Math.max(o.frio, o.fundo, o.feixe); return o;
}
/* Os olhos abrem no escuro e fecham quando as lascas começam a se soltar */
export const OLHOS = [24.5, 25.7], FECHO = 28.55;
/* Passagens da matéria: cada uma com um modo próprio de se desfazer e se refazer */
const base = { ordem: [.8, .8], eixoA: [0, 1, 0], eixoB: [0, 1, 0], vento: [0, 0, 0], giro: 0, abre: 0, explode: 0, queda: 0, fluxo: 1, freq: .5, lasca: .075, tremor: 0 };
const P = (a, b, de, ate, m) => ({ a, b, de, ate, ...base, ...m });
export const PASSAGENS = [
  P('vulto', 'nuvem', 2.12, 3.75, { ordem: [.92, .3], eixoA: [.35, -1, .25], vento: [3.2, 1.4, 2.2], fluxo: 1.0, freq: .42, lasca: .085 }),          // erosão: o vento come de cima para baixo
  P('nuvem', 'bloco', 7.95, 9.20, { ordem: [.2, .75], eixoB: [0, 1, 0], fluxo: 1.0, freq: .42, lasca: .085 }),                                       // convergência
  P('bloco', 'cadeira', 9.95, 11.0, { ordem: [.9, .85], eixoA: [0, -1, 0], eixoB: [0, 1, 0], queda: 1, fluxo: .35, freq: .8, lasca: .085 }),           // queda: vira monte no chão e sobe
  P('cadeira', 'mao', 11.75, 12.8, { ordem: [.5, .9], giro: 5.2, abre: 1.5, fluxo: .8, freq: .6, lasca: .075 }),                                     // redemoinho
  P('mao', 'coracao', 13.55, 14.6, { ordem: [.85, .4], eixoA: [0, -1, 0], explode: 2.6, giro: -2.2, fluxo: .7, freq: .9, lasca: .07 }),               // rompe das pontas dos dedos para dentro
  P('coracao', 'vulto', 15.45, 16.5, { ordem: [.3, 1], explode: 1.2, giro: 2.4, abre: .9, fluxo: .7, freq: .7, lasca: .07, tremor: .03 }),            // montagem por camadas, do chão para cima
  P('vulto', 'porta', 17.25, 18.45, { ordem: [.8, .7], eixoA: [0, 0, -1], eixoB: [0, 1, 0], vento: [0, 2.4, 1.5], fluxo: 1.5, freq: .35, lasca: .10 }), // revoada até o fundo
  P('porta', 'rosto', 19.55, 20.95, { ordem: [.35, .8], eixoB: [0, 0, 1], vento: [0, 1.0, -4], fluxo: 1.5, freq: .35, lasca: .11 }),                 // corredeira pela porta
  P('rosto', 'vulto', 25.52, 28.0, { ordem: [.45, .85], eixoA: [0, .5, -1], eixoB: [0, 1, 0], vento: [0, 1.0, 5], giro: .9, abre: .3, fluxo: 1.2, freq: .4, lasca: .052 }),   // brasas: volta pela porta e remonta a figura do começo, dos pés à cabeça
];
export function materia(x) {
  let r = null, i = 0; for (; i < PASSAGENS.length; i++) { const p = PASSAGENS[i]; if (x < p.de) break; r = p; }
  if (!r) return { p: PASSAGENS[0], t: 0, i: 0 };
  const t = Math.min(1, (x - r.de) / (r.ate - r.de)); if (t >= 1 && i < PASSAGENS.length && x > (r.ate + PASSAGENS[i].de) / 2) return { p: PASSAGENS[i], t: 0, i }; return { p: r, t, i: i - 1 };
}
/* dias do registro: número projetado e posição da projeção (centro x, y, largura) */
/* [dia, começa, termina, onde na tela (x, y), altura na tela, x em que a mira é calculada] */
export const DIAS = [[1, 9.0, 10.2, .60, .30, .85, 9.5], [9, 10.8, 12.0, -.60, .22, .95, 11.35], [40, 12.6, 13.8, .48, .34, .78, 13.1], [41, 14.4, 15.7, -.48, .34, .78, 15.0], [97, 16.3, 17.6, 0, .52, .80, 16.9], [212, 17.6, 19.5, 0, .70, .42, 18.45]];
