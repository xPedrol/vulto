# Concreto de fôrma e metal, ladrilháveis, feitos só de ruído filtrado. bash 3d/r.sh texturas.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
N = 1024; rnd = np.random.default_rng(8); fy, fx = np.meshgrid(np.fft.fftfreq(N)*N, np.fft.fftfreq(N)*N, indexing='ij')
def ruido(exp, ax=1., ay=1., lo=0, hi=1e9):
    """ruído ladrilhável com espectro 1/f^exp; ax, ay esticam"""
    r = np.sqrt((fx*ax)**2+(fy*ay)**2); r[0, 0] = 1; a = np.where((r >= lo) & (r <= hi), r**-exp, 0); a[0, 0] = 0
    z = np.fft.ifft2(np.fft.fft2(rnd.normal(size=(N, N)))*a).real; return z/z.std()
def borrar(a, s): return np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*(np.pi*s/N)**2*(fx**2+fy**2))).real
def normal(h, f):
    dx = (np.roll(h, -1, 1)-np.roll(h, 1, 1))*f; dy = (np.roll(h, -1, 0)-np.roll(h, 1, 0))*f; l = np.sqrt(dx*dx+dy*dy+1); return np.stack([-dx/l, -dy/l, 1/l], 2)
def pingos(n, r0, r1, seco=1.6):
    a = np.zeros((N, N)); yy, xx = np.mgrid[0:N, 0:N]
    for _ in range(n):
        cx, cy, r = rnd.uniform(0, N), rnd.uniform(0, N), r0*(r1/r0)**(rnd.random()**2.2); k = int(r*1.8)+2; ix = (np.arange(-k, k+1)+int(cx)) % N; iy = (np.arange(-k, k+1)+int(cy)) % N; e = rnd.uniform(.7, 1.3)
        X, Y = np.meshgrid(np.arange(-k, k+1)-cx % 1, np.arange(-k, k+1)-cy % 1); q = np.clip(1.15-np.sqrt((X*e)**2+(Y/e)**2)/r, 0, 1)**(1/seco); a[np.ix_(iy, ix)] = np.maximum(a[np.ix_(iy, ix)], q)
    return a
def gravar(nome, a, q=88):
    h, w = a.shape[:2]; im = bpy.data.images.new(nome, w, h); px = np.ones((h, w, 4), F); px[..., :3] = np.clip(a, 0, 1); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(px.reshape(-1)); im.filepath_raw = os.path.join(RAIZ, 'img', nome+'.webp'); im.file_format = 'WEBP'; im.save(quality=q); print(nome, os.path.getsize(im.filepath_raw)//1024, 'kB', flush=True)
# concreto: 4 x 4 m, tábuas deitadas de 25 cm
yy = np.arange(N)[:, None]*np.ones((1, N)); xx = yy.T; tb = N//16; it = (yy//tb).astype(int); dy = np.minimum(yy % tb, tb-1-yy % tb)
niv = rnd.normal(size=16)[it]*.35; veio = np.zeros((N, N))
for k in range(16): g = ruido(1.15, 1., .06)*.5+ruido(.9, .35, .035, 20)*.4; veio[it == k] = g[it == k]
junta = np.exp(-(dy/1.1)**2); rebarba = np.exp(-(dy/2.6)**2)*np.clip(ruido(1.2, 1, .3), 0, 2)*.5; emenda = np.zeros((N, N))
for k in range(16):
    c = int(rnd.uniform(0, N)); d = np.abs(((np.arange(N)-c+N//2) % N)-N//2); emenda[it == k] = np.maximum(emenda, np.exp(-(d/1.0)**2)[None, :])[it == k]
poros = pingos(1500, .9, 6); furos = np.zeros((N, N))
for i in range(4):
    for j in range(2): cx, cy = (i+.5)*N/4, (j+.5)*N/2; r = np.sqrt((xx-cx)**2+(yy-cy)**2); furos = np.maximum(furos, np.clip((9.5-r)/1.6, 0, 1)); poros = np.maximum(poros, .0)
fino = ruido(.75, lo=20); medio = ruido(1.6); alto = niv*1.0+veio*.42+fino*.10+medio*.35-junta*1.6+rebarba*1.1-emenda*1.1-poros*2.0-furos*4.5
nr = normal(borrar(alto, .55), .52); cav = np.clip(1-poros*.75-junta*.45-emenda*.35-furos*.85, 0, 1)
mancha = ruido(2.0); esc = np.clip(ruido(1.7, 1., .16), -2, 2.5)
alb = .60+.050*medio+.055*rnd.normal(size=16)[it]+.035*veio+.045*mancha-.055*np.clip(esc, 0, 3)+.022*fino; alb *= .55+.45*cav
rug = .80+.05*medio-.05*mancha+.03*fino
gravar('concreto-n', nr*.5+.5, 90); gravar('concreto', np.stack([alb, rug, cav], 2), 88)
# metal: fundido, escovado e riscado
def riscos(n, comp_, larg):
    a = np.zeros((N, N))
    for _ in range(n):
        x, y, g, c = rnd.uniform(0, N), rnd.uniform(0, N), rnd.normal()*.5+(rnd.random() < .3)*rnd.uniform(0, 3), comp_*rnd.uniform(.3, 1.4); m = int(c); t = np.arange(m); curv = rnd.normal()*.0012
        px = (x+np.cumsum(np.cos(g+curv*t))).astype(int) % N; py = (y+np.cumsum(np.sin(g+curv*t))).astype(int) % N; a[py, px] = np.maximum(a[py, px], rnd.uniform(.25, 1)*np.sin(np.pi*(t+.5)/m)**.5)
    return borrar(a, larg)
fund = ruido(1.35); graos = ruido(.45, lo=40, hi=330); esco = ruido(.7, 1., .07, 30); ri = riscos(420, 260, .55)+riscos(60, 700, .9)*1.3; pm = pingos(420, .8, 3.4)
h = fund*.55+graos*.16+esco*.12-ri*1.5-pm*1.5; nm = normal(borrar(h, .6), .20)
ru = .5+.13*ruido(1.5)+.06*esco+.05*graos-.22*np.clip(ri*1.6, 0, 1)+.25*pm
gravar('metal', np.stack([nm[..., 0]*.5+.5, nm[..., 1]*.5+.5, np.clip(ru, 0, 1)], 2), 90)
