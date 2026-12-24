# A lasca por dentro. O triângulo fica no plano XY, ponta para baixo; ímã, antena e anel saem no eixo +Y e o site posiciona.
# bash 3d/r.sh lasca.py <aro|tampa|ima|antena|anel|petala> [previa]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
K3 = math.sqrt(3)/2; R0, T0 = .812, .266   # raio inscrito e meia espessura
def tri(x, y): return np.maximum(y, np.abs(x)*K3-y*.5)
def lado(p, s): a = math.radians(90+120*s); return -p[0]*math.sin(a)+p[1]*math.cos(a), p[0]*math.cos(a)+p[1]*math.sin(a)      # ao longo da aresta, para fora
def canto(p, s): a = math.radians(-90+120*s); return -p[0]*math.sin(a)+p[1]*math.cos(a), p[0]*math.cos(a)+p[1]*math.sin(a)
def aro(p):   # a moldura: encaixes nos lados, boca dos ímãs nas pontas
    x, y, z = p; t = tri(x, y); az = np.abs(z); c = np.maximum.reduce([canto(p, s)[1] for s in range(3)])
    d = inter(inter(t-R0, c-1.33, .012), az-T0, .014)
    d = corte(d, np.maximum(t-.655, c-1.115), .010); d = corte(d, np.maximum(np.maximum(t-.700, c-1.19), .186-az), .008)      # vão e rebaixo das tampas
    for r in (.722, .752, .782): d = corte(d, np.maximum(np.abs(t-r)-.0055, .254-az), .003)
    d = corte(d, np.maximum(np.maximum(az-.030, R0-.018-t), c-1.20), .005)                                                         # friso na lateral
    for s in range(3):
        u, v = lado(p, s)
        d = corte(d, np.maximum(np.maximum(np.abs(u-.36)-.138, .715-v), az-.125), .008)                                          # fêmea
        d = np.minimum(d, inter(np.maximum(np.maximum(np.abs(u+.36)-.116, np.maximum(.70-v, v-.898)), az-.104), v-.898, .012))    # macho
        d = corte(d, np.maximum(np.sqrt((u+.36)**2+z**2)-.040, .874-v), .004); d = np.minimum(d, np.maximum(np.sqrt((u+.36)**2+z**2)-.026, np.abs(v-.86)-.028))
        for k in (-.92, -.62, 0, .62, .92):                                                                                         # parafusos na face
            q = np.sqrt((u-k)**2+(v-.752)**2); d = corte(d, np.maximum(q-.030, .240-az), .004); b = np.maximum(q-.022, np.abs(az-.236)-.022); b = corte(b, np.maximum(np.abs(u-k)-.004, .250-az), .002); d = np.minimum(d, b)
        d = np.minimum(d, np.maximum(np.maximum(np.abs(u)-.050, np.maximum(.600-v, v-.70)), az-.045))                             # apoio da antena
        u, v = canto(p, s); q = np.sqrt(u*u+z*z)
        d = corte(d, np.maximum(q-.108, 1.0-v), .008); d = corte(d, np.maximum(np.abs(q-.138)-.006, 1.318-v), .003); d = corte(d, np.maximum(np.abs(q-.160)-.004, 1.318-v), .003)
        for h in (.735, .915): e = np.maximum(np.maximum(np.abs(v-h)-.014, .1845-q), np.maximum(az-.150, np.abs(u)-(1.31-v)*.577-.03)); d = np.minimum(d, e)   # berço do ímã
    return d
DEG = ((.602, .020), (.454, .040), (.314, .060))
def tampa(p):   # um terço da face da frente, presa na aresta de cima
    x, y, z = p; t = tri(x, y); w = np.abs(x)*.5-y*K3; c = np.maximum.reduce([canto(p, s)[1] for s in range(3)])
    borda = np.maximum(np.maximum(t-.694, c-1.182), w+.0035)
    casca = np.maximum(np.maximum(borda, z-T0), (T0-.036)-z)
    for lim, h in DEG: casca = corte(casca, np.maximum(t-lim, (T0-.10)-z), .001); casca = np.minimum(casca, np.maximum(np.maximum(borda, t-(lim+.022)), np.maximum(z-(T0-h), (T0-h-.036)-z)))
    d = casca
    for lim, h in DEG:                                                                    # degrau: parede entre um piso e o outro
        d = np.minimum(d, np.maximum(np.maximum(borda, np.abs(t-(lim+.010))-.010), np.maximum(z-(T0-h+.020), (T0-h-.036)-z)))
    for lim, h in ((.664, 0), (.556, .020), (.408, .040), (.262, .060)): d = corte(d, np.maximum(np.abs(t-lim)-.0045, T0-h-.010-z), .002)   # sulcos
    q = np.sqrt(x*x+y*y); d = corte(d, q-.030, .003)
    for k in (-1, 1):
        for px, py, h in ((k*.90, .632, 0), (k*.66, .505, .020), (k*.34, .632, 0)):       # parafusos
            r = np.sqrt((x-px)**2+(y-py)**2); zt = T0-h; d = corte(d, np.maximum(r-.024, zt-.014-z), .003); b = np.maximum(r-.017, np.maximum(z-(zt-.002), zt-.036-z)); b = corte(b, np.maximum(np.abs(x-px)-.0035, zt-.010-z), .001); d = np.minimum(d, b)
        d = corte(d, np.maximum(np.maximum(np.abs(x-k*.20)-.075, np.abs(y-.578)-.010), T0-.20-z), .003)                                # frestas
        d = np.minimum(d, np.maximum(np.sqrt((y-.688)**2+(z-.214)**2)-.017, np.abs(np.abs(x)-.52)-.085))                                 # dobradiças
        n = np.abs(x-k*y*.62)*.85; d = np.minimum(d, np.maximum(np.maximum(borda+.03, n-.009), np.maximum(z-(T0-.05-np.interp(t, (.30, .32, .45, .47, .60, .62), (.06, .04, .04, .02, .02, 0))), (T0-.066)-np.interp(t, (.30, .32, .45, .47, .60, .62), (.06, .04, .04, .02, .02, 0))-z)))   # nervuras por baixo
    return d
def cil(p, r, y0, y1, k=.006):   # cilindro no eixo Y, quina arredondada
    q = np.sqrt(p[0]**2+p[2]**2)-r+k; h = np.maximum(y0-p[1], p[1]-y1)+k
    return np.sqrt(np.maximum(q, 0)**2+np.maximum(h, 0)**2)+np.minimum(np.maximum(q, h), 0)-k
def ima(p):
    x, y, z = p; q = np.sqrt(x*x+z*z); w = .0135
    d = cil(p, .078, .46, .90); d = uniao(d, cil(p, .118, .866, .925, .010), .012)      # polo
    for r in (.040, .068, .094): d = corte(d, np.maximum(np.abs(q-r)-.0045, .912-y), .003)
    d = np.minimum(d, cil(p, .226, .540, .558, .005)); d = np.minimum(d, cil(p, .226, .806, .824, .005))   # abas
    for k in range(6):
        a = math.radians(60*k); d = corte(d, np.maximum(np.sqrt((x-.226*math.sin(a))**2+(z-.226*math.cos(a))**2)-.026, -y), .004)
    yy = np.mod(y-.560, 2*w)-w; fio = np.sqrt((q-.196)**2+yy*yy)-w; bob = np.minimum(np.maximum(q-.196, -9), fio)
    d = np.minimum(d, np.maximum(bob, np.maximum(.559-y, y-.805)))                       # bobina
    d = uniao(d, cil(p, .105, .445, .505, .010), .010); d = np.minimum(d, cil(p, .150, .470, .488, .004))
    for s in (-1, 1): d = np.minimum(d, cil((x-s*.085, y, z-.105), .014, .47, .545, .004)); d = np.minimum(d, cil((x-s*.085, y, z-.105), .022, .515, .530, .003))
    return d
def antena(p):
    x, y, z = p; q = np.sqrt(x*x+z*z); fi = np.arctan2(x, z); t = np.sqrt((q-.80)**2+y*y); psi = np.arctan2(y, q-.80); n = 150; passo = 2*math.pi*.80/n
    s = fi*.80+psi/(2*math.pi)*passo; s = np.mod(s, passo)-passo/2; fio = np.sqrt(s*s+(t-.046)**2)-passo*.47
    d = np.minimum(t-.044, fio)
    a = np.mod(fi, math.radians(36))-math.radians(18); g = (np.sin(a)*q, y, np.cos(a)*q-.80)
    b = caixa(g, (0, 0, 0), (.030, .082, .082), arred=.010); b = corte(b, caixa(g, (0, 0, .05), (.010, .10, .06)), .004)
    for s2 in (-1, 1): b = np.minimum(b, np.maximum(np.sqrt((g[0])**2+(g[2]+.045)**2)-.014, np.abs(g[1]-s2*.084)-.008))
    return np.minimum(d, b)
def anel(p):   # eixo Y, raio .42
    x, y, z = p; q = np.sqrt(x*x+z*z); fi = np.arctan2(x, z)
    def ret(cx, hx, hy, k): a, b = np.abs(q-cx)-hx+k, np.abs(y)-hy+k; return np.sqrt(np.maximum(a, 0)**2+np.maximum(b, 0)**2)+np.minimum(np.maximum(a, b), 0)-k
    d = ret(.405, .022, .040, .006); d = corte(d, ret(.430, .010, .020, .003), .004)     # canal externo
    for s in (-1, 1): d = corte(d, np.maximum(np.abs(q-.405)-.0035, .035-s*y), .002)
    a = np.mod(fi, math.radians(15))-math.radians(7.5); gx, gz = np.sin(a)*q, np.cos(a)*q
    d = corte(d, np.maximum(np.sqrt(gx*gx+y*y)-.0125, .36-gz), .004)                      # furos
    for k in range(4):
        x2, _, z2 = girar(p, (0, 0, 0), ry=90*k); c = (x2, y, z2-.405)
        m = caixa(c, (0, 0, 0), (.062, .056, .034), arred=.008) if k % 2 == 0 else caixa(c, (0, 0, 0), (.090, .050, .030), arred=.008)
        if k % 2 == 0: m = np.minimum(m, np.maximum(np.sqrt(x2*x2+y*y)-.020, np.abs(z2-.405)-.062)); m = corte(m, np.maximum(np.abs(np.sqrt(x2*x2+y*y)-.032)-.003, .434-z2), .002)   # mancal
        else:
            for u in (-.055, 0, .055): m = corte(m, np.maximum(np.abs(x2-u)-.008, .424-z2), .003)   # massa
        d = np.minimum(d, m)
    return d
def petala(p):   # gomo de 60 graus do núcleo, aberto para +Z
    x, y, z = p; r = comp(x, y, z); a = math.radians(30); w = np.maximum(x*math.cos(a)-z*math.sin(a), -x*math.cos(a)-z*math.sin(a))
    d = inter(np.abs(r-.152)-.012, w+.0030, .005); q = np.sqrt(x*x+z*z)
    d = corte(d, q-.020, .003)
    for lim, f in ((-.012, .0045), (-.022, .009)): d = corte(d, np.maximum(np.maximum(w-lim, np.abs(y)-.105), (.164-f)-r), .002)
    for h in (-.115, -.125, .115, .125): d = corte(d, np.maximum(np.abs(y-h)-.0018, .160-r), .001)
    return d
PECAS = {   # função, lado do voxel, caixa, tris cheio/leve, oclusão
    'aro': (aro, .0062, ((-1.27, -1.36, -.29), (1.27, 1.0, .29)), (26000, 9000), .16),
    'tampa': (tampa, .0044, ((-1.13, -.03, .13), (1.13, .72, .28)), (19000, 6500), .10),
    'ima': (ima, .0034, ((-.25, .43, -.25), (.25, .95, .25)), (13000, 4200), .10),
    'antena': (antena, .0042, ((-.92, -.11, -.92), (.92, .11, .92)), (52000, 20000), .10),
    'anel': (anel, .0036, ((-.50, -.075, -.50), (.50, .075, .50)), (15000, 6000), .10),
    'petala': (petala, .0015, ((-.09, -.17, 0), (.09, .17, .17)), (3600, 1800), .05),
}
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--')+1:]; nome = A[0]; f, vx, (lo, hi), ns, ao = PECAS[nome]
    if 'previa' in A:
        limpar(); v, t = malha_sdf(f, lo, hi, vx*1.4); o = objeto(nome, v, t); lo, hi = v.min(0), v.max(0); previa(nome, (lo+hi)/2, np.linalg.norm(hi-lo)/2*.9, vistas=((25, 60), (30, 15), (180, -40)), lado=460, amostras=24, metal=True)
    else:
        for N, suf in zip(ns, ('', '-leve')):
            limpar(); v, t = malha_sdf(f, lo, hi, vx); a = objeto(nome, v, t); modif(a, 'SMOOTH', factor=.4, iterations=1); o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o)
            reduzir(o, N); a.hide_render = True; exportar(o, 'lasca-'+nome+suf, ao, None, a)
