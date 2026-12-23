# Salão, letras e poço. bash 3d/r.sh ambiente.py <previa|assar|exportar> <salao|poco>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
import pecas, mathutils
CX = lambda x0, x1, y0, y1, z0, z1, *r: (((x0+x1)/2, (y0+y1)/2, (z0+z1)/2), (abs(x1-x0)/2, abs(y1-y0)/2, abs(z1-z0)/2), *r)
LX, LY, ZF, ZP = 15, 26, -30, 36     # meia largura, altura, fundo, perto

# ---------- salão ----------
def moldura(x0, x1, y0, y1, z0, z1, l, ly=None):
    ly = ly or l; return [CX(x0, x0+l, y0, y1, z0, z1), CX(x1-l, x1, y0, y1, z0, z1), CX(x0+l, x1-l, y1-ly, y1, z0, z1)]
def parede(s, rnd):
    """massa de concreto em degraus. s=-1 esquerda, 1 direita"""
    L = []; J = []; folhas = []
    def partir(z0, z1, y0, y1, n):
        w, h = z1-z0, y1-y0
        if n == 0 or (w*h < 34 and n < 4) or max(w, h) < 4: folhas.append((z0, z1, y0, y1)); return
        f = rnd.choice((.34, .5, .62, .7))
        if w > h*1.15: m = z0+w*f; partir(z0, m, y0, y1, n-1); partir(m, z1, y0, y1, n-1)
        else: m = y0+h*f; partir(z0, z1, y0, m, n-1); partir(z0, z1, m, y1, n-1)
    pil = [-30, -20.5, -10.5, -.5, 9.5, 19.5, 30]
    for a, b in zip(pil[:-1], pil[1:]): partir(a+.9, b-.9, 8.8, LY, 4); partir(a+.9, b-.9, 0, 8.2, 2)
    X = lambda d0, d1: (s*(LX-d1), s*(LX-d0))
    for z in pil: x = X(-1, 3.4); L.append(CX(*x, 0, LY, z-.9, z+.9)); x = X(-1, 4.0); L.append(CX(*x, 8.2, 9.4, z-1.15, z+1.15))
    for z0, z1, y0, y1 in folhas:
        alto = max(0, (y0-6)/20); d = rnd.choice((.3, .8, 1.4, 2.0))+alto*rnd.uniform(.6, 3.4); w, h = z1-z0, y1-y0; g = .10
        z0 += g; z1 -= g; y0 += g*(y0 > 0); y1 -= g; q = rnd.random()
        if q < .42 and w > 3 and h > 3:      # moldura em degraus, cada vez mais funda
            for k in range(4):
                l = min(w, h)*.105; dd = max(.05, d-k*.42)
                L.extend([CX(*X(-1, dd), y0, y1, z0, z0+l), CX(*X(-1, dd), y0, y1, z1-l, z1), CX(*X(-1, dd), y1-l, y1, z0+l, z1-l), CX(*X(-1, dd), y0, y0+l, z0+l, z1-l)])
                z0 += l; z1 -= l; y0 += l; y1 -= l
            if y0 > 11 and rnd.random() < .5 and s < 0: J.append((s, z0, z1, y0, y1, max(.05, d-1.7)))
            L.append(CX(*X(-1, max(.04, d-1.75)), y0, y1, z0, z1))
        elif q < .62 and w > 2.4:           # lâminas verticais
            n = int(w/.62); p = (z1-z0)/n; L.append(CX(*X(-1, max(.05, d-.9)), y0, y1, z0, z1))
            for k in range(n): L.append(CX(*X(0, d), y0, y1, z0+k*p, z0+k*p+p*.45))
        else:
            L.append(CX(*X(-1, d), y0, y1, z0, z1))
            if w > 3 and h > 2.5: e = rnd.uniform(.3, .9); L.append(CX(*X(0, d+rnd.uniform(.25, .7)), y0+h*rnd.uniform(0, .3), y1-h*rnd.uniform(0, .25), z0+e, z1-e*rnd.uniform(.3, 1.6)))
    L.append(CX(*X(-2, -1), 0, LY, ZF-1, ZP))
    return L, J
def salao():
    rnd = np.random.default_rng(21); L = []; J = []; T = []; V = []; E = []   # caixas, janelas, tubos de aço, vermelho do corrimão, emissores
    for s in (-1, 1): a, b = parede(s, rnd); L += a; J += b
    # laje em caixão com o óculo sobre o pedestal
    L.append(CX(-LX-1, -3.4, LY, LY+1, ZF, ZP)); L.append(CX(3.4, LX+1, LY, LY+1, ZF, ZP)); L.append(CX(-3.4, 3.4, LY, LY+1, ZF, -3.4)); L.append(CX(-3.4, 3.4, LY, LY+1, 3.4, ZP))
    for i in range(-3, 4):
        x = i*4.4+(2.2 if False else 0)
        if abs(x) > 3: L.append(CX(x-.45, x+.45, LY-1.9, LY, ZF, ZP))
        else: L += [CX(x-.45, x+.45, LY-1.9, LY, ZF, -4.4), CX(x-.45, x+.45, LY-1.9, LY, 4.4, ZP)]
    for k in range(-6, 9):
        z = k*4.4
        if abs(z) > 3: L.append(CX(-LX, LX, LY-1.7, LY, z-.45, z+.45))
        else: L += [CX(-LX, -4.4, LY-1.7, LY, z-.45, z+.45), CX(4.4, LX, LY-1.7, LY, z-.45, z+.45)]
    for k, (r, y) in enumerate(((4.4, 1.9), (3.9, 2.5), (3.4, 3.2))): L += [CX(-r-.5, -r, LY-y, LY+7, -r-.5, r+.5), CX(r, r+.5, LY-y, LY+7, -r-.5, r+.5), CX(-r, r, LY-y, LY+7, -r-.5, -r), CX(-r, r, LY-y, LY+7, r, r+.5)]
    # parede do fundo: portal em degraus, massas laterais
    x, y = 11.6, 23.5
    for k in range(7): l = .95; L += moldura(-x, x, 0, y, ZF-1, ZF+3.4-k*.62, l); x -= l; y -= l*1.15
    L += [CX(-LX, -11.6, 0, LY, ZF-1, ZF+2.0), CX(11.6, LX, 0, LY, ZF-1, ZF+2.0), CX(-LX, LX, 23.5, LY, ZF-1, ZF+4.2), CX(-x, x, 0, y, ZF-6, ZF-3)]
    for i, (a, b, d) in enumerate(((3, 6.5, 3.4), (8, 9.2, 4.6), (11, 16.5, 3.0), (18, 21, 5.0))): L += [CX(-LX, -11.9, a, b, ZF, ZF+d), CX(11.9, LX, a+.8, b+.8, ZF, ZF+d*.9)]
    # pedestal
    L += [CX(-4.8, 4.8, 0, .24, -4.8, 4.8), CX(-4.0, 4.0, .24, .50, -4.0, 4.0), CX(-3.1, 3.1, .50, .85, -3.1, 3.1)]
    # passarela direita com guarda-corpo vermelho e escada
    L.append(CX(10.6, LX, 7.5, 8.0, -28, 34)); L.append(CX(-LX, -10.9, 7.5, 8.0, -28, 34))
    for s, xx in ((1, 10.75), (-1, -11.05)):
        for z in np.arange(-27, 34, 2.0): V.append(CX(xx-.03, xx+.03, 8, 9.12, z-.03, z+.03))
        for yy in (8.38, 8.74, 9.12): V.append(CX(xx-.028, xx+.028, yy-.028, yy+.028, -28, 34))
    n = 26
    for k in range(n): h = 7.5*(k+1)/n; L.append(CX(9.0, 10.6, h-.42, h, 6-k*.36-.36, 6-k*.36+.02))
    for k in range(0, n, 4):
        h = 7.5*(k+1)/n; V.append(CX(9.0, 9.05, h, h+1.05, 6-k*.36-.2, 6-k*.36-.15))
    a = math.degrees(math.atan2(7.5/n, .36)); m = n/2; V += [((9.025, 7.5*(m+.5)/n+o, 6-m*.36+.18), (.026, .026, n*.36/2/math.cos(math.radians(a))), (a, 0, 0)) for o in (.55, 1.05)]
    # instrumentos: estantes, mesas, refletores em tripé, caixotes
    def estante(x, z, g, h=2.15):
        c, s_ = math.cos(math.radians(g)), math.sin(math.radians(g)); P = lambda a, b: (x+a*c+b*s_, z-a*s_+b*c)
        def cx(a, y, b, ha, hy, hb, alvo): px, pz = P(a, b); alvo.append(((px, y, pz), (ha, hy, hb), (0, g, 0)))
        cx(0, h/2, 0, .42, h/2, .40, T); yy = .18
        while yy < h-.2:
            hh = rnd.choice((.09, .14, .2, .3)); cx(0, yy+hh/2, .405, .385, hh/2-.012, .02, T)
            if hh > .12: cx(-.3, yy+hh/2, .43, .012, .03, .012, T); cx(.3, yy+hh/2, .43, .012, .03, .012, T)
            if rnd.random() < .55: cx(rnd.uniform(-.3, .3), yy+hh/2, .428, .012, .012, .004, E if rnd.random() < .5 else T)
            yy += hh+.015
    for i in range(5): estante(-9.9, -9+i*.95, 90)
    for i in range(4): estante(9.4, -12.4+i*.95, -90, 1.9)
    estante(-8.2, 9.5, 62, 1.5); estante(-8.75, 10.45, 62, 1.5)
    def mesa(x, z, g):
        c, s_ = math.cos(math.radians(g)), math.sin(math.radians(g)); P = lambda a, b: (x+a*c+b*s_, z-a*s_+b*c)
        def cx(a, y, b, ha, hy, hb, alvo=T, rx=0): px, pz = P(a, b); alvo.append(((px, y, pz), (ha, hy, hb), (rx, g, 0)))
        cx(0, .76, 0, 1.1, .025, .42)
        for a in (-1.04, 1.04):
            for b in (-.36, .36): cx(a, .37, b, .02, .37, .02)
        cx(-.5, 1.02, -.05, .27, .235, .25); cx(-.5, 1.03, .205, .20, .165, .006, J2); cx(.18, .98, -.05, .24, .195, .24); cx(.18, .99, .195, .175, .13, .006, J2)
        cx(.72, .86, .05, .25, .07, .22); cx(-.2, .795, .28, .30, .012, .10); cx(.85, .4, 0, .2, .36, .34)
    J2 = []; mesa(-6.6, 5.6, 48); mesa(7.0, 6.6, -40); mesa(8.6, -4.5, -78)
    def tripe(x, z, alvo, h=2.3):
        for k in range(3): a = 2.094*k+x; b = (x+math.sin(a)*.62, 0, z+math.cos(a)*.62); hh = math.hypot(.62, h-.5); L2.append(((b[0]+x)/2, (h-.5)/2, (b[2]+z)/2, b, (x, h-.5, z)))
        T.append(((x, h-.25, z), (.022, .32, .022))); g = math.degrees(math.atan2(alvo[0]-x, alvo[2]-z)); e = math.degrees(math.atan2(alvo[1]-h, math.hypot(alvo[0]-x, alvo[2]-z)))
        d = np.array((math.sin(math.radians(g))*math.cos(math.radians(e)), math.sin(math.radians(e)), math.cos(math.radians(g))*math.cos(math.radians(e))))
        c = np.array((x, h, z)); T.append((tuple(c), (.30, .22, .16), (-e, g, 0))); T.append((tuple(c+d*.18), (.33, .025, .03), (-e, g, 0))); J2.append((tuple(c+d*.165), (.26, .18, .006), (-e, g, 0)))
        T.append((tuple(c+d*.22+np.array((0, .24, 0))), (.30, .012, .12), (-e+20, g, 0)))
    L2 = []; tripe(-5.9, 2.6, (0, 3, 0)); tripe(6.1, 2.2, (0, 3.4, 0), 2.7); tripe(-5.4, -4.4, (0, 2.5, 0), 1.9)
    for a in L2:   # pernas inclinadas
        p, q = np.array(a[3]), np.array(a[4]); u = (q-p)/np.linalg.norm(q-p); e = mathutils.Vector(u).to_track_quat('Y', 'Z').to_euler('XYZ'); T.append((tuple((p+q)/2), (.014, np.linalg.norm(q-p)/2, .014), tuple(math.degrees(k) for k in e)))
    for x, y, z, w, h, d, g in ((-8.6, 0, 1.2, .6, .45, .4, 8), (-8.5, .9, 1.25, .42, .3, .36, -14), (-9.9, 0, .2, .5, .6, .5, 4), (8.3, 0, 2.6, .7, .4, .5, 12), (8.5, .8, 2.5, .4, .28, .4, -8), (-6.9, 0, -8.8, .55, .55, .55, 30), (6.6, 0, -7.6, .8, .5, .5, -18), (7.9, 0, -8.4, .5, .8, .5, 6)): T.append(((x, y+h, z), (w, h, d), (0, g, 0)))
    # cadeira do vigia, em tamanho real
    g = -132; R = mathutils.Euler((0, math.radians(g), 0), 'XYZ').to_matrix()
    cad = [(tuple(np.array(R @ mathutils.Vector((c[0], c[1]+.44, c[2])))+np.array((4.35, .24, 3.7))), h, tuple(math.degrees(k) for k in (R @ mathutils.Euler([math.radians(q) for q in (r[0] or (0, 0, 0))], 'XYZ').to_matrix()).to_euler('XYZ')), .003) for c, h, *r in pecas.cadeira()]
    # luz de fundo: fresta do portal e rasgos no piso junto às letras
    E += [CX(-.28, .28, 0, y+.2, ZF-2.99, ZF-2.90)]; E += [CX(-13, 13, .02, .09, -17.6, -17.45), CX(-10.55, -10.45, .03, .10, -28, -15), CX(10.45, 10.55, .03, .10, -28, -15)]
    return dict(concreto=L, janelas=J, telas=J2, aco=T, vermelho=V, emissores=E, cadeira=cad)
def cabos(rnd):
    C = []
    for a, b in (((-9.3, .04, -7), (-4.9, .04, -2)), ((-9.3, .04, -6), (-5.0, .04, 1.5)), ((-6.6, .04, 5.2), (-4.9, .04, 3)), ((7, .04, 6.2), (4.9, .04, 2.6)), ((9, .04, -11), (4.9, .04, -3.4)), ((-5.9, .04, 2.6), (-9.2, .04, -5.6)), ((6.1, .04, 2.2), (8.6, .04, -4)), ((-5.4, .04, -4.4), (-9.4, .04, -8))):
        a, b = np.array(a), np.array(b); C.append(curva([a, a*.72+b*.28+np.array((rnd.normal()*.7, 0, rnd.normal()*.9)), a*.4+b*.6+np.array((rnd.normal()*.7, 0, rnd.normal()*.7)), b], 26))
    return C

# ---------- letras ----------
W, H, P = 4.6, 9.0, 2.3
LETRAS = {
 'V': [(0, 9), (0, 4.1), (1.25, 0), (3.35, 0), (4.6, 4.1), (4.6, 9), (2.62, 9), (2.3, 2.5), (1.98, 9)],
 'U': [(0, 0), (4.6, 0), (4.6, 9), (2.56, 9), (2.56, 2.3), (2.04, 2.3), (2.04, 9), (0, 9)],
 'L': [(0, 0), (4.6, 0), (4.6, 2.35), (2.45, 2.35), (2.45, 9), (0, 9)],
 'T': [(1.12, 0), (3.48, 0), (3.48, 6.6), (4.6, 6.6), (4.6, 9), (0, 9), (0, 6.6), (1.12, 6.6)],
 'O': [(0, 0), (4.6, 0), (4.6, 9), (0, 9), None, (2.04, 2.3), (2.56, 2.3), (2.56, 6.7), (2.04, 6.7)],
}
VAO = .46; ESC = .86; TOTAL = 5*W+4*VAO; ZL = -13.0; YL = 9.6
def letra(nome, bis=.05):
    pts = LETRAS[nome]; furo = []
    if None in pts: i = pts.index(None); furo = pts[i+1:]; pts = pts[:i]
    c = bpy.data.curves.new('l'+nome, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = P/2-bis; c.bevel_depth = bis; c.bevel_resolution = 1; c.offset = -bis
    for g in (pts, furo):
        if g:
            s = c.splines.new('POLY'); s.points.add(len(g)-1); s.use_cyclic_u = True
            for p, q in zip(s.points, g): p.co = (q[0], q[1], 0, 1)
    o = bpy.data.objects.new(nome, c); bpy.context.collection.objects.link(o); ativo(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object
    # curva deita em xy: no Blender, y da curva vira z
    for v in o.data.vertices: v.co = (v.co.x, -v.co.z, v.co.y)
    triangular(o); return o
def letras():
    os_ = []; x = -TOTAL/2
    for n in 'VULTO': o = letra(n); o.scale = (ESC,)*3; o.location = (x*ESC, -ZL, YL); os_.append(o); x += W+VAO
    return os_

# ---------- poço ----------
RP, SEG, AND, HA = 13.0, 12, 8, 7.0
def gomo():
    """uma fatia de 30 graus do poço, altura toda"""
    L = []; E = []; t = math.tan(math.radians(15)); m = RP*t; Hh = AND*HA
    for s in (-1, 1): L.append(((s*(RP-.55)*t*.992, Hh/2, RP-.45), (.62, Hh/2, 1.05), (0, s*15, 0)))          # nervura
    L.append(CX(-m*1.3, m*1.3, 0, Hh, RP+2.4, RP+3.2))
    for k in range(AND):
        y = k*HA
        L += [CX(-m*1.25, m*1.25, y+HA-1.0, y+HA, RP-1.7, RP+2.6), CX(-m*.98, m*.98, y+HA, y+HA+1.15, RP-1.95, RP-1.62)]   # galeria e peitoril
        L += [CX(-m*.98, m*.98, y+HA-1.35, y+HA-1.0, RP-1.2, RP+2.6)]
        for s in (-1, 1): L += [CX(s*1.05, s*1.45, y, y+HA-1, RP+.9, RP+2.6), CX(s*2.35, s*2.7, y, y+HA-1, RP+.4, RP+2.6)]
        L += [CX(-3.4, -1.05, y+4.6, y+HA-1, RP+1.2, RP+2.6), CX(1.05, 3.4, y+4.6, y+HA-1, RP+1.2, RP+2.6), CX(-1.05, 1.05, y+5.1, y+HA-1, RP+1.0, RP+2.6)]
        E += [CX(-.09, .09, y+.6, y+4.7, RP+2.34, RP+2.39)]
    L += [CX(-m*1.2, m*1.2, 0, .55, RP-2.6, RP), CX(-m*1.1, m*1.1, 0, .28, RP-3.3, RP-2.6)]
    base = [CX(-m*.9, m*.9, .30, .36, RP-2.64, RP-2.60)]
    return dict(concreto=L, frestas=E, base=base)

# ---------- blender ----------
def concreto_mat(cor=.34):
    m = material('concreto', (cor, cor*.99, cor*.97), 0, .82); return m
def emissor(nome, cor, f):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*cor, 1); b.inputs['Emission Strength'].default_value = f; return m
def junta(nome, L, mat, bisel=.0, seg=1):
    if bisel: o = pecas.bm_caixas(nome, L, bisel, seg)
    else:
        vs, fs = [], []; U = np.array([(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)], float); Q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        for q in L:
            r = q[2] if len(q) > 2 and q[2] else (0, 0, 0); R = np.array(mathutils.Euler([math.radians(a) for a in r], 'XYZ').to_matrix()); b = len(vs); vs += (U*np.array(q[1])@R.T+np.array(q[0])).tolist(); fs += [tuple(b+i for i in f) for f in Q]
        me = bpy.data.meshes.new(nome); me.from_pydata(Bl(vs).tolist(), [], fs); me.update(); o = bpy.data.objects.new(nome, me); bpy.context.collection.objects.link(o)
        b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    o.data.materials.clear(); o.data.materials.append(mat); o['manter'] = 1; return o
def janela(q):
    s, z0, z1, y0, y1, d = q; x = s*(LX-d-.05); return CX(x-.02, x+.02, y0+.15, y1-.15, z0+.15, z1-.15)
def feixe_blender(f):
    l = bpy.data.lights.new('feixe', 'SPOT'); l.energy = f; l.spot_size = math.radians(13.5); l.spot_blend = .35; l.color = (1, .05, .04); l.shadow_soft_size = .5
    o = bpy.data.objects.new('feixe', l); o.location = (0, 0, 40); bpy.context.collection.objects.link(o); return o
def montar_salao():
    S = salao(); c = concreto_mat(); a = material('aco', (.16, .165, .17), .6, .45); O = {}
    O['concreto'] = junta('concreto', S['concreto'], c); O['aco'] = junta('aco', S['aco'], a, .006); O['vermelho'] = junta('vermelho', S['vermelho'], material('verm', (.5, .02, .02), 0, .4))
    O['cadeira'] = junta('cadeira', S['cadeira'], a); O['janelas'] = junta('janelas', [janela(q) for q in S['janelas']], emissor('jan', (.75, .87, 1), 0)); O['telas'] = junta('telas', S['telas'], emissor('tel', (.8, .92, 1), 0)); O['emissores'] = junta('emissores', S['emissores'], emissor('emi', (1, .03, .03), 0))
    for i, q in enumerate(cabos(np.random.default_rng(2))):
        cu = bpy.data.curves.new('cabo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .022; cu.bevel_resolution = 1; s = cu.splines.new('POLY'); s.points.add(len(q)-1)
        for p, k in zip(s.points, Bl(q)): p.co = (*k, 1)
        o = bpy.data.objects.new('cabo', cu); bpy.context.collection.objects.link(o); ativo(o); bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.append(a); O['aco'].select_set(True); bpy.context.view_layer.objects.active = O['aco']; bpy.ops.object.join()
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -3, 0)); f = bpy.context.object; f.scale = (2*LX, 66, 1); f.name = 'piso'; f.data.materials.append(material('piso', (.16, .16, .165), 0, .35)); f['manter'] = 1; O['piso'] = f
    return O
def camera(pos, alvo, fov, w, h):
    s = bpy.context.scene; c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); s.camera = c; c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(fov); c.data.clip_end = 300
    A, B = mathutils.Vector(Bl(pos)[0]), mathutils.Vector(Bl(alvo)[0]); c.location = A; c.rotation_euler = (B-A).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = w, h
def fotografar(arq, amostras=48):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; gpu(); s.cycles.samples = amostras; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - High Contrast'
    if not s.world: s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1); s.render.filepath = os.path.join(PREV, arq); bpy.ops.render.render(write_still=True); print('FOTO', arq, flush=True)
def frio(f=1.0):
    o = []
    for p, a, w, t in (((-10.5, 22, 9), (0, 3.5, -13), 5200, 5), ((9.5, 20.5, 15), (3, 3, -10), 1700, 5), ((-9.5, 21, 24), (3, 1, 6), 2200, 6)): o.append(luz('frio', p, a, w*f, t, (.80, .90, 1)))
    return o
def forca(nome, f): bpy.data.materials[nome].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = f
# ---------- cálculo da luz ----------
def desdobrar(o, margem):
    ativo(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, rotate_method='AXIS_ALIGNED', margin_method='FRACTION', margin=margem, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
def limpar_ocultas(o, L, fora):
    """tira faces que ninguém vê: enterradas em outra massa ou do lado de fora"""
    b = bmesh.new(); b.from_mesh(o.data); fs = b.faces[:]; R = [q for q in L if not (len(q) > 2 and q[2])]; C = np.array([q[0] for q in R]); H_ = np.array([q[1] for q in R])
    P = Si(np.array([list(v.co) for f in fs for v in f.verts])).reshape(len(fs), 4, 3); c = P.mean(1); N = Si(np.array([list(f.normal) for f in fs])); pts = np.stack([c]+[P[:, i]*w+c*(1-w) for i in range(4) for w in (.5, .97)], 1)+N[:, None]*.012
    ruim = np.ones(len(fs), bool)
    for k in range(pts.shape[1]):
        p = pts[:, k]; d = np.zeros(len(fs), bool)
        for a, h in zip(C, H_): d |= (np.abs(p-a) < h-.001).all(1)
        ruim &= d | fora(p)
    bmesh.ops.delete(b, geom=[f for f, r in zip(fs, ruim) if r], context='FACES'); b.to_mesh(o.data); b.free(); print(o.name, 'faces', len(fs), 'ocultas', ruim.sum(), flush=True)
def alvo_bake(o, w, h):
    im = bpy.data.images.new('lm_'+o.name, w, h, float_buffer=True, alpha=False)
    for m in o.data.materials:
        n = m.node_tree.nodes; t = n.get('alvo') or n.new('ShaderNodeTexImage'); t.name = 'alvo'
    return im
def assar(objs, grupos, amostras):
    """objs: {nome: (objeto, w, h)}; grupos: [(liga(), indireto só?)]. grava .npy por objeto com um canal por grupo"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; gpu(); s.cycles.samples = amostras; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 5; s.cycles.sample_clamp_indirect = 8
    s.world = s.world or bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
    ims = {n: alvo_bake(o, w, h) for n, (o, w, h) in objs.items()}; R = {n: [] for n in objs}
    for gi, (liga, ind) in enumerate(grupos):
        liga()
        for n, (o, w, h) in objs.items():
            t0 = time.time()
            for m in o.data.materials: k = m.node_tree.nodes['alvo']; k.image = ims[n]; m.node_tree.nodes.active = k
            ativo(o); bpy.ops.object.bake(type='DIFFUSE', pass_filter={'INDIRECT'} if ind else {'DIRECT', 'INDIRECT'}, margin=6, margin_type='EXTEND', use_clear=True)
            px = np.empty(w*h*4, F); ims[n].pixels.foreach_get(px); R[n].append(px.reshape(h, w, 4)[..., :3].mean(2).copy()); print('assado', n, gi, f'{time.time()-t0:.0f}s  média {R[n][-1].mean():.4f}', flush=True)
    for n in R: np.save(os.path.join(PREV, 'lm_'+n+'.npy'), np.stack(R[n], 2))
def salvar_malha(nome, partes):
    """partes: [(objeto, material)] numa malha só, com uv da luz. posição i16, normal i8, uv u16"""
    V, NN, UVs, M = [], [], [], []
    for o, mat in partes:
        m = o.data; m.calc_loop_triangles(); n = len(m.loop_triangles); lp = np.empty(n*3, np.int32); m.loop_triangles.foreach_get('loops', lp); vi = np.empty(n*3, np.int32); m.loop_triangles.foreach_get('vertices', vi)
        co = np.empty(len(m.vertices)*3, F); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3); W_ = np.array(o.matrix_world); co = co@W_[:3, :3].T+W_[:3, 3]
        cn = np.empty(len(m.loops)*3, F); m.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)@np.linalg.inv(W_[:3, :3]); cn /= np.linalg.norm(cn, axis=1, keepdims=True)+1e-9
        uv = np.zeros(len(m.loops)*2, F)
        if m.uv_layers: m.uv_layers.active.data.foreach_get('uv', uv)
        V.append(Si(co[vi])); NN.append(Si(cn[lp])); UVs.append(uv.reshape(-1, 2)[lp]); M.append(np.full(n*3, mat, np.uint8))
    V, NN, UVs, M = map(np.concatenate, (V, NN, UVs, M)); lo, hi = V.min(0), V.max(0); cen = (lo+hi)/2; meia = (hi-lo).max()/2
    A = np.concatenate([np.round((V-cen)/meia*32767), np.round(NN*127), np.round(np.clip(UVs, 0, 1)*65535), M[:, None]], 1).astype(np.int64)
    u, ix, inv = np.unique(A, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); ordem = np.argsort(ix, kind='stable'); pos = np.empty(len(u), np.int64); pos[ordem] = np.arange(len(u)); u = u[ordem]; I = pos[inv]
    corpo = struct.pack('<4sII4f', b'VMS1', len(u), len(I), *cen, meia)+u[:, :3].astype(np.int16).tobytes()+u[:, 6:8].astype(np.uint16).tobytes()+np.concatenate([u[:, 3:6].astype(np.int8).view(np.uint8), u[:, 8:9].astype(np.uint8)], 1).tobytes()+I.astype(np.uint32).tobytes()
    arq = os.path.join(RAIZ, 'modelos', nome+'.bin.gz'); open(arq, 'wb').write(gzip.compress(corpo, 9)); print('MALHA', nome, len(u), 'verts', len(I)//3, 'tris', os.path.getsize(arq)//1024, 'kB', flush=True)
def junta_objs(nome, os_):
    ativo(os_[0]); [o.select_set(True) for o in os_]; bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = nome; return o
def uv_plano(o, x0, x1, z0, z1):
    m = o.data; m.uv_layers.new(name='l') if not m.uv_layers else 0; W_ = o.matrix_world
    for l in m.loops: p = W_ @ m.vertices[l.vertex_index].co; m.uv_layers.active.data[l.index].uv = ((p.x-x0)/(x1-x0), (-p.y-z0)/(z1-z0))
def assar_salao(amostras, div=1):
    limpar(); O = montar_salao(); S = salao(); limpar_ocultas(O['concreto'], S['concreto'], lambda p: (np.abs(p[:, 0]) > LX+.01) | (p[:, 1] < .003) | (p[:, 2] < ZF-3.05) | ((p[:, 1] > LY+.01) & (np.abs(p[:, :1]).max(1) > 3.6)) | (p[:, 2] > ZP-.05))
    salvar_malha('emissores', [(O['janelas'], 0), (O['telas'], 1), (O['emissores'], 2)])
    lt = letras()
    for o in lt: o.data.materials.append(bpy.data.materials['concreto']); ativo(o); bpy.ops.object.transform_apply(location=True, scale=True, rotation=False)
    lt = junta_objs('letras', lt); lt.data.shade_smooth(); lt.data.set_sharp_from_angle(angle=math.radians(35))
    desdobrar(O['concreto'], .0012); desdobrar(lt, .006); ob = [O['aco'], O['vermelho'], O['cadeira']]
    n = [len(q.data.polygons) for q in ob]; mats = [1, 2, 3]
    uv_plano(O['piso'], -LX, LX, ZF, ZP)
    # os objetos dividem um atlas: junta, desdobra e guarda o material por face
    for q, k in zip(ob, mats): a = q.data.attributes.new('mt', 'INT', 'FACE'); a.data.foreach_set('value', [k]*len(q.data.polygons))
    jb = junta_objs('objetos', ob); jb.data.shade_flat(); desdobrar(jb, .003)
    fx = feixe_blender(260000); fx.data.color = (1, 1, 1); fr = frio()
    def g(a, b, c): return lambda: (setattr(fx, 'hide_render', not a), [setattr(l, 'hide_render', not b) for l in fr], forca('jan', 30*b), forca('tel', 5*b), forca('emi', 60*c))
    assar({'salao': (O['concreto'], 2048//div, 2048//div), 'objetos': (jb, 1024//div, 1024//div), 'letras': (lt, 1024//div, 1024//div), 'piso': (O['piso'], 512//div, 1024//div)}, [(g(1, 0, 0), True), (g(0, 1, 0), False), (g(0, 0, 1), False)], amostras)
    salvar_malha('salao', [(O['concreto'], 0)]); salvar_malha('letras', [(lt, 0)])
    # separa por material na exportação
    v = np.empty(len(jb.data.polygons), np.int32); jb.data.attributes['mt'].data.foreach_get('value', v); ps = []
    for k in mats:
        c = jb.copy(); c.data = jb.data.copy(); bpy.context.collection.objects.link(c); b = bmesh.new(); b.from_mesh(c.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[f for f in b.faces if v[f.index] != k], context='FACES'); b.to_mesh(c.data); b.free(); ps.append((c, k))
    salvar_malha('objetos', ps)
def assar_poco(amostras, div=1):
    limpar(); S = gomo(); c = concreto_mat(); e = emissor('fre', (1, 1, 1), 0); b_ = emissor('bas', (1, 1, 1), 0)
    o = junta('gomo', S['concreto'], c); t15 = math.tan(math.radians(15.4)); limpar_ocultas(o, S['concreto'], lambda p: (p[:, 1] < .003) | (np.abs(p[:, 0]) > (p[:, 2])*t15) | (p[:, 1] > AND*HA+.005))
    f = junta('frestas', S['frestas'], e); g_ = junta('base', S['base'], b_); desdobrar(o, .003); salvar_malha('poco', [(o, 0)]); salvar_malha('poco-luz', [(f, 0), (g_, 2)])
    for q in (o, f, g_):
        for k in range(1, SEG): d = q.copy(); d.rotation_euler = (0, 0, math.radians(30*k)); bpy.context.collection.objects.link(d)
    bpy.ops.mesh.primitive_plane_add(size=36, location=(0, 0, 0)); p = bpy.context.object; p.data.materials.append(material('piso', (.10, .10, .10), 0, .2)); uv_plano(p, -18, 18, -18, 18); p['manter'] = 1
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=17, fill_type='NGON', location=(0, 0, AND*HA+.5), rotation=(math.pi, 0, 0)); bpy.context.object.data.materials.append(emissor('ceu', (1, 1, 1), 0))
    def g(a, b, c_): return lambda: (forca('bas', 40*a), forca('ceu', 6*b), forca('fre', 14*c_))
    assar({'poco': (o, 1024//div, 2048//div), 'poco-piso': (p, 512//div, 512//div)}, [(g(1, 0, 0), False), (g(0, 1, 0), False), (g(0, 0, 1), False)], amostras)
def gravar_luz():
    """junta os três grupos num RGB com raiz quadrada; a escala vai para modelos/luz.json"""
    import json; limpar(); E = {}
    for a in sorted(os.listdir(PREV)):
        if not (a.startswith('lm_') and a.endswith('.npy')): continue
        A = np.load(os.path.join(PREV, a)); n = a[3:-4]
        for _ in range(1):   # suaviza o ruído sem borrar quina: mediana 3x3
            Q = np.stack([np.roll(A, (i, j), (0, 1)) for i in (-1, 0, 1) for j in (-1, 0, 1)]); A = .35*A+.65*np.median(Q, 0)
        esc = [float(max(np.percentile(A[..., k], 99.7), 1e-4)) for k in range(3)]; E[n] = [round(x, 5) for x in esc]
        B = np.sqrt(np.clip(A/np.array(esc), 0, 1)); h, w = B.shape[:2]; im = bpy.data.images.new(n, w, h); px = np.ones((h, w, 4), F); px[..., :3] = B; im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(px.reshape(-1)); im.filepath_raw = os.path.join(RAIZ, 'img', 'luz-'+n+'.webp'); im.file_format = 'WEBP'; im.save(quality=92); print(n, w, h, E[n], os.path.getsize(im.filepath_raw)//1024, 'kB', flush=True)
    json.dump(E, open(os.path.join(RAIZ, 'modelos', 'luz.json'), 'w'))
if __name__ == '__main__' and 'assar' in sys.argv:
    q = sys.argv[-1]; rapido = 'rapido' in sys.argv; (assar_salao if 'salao' in sys.argv else assar_poco)(32 if rapido else 384, 2 if rapido else 1); print('ASSADO', flush=True)
if __name__ == '__main__' and 'gravar' in sys.argv: gravar_luz()
if __name__ == '__main__' and 'previa' in sys.argv:
    limpar(); q = sys.argv[-1]
    if q == 'salao':
        O = montar_salao()
        for o in letras(): o.data.materials.append(bpy.data.materials['concreto'])
        forca('jan', 30); forca('tel', 5); forca('emi', 60); feixe_blender(260000); frio()
        camera((0, 2.3, 27), (0, 6.6, -10), 46, 1100, 620); fotografar('salao.png')
        print('tris', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')*2)
    if q == 'poco':
        S = gomo(); c = concreto_mat(); e = emissor('fre', (.8, .9, 1), 14); b = emissor('bas', (1, .03, .03), 40)
        for n, L, m in (('concreto', S['concreto'], c), ('frestas', S['frestas'], e), ('base', S['base'], b)):
            o = junta(n, L, m)
            for k in range(1, SEG): d = o.copy(); d.rotation_euler = (0, 0, math.radians(30*k)); bpy.context.collection.objects.link(d)
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=16, fill_type='NGON', location=(0, 0, 0)); bpy.context.object.data.materials.append(material('piso', (.1, .1, .1), 0, .1))
        bpy.ops.mesh.primitive_circle_add(vertices=48, radius=17, fill_type='NGON', location=(0, 0, AND*HA+.5)); bpy.context.object.data.materials.append(emissor('ceu', (.8, .9, 1), 5))
        camera((0, 2.2, 11.5), (0, 9.5, -8), 62, 760, 620); fotografar('poco1.png'); camera((0, 30, 9), (0, 2, -3), 62, 760, 620); fotografar('poco2.png')
