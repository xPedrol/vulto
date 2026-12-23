# Rosto clássico de olhos fechados. Medidas em centímetros; y=0 na linha dos olhos, z para a frente.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *

OLHO = (3.2, 0, 6.42); RO = 1.60
def na_esfera(x, y, c=OLHO, r=RO, dz=0):
    dx, dy = x-c[0], y-c[1]; return (x, y, c[2]+math.sqrt(max(r*r-dx*dx-dy*dy, .02))+dz)
def pal(x):   # linha onde as pálpebras se encontram
    t = (x-1.72)/(4.72-1.72); return -.30-.62*math.sin(math.pi*t**.9)+.12*t
LINHA = [na_esfera(x, pal(x), r=RO+.05) for x in np.linspace(1.80, 4.66, 14)]
VINCO = [na_esfera(x, .62+.50*math.sin(math.pi*((x-1.75)/3.05))**.8 if 1.75 < x < 4.8 else .62, r=RO+.12) for x in np.linspace(1.85, 4.72, 12)]
SOB = [tuple(a) for a in curva([(.95, 2.15, 8.15), (2.3, 2.62, 8.15), (3.9, 2.65, 7.35), (5.45, 1.65, 5.45)], 9)]
DORSO = [tuple(a) for a in curva([(0, 2.6, 8.35), (0, .6, 8.75), (0, -1.6, 9.85), (0, -3.55, 10.95)], 10)]
LS = [tuple(a) for a in curva([(0, -6.42, 9.98), (.62, -6.28, 9.95), (1.45, -6.52, 9.45), (2.18, -6.98, 8.60)], 9)]
LI = [tuple(a) for a in curva([(0, -7.62, 9.85), (.8, -7.58, 9.68), (1.6, -7.35, 9.1), (2.12, -7.05, 8.55)], 9)]
BOCA = [tuple(a) for a in curva([(0, -7.02, 10.55), (.55, -6.92, 10.45), (1.35, -6.98, 9.9), (2.35, -7.0, 8.85)], 10)]

def rosto(p, pescoco=True):
    m = espelho(p); x, y, z = m
    d = elipse(p, (0, 3.4, -.9), (7.1, 8.1, 9.2))                              # crânio
    d = uniao(d, elipse(p, (0, 4.6, 2.6), (6.3, 6.0, 6.35)), 2.2)              # testa
    d = uniao(d, elipse(m, (3.0, -3.0, 3.0), (3.7, 6.2, 5.4)), 2.4)            # maxilar superior
    d = uniao(d, elipse(p, (0, -6.6, 5.4), (4.0, 4.0, 4.1)), 2.4)              # boca e queixo
    d = uniao(d, elipse(p, (0, -5.9, 6.5), (3.05, 2.9, 3.25)), 1.9)            # arcada dos dentes
    d = uniao(d, elipse(m, (1.75, -2.6, 6.9), (1.6, 2.6, 1.75), rx=-10), 1.7)  # base do nariz na maçã
    d = uniao(d, cone(m, (4.4, -4.9, .6), (1.6, -9.6, 6.5), 1.15, 1.35), 3.2)   # mandíbula
    d = uniao(d, elipse(p, (0, -9.75, 7.35), (1.95, 1.55, 1.7)), 1.7)          # queixo
    d = uniao(d, elipse(m, (4.45, -2.5, 5.0), (2.15, 1.75, 2.15), ry=28), 2.4) # maçã do rosto
    d = corte(d, elipse(m, (3.15, -.15, 9.1), (2.05, 1.45, 1.75), rz=-6), 1.5) # órbita
    d = uniao(d, tubo(m, SOB, [.34, .42, .47, .48, .46, .43, .39, .34, .28]), 1.9)
    # olhos fechados
    d = uniao(d, esfera(m, OLHO, RO), .55)
    d = uniao(d, elipse(m, (3.22, .36, 6.42), (1.80, 1.12, 1.50), rx=-8), .42)
    d = corte(d, tubo(m, VINCO, .085), .28)
    d = uniao(d, tubo(m, LINHA, [.10]+[.15]*12+[.11]), .16)
    d = corte(d, tubo(m, [(a, b-.17, c+.03) for a, b, c in LINHA], .055), .12)
    d = corte(d, esfera(m, (1.62, -.33, 7.45), .10), .35)
    # nariz: dorso reto que nasce da testa
    d = uniao(d, elipse(p, (0, -2.6, 8.5), (1.25, 3.0, 2.0), rx=-14), .9)
    d = uniao(d, tubo(p, DORSO, [.80, .78, .74, .70, .68, .68, .69, .71, .74, .78]), 1.25)
    d = uniao(d, elipse(p, (0, -3.80, 10.95), (.98, .80, .92)), .75)               # ponta
    d = uniao(d, elipse(m, (1.00, -4.05, 9.85), (.60, .60, 1.10), ry=20, rx=8), .75) # asa
    d = uniao(d, elipse(p, (0, -4.50, 10.2), (.42, .42, .85)), .4)                 # columela
    d = corte(d, elipse(m, (.58, -4.66, 10.05), (.32, .40, .62), ry=14, rx=-20), .22)  # narina
    d = corte(d, tubo(m, [(1.55, -3.35, 9.45), (1.80, -4.05, 9.25), (1.62, -4.68, 9.35)], .06), .42)
    d = corte(d, cone(p, (0, -5.05, 10.15), (0, -5.95, 10.35), .20, .24), .5)      # sulco
    # lábios
    d = uniao(d, tubo(m, LS, [.46, .47, .47, .45, .41, .36, .30, .22, .14]), .30)
    d = uniao(d, tubo(m, LI, [.62, .62, .60, .55, .48, .40, .32, .23, .14]), .34)
    d = corte(d, tubo(m, BOCA, [.09]*8+[.08, .06]), .22)
    d = corte(d, esfera(m, (2.52, -7.02, 8.85), .10), .7)
    d = corte(d, elipse(p, (0, -8.75, 10.2), (1.7, .36, .62)), .9)                 # sob o lábio
    if pescoco:
        d = uniao(d, cone(p, (0, -5.5, -1.6), (0, -19, -3.6), 4.25, 4.6), 2.4)
        d = uniao(d, cone(m, (4.9, -3.4, -2.2), (1.2, -18.0, 1.3), .85, 1.0), 2.4)
    return d

if __name__ == '__main__':
    limpar(); v, t = malha_sdf(rosto, (-9, -15, -11), (9, 12.5, 13), .16)
    o = objeto('rosto', v, t); modif(o, 'SMOOTH', factor=.5, iterations=2)
    previa('rosto', (0, -1.5, 2), 11.5, vistas=((0, 0), (32, 4), (90, 0), (-28, -22)), lado=440, amostras=16)
