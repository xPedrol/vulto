# As três formas do dia: ponte, abrigo e barco. bash 3d/r.sh horas.py <ponte|abrigo|barco> [previa]
# Medidas em metros, no espaço do site (x direita, y cima, z frente). Tudo nasce do triângulo da lasca.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
from pecas import bm_caixas, dentro
import mathutils
V = lambda *a: np.array(a, float)
def barra(a, b, h, w, giro=0):
    """caixa de a até b: h = meia altura, w = meia largura"""
    a, b = V(*a), V(*b); d = b-a; L = np.linalg.norm(d); d /= L; c = V(0, 1, 0) if abs(d[1]) < .95 else V(0, 0, 1); z = np.cross(d, c); z /= np.linalg.norm(z); y = np.cross(z, d)
    M = mathutils.Matrix([[d[i], y[i], z[i]] for i in range(3)]); e = (M @ mathutils.Matrix.Rotation(math.radians(giro), 3, 'X')).to_euler('XYZ')
    return (tuple((a+b)/2), (L/2, h, w), tuple(math.degrees(k) for k in e))

class Solido:
    """junta peças fechadas feitas à mão"""
    def __init__(s): s.v = []; s.f = []
    def por(s, v, f): n = len(s.v); s.v += [tuple(p) for p in v]; s.f += [[n+i for i in q] for q in f]
    def placa(s, pts, n, esp):
        """polígono com espessura, na direção n"""
        k = len(pts); n = np.asarray(n, float); s.por([p+n*esp/2 for p in pts]+[p-n*esp/2 for p in pts], [list(range(k)), list(range(2*k-1, k-1, -1))]+[[i, i+k, (i+1) % k+k, (i+1) % k] for i in range(k)])
    def fita(s, secoes):
        """seções com o mesmo número de pontos, ligadas em sequência"""
        k = len(secoes[0]); v = [p for q in secoes for p in q]; f = [list(range(k))[::-1], [len(v)-k+i for i in range(k)]]
        for j in range(len(secoes)-1): f += [[j*k+i, j*k+(i+1) % k, (j+1)*k+(i+1) % k, (j+1)*k+i] for i in range(k)]
        s.por(v, f)
    def objeto(s, nome):
        m = bpy.data.meshes.new(nome); m.from_pydata(Bl(np.array(s.v)).tolist(), [], s.f); m.update(); b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free()
        o = bpy.data.objects.new(nome, m); bpy.context.collection.objects.link(o); return o

# ---------- ponte: arco em treliça, tabuleiro e guarda-corpo ----------
def ponte(fino):
    L = []; X = 11.45; n = 16 if fino else 12; xs = np.linspace(-X, X, n+1)
    tab = lambda x: .55*(1-(x/X)**2)                                    # o tabuleiro sobe de leve no meio
    cima = lambda x: tab(x)-.62-4.6*(x/X)**2; baixo = lambda x: cima(x)-.62-1.5*(x/X)**2
    for s in (-1, 1):
        z = s*1.28; zi = s*1.16
        for i in range(n):
            a, b = xs[i], xs[i+1]; m = (a+b)/2
            L += [barra((a, cima(a), z), (b, cima(b), z), .15, .13), barra((a, baixo(a), z), (b, baixo(b), z), .17, .15)]
            L += [barra((a, baixo(a), zi), (m, cima(m), zi), .065, .055), barra((m, cima(m), zi), (b, baixo(b), zi), .065, .055)]
            if abs(m) > X*.16:                                          # montantes até o tabuleiro, com diagonal
                L += [barra((m, cima(m), z), (m, tab(m)-.2, z), .085, .085)]
                if fino and tab(m)-cima(m) > 1.2: k = np.sign(m)*(b-a); L += [barra((m, cima(m)+.1, zi), (m-k, tab(m-k)-.25, zi), .04, .04)]
        for i in range(n): a, b = xs[i], xs[i+1]; L += [barra((a, tab(a)-.17, s*1.52), (b, tab(b)-.17, s*1.52), .17, .07)]
        p = 24 if fino else 14; ps = np.linspace(-X, X, p+1); zg = s*1.52
        for i, x in enumerate(ps): L += [((x, tab(x)+.52, zg), (.035, .52, .035))]
        for i in range(p):
            a, b = ps[i], ps[i+1]; m = (a+b)/2; L += [barra((a, tab(a)+1.06, zg), (b, tab(b)+1.06, zg), .045, .075)]
            L += [barra((a, tab(a)+.10, zg), (m, tab(m)+.98, zg), .022, .018), barra((m, tab(m)+.98, zg), (b, tab(b)+.10, zg), .022, .018)]
    q = 46 if fino else 30; ps = np.linspace(-X, X, q+1)
    for i in range(q): a, b = ps[i], ps[i+1]; m = (a+b)/2; L += [((m, tab(m)-.03, 0), ((b-a)/2-.014, .055, 1.50), (0, 0, math.degrees(math.atan2(tab(b)-tab(a), b-a))))]   # tábuas
    for x in xs: L += [((x, baixo(x), 0), (.10, .10, 1.3))]                                                  # travessas
    for i in range(n):
        a, b = xs[i], xs[i+1]
        if fino: L += [barra((a, baixo(a), -1.2), (b, baixo(b), 1.2), .045, .045), barra((a, baixo(a), 1.2), (b, baixo(b), -1.2), .045, .045)]
    for s in (-1, 1): L += [((s*(X+.12), -2.6, 0), (.30, 2.9, 1.75)), ((s*(X+.02), -5.9, 0), (.55, 1.0, 1.9)), ((s*(X-.05), .62, 1.52), (.16, .74, .16)), ((s*(X-.05), .62, -1.52), (.16, .74, .16))]
    return bm_caixas('ponte', L, .022, 1), L

# ---------- abrigo: abóbada dobrada; a luz de dentro sai pelas juntas ----------
def abrigo(fino):
    L = []; S = Solido(); A, H, D = 5.3, 5.9, 4.7; nj, ni = 8, 6
    def no(j, i):
        """nó da dobradura: fileira j (fundo -> frente), posição i na volta"""
        impar = j % 2; t = (i+.5*impar)/ni; t = min(max(t, 0), 1); a = math.pi*t; r = 1 if impar == 0 else .865; boca = 1+.07*abs(j/nj-.5)*2
        return V(-A*r*boca*math.cos(a)*(1+.10*math.sin(a)), max(0, H*r*boca*math.sin(a)**.92)+.12, -D+2*D*j/nj)
    tri = []
    for j in range(nj):
        par = j % 2 == 0; a, b = (j, j+1) if par else (j+1, j)          # a = fileira inteira, b = fileira deslocada
        for i in range(ni): tri.append((no(a, i), no(a, i+1), no(b, i)))
        for i in range(ni-1): tri.append((no(b, i), no(b, i+1), no(a, i+1)))
        tri += [(no(a, 0), no(b, 0), V(no(b, 0)[0], .12, no(b, 0)[2])), (no(a, ni), no(b, ni-1), V(no(b, ni-1)[0], .12, no(b, ni-1)[2]))]
    arestas = {}
    for t in tri:
        n = np.cross(t[1]-t[0], t[2]-t[0]); l = np.linalg.norm(n)
        if l < 1e-3: continue
        n /= l; c = sum(t)/3
        if np.dot(n, c-V(0, 1.6, c[2])) < 0: n = -n
        per = [np.linalg.norm(t[(k+1) % 3]-t[(k+2) % 3]) for k in range(3)]; inc = sum(p*q for p, q in zip(t, per))/sum(per); r = l/sum(per); enc = 1-min(.6, .115/r)   # folga igual nos três lados
        S.placa([inc+(p-inc)*enc for p in t], n, .10)
        if fino: S.placa([inc+(p-inc)*enc*.62+n*.075 for p in t], n, .06)
        for k in range(3):
            p, q = t[k], t[(k+1) % 3]; ch = tuple(sorted((tuple(np.round(p, 3)), tuple(np.round(q, 3))))); arestas[ch] = (p, q)
    for p, q in arestas.values():
        if np.linalg.norm(p-q) > .2: L.append(barra(p, q, .055, .055))
    # estrado, bancos e lanterna
    m = 15 if fino else 9
    for i in range(m): z = -D+(i+.5)*2*D/m; L.append(((0, .13, z), (A*.97, .10, D/m-.02)))
    L += [((0, .03, 0), (A*1.02, .05, D*1.02))]
    for s in (-1, 1):
        for k in range(3): L.append(((s*(3.35+k*.21), .66, 0), (.09, .035, D*.86)))
        for z in np.linspace(-D*.78, D*.78, 5): L += [((s*3.56, .44, z), (.27, .20, .05))]
    y = 3.55
    for sx in (-1, 1):
        for sz in (-1, 1): L.append(((sx*.17, y, sz*.17), (.018, .27, .018)))
    L += [((0, y+.29, 0), (.23, .03, .23)), ((0, y-.29, 0), (.21, .03, .21)), ((0, y+1.15, 0), (.014, .86, .014))]
    a = S.objeto('placas'); b = bm_caixas('barras', L, .014, 1); ativo(a); b.select_set(True); bpy.ops.object.join(); return a, L

# ---------- barco: casco de tábuas sobrepostas e uma vela triangular ----------
LB, BB = 4.4, 1.32
def linha(u): return dict(b=BB*max(0, 1-abs(u)**2.5)**.78*(1-.10*u)+.035, q=.02+.62*abs(u)**3.2, s=1.02+.62*abs(u)**2.2+.28*max(0, u)**3)
def casco(u, g, fora=0.):
    """ponto do casco: u = -1 (popa) a 1 (proa), g = 0 (quilha) a 1 (borda)"""
    k = linha(u); a = g*math.pi/2; return V(u*LB*(.83+.17*g**.8), k['q']+(k['s']-k['q'])*(1-math.cos(a))**.86, (k['b']+fora)*math.sin(a)**.74)
def barco(fino):
    L = []; S = Solido(); us = np.linspace(-1, 1, 25 if fino else 15); nt = 7
    for s in (-1, 1):
        e = V(1, 1, s)
        for t in range(nt):                                             # cada tábua cobre a de baixo
            g0, g1 = max(.02, t/nt-.022), (t+1)/nt; sec = []
            for u in us: p, q = casco(u, g0, .055), casco(u, g1, .012); p2, q2 = casco(u, g0, .010), casco(u, g1, -.034); sec.append([p*e, q*e, q2*e, p2*e])
            S.fita(sec)
        S.fita([[casco(u, 1, .06)*e+V(0, d, 0) for d in (-.05, .06)]+[casco(u, 1, -.07)*e+V(0, d, 0) for d in (.06, -.05)] for u in us])   # borda
    for u in np.linspace(-.8, .8, 9 if fino else 6):                    # cavernas
        gs = np.linspace(-1, 1, 11); pts = [casco(u, abs(g), -.07)*V(1, 1, np.sign(g) or 1) for g in gs]; L += [barra(p, q, .045, .035) for p, q in zip(pts[:-1], pts[1:])]
    qx = [casco(u, 0)+V(0, -.09, 0) for u in np.linspace(-.97, .97, 15)]
    L += [barra(p, q, .13, .06) for p, q in zip(qx[:-1], qx[1:])]      # quilha
    for u in (-1, 1):
        rs = [casco(u, g)*V(1, 1, 0)+V(u*.06, 0, 0) for g in np.linspace(0, 1, 6)]; rs.append(rs[-1]+V(u*.10, .46 if u > 0 else .22, 0)); L += [barra(p, q, .12, .07) for p, q in zip(rs[:-1], rs[1:])]
    for u in (-.62, -.30, .06, .46): k = casco(u, .74); L += [((k[0], k[1], -.0), (.15, .032, abs(k[2])*.98))]   # bancos
    for i in range(5): z = (i-2)*.17; L.append(((-.1, .20, z), (LB*.62, .022, .075)))                           # fundo
    mx = .55; L += [barra((mx, .1, 0), (mx, 3.6, 0), .085, .085), barra((mx, 3.55, 0), (mx, 7.2, 0), .066, .066)]
    # verga e vela: um triângulo só, com a barriga do vento
    T, P, C = V(4.15, 2.05, .10), V(-2.35, 9.3, .10), V(-3.55, 2.35, .55); d = (P-T)/np.linalg.norm(P-T); L += [barra(T-d*.35, (T+P)/2, .062, .062), barra((T+P)/2, P+d*.35, .05, .05)]
    n = 16 if fino else 10
    def vela(a, b):
        """a: da verga para a ponta solta; b: ao longo da verga"""
        q = (T*(1-b)+P*b)*(1-a)+C*a; k = 27*(1-a)*max(0, 1-b)*max(0, b*(1-a)+a*.33)*(a*.9+.12); return q+V(-.10, 0, .92)*min(1.0, k*.62)
    G = {}; pts = []; F_ = []
    for i in range(n+1):
        for j in range(n+1-i): a = i/n; b = 0 if i == n else j/(n-i); G[i, j] = len(pts); pts.append(vela(a, b))
    for i in range(n):
        for j in range(n-i):
            F_.append((G[i, j], G[i, j+1], G[i+1, j]))
            if j < n-i-1: F_.append((G[i, j+1], G[i+1, j+1], G[i+1, j]))
    pts = np.array(pts); nr = np.zeros_like(pts)
    for t in F_: q = np.cross(pts[t[1]]-pts[t[0]], pts[t[2]]-pts[t[0]]); nr[list(t)] += q
    nr /= np.linalg.norm(nr, axis=1, keepdims=True); e = .018; m = len(pts); borda = {}
    for t in F_:
        for k in range(3): a, b = t[k], t[(k+1) % 3]; borda[(a, b)] = 1
    lados = [(a, b) for a, b in borda if (b, a) not in borda]
    S.por(np.vstack([pts+nr*e, pts-nr*e]), [list(t) for t in F_]+[[t[2]+m, t[1]+m, t[0]+m] for t in F_]+[[a, a+m, b+m, b] for a, b in lados])
    for k in (.2, .4, .6, .8):                                          # costuras paralelas à verga
        r = [vela(k, b) for b in np.linspace(.01, .99, 9 if fino else 6)]; L += [barra(p, q, .022, .034) for p, q in zip(r[:-1], r[1:])]
    r = [vela(a, 0) for a in np.linspace(0, 1, 9)]; L += [barra(p, q, .028, .028) for p, q in zip(r[:-1], r[1:])]; r = [vela(a, 1) for a in np.linspace(0, 1, 9)]; L += [barra(p, q, .028, .028) for p, q in zip(r[:-1], r[1:])]
    popa = casco(-1, .9)*V(1, 1, 0); L += [barra(C, popa+V(.5, .25, .5), .014, .014), barra((mx, 7.1, 0), casco(-.55, 1)*V(1, 1, -1), .012, .012), barra((mx, 7.1, 0), casco(-.2, 1)*V(1, 1, 1), .012, .012)]
    L += [barra((-3.80, -.05, 0), (-4.62, 1.86, 0), .20, .03), barra(popa+V(-.15, .28, 0), popa+V(1.0, .46, 0), .03, .03)]     # leme
    a = S.objeto('tabuas'); b = bm_caixas('barras', L, .012, 1); ativo(a); b.select_set(True); bpy.ops.object.join(); return a, L

AO = {'ponte': 1.0, 'abrigo': 1.6, 'barco': .9}
def fazer(nome, N):
    """mesma peça, em triângulos irregulares, com total perto de N"""
    lado = {'ponte': .42, 'abrigo': .5, 'barco': .3}[nome]*math.sqrt(60000/N)
    for _ in range(7):
        o, L = globals()[nome](N > 30000); triangular(o); base = len(o.data.polygons); picotar(o, lado, 3); triangular(o); n = len(o.data.polygons); print(nome, 'base', base, 'lado', round(lado, 4), 'tris', n, flush=True)
        if .88*N < n <= N: return o
        lado *= min(2.2, max(.45, (max(n-base*.8, 50)/max(N*.95-base*.8, 50))**.5)); bpy.data.objects.remove(o)
    raise SystemExit('não coube em '+str(N))
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--')+1:]; nome = A[0]
    if A[1:]:
        limpar(); o, _ = globals()[nome](True); o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(25)); c = Si(np.array([list(q) for q in o.bound_box])); lo, hi = c.min(0), c.max(0); print('caixa', lo.round(2), hi.round(2))
        previa(nome, (lo+hi)/2, np.linalg.norm(hi-lo)/2*.80, vistas=((28, 8), (0, 4), (-60, 28)), lado=560, amostras=24, metal=True)
    else:
        for N, suf in ((60000, ''), (20000, '-leve')): limpar(); o = fazer(nome, N); exportar(o, nome+suf, AO[nome], 25)
