# “Ijtimoiy tarmoqlar” bo‘limidagi metall belgilarni chizadi: img/tarmoq/<nom>-tun.webp (tungi rejim) va <nom>-kun.webp (yorug‘ rejim).
# Yangi tarmoq qo‘shish: shaklini “shakllar” bo‘limida yozing, BELGILAR ro‘yxatiga qo‘shing, so‘ng index.html dagi id="social" ro‘yxatiga havolasini kiriting.
#
#   pip install bpy shapely svgelements pillow numpy      (bpy, ya’ni Blender, o‘zi mos keladigan Python versiyasini so‘raydi)
#   npm install simple-icons                              (Telegram, Instagram va GitHub belgilarining shakli, CC0)
#   python tools/belgilar.py [eni=600] [sifat=88] [papka=img/tarmoq]
#
# To‘liq sifatda 4 yadroli protsessorda 6 daqiqacha oladi. Sinab ko‘rish uchun: python tools/belgilar.py 200 16 /tmp/belgilar
import math, os, re, sys, tempfile
import bpy, numpy as np
from mathutils import Vector
from PIL import Image
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from svgelements import Close, Line, Move, Path

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ICONS = os.environ.get('SIMPLE_ICONS', os.path.join(ROOT, 'node_modules/simple-icons/icons'))
WIDTH = int(sys.argv[1]) if len(sys.argv) > 1 else 600
SAMPLES = int(sys.argv[2]) if len(sys.argv) > 2 else 88
OUT = sys.argv[3] if len(sys.argv) > 3 else os.path.join(ROOT, 'img/tarmoq')
HEIGHT = round(WIDTH * 840 / 640)
STEP, RADIUS, FOOT = 3.25, 1.04, .13  # belgilar orasi, diskning radiusi, taglikning balandligi
UNIT = RADIUS / 14.7                  # shakllar 24x24 to‘rda chiziladi, UNIT ularni sahna o‘lchamiga o‘tkazadi


# ---------- Shakllar: 24x24 to‘r, y pastga ----------
def icon(name):
    d = re.search(r' d="([^"]+)"', open(os.path.join(ICONS, name + '.svg')).read()).group(1)
    rings, ring = [], []
    for s in Path(d):
        if isinstance(s, Move):
            rings.append(ring); ring = [(s.end.x, s.end.y)]
        elif isinstance(s, (Line, Close)):
            if s.end is not None: ring.append((s.end.x, s.end.y))
        else:
            ring += [(s.point(i / 26).x, s.point(i / 26).y) for i in range(1, 27)]
    shape = Polygon()
    for r in [*rings, ring]:
        if len(r) > 2: shape = shape.symmetric_difference(Polygon(r).buffer(0))  # ustma-ust konturlar teshik bo‘ladi
    return shape

def soft(g, r): return g.buffer(r, quad_segs=10).buffer(-2 * r, quad_segs=10).buffer(r, quad_segs=10)  # burchaklarni yumaloqlaydi
def fit(g, size, dx=0, dy=0): return affinity.translate(affinity.scale(g, size, size, origin=(12, 12)), dx, dy)
def disc(r, y=12): return Point(12, y).buffer(r, quad_segs=96)
def largest(g): return max(g.geoms, key=lambda p: p.area) if hasattr(g, 'geoms') else g
def wave(r, a): return LineString([(15 + r * math.cos(math.radians(t)), 12 + r * math.sin(math.radians(t))) for t in range(-a, a + 1, 3)]).buffer(.75, quad_segs=10)

plane = soft(disc(11.65).difference(icon('telegram')), .06)
cat = soft(largest(disc(11.9, 12.297).difference(icon('github'))), .05)
camera = icon('instagram')
horn = unary_union([soft(unary_union([box(1.7, 9.1, 6.5, 14.9), Polygon([(3.5, 14.2), (6, 14.2), (7.5, 20.3), (5, 20.3)])]), .3),
                    soft(Polygon([(7.35, 8.75), (15.3, 4.1), (15.3, 19.9), (7.35, 15.25)]), .32)])
waves = unary_union([wave(3.9, 40), wave(7, 44)])

ICE, HOT, WHITE = ('#62d9ff', 1.12), ('#ff7a2e', 1.15), ('#d3e6ef', .74)  # nurning rangi va kuchi
# nomi, kvadratmi, o‘yib tushirilgan shakllar va ularning nuri
BELGILAR = [
    ('telegram', False, [(fit(plane, 1.06, .1), ICE)]),
    ('kanal', False, [(fit(horn, .88, -.75, .1), ICE), (fit(waves, .88, -.75, .1), HOT)]),
    ('instagram', True, [(fit(camera, .86), HOT)]),
    ('github', False, [(fit(cat, .98), WHITE)]),
]


# ---------- Sahna ----------
def rgb(h): return tuple((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)))

def material(color, metal=0, rough=.4, aniso=0, emit=None, brush=0, spec=.5):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; link = t.links.new
    for k, v in {'Base Color': rgb(color) + (1,), 'Metallic': metal, 'Roughness': rough, 'Anisotropic': aniso, 'Specular IOR Level': spec}.items(): b.inputs[k].default_value = v
    if emit: b.inputs['Emission Color'].default_value = rgb(emit[0]) + (1,); b.inputs['Emission Strength'].default_value = emit[1]
    if brush:  # taralgan metall: bir yo‘nalishda cho‘zilgan mayda chiziqlar
        at, size, noise, span, bump = [t.nodes.new('ShaderNode' + n) for n in ('TexCoord', 'Mapping', 'TexNoise', 'MapRange', 'Bump')]
        size.inputs['Scale'].default_value = (1.1, 150, 1)
        for k, v in {'Scale': 3.2, 'Detail': 6, 'Roughness': .62}.items(): noise.inputs[k].default_value = v
        span.inputs['To Min'].default_value = rough - .09; span.inputs['To Max'].default_value = rough + .13
        bump.inputs['Strength'].default_value = brush; bump.inputs['Distance'].default_value = .004
        link(at.outputs['Object'], size.inputs['Vector']); link(size.outputs['Vector'], noise.inputs['Vector'])
        link(noise.outputs['Fac'], span.inputs['Value']); link(span.outputs['Result'], b.inputs['Roughness'])
        link(noise.outputs['Fac'], bump.inputs['Height']); link(bump.outputs['Normal'], b.inputs['Normal'])
    return m

def solid(shape, depth, z, bevel, face, edge, steps=4):
    """Yassi shakldan qirrasi yumaloqlangan plastina yasaydi. z: orqa yuzining o‘rni"""
    scene = bpy.context.collection; c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'
    c.extrude = depth / 2 - bevel; c.bevel_depth = bevel; c.bevel_resolution = steps; c.offset = -bevel
    for p in getattr(shape, 'geoms', [shape]):
        for ring in ([p.exterior, *p.interiors] if p.area > .02 else []):
            dots = list(ring.simplify(.004).coords)[:-1]; line = c.splines.new('POLY'); line.points.add(len(dots) - 1); line.use_cyclic_u = True
            for i, (x, y) in enumerate(dots): line.points[i].co = ((x - 12) * UNIT, (12 - y) * UNIT, 0, 1)
    raw = bpy.data.objects.new('p', c); scene.objects.link(raw)
    mesh = bpy.data.meshes.new_from_object(raw.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(raw)
    mesh.materials.clear(); mesh.materials.append(face); mesh.materials.append(edge)
    for f in mesh.polygons: f.material_index = 0 if abs(f.normal.z) > .995 else 1; f.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(32)); o = bpy.data.objects.new('p', mesh); o.location.z = z + depth / 2; scene.objects.link(o); return o

def ngon(x, y, r, n, turn=0): return [(x + r * math.cos(turn + i * math.tau / n), y + r * math.sin(turn + i * math.tau / n)) for i in range(n)]

def token(i, square, cuts, M):
    """Bitta belgi, orqadan oldinga: tishli korpus, yaltiroq halqa, nur sochuvchi qatlam, shakli o‘yilgan old plastina, vintlar"""
    hole = unary_union([g for g, _ in cuts]); body = box(-.6, -.6, 24.6, 24.6).buffer(2.1, quad_segs=24) if square else disc(14.7)
    teeth = Polygon([(12 + r * math.cos(a), 12 + r * math.sin(a)) for j in range(528) for a in [j * math.tau / 528] for r in [14.8 if j % 4 in (1, 2) else 14.7]])
    parts = [solid(body if square else teeth, .2, -.2, .016, M['body'], M['rim']), solid(body.buffer(-.32), .035, 0, .008, M['edge'], M['edge'])]
    for g, light in cuts: glow = material('#020304', 0, .6, emit=light, spec=.1); parts.append(solid(g.buffer(.22, quad_segs=24), .02, .035, .002, glow, glow, 1))
    parts.append(solid(body.buffer(-.75, quad_segs=24).difference(hole), .13, .036, .012, M['face'], M['edge']))
    for a in ([45, 135, 225, 315] if square else [52, 128, 232, 308]):
        x, y = [12 + (16.3 if square else 12.55) * f(math.radians(a)) for f in (math.cos, math.sin)]
        if hole.distance(Point(x, y)) < .7: continue
        parts += [solid(Point(x, y).buffer(.62).difference(Polygon(ngon(x, y, .3, 6, .3))), .03, .163, .006, M['screw'], M['screw'], 2), solid(Point(x, y).buffer(.4), .004, .163, .0005, M['hole'], M['hole'], 1)]
    root = bpy.data.objects.new('belgi', None); bpy.context.collection.objects.link(root); turn, x = math.radians(-21), (i - (len(BELGILAR) - 1) / 2) * STEP
    for o in parts: o.parent = root
    root.rotation_euler = (math.radians(90), 0, turn); root.location = (x, 0, FOOT + RADIUS - .035)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, FOOT / 2), rotation=(0, 0, turn)); base = bpy.context.object; base.scale = (1.12, .56, FOOT); base.data.materials.append(M['base'])
    bpy.ops.object.transform_apply(scale=True, location=False, rotation=False); b = base.modifiers.new('b', 'BEVEL'); b.width = .022; b.segments = 4

def lamp(at, size, power, color, to):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = rgb(color)
    o = bpy.data.objects.new('l', l); o.location = at; o.rotation_euler = (Vector(to) - o.location).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; bpy.context.collection.objects.link(o); return o

def build(day):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; n, wide = len(BELGILAR), len(BELGILAR) * STEP
    M = {'face': material('#4a545c' if day else '#5b6771', 1, .33, .35, brush=.6), 'edge': material('#e8eef2', 1, .16), 'body': material('#171c21', 1, .38), 'rim': material('#8b98a2', 1, .24),
         'base': material('#6d7880' if day else '#55616b', 1, .27), 'screw': material('#c9d2d8', 1, .2), 'hole': material('#040506', 0, .8)}
    for i, (_, square, cuts) in enumerate(BELGILAR): token(i, square, cuts, M)
    signs = bpy.data.collections.new('belgilar'); [signs.objects.link(o) for o in s.collection.objects if o.type == 'MESH']
    bpy.ops.mesh.primitive_plane_add(size=400); bpy.context.object.data.materials.append(material('#eef2f5', 0, .3, spec=.35) if day else material('#10161b', 0, .22, spec=.55))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; sky = w.node_tree.nodes['Background'].inputs; sky[0].default_value = rgb('#f4f7f9' if day else '#0b1016') + (1,); sky[1].default_value = 1 if day else .35
    p = .8 if day else 1
    # bu to‘rt lampa faqat belgilarni yoritadi, polda aks etmaydi: tepadagi yozuv turadigan joy toza qoladi
    for l in [lamp((-9.8, -10.8, 5.4), (15, 2), 1480 * p, '#e4f3ff', (0, 0, 1)), lamp((-2, -2.4, 9), (16, 1.2), 190 * p, '#dff1ff', (0, 0, .8)), lamp((0, 5.5, 5), (17, .4), 330 * p, '#8fe6ff', (0, 0, 1)), lamp((12, -4, 1.8), (1, 4), 170 * p, '#ffb489', (3, 0, 1))]:
        l.light_linking.receiver_collection = signs
    for i in range(n): x = (i - (n - 1) / 2) * STEP; lamp((x, 1.2, 6), (1.1, .8), 40 if day else 150, '#cfeeff', (x, .1, 0))
    c = bpy.data.cameras.new('c'); far, tilt = 46, math.radians(7.5); c.sensor_width = 36; c.lens = 36 * far / wide; c.clip_end = 1000
    o = bpy.data.objects.new('c', c); s.collection.objects.link(o); o.location = (0, -far * math.cos(tilt), STEP * 840 / 640 / 2 - .78 + far * math.sin(tilt)); o.rotation_euler = (math.radians(90) - tilt, 0, 0); s.camera = o

def shoot(only_glow):
    """Sahnani chizib, chiziqli rang qiymatlarini qaytaradi. only_glow: faqat nur sochayotgan joylar, atrofidagi shu’la uchun"""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.max_bounces = 7; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
    c.samples = SAMPLES; c.adaptive_threshold = .012; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; s.view_settings.view_transform = 'Khronos PBR Neutral'
    if only_glow:
        for m in bpy.data.materials:
            b = m.node_tree.nodes['Principled BSDF'].inputs
            if not b['Emission Strength'].default_value: b['Base Color'].default_value = (0, 0, 0, 1); b['Metallic'].default_value = b['Specular IOR Level'].default_value = 0
        for o in [o for o in s.collection.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        s.world.node_tree.nodes['Background'].inputs[1].default_value = 0; c.max_bounces = 0; c.samples = 24; c.use_denoising = False; s.view_settings.view_transform = 'Standard'
    r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = WIDTH * len(BELGILAR), HEIGHT, 100; r.image_settings.file_format = 'PNG'
    with tempfile.TemporaryDirectory() as d:
        r.filepath = os.path.join(d, 'k.png'); bpy.ops.render.render(write_still=True); return (np.asarray(Image.open(r.filepath).convert('RGB')).astype('f4') / 255) ** 2.2

def blur(c, r):
    r *= WIDTH / 640; p = int(3 * r) + 2; c = np.pad(c, ((p, p), (p, p), (0, 0))); fy, fx = np.fft.fftfreq(c.shape[0])[:, None], np.fft.rfftfreq(c.shape[1])[None]; g = np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2))
    return np.stack([np.fft.irfft2(np.fft.rfft2(c[..., k]) * g, c.shape[:2]) for k in range(3)], 2)[p:-p, p:-p]


# ---------- Ikkala rejim ----------
os.makedirs(OUT, exist_ok=True)
for tag in ('tun', 'kun'):
    day = tag == 'kun'; build(day); x, glow = shoot(False), shoot(True)
    near, far = (.1, .07) if day else (.42, .5); x = x + (blur(glow, 12) * near + blur(glow, 64) * far) * (1 - .8 * np.clip(glow.max(2, keepdims=True), 0, 1))
    if not day:  # qorong‘i joylar saytning o‘z foniga qo‘shilib ketsin
        ground = (np.array([[[13, 19, 24]]], 'f4') / 255 * (1 - .35 * np.linspace(0, 1, HEIGHT)[:, None, None])) ** 2.2; x = 1 - (1 - np.clip(x, 0, 1)) * (1 - ground)
    im = Image.fromarray((np.clip(x, 0, 1) ** (1 / 2.2) * 255 + .5).astype('u1'))
    for i, (name, *_) in enumerate(BELGILAR):
        f = os.path.join(OUT, f'{name}-{tag}.webp'); im.crop((i * WIDTH, 0, (i + 1) * WIDTH, HEIGHT)).save(f, quality=84, method=6); print(f, os.path.getsize(f))
