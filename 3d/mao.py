# Mão direita, palma para a frente (z+), dedos para cima. Centímetros, punho na origem.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
def rot(v, eixo, g):
    a = math.radians(g); e = np.array(eixo, float); e /= np.linalg.norm(e); v = np.array(v, float)
    return v*math.cos(a)+np.cross(e, v)*math.sin(a)+e*e.dot(v)*(1-math.cos(a))
# nome: base, abertura lateral, flexões, falanges, raio
DEDOS = {
 'ind':  ((2.75, 9.3, -.15), -9, (12, 24, 16), (4.5, 2.75, 2.15), 1.00),
 'med':  ((.75, 9.75, -.35), -1.5, (6, 20, 14), (5.0, 3.15, 2.3), 1.04),
 'anel': ((-1.25, 9.35, -.25), 6, (22, 34, 22), (4.6, 2.95, 2.25), .98),
 'min':  ((-3.05, 8.35, .05), 16, (30, 38, 24), (3.6, 2.15, 1.95), .86),
}
ESQ = {}
for k, (b, ab, fl, fa, r) in DEDOS.items():
    d = rot((0, 1, 0), (0, 0, 1), ab); lat = rot((1, 0, 0), (0, 0, 1), ab); pts = [np.array(b, float)]; dirs = []; q = 0
    for f, L in zip(fl, fa): q += f; e = rot(d, lat, q); dirs.append(e); pts.append(pts[-1]+e*L)
    ESQ[k] = (pts, dirs, lat, r)
# polegar
pb = np.array((3.0, 2.2, .9)); d1 = np.array((.62, .62, .48)); d1 /= np.linalg.norm(d1); latp = rot(np.cross(d1, (0, 0, 1)), d1, -48); latp /= np.linalg.norm(latp)
P1 = pb+d1*4.3; d2 = rot(d1, (0, 0, 1), 20); d2 = rot(d2, (0, 1, 0), -6); P2 = P1+d2*3.3; d3 = rot(d2, (0, 0, 1), 14); P3 = P2+d3*2.65
ESQ['pol'] = ([pb, P1, P2, P3], [d1, d2, d3], latp, 1.08)

def eixos(p, c, X, Y, Z):
    x, y, z = p[0]-c[0], p[1]-c[1], p[2]-c[2]; return tuple(x*a[0]+y*a[1]+z*a[2] for a in (X, Y, Z))
def dedo(p, nome):
    pts, dirs, lat, r = ESQ[nome]; pol = nome == 'pol'; o = None
    for i in range(3):
        if pol and i == 0: rs = (1.35, 1.08)
        else: rs = ((1.0, .92), (.92, .84), (.84, .70))[i]
        rs = [a*r for a in rs]; d = cone(p, pts[i], pts[i+1]-dirs[i]*(.25*r if i == 2 else 0), *rs)
        o = d if o is None else uniao(o, d, .35)
    for i in range(3):   # almofadas do lado da palma e nós do lado de fora
        frente = np.cross(lat, dirs[i]); frente = frente/np.linalg.norm(frente)
        if i or not pol:
            c = (pts[i]+pts[i+1])/2+frente*r*(.20 if i == 2 else .26)+(dirs[i]*.12 if i == 2 else 0); L = np.linalg.norm(pts[i+1]-pts[i])
            o = uniao(o, elipse(eixos(p, c, lat, dirs[i], frente), (0, 0, 0), (.80*r, L*.50, .74*r)), .60)
        if i:
            c = pts[i]-frente*r*.22; o = uniao(o, elipse(eixos(p, c, lat, dirs[i], frente), (0, 0, 0), (.93*r, .85*r, .76*r)), .60)
            for s in (-.30, 0, .28):  # rugas do nó
                a = pts[i]-frente*r*.99+dirs[i]*s*r; o = corte(o, cone(p, a-lat*.38*r, a+lat*.38*r, .03, .03), .16)
            a = pts[i]+frente*r*.90; o = corte(o, cone(p, a-lat*.75*r, a+lat*.75*r, .045, .045), .30)   # prega da palma
    # unha
    e = dirs[2]; f = np.cross(lat, e); f = f/np.linalg.norm(f); c = pts[3]-e*.62*r-f*.40*r; q = eixos(p, c, lat, e, f)
    un = inter(elipse(q, (0, 0, .06), (.64*r, .98*r, .46*r)), caixa(q, (0, .02, -.3), (.56*r, .80*r, 1), arred=.24*r), .06)
    o = corte(o, un-.05, .06); o = np.minimum(o, un+.025)
    return o
TOPO = {k: ESQ[k][0][0] for k in DEDOS}
def mao(p):
    x, y, z = p; d = None
    pun = {'ind': (1.35, .6, -.15), 'med': (.45, .5, -.3), 'anel': (-.5, .5, -.25), 'min': (-1.3, .6, -.1)}
    for k in TOPO:
        e = cone(p, pun[k], tuple(TOPO[k]), 1.35, 1.12); d = e if d is None else uniao(d, e, 1.5)
    d = uniao(d, elipse(p, (2.35, 3.7, 1.05), (1.75, 3.2, 1.35), rz=-24), 1.5)      # base do polegar
    d = uniao(d, elipse(p, (-2.35, 3.6, .85), (1.45, 3.5, 1.25), rz=5), 1.5)        # borda da mão
    d = uniao(d, elipse(p, (0, 8.6, .75), (3.6, 1.05, .75), rz=5), 1.0)             # almofadas sob os dedos
    d = corte(d, elipse(p, (.1, 5.7, 2.75), (1.7, 2.4, 1.15), rz=-12), 1.5)         # concha da palma
    # punho e antebraço
    a = elipse((x, y*.0, z), (0, 0, -.1), (2.85, 50, 1.95)); g = suave(-3, -13, y)
    ant = comp((x)/(2.75+.75*g), y*0, (z+.1)/(1.95+.95*g))-1; ant = np.maximum(ant*2.1, (y-2.2)*.7)
    d = uniao(d, ant, 2.6); d = uniao(d, esfera(p, (-2.25, -1.0, -1.15), .85), 1.1)
    for k in TOPO:                                                                  # tendões e nós do dorso
        b = TOPO[k]; pts = curva([(pun[k][0]*.8, -.8, -1.75), (pun[k][0]*1.0, 2.5, -1.62), (b[0]*.92, b[1]-2.2, b[2]-1.12), (b[0], b[1]+.1, b[2]-.98)], 8)
        d = uniao(d, tubo(p, [tuple(q) for q in pts], [.02, .06, .11, .15, .16, .16, .15, .13]), .6); d = uniao(d, esfera(p, (b[0], b[1], b[2]-.42), .80), .7)
    for s in (-.45, .5): d = uniao(d, cone(p, (s, -1.2, 1.72), (s*1.4, -11, 2.45), .16, .05), .9)
    de = None
    for k in ESQ:
        e = dedo(p, k); de = e if de is None else uniao(de, e, .16)
    d = uniao(d, de, .75)
    for pts in PREGAS: d = corte(d, tubo(p, pts, .055), .34)
    d = corte(d, tubo(p, CIC, [.03, .07, .08, .07, .03]), .10)
    for l in (-.17, .17): d = uniao(d, tubo(p, [(a[0], a[1]+l, a[2]-.02) for a in CIC], [.03, .06, .07, .06, .03]), .12)
    return np.maximum(d, -(y+12.5))
PREGAS = []; CIC = [(99, 99, 99+i) for i in range(5)]
def pousar(f, x, y, z0, s):
    """desce de z0 até a superfície, na direção s"""
    z = z0
    for _ in range(60): z += s*float(f((np.array([x], F), np.array([y], F), np.array([z], F)))[0])*.8
    return (x, y, z)
def preparar():
    global PREGAS, CIC
    linhas = [[(3.3, 6.9), (1.6, 6.3), (.5, 4.6), (.35, 2.4), (.7, .9)], [(3.4, 7.2), (1.4, 6.95), (-.8, 6.0), (-2.6, 4.4)], [(-3.6, 6.9), (-1.8, 7.2), (.2, 7.6), (1.7, 8.5)], [(-2.1, -.35), (0, -.15), (2.1, -.35)]]
    base = mao; novas = [[pousar(base, *q, 5, -1) for q in curva(l, 10)] for l in linhas]
    cic = [pousar(base, *q, 5, -1) for q in curva([(-3.0, 5.6), (-1.5, 5.0), (0, 4.9), (1.6, 4.1)], 5)]
    PREGAS, CIC = novas, cic
if __name__ == '__main__':
    limpar(); preparar(); v, t = malha_sdf(mao, (-7, -13, -5), (10, 22, 10), .14)
    o = objeto('mao', v, t); modif(o, 'SMOOTH', factor=.5, iterations=2)
    previa('mao', (.5, 4.5, 1), 15.5, vistas=((0, 0), (50, 6), (180, 4), (-55, 0)), lado=440, amostras=16)
