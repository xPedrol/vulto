# A figura velada: corpo por campo de distância, túnica e véu por simulação de tecido.
# Medidas em unidades de 10 cm (corpo com ~18,6 de altura). y=0 no chão.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import rosto as R, mathutils
def corpo(p, cabeca=True):
    m = espelho(p); x, y, z = m
    # tronco levemente em contraposto
    d = elipse(p, (0, 13.2, .05), (1.55, 1.75, 1.0)); d = uniao(d, elipse(p, (.05, 11.2, .05), (1.22, 1.4, .82)), 1.0)
    d = uniao(d, elipse(p, (.12, 9.6, 0), (1.62, 1.35, 1.12)), 1.0)
    d = uniao(d, elipse(m, (.62, 12.95, .80), (.62, .66, .55)), .5)
    d = uniao(d, cone(m, (.3, 15.0, -.1), (1.72, 14.45, -.05), .42, .52), .6)
    d = uniao(d, cone(p, (0, 14.4, -.1), (0, 16.2, .18), .60, .52), .5)
    # braços: descem e as mãos se juntam à frente do ventre
    for s, dy in ((1, 0), (-1, .25)):
        o, c, h = (1.85*s, 14.3, -.05), (2.25*s, 11.45, .15), (.18*s, 10.35+dy, 1.75)
        d = uniao(d, cone(p, o, c, .55, .42), .5); d = uniao(d, cone(p, c, h, .42, .30), .3)
    d = uniao(d, elipse(p, (.05, 10.35, 1.85), (.55, .5, .34)), .25)
    # pernas: a esquerda dele avança e marca o joelho
    d = uniao(d, cone(p, (.75, 9.0, 0), (.85, 5.0, .1), .92, .55), .8); d = uniao(d, cone(p, (.85, 5.0, .1), (.85, .5, -.1), .55, .35), .3)
    d = uniao(d, cone(p, (-.75, 9.0, .1), (-.95, 5.2, 1.0), .92, .60), .8); d = uniao(d, cone(p, (-.95, 5.2, 1.0), (-1.0, .5, .55), .56, .35), .3)
    d = uniao(d, elipse(p, (.9, .35, .45), (.4, .35, 1.0)), .3); d = uniao(d, elipse(p, (-1.05, .35, 1.15), (.4, .35, 1.0)), .3)
    if cabeca:   # o mesmo rosto da outra peça, baixado e um pouco virado
        q = girar(p, (.0, 17.35, .30), rx=13, ry=-14); e = .108; k = R.rosto(tuple(a/e for a in q), False)*e; d = uniao(d, k, .25)
    return d
def colisor(o, atrito, esp):
    modif_ = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = esp; o.collision.cloth_friction = atrito; o.collision.damping = .6
def tecido(o, quadros, massa=.25, dobra=.3, tensao=15, esp=.05, auto=True, enc=0, pinos=None, qual=8, ar=1.0):
    c = o.modifiers.new('t', 'CLOTH'); s = c.settings; s.quality = qual; s.mass = massa; s.air_damping = ar
    s.tension_stiffness = s.compression_stiffness = tensao; s.shear_stiffness = tensao*.35; s.bending_stiffness = dobra; s.tension_damping = s.compression_damping = 6
    k = c.collision_settings; k.distance_min = esp; k.use_self_collision = auto; k.self_distance_min = esp*.8; k.collision_quality = 3
    if enc: s.shrink_min = enc
    if pinos: s.vertex_group_mass = pinos; s.pin_stiffness = 1
    c.point_cache.frame_start = 1; c.point_cache.frame_end = quadros
    sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = quadros; ativo(o)
    for f in range(1, quadros+1): sc.frame_set(f)
    bpy.ops.object.modifier_apply(modifier='t')
def tunica():
    """tubo de pano largo preso nos ombros e cintado: dobras verticais até o chão"""
    nu, nv = 230, 150; vs = []; fs = []; rnd = np.random.default_rng(3); fase = rnd.uniform(0, 6.28, 6)
    for j in range(nv):
        t = j/(nv-1); y = 15.05-t*15.6
        for i in range(nu):
            a = 2*math.pi*i/nu
            pre = sum(math.sin(a*n+f)*w for n, f, w in ((13, fase[0], .5), (19, fase[1], .35), (29, fase[2], .22)))
            ab = suave(0, .30, np.float32(t)); rx = 1.35+1.15*ab+pre*.20*ab+.55*t; rz = .95+.95*ab+pre*.20*ab+.65*t
            vs.append((math.sin(a)*rx, y, math.cos(a)*rz+.25*t))
    for j in range(nv-1):
        for i in range(nu): a = j*nu+i; b = j*nu+(i+1) % nu; fs.append((a, b, b+nu, a+nu))
    m = bpy.data.meshes.new('tunica'); m.from_pydata(Bl(vs).tolist(), [], fs); o = bpy.data.objects.new('tunica', m); bpy.context.collection.objects.link(o)
    g = o.vertex_groups.new(name='pino'); g.add(list(range(nu*2)), 1, 'REPLACE'); return o
def veu():
    """pano redondo largado sobre a cabeça, mais comprido atrás"""
    n = 215; L = 9.3; vs = []; ix = {}; fs = []
    for j in range(n):
        for i in range(n):
            u, v = (i/(n-1)*2-1)*L, (j/(n-1)*2-1)*L
            if (u/L)**2+(v/L)**2 < .98: ix[i, j] = len(vs); vs.append((u*.92, 19.35+.02*math.sin(u*3+v*2), v-1.9))
    for (i, j) in ix:
        q = [(i, j), (i, j+1), (i+1, j+1), (i+1, j)]
        if all(k in ix for k in q): fs.append([ix[k] for k in q])
    m = bpy.data.meshes.new('veu'); m.from_pydata(Bl(vs).tolist(), [], fs); o = bpy.data.objects.new('veu', m); bpy.context.collection.objects.link(o); return o
def colar(veu, corpo):
    """encosta o véu nas feições: projeta na direção do olhar e guarda as dobras como relevo por cima"""
    from mathutils.bvhtree import BVHTree
    modif(veu, 'SUBSURF', levels=1); b = bmesh.new(); b.from_mesh(corpo.data); t = BVHTree.FromBMesh(b); b.free(); m = veu.data; n = len(m.vertices)
    v = np.empty(n*3, F); m.vertices.foreach_get('co', v); v = v.reshape(-1, 3).astype(float); s = Si(v); g_ = math.radians(-14); fr = np.array((math.sin(g_), 0, math.cos(g_))); lat = np.array((math.cos(g_), 0, -math.sin(g_)))
    c = np.array((0, 17.2, .30)); r = s-c; x, y, z = r@lat, r[:, 1], r@fr; w = 1-suave(.50, 1.30, np.sqrt((x/.98)**2+(y/1.75)**2)); w *= suave(.25, .75, z); perto = np.where(w > 0)[0]; bz = z.copy(); D = mathutils.Vector(Bl(-fr)[0])
    for i in perto.tolist():
        o = c+lat*x[i]+fr*4; o[1] = s[i, 1]; h = t.ray_cast(mathutils.Vector(Bl(o)[0]), D)
        if h[0] is not None: bz[i] = (Si(h[0])[0]-c)@fr
        else: bz[i] = z[i]-.9
    e = np.empty(len(m.edges)*2, np.int32); m.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); e = np.vstack([e, e[:, ::-1]]); g = np.maximum(np.bincount(e[:, 0], minlength=n), 1)
    med = lambda a, k: a if k == 0 else med(.4*a+.6*np.bincount(e[:, 0], a[e[:, 1]], n)/g, k-1)
    w *= suave(-1.95, -.95, y); bz = np.where(w > 0, np.clip(bz, z-.62, z+.5), z); baixo = suave(-.85, -1.25, y); bz = np.where(w > 0, bz*(1-baixo)+med(np.where(w > 0, bz, z), 45)*baixo, z)
    zs = med(z, 90); bs = med(bz, 9); novo = np.maximum(bs, bz)+.05+np.maximum((z-zs)*.30, -.015); w = med(w, 30); v += Bl(((novo-z)*w)[:, None]*fr)
    m.vertices.foreach_set('co', v.astype(F).reshape(-1)); m.update(); modif(veu, 'SMOOTH', factor=.5, iterations=3); print('colou', len(perto), flush=True)
def chao():
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); o = bpy.context.object; o['manter'] = 1; colisor(o, 30, .05); return o
if __name__ == '__main__':
    etapa = ARG[0] if (ARG := sys.argv[sys.argv.index('--')+1:]) else 'corpo'
    limpar(); arq = os.path.join(PREV, 'vulto.blend')
    if etapa == 'corpo':
        v, t = malha_sdf(corpo, (-3.2, -.2, -2), (3.2, 19.2, 3.2), .055); o = objeto('corpo', v, t); modif(o, 'SMOOTH', factor=.5, iterations=2)
        colisor(o, 6, .04); chao(); bpy.ops.wm.save_as_mainfile(filepath=arq)
        previa('vulto_corpo', (0, 9.5, 0), 10.5, vistas=((0, 0), (45, 6), (180, 0)), lado=440, amostras=12)
    if etapa == 'tunica':
        bpy.ops.wm.open_mainfile(filepath=arq); o = tunica(); tecido(o, 70, massa=.35, dobra=.12, esp=.045, pinos='pino', qual=6)
        colisor(o, 8, .04); bpy.ops.wm.save_as_mainfile(filepath=arq.replace('vulto.', 'vulto2.'))
        previa('vulto_tunica', (0, 9.5, 0), 10.5, vistas=((0, 0), (45, 6), (180, 0)), lado=440, amostras=12)
    if etapa == 'final':
        bpy.ops.wm.open_mainfile(filepath=arq.replace('vulto.', 'vulto3.')); os_ = [bpy.data.objects[n] for n in ('corpo', 'tunica', 'veu')]
        for o in list(bpy.data.objects):
            if o not in os_: bpy.data.objects.remove(o)
        for o in os_:
            for m in list(o.modifiers): o.modifiers.remove(m)
        colar(os_[2], os_[0])
        for o in os_:
            if o.name == 'tunica': modif(o, 'SUBSURF', levels=1)
            if o.name != 'corpo': modif(o, 'SOLIDIFY', thickness=.06, offset=0)
        ativo(os_[0]); [o.select_set(True) for o in os_]; bpy.ops.object.join(); o = bpy.context.object; o.name = 'vulto_final'
        modif(o, 'REMESH', mode='VOXEL', voxel_size=.036, use_smooth_shade=True); modif(o, 'SMOOTH', factor=.5, iterations=3)
        b = bmesh.new(); b.from_mesh(o.data); vis = set(); ilhas = []
        for f in b.faces:   # fica só a casca de fora
            if f in vis: continue
            pilha = [f]; vis.add(f); ilha = []
            while pilha:
                g = pilha.pop(); ilha.append(g)
                for e in g.edges:
                    for h in e.link_faces:
                        if h not in vis: vis.add(h); pilha.append(h)
            ilhas.append(ilha)
        ilhas.sort(key=len, reverse=True); print('ilhas', [len(i) for i in ilhas[:6]], flush=True); bmesh.ops.delete(b, geom=[f for i in ilhas[1:] for f in i], context='FACES'); b.to_mesh(o.data); b.free()
        bpy.ops.wm.save_as_mainfile(filepath=arq.replace('vulto.', 'vulto4.')); previa('vulto_final', (0, 15.2, .5), 4.6, vistas=((0, 2), (40, 6), (-35, 0)), lado=620, amostras=20)
    if etapa == 'veu':
        bpy.ops.wm.open_mainfile(filepath=arq.replace('vulto.', 'vulto2.')); t = bpy.data.objects['tunica']; b = bmesh.new(); b.from_mesh(t.data); s = sum(f.normal.x*f.calc_center_median().x+f.normal.y*f.calc_center_median().y for f in b.faces)
        if s < 0: bmesh.ops.reverse_faces(b, faces=b.faces[:]); print('normais viradas', s, flush=True)
        b.to_mesh(t.data); b.free(); t.collision.thickness_outer = .06
        o = veu(); tecido(o, 80, massa=.30, dobra=.015, esp=.035, qual=5, auto=True)
        bpy.ops.wm.save_as_mainfile(filepath=arq.replace('vulto.', 'vulto3.'))
        previa('vulto_veu', (0, 9.5, 0), 10.5, vistas=((0, 0), (45, 6), (180, 0), (20, 25)), lado=440, amostras=12)
