# Todas as peças que o metal copia, prontas para exportar. bash 3d/r.sh pecas.py <nome> [previa|N]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import mathutils
def bm_caixas(nome, L, bisel=.03, seg=2):
    """L = lista de (centro, meia medida, (rx,ry,rz) graus, bisel ou None)"""
    todos = bmesh.new()
    for q in L:
        c, h = q[0], q[1]; r = q[2] if len(q) > 2 and q[2] else (0, 0, 0); bz = q[3] if len(q) > 3 and q[3] is not None else bisel
        b = bmesh.new(); bmesh.ops.create_cube(b, size=2); bmesh.ops.scale(b, vec=h, verts=b.verts)
        bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bz, min(h)*.45), segments=seg, profile=.5, affect='EDGES')
        M = mathutils.Matrix.Translation(c) @ mathutils.Euler([math.radians(a) for a in r], 'XYZ').to_matrix().to_4x4()
        bmesh.ops.transform(b, matrix=M, verts=b.verts); t = bpy.data.meshes.new('t'); b.to_mesh(t); b.free(); todos.from_mesh(t); bpy.data.meshes.remove(t)
    for v in todos.verts: v.co = (v.co.x, -v.co.z, v.co.y)     # site -> Blender
    m = bpy.data.meshes.new(nome); bmesh.ops.recalc_face_normals(todos, faces=todos.faces); todos.to_mesh(m); todos.free()
    o = bpy.data.objects.new(nome, m); bpy.context.collection.objects.link(o); return o
def dentro(P, L, folga):
    """marca pontos enterrados em alguma caixa (P no espaço do site)"""
    ok = np.zeros(len(P), bool)
    for q in L:
        r = q[2] if len(q) > 2 and q[2] else (0, 0, 0); R = np.array(mathutils.Euler([math.radians(a) for a in r], 'XYZ').to_matrix())
        l = np.abs((P-np.array(q[0]))@R); ok |= (l < np.array(q[1])-folga).all(1)
    return ok
def aparar(o, L, folga=.012, extra=None):
    b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); fs = b.faces[:]
    P = np.array([[list(v.co) for v in f.verts][:3] for f in fs]); n = len(fs); P = np.concatenate([P, (P+np.roll(P, 1, 1))/2, P.mean(1, keepdims=True)], 1); P = Si(P.reshape(-1, 3)); d = dentro(P, L, folga)
    if extra is not None: d |= extra(P)
    d = d.reshape(n, 7).all(1); bmesh.ops.delete(b, geom=[f for f, k in zip(fs, d) if k], context='FACES'); b.to_mesh(o.data); b.free(); print('aparou', d.sum(), 'de', n, flush=True)
def duro(nome, L, N, bisel=.03, extra=None, semente=1, seg=2, ini=1.35):
    """caixas -> triângulos irregulares, com total perto de N"""
    area = 0
    for q in L: h = q[1]; area += 8*(h[0]*h[1]+h[1]*h[2]+h[0]*h[2])
    lado = math.sqrt(area/N*2.31)*ini
    for _ in range(5):
        o = bm_caixas(nome, L, bisel, seg); picotar(o, lado, semente); aparar(o, L, extra=extra); triangular(o); n = len(o.data.polygons); print('lado', round(lado, 4), 'tris', n, flush=True)
        if .86*N < n <= N: break
        lado *= math.sqrt(n/(N*.94)); bpy.data.objects.remove(o)
    else: o = bm_caixas(nome, L, bisel, seg); picotar(o, lado, semente); aparar(o, L, extra=extra); triangular(o)
    return o

# ---------- desenho das peças (metros) ----------
def bloco():
    """monólito com fresta: molduras recuadas em volta de uma linha vertical"""
    W, H, D = 1.35, 2.25, 1.35; L = [((0, 0, -.32), (W, H, D-.32))]
    for lx, ly, z in ((1.35, 2.25, D-.08), ): pass
    # molduras na frente: cada uma mais recuada
    def moldura(x, y, larg, z0, z1):
        zc, hz = (z0+z1)/2, (z1-z0)/2
        return [((-(x-larg/2), 0, zc), (larg/2, y, hz)), ((x-larg/2, 0, zc), (larg/2, y, hz)), ((0, y-larg/2, zc), (x-larg, larg/2, hz)), ((0, -(y-larg/2), zc), (x-larg, larg/2, hz))]
    f = D-.64
    L += moldura(W, H, .30, f-.02, D); L += moldura(W-.30, H-.30, .26, f-.02, D-.16); L += moldura(W-.56, H-.56, .24, f-.02, D-.32)
    L += [((-.335, 0, f+.06), (.275, H-.80, .10)), ((.335, 0, f+.06), (.275, H-.80, .10))]
    # talhos nas laterais e atrás
    for s in (-1, 1):
        for i, (y, h) in enumerate(((1.35, .62), (.05, .42), (-1.25, .66))): L += [((s*(W+.05), y, -.25), (.09, h, .82-.12*i))]
    L += [((0, 1.1, -D-.02), (.95, .75, .1)), ((0, -.95, -D-.02), (.75, .85, .1))]
    return L
def cadeira():
    """a cadeira do vigia: assento e encosto curvos, pés de tubo quadrado. 1 unidade = 1 m na cadeira real"""
    L = []; t = .0135
    for s in (-1, 1):
        L += [((s*.205, .215, .195), (t, .222, t), (3, 0, s*2.4), .004), ((s*.205, .43, -.215), (t, .445, t), (-6, 0, s*1.6), .004)]
        L += [((s*.198, .425, -.005), (t*.85, t*.9, .205), None, .003), ((s*.212, .15, -.01), (t*.7, t*.7, .20), (2, 0, 0), .003)]
        L += [((s*.226, .655, -.03), (.021, .011, .190), (0, 0, 0), .006), ((s*.232, .55, .14), (t*.8, .11, t*.8), (0, 0, 0), .003)]
    L += [((0, .425, .19), (.20, t*.9, t*.85), None, .003), ((0, .425, -.20), (.20, t*.9, t*.85), None, .003), ((0, .16, -.20), (.205, t*.7, t*.7), None, .003)]
    n = 9
    for i in range(n):   # assento: ripas com leve concha
        a = (i+.5)/n*2-1; L += [((a*.203, .449+.012*a*a, .0), (.0215, .0095, .218), (0, 0, a*5), .004)]
    for i in range(n):   # encosto
        a = (i+.5)/n*2-1; L += [((a*.195, .775, -.262+.035*(a*a)), (.0212, .105, .0085), (-7, -a*18, 0), .004)]
    return [((c[0], c[1]-.44, c[2]), h, *r) for c, h, *r in L]
def porta():
    """portal de degraus com duas folhas e a fresta no meio. 6,4 x 10,4 m"""
    L = []; W, H = 3.2, 10.4
    for i, (w, h, d, larg) in enumerate(((W, H, .95, .55), (W-.55, H-.55, .72, .45), (W-1.0, H-1.0, .50, .38))):
        L += [((-(w-larg/2), h/2, 0), (larg/2, h/2, d)), ((w-larg/2, h/2, 0), (larg/2, h/2, d)), ((0, h-larg/2, 0), (w-larg, larg/2, d))]
    a = W-1.38; hf = H-1.38
    for s in (-1, 1):
        L += [((s*(a/2+.035), hf/2, 0), (a/2-.035, hf/2, .16))]
        y = .34; k = 0; alt = (.95, .32, 1.55, .5, .32, 2.1, .32, .7, 1.2, .32, .5) if s > 0 else (.32, 1.7, .5, .32, .95, .32, 1.35, .32, 1.6, .5, .7)
        for h in alt:   # lajes deitadas, cada uma numa profundidade
            if y+h > hf: h = hf-y
            if h < .1: break
            p = (.20, .44, .28, .58, .24, .36)[(k*5+(s > 0)*2) % 6]; r = (0, .22, .06, .38, 0, .14)[(k*7+(s > 0)*3) % 6]
            L += [((s*(.035+(a-r)/2+r*(k % 2 == 0)), y+h/2, 0), ((a-r)/2-.002, h/2-.012, p))]; y += h; k += 1
    L += [((0, .10, 0), (W+.25, .10, 1.25)), ((0, .26, 0), (W-.2, .07, 1.02))]
    return L
def cabelo(sem=11):
    """prismas de basalto no lugar do cabelo. centímetros, mesmo espaço do rosto"""
    rnd = np.random.default_rng(sem); L = []; g = (1+5**.5)/2; n = 330
    for i in range(n):
        y = 1-2*(i+.5)/n; r = math.sqrt(1-y*y); a = 2*math.pi*i/g; d = np.array((r*math.sin(a), y, r*math.cos(a)))
        c = np.array((0, 3.2, -.9))+d*np.array((6.7, 7.8, 8.8))
        # linha do cabelo: testa alta, desce pelas têmporas até a mandíbula
        lim = 5.1-1.15*max(0, 8.6-c[1]) if c[1] > 1.6 else -2.4-.25*max(0, -c[1])
        if c[2] > lim+rnd.uniform(-.35, .35): continue
        if c[1] < -5.0: continue
        tras = np.array((0, .16, -1.0)); w = .35+.45*max(0, -d[2]); e = d*(1-w)+tras*w; e[0] *= 1.15; e /= np.linalg.norm(e)
        comp_ = 1.0+2.2*rnd.random()**2+(4.6*rnd.random()**1.6)*(max(0, -d[2])*.9+max(0, d[1])*.35)
        q = mathutils.Vector(e).to_track_quat('Y', 'Z'); q = mathutils.Quaternion(e, math.radians(rnd.choice((0, 12, -9, 45))*.5)) @ q; eu = q.to_euler('XYZ')
        t = rnd.choice((.62, .78, .95, 1.15), p=(.25, .35, .25, .15)); h = comp_/2+1.2; m = c-e*1.9+e*h
        L.append((tuple(m), (t, h, t*rnd.choice((1, 1, .7))), tuple(math.degrees(k) for k in eu), .07))
    return L
def base_pescoco(sem=5):
    rnd = np.random.default_rng(sem); L = []
    for i in range(-4, 5):
        for j in range(-4, 5):
            x, z = i*1.62, j*1.62-2.6; r = math.hypot(x, z+2.6)
            if r > 6.4: continue
            alt = -11.9+rnd.uniform(-1.3, .6)-(r > 4.4)*rnd.uniform(.4, 2.4); fundo = -16.0-rnd.random()**2*9*(1.15-r/8)
            L.append(((x, (alt+fundo)/2, z), (.80, (alt-fundo)/2, .80), None, .07))
    return L
def grao(p):
    """um fragmento: lâmina triangular com encaixes, degraus e fresta"""
    x, y, z = p; k = math.sqrt(3); q = None
    def tri(x, y, r):
        a = np.maximum(np.maximum(y, -y*.5+x*k/2), -y*.5-x*k/2); return a-r
    e = -.0; d2 = tri(x, y, 2.9); cant = comp(x, y+5.8*0-(-5.8), 0*x)
    for s in range(3):   # cantos cortados
        a = math.radians(-90+120*s); c = x*math.cos(a)+y*math.sin(a); d2 = np.maximum(d2, c-4.75)
    d = np.maximum(d2, np.abs(z)-.95)
    for s in range(3):   # dentes de encaixe em cada lado
        a = math.radians(90+120*s); u = -x*math.sin(a)+y*math.cos(a); v = x*math.cos(a)+y*math.sin(a)
        d = corte(d, np.maximum(np.maximum(np.abs(u-1.25)-.55, 2.25-v), np.abs(z)-.42), .03)
        d = corte(d, np.maximum(np.maximum(np.abs(u+2.2)-.18, 2.55-v), np.abs(z)-3), .03)
        d = np.minimum(d, np.maximum(np.maximum(np.abs(u+.85)-.42, np.maximum(2.5-v, v-3.42)), np.abs(z)-.36))
    for r, f in ((2.15, .78), (1.62, .60), (1.12, .40)):   # degraus nas duas faces
        d = corte(d, np.maximum(tri(x, y, r), f-np.abs(z)), .03)
    for r in (2.42, 2.55, 2.68): d = corte(d, np.maximum(np.abs(tri(x, y, r))-.028, .90-np.abs(z)), .015)
    d = corte(d, np.maximum(np.abs(x)-.09, np.maximum(np.abs(y-.12)-.78, -9+np.abs(z)*0)), .02)   # a fresta
    return d-.035
LETRAS_W = 4.6; LETRAS_H = 9.0

def fazer(nome, N):
    """devolve (objeto reduzido, denso ou None, ângulo de quina, distância de oclusão)"""
    if nome in ('bloco', 'porta', 'cadeira'):
        L = globals()[nome](); return duro(nome, L, N, {'bloco': .035, 'porta': .045, 'cadeira': .003}[nome], seg=1 if nome == 'cadeira' else 2, ini=4 if nome == 'cadeira' else 1.35), None, 20, {'bloco': .8, 'porta': 1.2, 'cadeira': .12}[nome]
    if nome == 'grao':
        v, t = malha_sdf(grao, (-5.4, -5.4, -1.2), (5.4, 5.4, 1.2), .05 if N > 30000 else .07); a = objeto(nome, v, t); o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o)
        reduzir(o, N); a.hide_render = True; return o, a, None, 1.6
    if nome == 'mao':
        import mao as M; M.preparar(); v, t = malha_sdf(M.mao, (-7, -13, -5), (10, 22, 10), .10); it, ao = 2, 4
    if nome == 'coracao':
        import coracao as M; M.preparar(); v, t = malha_sdf(M.coracao, (-6.5, -8, -5.5), (6.5, 10.5, 5), .075); it, ao = 1, 3
    if nome in ('mao', 'coracao'):
        a = objeto(nome, v, t); modif(a, 'SMOOTH', factor=.5, iterations=it); o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o)
        reduzir(o, N); a.hide_render = True; return o, a, None, ao
    if nome == 'rosto':
        import rosto as M; n1 = int(N*.50); pe = base_pescoco(); ca = cabelo()
        v, t = malha_sdf(lambda p: np.maximum(M.rosto(p), -(p[1]+13.4)), (-9, -14.5, -11), (9, 12.5, 13), .085); a = objeto('pele', v, t); modif(a, 'SMOOTH', factor=.5, iterations=2)
        aparar(a, ca+pe, .15); o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o); reduzir(o, n1)
        def craneo(P): P = P.astype(F); return M.rosto((P[:, 0], P[:, 1], P[:, 2])) < -.25
        h = duro('prismas', ca+pe, N-n1, .07, extra=craneo)
        # normais: a pele usa as da malha densa; prismas usam quina viva. junta com normais próprias
        o.data.shade_smooth(); h.data.set_sharp_from_angle(angle=math.radians(20)); ativo(o); h.select_set(True); bpy.ops.object.join(); bpy.data.objects.remove(a); return o, None, 38, 3.5
    if nome == 'vulto':
        bpy.ops.wm.open_mainfile(filepath=os.path.join(PREV, 'vulto4.blend')); a = bpy.data.objects['vulto_final']
        for q in list(bpy.data.objects):
            if q != a: bpy.data.objects.remove(q)
        o = a.copy(); o.data = a.data.copy(); bpy.context.collection.objects.link(o); reduzir(o, N); a.hide_render = True; return o, a, None, 2.5
if __name__ == '__main__':
    A = sys.argv[sys.argv.index('--')+1:]; nome = A[0]; limpar()
    if A[1:] and A[1] == 'previa':
        o, a, ang, ao = fazer(nome, int(A[2]) if A[2:] else 24000)
        if ang: o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(ang))
        c = Si(np.array([list(q) for q in o.bound_box])); lo, hi = c.min(0), c.max(0); r = np.linalg.norm(hi-lo)/2*.92
        previa(nome, (lo+hi)/2, r, vistas=((0, 0), (35, 12), (90, 0), (-140, 20)), lado=440, amostras=16, metal='metal' in A)
    else:
        for N, suf in ((60000, ''), (20000, '-leve')):
            limpar(); o, a, ang, ao = fazer(nome, N); exportar(o, nome+suf, ao, ang, a)
