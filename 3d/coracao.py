# Coração, centímetros. z para a frente, ponta para baixo e para a direita de quem olha.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
T = lambda pts, n: [tuple(a) for a in curva(pts, n)]
AORTA = T([(-.2, 1.0, .1), (-.75, 3.6, .55), (-.55, 5.9, .2), (.75, 7.15, -.9), (2.1, 6.3, -2.2), (2.35, 3.6, -3.0), (2.2, .6, -3.2)], 22)
PULM = T([(-.75, 1.6, 2.35), (.15, 3.4, 2.35), (1.35, 4.75, 1.3), (2.6, 5.0, -.4), (4.9, 4.9, -1.5)], 16)
PULMD = T([(1.35, 4.6, .6), (-.4, 4.55, -1.5), (-3.6, 4.3, -1.7), (-5.2, 4.5, -1.6)], 12)
CAVAS = T([(-3.0, 1.8, -.2), (-2.95, 4.4, -.15), (-2.75, 7.6, -.2)], 8)
CAVAI = T([(-2.9, .6, -1.2), (-2.75, -1.6, -1.5), (-2.55, -4.2, -1.7)], 8)
RAMOS = [T([(-.35, 6.3, .0), (-1.05, 7.9, .3), (-1.6, 9.2, .3)], 6), T([(.45, 7.0, -.6), (.35, 8.4, -.5), (.1, 9.6, -.4)], 6), T([(1.4, 6.9, -1.5), (2.0, 8.3, -1.6), (2.5, 9.2, -1.6)], 6)]
VEIAS = [T([(2.5, 3.0, -2.2), (4.2, 3.5, -2.9), (5.4, 3.7, -3.2)], 6), T([(2.6, 2.0, -2.2), (4.4, 1.9, -3.0), (5.5, 1.7, -3.4)], 6), T([(-1.0, 2.6, -2.9), (-3.6, 2.4, -3.2), (-4.9, 2.4, -3.3)], 6)]
def massa(p):
    d = elipse(p, (1.05, -2.0, -.35), (3.35, 5.0, 3.25), rz=27)                          # ventrículo esquerdo
    d = uniao(d, elipse(p, (-1.0, -1.15, 1.05), (3.25, 4.15, 2.65), rz=34), 1.1)          # ventrículo direito
    d = uniao(d, elipse(p, (-3.05, 1.9, .15), (1.95, 2.35, 2.05), rz=10), .75)            # átrio direito
    d = uniao(d, elipse(p, (1.3, 2.75, -1.75), (2.9, 1.85, 1.75)), .75)                   # átrio esquerdo
    x, y, z = p; s = np.sin(y*3.1+x*1.6)*.10+np.sin(y*5.3-x*2.2+z)*.05
    d = uniao(d, elipse(p, (-2.35, 3.0, 1.55), (1.75, 1.0, .95), rz=-28)+s, .35)          # aurículas enrugadas
    d = uniao(d, elipse(p, (3.05, 2.35, .55), (1.45, .85, 1.0), rz=22)+s, .35)
    return d
def coracao(p):
    x, y, z = p; d = massa(p)
    for pts, r in SULCOS: d = corte(d, tubo(p, pts, r), .8)
    fib = np.sin((x*.75+y*.66)*7+np.sin(z*1.7+y*.8)*1.4)*.022*suave(3.2, .5, y); d = d+fib
    def boca(d, pts, r):
        a, b = np.array(pts[-2]), np.array(pts[-1]); e = (b-a)/np.linalg.norm(b-a); c = b-e*.1
        h = (x-c[0])*e[0]+(y-c[1])*e[1]+(z-c[2])*e[2]; perto = comp(x-c[0], y-c[1], z-c[2])-r*1.7
        d = np.maximum(d, np.minimum(h, -perto)); return corte(d, tubo(p, [tuple(pts[-4]), tuple(b+e)], r*.74), .10)
    v = tubo(p, AORTA, 1.22); v = uniao(v, elipse(p, (-.35, 2.1, .3), (1.65, 1.2, 1.5)), .6)
    for r_, a in zip(RAMOS, (.62, .48, .52)): v = uniao(v, boca(tubo(p, r_, a), r_, a), .45)
    pu = uniao(boca(tubo(p, PULM, [1.3]*4+[1.18]*5+[1.0]*7), PULM, 1.0), boca(tubo(p, PULMD, .86), PULMD, .86), .5); pu = uniao(pu, elipse(p, (-.7, 1.7, 2.2), (1.55, 1.2, 1.2)), .6)
    ca = uniao(boca(tubo(p, CAVAS, .92), CAVAS, .92), boca(tubo(p, CAVAI, .98), CAVAI, .98), .3)
    for q in VEIAS: ca = uniao(ca, boca(tubo(p, q, .60), q, .60), .4)
    d = uniao(d, ca, .7); d = uniao(d, v, .40); d = uniao(d, pu, .40)
    for pts, rs in CORON: d = uniao(d, tubo(p, pts, rs), .13)
    return d
SULCOS = []; CORON = []
def pousar(f, q, de, passo=60):
    q = np.array(q, float); o = q+np.array(de, float); e = -np.array(de, float)/np.linalg.norm(de); t = 0
    for _ in range(passo): t += .8*float(f(tuple(np.array([a], F) for a in o+e*t))[0])
    return tuple(o+e*t) if t < 13 else None
def preparar():
    global SULCOS, CORON
    rnd = np.random.default_rng(4); fr = lambda l, n: [q for q in (pousar(massa, (a, b, 0), (a*.35, b*.05, 9)) for a, b in curva(l, n)) if q]
    desc = fr([(1.75, 2.2), (1.55, .6), (1.5, -1.4), (1.95, -3.6), (2.6, -5.4), (2.95, -6.2)], 20)
    dir_ = fr([(-.9, 2.3), (-2.3, 1.2), (-3.35, -.4), (-3.3, -2.0), (-2.2, -3.4)], 16)
    circ = [pousar(massa, (0, 1.2-.3*math.sin(a), 0), (9*math.sin(a), 0, 9*math.cos(a))) for a in np.linspace(.35, 2.6, 14)]
    SULCOS = [(desc, .30), (dir_, .30), (circ, .28)]
    CORON = [(desc, list(np.linspace(.27, .10, len(desc)))), (dir_, list(np.linspace(.26, .11, len(dir_)))), (circ, list(np.linspace(.24, .11, 14)))]
    ramos = [[(1.5, .2), (2.6, -.9), (3.5, -2.5), (4.0, -3.9)], [(1.55, -1.8), (2.7, -3.0), (3.5, -4.6)], [(1.5, -.8), (.4, -1.7), (-.6, -2.2)], [(1.8, -3.1), (.8, -3.9), (-.1, -4.0)], [(-2.9, .3), (-1.7, -.5), (-.7, -.4)], [(-3.3, -1.5), (-2.1, -1.8), (-1.2, -1.4)], [(2.6, -.9), (3.7, -1.2), (4.2, -1.9)], [(2.2, -4.4), (3.2, -5.2), (3.6, -5.6)]]
    for l in ramos: q = fr(l, 9); CORON.append((q, list(np.linspace(.15, .05, len(q)))))
if __name__ == '__main__':
    limpar(); preparar(); v, t = malha_sdf(coracao, (-6.5, -8, -5.5), (6.5, 10.5, 5), .10)
    o = objeto('coracao', v, t); modif(o, 'SMOOTH', factor=.5, iterations=1)
    previa('coracao', (0, .8, 0), 8.6, vistas=((0, 0), (55, 6), (180, 4), (-50, 10)), lado=440, amostras=16)
