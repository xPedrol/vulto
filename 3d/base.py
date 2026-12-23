# Ferramentas comuns: escultura por campo de distância, malha, prévia e exportação dos fragmentos.
# Eixos do site: x para a direita, y para cima, z para a frente.
import bpy, bmesh, numpy as np, openvdb, gzip, struct, math, os, sys, time
from concurrent.futures import ThreadPoolExecutor
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREV = os.path.join(RAIZ, '3d', 'previa')
F = np.float32

# ---------- campo de distância ----------
def comp(x, y, z): return np.sqrt(x*x + y*y + z*z)
def esfera(p, c, r): return comp(p[0]-c[0], p[1]-c[1], p[2]-c[2]) - r
def girar(p, c, rx=0, ry=0, rz=0):
    """leva p para o espaço de um corpo em c girado (graus)"""
    x, y, z = p[0]-c[0], p[1]-c[1], p[2]-c[2]
    if rz: a = math.radians(-rz); x, y = x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)
    if ry: a = math.radians(-ry); z, x = z*math.cos(a)-x*math.sin(a), z*math.sin(a)+x*math.cos(a)
    if rx: a = math.radians(-rx); y, z = y*math.cos(a)-z*math.sin(a), y*math.sin(a)+z*math.cos(a)
    return x, y, z
def elipse(p, c, r, rx=0, ry=0, rz=0):
    x, y, z = girar(p, c, rx, ry, rz)
    k0 = comp(x/r[0], y/r[1], z/r[2]); k1 = comp(x/r[0]**2, y/r[1]**2, z/r[2]**2)
    return k0*(k0-1)/np.maximum(k1, 1e-6)
def caixa(p, c, h, rx=0, ry=0, rz=0, arred=0):
    x, y, z = girar(p, c, rx, ry, rz)
    qx, qy, qz = np.abs(x)-h[0]+arred, np.abs(y)-h[1]+arred, np.abs(z)-h[2]+arred
    return comp(np.maximum(qx,0), np.maximum(qy,0), np.maximum(qz,0)) + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - arred
def cone(p, a, b, ra, rb):
    """cápsula com raio que varia de ra a rb"""
    bx, by, bz = b[0]-a[0], b[1]-a[1], b[2]-a[2]
    x, y, z = p[0]-a[0], p[1]-a[1], p[2]-a[2]
    h = np.clip((x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz), 0, 1)
    return comp(x-bx*h, y-by*h, z-bz*h) - (ra+(rb-ra)*h)
def tubo(p, pts, rs):
    """corrente de cápsulas; rs é um raio ou um por ponto"""
    if np.isscalar(rs): rs = [rs]*len(pts)
    d = None
    for i in range(len(pts)-1):
        e = cone(p, pts[i], pts[i+1], rs[i], rs[i+1]); d = e if d is None else np.minimum(d, e)
    return d
def uniao(a, b, k):
    h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b) - h*h*h*k/6
def corte(a, b, k):  # a menos b
    h = np.maximum(k-np.abs(a+b), 0)/k; return np.maximum(a, -b) + h*h*h*k/6
def inter(a, b, k):
    h = np.maximum(k-np.abs(a-b), 0)/k; return np.maximum(a, b) + h*h*h*k/6
def espelho(p): return (np.abs(p[0]), p[1], p[2])
def suave(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def curva(pts, n):
    """Catmull-Rom por uma lista de pontos (qualquer dimensão)"""
    P = np.array(pts, float); P = np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
    m = len(P)-3
    for u in np.linspace(0, m-1e-6, n):
        i = int(u); t = u-i; a, b, c, d = P[i:i+4]
        out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(out)

def malha_sdf(f, lo, hi, voxel, bloco=24):
    """avalia f só perto da superfície e devolve (verts, tris)"""
    t0 = time.time(); lo = np.array(lo, F); n = np.ceil((np.array(hi)-lo)/voxel).astype(int); n = (np.ceil(n/bloco)*bloco).astype(int)
    G = np.full(n, voxel*4, F); nb = n//bloco; tarefas = []
    c = [lo[i]+(np.arange(nb[i])+.5)*bloco*voxel for i in range(3)]
    X, Y, Z = np.meshgrid(*[a.astype(F) for a in c], indexing='ij'); D = f((X, Y, Z)); lim = bloco*voxel*.87*1.5
    for i, j, k in np.ndindex(*nb):
        if abs(D[i, j, k]) < lim: tarefas.append((i, j, k))
        elif D[i, j, k] < 0: G[i*bloco:(i+1)*bloco, j*bloco:(j+1)*bloco, k*bloco:(k+1)*bloco] = -voxel*4
    def um(t):
        s = [lo[a]+(np.arange(bloco)+t[a]*bloco)*voxel for a in range(3)]
        P = np.meshgrid(*[a.astype(F) for a in s], indexing='ij')
        G[tuple(slice(t[a]*bloco, (t[a]+1)*bloco) for a in range(3))] = np.clip(f(tuple(P)), -voxel*4, voxel*4)
    with ThreadPoolExecutor(12) as ex: list(ex.map(um, tarefas))
    g = openvdb.FloatGrid(background=float(voxel*4)); g.copyFromArray(G)
    v, tr, q = g.convertToPolygons(isovalue=0.0, adaptivity=0.0)
    v = np.asarray(v, np.float64)*voxel + lo; tris = [np.asarray(tr, int).reshape(-1, 3)]
    if len(q): q = np.asarray(q, int); tris += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    tris = np.vstack(tris)[:, ::-1]
    # confere a orientação pelo volume
    a, b, c_ = v[tris[:, 0]], v[tris[:, 1]], v[tris[:, 2]]
    if np.einsum('ij,ij->', a, np.cross(b, c_)) < 0: tris = tris[:, ::-1]
    print(f'SDF {len(v)} verts {len(tris)} tris {time.time()-t0:.1f}s', flush=True)
    return v, tris

# ---------- malha do Blender ----------
def limpar(): bpy.ops.wm.read_factory_settings(use_empty=True)
def Bl(v): v = np.asarray(v, float).reshape(-1, 3); return np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)   # site -> Blender
def Si(v): v = np.asarray(v, float).reshape(-1, 3); return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)   # Blender -> site
def objeto(nome, v, tris, suave_=True):
    m = bpy.data.meshes.new(nome); m.from_pydata(Bl(v).tolist(), [], np.asarray(tris).tolist()); m.update()
    if suave_: m.shade_smooth()
    o = bpy.data.objects.new(nome, m); bpy.context.collection.objects.link(o); return o
def ativo(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def modif(o, tipo, **k):
    m = o.modifiers.new(tipo, tipo)
    for a, b in k.items(): setattr(m, a, b)
    ativo(o); bpy.ops.object.modifier_apply(modifier=m.name)
def triangular(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.triangulate(b, faces=b.faces[:]); b.to_mesh(o.data); b.free()
def reduzir(o, alvo):
    triangular(o); n = len(o.data.polygons)
    if n > alvo: modif(o, 'DECIMATE', ratio=alvo/n, use_collapse_triangulate=True); triangular(o)
    print('reduzido', n, '->', len(o.data.polygons), flush=True)
def picotar(o, lado, semente=1, tremor=.16):
    """divide a malha pela aresta mais longa, em pontos sorteados: triângulos irregulares, sempre no mesmo plano"""
    triangular(o); m = o.data; v = np.empty(len(m.vertices)*3, F); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3).astype(float)
    t = np.array([list(p.vertices) for p in m.polygons]); rnd = np.random.default_rng(semente); lim = lado*rnd.uniform(1.0, 1.9, len(t))
    for _ in range(40):
        e = np.stack([t, np.roll(t, -1, 1)], 2); e = np.sort(e.reshape(-1, 2), 1); u, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.reshape(-1, 3)
        L = np.linalg.norm(v[u[:, 0]]-v[u[:, 1]], axis=1)*(1+np.arange(len(u))*1e-9); T = L[inv]; k = T.argmax(1); mx = T.max(1); longa = inv[np.arange(len(t)), k]
        marca = np.zeros(len(u), bool); marca[longa[mx > lim]] = True
        if not marca.any(): break
        while True:
            falta = marca[inv].any(1) & ~marca[longa]
            if not falta.any(): break
            marca[longa[falta]] = True
        ids = np.full(len(u), -1); ids[marca] = len(v)+np.arange(marca.sum()); w = rnd.uniform(.40, .60, marca.sum())[:, None]
        v = np.vstack([v, v[u[marca, 0]]*w+v[u[marca, 1]]*(1-w)]); novo = []; nl = []
        for tr, iv, kk, l in zip(t.tolist(), inv.tolist(), k.tolist(), lim.tolist()):
            if ids[iv[kk]] < 0: novo.append(tr); nl.append(l); continue
            a, b, c = tr[kk], tr[(kk+1) % 3], tr[(kk+2) % 3]; p = ids[iv[kk]]; q = ids[iv[(kk+1) % 3]]; r = ids[iv[(kk+2) % 3]]
            fs = ([(a, p, r), (r, p, c)] if r >= 0 else [(a, p, c)])+([(p, b, q), (p, q, c)] if q >= 0 else [(p, b, c)])
            novo += fs; nl += [l]*len(fs)
        t = np.array(novo); lim = np.array(nl)*rnd.uniform(.92, 1.08, len(t))
    # treme só os vértices cercados de faces no mesmo plano, sem virar nenhuma
    def nor(v): return np.cross(v[t[:, 1]]-v[t[:, 0]], v[t[:, 2]]-v[t[:, 0]])
    N = nor(v); A = np.linalg.norm(N, axis=1, keepdims=True)+1e-15; n = N/A; sm = np.zeros((len(v), 3)); ct = np.zeros(len(v)); mn = np.full(len(v), 1e9)
    for i in range(3):
        np.add.at(sm, t[:, i], n); np.add.at(ct, t[:, i], 1); l = np.linalg.norm(v[t[:, i]]-v[t[:, (i+1) % 3]], axis=1); np.minimum.at(mn, t[:, i], l); np.minimum.at(mn, t[:, (i+1) % 3], l)
    vn = sm/np.maximum(ct, 1)[:, None]; plano = np.linalg.norm(vn, axis=1) > .99999
    ed = np.stack([t, np.roll(t, -1, 1)], 2).reshape(-1, 2); ed.sort(1); u, c = np.unique(ed, axis=0, return_counts=True); plano[u[c != 2].reshape(-1)] = False
    d = rnd.normal(size=(len(v), 3))*(mn*tremor)[:, None]; d -= vn*(d*vn).sum(1, keepdims=True); d[~plano] = 0
    for _ in range(12):
        ruim = (nor(v+d)*n).sum(1) < A[:, 0]*.25
        if not ruim.any(): break
        d[t[ruim].reshape(-1)] *= .4
    v += d; m.clear_geometry(); m.from_pydata(v.tolist(), [], t.tolist()); m.update()

# ---------- exportação ----------
def hilbert(p, bits=10):
    """índice de Hilbert 3D (Skilling), vetorizado"""
    X = [np.clip((p[:, i]*(2**bits-1)), 0, 2**bits-1).astype(np.int64) for i in range(3)]
    M = 1 << (bits-1); Q = M
    while Q > 1:
        P = Q-1
        for i in range(3):
            m = (X[i] & Q) != 0; X[0] = np.where(m, X[0] ^ P, X[0])
            t = np.where(m, 0, (X[0] ^ X[i]) & P); X[0] ^= t; X[i] ^= t
        Q >>= 1
    X[1] ^= X[0]; X[2] ^= X[1]; t = np.zeros_like(X[0]); Q = M
    while Q > 1: t = np.where((X[2] & Q) != 0, t ^ (Q-1), t); Q >>= 1
    X = [x ^ t for x in X]; h = np.zeros_like(X[0])
    for b in range(bits-1, -1, -1):
        for i in range(3): h = (h << 1) | ((X[i] >> b) & 1)
    return h
def ao_vertices(o, dist, amostras=96):
    """oclusão por vértice, no Cycles"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; gpu(); s.cycles.samples = amostras
    m = o.data
    if 'ao' in m.color_attributes: m.color_attributes.remove(m.color_attributes['ao'])
    a = m.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); m.color_attributes.active_color = a
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.light_settings.distance = dist
    if not m.materials: m.materials.append(bpy.data.materials.new('x'))
    ativo(o); s.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
    c = np.empty(len(m.vertices)*4, F); a.data.foreach_get('color', c); return c.reshape(-1, 4)[:, 0].copy()
def curvatura(v, tris, nrm):
    e = np.vstack([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]])
    d = v[e[:, 1]]-v[e[:, 0]]; L = np.linalg.norm(d, axis=1)+1e-9; k = -np.einsum('ij,ij->i', d, nrm[e[:, 0]])/L
    s = np.bincount(e[:, 0], k, len(v)); c = np.bincount(e[:, 0], minlength=len(v)); k = s/np.maximum(c, 1)
    for _ in range(2): k = .5*k+.5*np.bincount(e[:, 0], k[e[:, 1]], len(v))/np.maximum(c, 1)
    return k   # >0 = quina para fora
def exportar(o, nome, dist_ao, angulo=None, alto=None):
    """grava modelos/<nome>.bin.gz: triângulos em ordem de Hilbert"""
    m = o.data; nv = len(m.vertices); v = np.empty(nv*3, F); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    ao = ao_vertices(o, dist_ao)
    m.calc_loop_triangles(); nt = len(m.loop_triangles); tr = np.empty(nt*3, np.int32); m.loop_triangles.foreach_get('vertices', tr); tr = tr.reshape(-1, 3)
    if angulo is not None: m.set_sharp_from_angle(angle=math.radians(angulo))
    lp = np.empty(nt*3, np.int32); m.loop_triangles.foreach_get('loops', lp)
    cn = np.empty(len(m.loops)*3, F); m.corner_normals.foreach_get('vector', cn); n = cn.reshape(-1, 3)[lp].reshape(-1, 3, 3)
    vn = np.empty(nv*3, F); m.vertices.foreach_get('normal', vn); vn = vn.reshape(-1, 3)
    if alto is not None and angulo is None:   # normais da malha densa
        from mathutils.kdtree import KDTree
        hv = np.empty(len(alto.data.vertices)*3, F); alto.data.vertices.foreach_get('co', hv); hv = hv.reshape(-1, 3)
        hn = np.empty(len(hv)*3, F); alto.data.vertices.foreach_get('normal', hn); hn = hn.reshape(-1, 3)
        t = KDTree(len(hv)); [t.insert(p, i) for i, p in enumerate(hv.tolist())]; t.balance()
        for i, p in enumerate(v.tolist()):
            a = hn[[k for _, k, _ in t.find_n(p, 4)]].sum(0); vn[i] = a/(np.linalg.norm(a)+1e-9)
        n = vn[tr]
    k = curvatura(v, tr, vn); esc = np.percentile(np.abs(k), 97)+1e-6; k = np.clip(k/esc*.5+.5, 0, 1)
    v, n = Si(v), Si(n.reshape(-1, 3)).reshape(-1, 3, 3)
    lo, hi = v.min(0), v.max(0); cen = (lo+hi)/2; meia = (hi-lo).max()/2
    c = v[tr].mean(1); q = (c-lo)/np.maximum(hi-lo, 1e-6); ordem = np.argsort(hilbert(q), kind='stable'); tr, n = tr[ordem], n[ordem]
    pq = np.round((v-cen)/meia*32767).astype(np.int16)
    nf = n/np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-9); s = np.abs(nf).sum(2, keepdims=True); oc = nf/s
    xy = oc[..., :2].copy(); neg = oc[..., 2] < 0; w = (1-np.abs(oc[..., [1, 0]]))*np.where(oc[..., :2] >= 0, 1, -1); xy[neg] = w[neg]
    nq = np.round(xy*32767).astype(np.int16)
    # junta (posição, normal) iguais e renumera pela ordem de uso
    chave = np.concatenate([tr.reshape(-1, 1), nq.reshape(-1, 2)], 1).astype(np.int64)
    _, inv = np.unique(chave, axis=0, return_inverse=True); inv = inv.reshape(-1)
    prim = np.full(inv.max()+1, -1, np.int64); novo = np.empty(len(inv), np.int64); prox = 0; quem = []
    for i, a in enumerate(inv.tolist()):
        if prim[a] < 0: prim[a] = prox; prox += 1; quem.append(i)
        novo[i] = prim[a]
    quem = np.array(quem); vi = tr.reshape(-1)[quem]
    P = pq[vi]; A = np.round(np.clip(ao[vi], 0, 1)*255).astype(np.uint8); K = np.round(k[vi]*255).astype(np.uint8); O = nq.reshape(-1, 2)[quem]
    teto = np.maximum.accumulate(np.concatenate([[-1], novo[:-1]]))+1; cod = (teto-novo).astype(np.uint32)
    def planos(a):  # diferença entre vizinhos, bytes baixos e altos separados
        d = np.diff(a, axis=0, prepend=np.zeros((1, a.shape[1]), a.dtype)).astype(np.uint16).T.reshape(-1); return (d & 255).astype(np.uint8).tobytes()+(d >> 8).astype(np.uint8).tobytes()
    cb = b''.join((cod >> s & 255).astype(np.uint8).tobytes() for s in (0, 8, 16))
    da = lambda a: np.diff(a, prepend=np.uint8(0)).astype(np.uint8).tobytes()
    corpo = struct.pack('<4sII4f', b'VLT1', len(vi), nt, *cen, meia)+planos(P)+planos(O)+da(A)+da(K)+cb
    arq = os.path.join(RAIZ, 'modelos', nome+'.bin.gz'); open(arq, 'wb').write(gzip.compress(corpo, 9))
    print(f'EXPORTADO {nome}: {nt} tris, {len(vi)} verts, {os.path.getsize(arq)/1024:.0f} kB, caixa {lo.round(3)} {hi.round(3)}', flush=True)

# ---------- prévia ----------
def gpu():
    s = bpy.context.scene; s.cycles.device = 'GPU'; p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
def material(nome, cor, metal, rug, **k):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    for a, v in k.items(): b.inputs[a].default_value = v
    return m
def luz(nome, pos, alvo, forca, tam, cor=(1, 1, 1)):
    from mathutils import Vector
    l = bpy.data.lights.new(nome, 'AREA'); l.energy = forca; l.size = tam; l.color = cor; o = bpy.data.objects.new(nome, l)
    bpy.context.collection.objects.link(o); a, b = Vector(Bl(pos)[0]), Vector(Bl(alvo)[0]); o.location = a; o.rotation_euler = (b-a).to_track_quat('-Z', 'Y').to_euler(); return o
def previa(nome, centro, raio, vistas=((25, 8), (90, 0), (-40, -5)), lado=560, metal=False, amostras=40, lente=70):
    """uma imagem com várias vistas lado a lado: (giro, altura) em graus"""
    from mathutils import Vector
    s = bpy.context.scene; s.render.engine = 'CYCLES'; gpu(); s.cycles.samples = amostras; s.cycles.use_denoising = True
    s.view_settings.view_transform = 'AgX'
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (.05, .055, .06, 1)
    mt = material('prev', (.5, .51, .52) if metal else (.55, .54, .52), 1 if metal else 0, .32 if metal else .6)
    for o in bpy.data.objects:
        if o.type == 'MESH' and not o.get('manter'): o.data.materials.clear(); o.data.materials.append(mt)
    R = raio; c = np.array(centro, float); e = R*R
    luz('k', c+np.array([-2.2, 2.6, 2.4])*R, c, 420*e, 1.2*R); luz('r', c+np.array([3, .6, -1.2])*R, c, 420*e, 1.5*R, (1, .12, .08)); luz('f', c+np.array([1.5, .4, 3])*R, c, 40*e, 3*R)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); s.camera = cam; cam.data.lens = lente; cam.data.clip_end = 1000*R
    s.render.resolution_x = s.render.resolution_y = lado; ims = []; dist = R*lente/36*2.35
    for i, (g, h) in enumerate(vistas):
        a, b = math.radians(g), math.radians(h); p = c+dist*np.array([math.sin(a)*math.cos(b), math.sin(b), math.cos(a)*math.cos(b)])
        A, B = Vector(Bl(p)[0]), Vector(Bl(c)[0]); cam.location = A; cam.rotation_euler = (B-A).to_track_quat('-Z', 'Y').to_euler()
        arq = os.path.join(PREV, f'_{nome}{i}.png'); s.render.filepath = arq; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(arq); px = np.empty(lado*lado*4, F); im.pixels.foreach_get(px); ims.append(px.reshape(lado, lado, 4)); bpy.data.images.remove(im); os.remove(arq)
    T = np.concatenate(ims, 1); im = bpy.data.images.new('T', T.shape[1], lado); im.pixels.foreach_set(T.reshape(-1).astype(F)); im.filepath_raw = os.path.join(PREV, nome+'.png'); im.file_format = 'PNG'; im.save(); print('PREVIA', nome, flush=True)
