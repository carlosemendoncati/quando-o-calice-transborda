# ALTCX1208: peças 3D das cinemáticas das rotas raras.
# blender -b --factory-startup --python dev/altcx/blender_assets.py -- <pasta de saída>
# Gera PNG com fundo transparente: garden (Jardim Suspenso), castle (Castelo Millennia), grail (Grande Graal).
import bpy, bmesh, math, random, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else os.getcwd()
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try: sc.render.engine = eng; break
        except TypeError: pass
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    try: sc.view_settings.view_transform = 'AgX'
    except Exception: pass
    try: sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (0.05, 0.05, 0.08, 1); bg.inputs[1].default_value = 0.6
    try:
        sc.eevee.taa_render_samples = 48
        sc.eevee.use_shadows = True
        sc.eevee.use_raytracing = True
    except Exception: pass
    return sc

def mat(name, col, rough=0.6, metal=0.0, em=None, ems=0.0, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if em:
        b.inputs['Emission Color'].default_value = (*em, 1)
        b.inputs['Emission Strength'].default_value = ems
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
    return m

def box(loc, size, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); o.data.materials.append(m); return o

def cyl(loc, r, d, m, v=16, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(vertices=v, radius=r, depth=d, location=loc)
    else: bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r2, depth=d, location=loc)
    o = bpy.context.object; o.data.materials.append(m); return o

def sphere(loc, r, m, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=loc)
    o = bpy.context.object; o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

def rock(loc, r, depth, m, seed):
    # cone invertido e irregular: a base de pedra arrancada do chão
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r, radius2=0.0, depth=depth, location=loc, rotation=(math.pi, 0, 0))
    o = bpy.context.object; me = o.data; bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    R = random.Random(seed)
    for v in bm.verts:
        k = 1 + (R.random() - .5) * .35
        v.co.x *= k; v.co.y *= k; v.co.z += (R.random() - .5) * depth * .08
    bm.to_mesh(me); bm.free(); me.materials.append(m)
    sd = o.modifiers.new('sub', 'SUBSURF'); sd.levels = 2; sd.render_levels = 2
    tx = bpy.data.textures.new('rk%d' % seed, 'CLOUDS'); tx.noise_scale = 0.6
    dp = o.modifiers.new('dsp', 'DISPLACE'); dp.texture = tx; dp.strength = r * 0.18
    bpy.context.view_layer.objects.active = o; bpy.ops.object.shade_smooth(); return o

def sun(rot, e, col=(1, 1, 1)):
    bpy.ops.object.light_add(type='SUN', rotation=rot); l = bpy.context.object; l.data.energy = e; l.data.color = col; return l

def area(loc, e, size, col, target=(0, 0, 0)):
    bpy.ops.object.light_add(type='AREA', location=loc); l = bpy.context.object; l.data.energy = e; l.data.size = size; l.data.color = col
    d = Vector(target) - Vector(loc); l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); return l

def card(loc, size, e, col):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc); o = bpy.context.object; o.scale = (size[0], size[1], 1)
    d = Vector((0, 0, 2)) - Vector(loc); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(mat('card', col, 1, 0, col, e)); o.visible_shadow = False; return o

def camera(loc, target, lens=50, ortho=None):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object
    d = Vector(target) - Vector(loc); c.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens
    if ortho: c.data.type = 'ORTHO'; c.data.ortho_scale = ortho
    bpy.context.scene.camera = c; return c

def render(name, w, h):
    sc = bpy.context.scene; sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.filepath = os.path.join(OUT, name + '.png'); bpy.ops.render.render(write_still=True); print('WROTE', sc.render.filepath)

# ---------------- Jardim Suspenso: zigurate invertido flutuante ----------------
def garden():
    reset(); random.seed(7)
    stone = mat('stone', (0.42, 0.36, 0.30), 0.85)
    dark = mat('dark', (0.16, 0.13, 0.12), 0.95)
    gold = mat('gold', (0.85, 0.62, 0.25), 0.35, 1.0)
    leaf = [mat('leaf%d' % i, c, 0.7) for i, c in enumerate([(0.10, 0.32, 0.12), (0.16, 0.42, 0.14), (0.08, 0.24, 0.14)])]
    water = mat('water', (0.5, 0.75, 1.0), 0.1, 0, (0.55, 0.8, 1.0), 4.0, 0.55)
    mist = mat('mist', (0.8, 0.9, 1.0), 0.3, 0, (0.7, 0.85, 1.0), 1.5, 0.25)
    lamp = mat('lamp', (1, .8, .5), 0.5, 0, (1.0, 0.65, 0.3), 12)
    # terraços: degraus crescendo para cima
    tiers = [(6.0, 0.0), (5.0, 0.9), (4.0, 1.8), (3.0, 2.7), (2.0, 3.6)]
    for i, (s, z) in enumerate(tiers):
        box((0, 0, z), (s, s, 0.9), stone)
        # parapeito com arcos (colunas) em cada borda
        n = int(s * 2)
        for k in range(n + 1):
            t = -s / 2 + k * s / n
            for (x, y) in ((t, -s / 2), (t, s / 2), (-s / 2, t), (s / 2, t)):
                cyl((x, y, z + 0.62), 0.06, 0.36, stone, 6)
        # árvores e arbustos no terraço
        for k in range(int(24 + s * 6)):
            a = random.uniform(0, 2 * math.pi); rr = random.uniform(s * .18, s * .47)
            x, y = math.cos(a) * rr, math.sin(a) * rr
            if max(abs(x), abs(y)) > s / 2 - .15: continue
            sphere((x, y, z + 0.55 + random.uniform(0, .25)), random.uniform(.18, .42), random.choice(leaf), 1)
        # trepadeiras pendendo das bordas
        for k in range(int(s * 3)):
            a = random.choice([0, 1, 2, 3]); off = random.uniform(-s * .45, s * .45); L = random.uniform(.4, 1.3)
            x, y = [(off, -s / 2 - .05), (off, s / 2 + .05), (-s / 2 - .05, off), (s / 2 + .05, off)][a]
            cyl((x, y, z - .45 - L / 2), random.uniform(.05, .1), L, random.choice(leaf), 6)
        # cascatas saindo das bordas
        for k in range(2 if i < 4 else 1):
            a = random.choice([0, 1, 2, 3]); off = random.uniform(-s * .3, s * .3)
            x, y = [(off, -s / 2 - .02), (off, s / 2 + .02), (-s / 2 - .02, off), (s / 2 + .02, off)][a]
            L = random.uniform(2.5, 4.5)
            box((x, y, z - L / 2), (0.12 if a > 1 else .3, .3 if a > 1 else .12, L), water)

        # lanternas nos cantos
        for (x, y) in ((-s / 2, -s / 2), (s / 2, -s / 2), (-s / 2, s / 2), (s / 2, s / 2)):
            sphere((x, y, z + 0.9), 0.09, lamp, 1)
    # templo no topo
    box((0, 0, 4.5), (1.2, 1.2, 0.9), stone); cyl((0, 0, 5.25), 0.75, 0.6, gold, 4, 0.0)
    # rocha arrancada embaixo
    rock((0, 0, -3.2), 3.6, 6.0, dark, 3)
    for k in range(7):
        a = k / 7 * 2 * math.pi; rock((math.cos(a) * 4.6, math.sin(a) * 4.6, -1.2 - k % 3 * .5), .5 + (k % 3) * .2, 1.4, dark, 10 + k)
    sun((math.radians(55), 0, math.radians(35)), 3.2, (1.0, 0.82, 0.62))
    area((-8, 6, -4), 2500, 8, (0.45, 0.55, 1.0))
    area((10, -12, 9), 1500, 6, (1.0, 0.75, 0.5), (0, 0, 2))
    camera((16, -18, -4.5), (0, 0, -0.2), 58)
    render('garden', 1024, 1024)

# ---------------- Castelo Millennia: gótico sobre a colina ----------------
def castle():
    reset(); random.seed(3)
    wall = mat('wall', (0.30, 0.28, 0.30), 0.8)
    roof = mat('roof', (0.07, 0.08, 0.12), 0.5, 0.3)
    hill = mat('hill', (0.08, 0.08, 0.07), 0.95)
    win = mat('win', (1, .7, .4), 0.5, 0, (1.0, 0.62, 0.28), 18)
    def tower(x, y, r, h, base=0.0):
        cyl((x, y, base + h / 2), r, h, wall, 16)
        cyl((x, y, base + h + r * 1.6), r * 1.25, r * 3.2, roof, 16, 0.0)
        for k in range(int(h / 1.2)):
            a = random.uniform(0, 2 * math.pi); z = base + 0.8 + k * 1.2
            box((x + math.cos(a) * r * .98, y + math.sin(a) * r * .98, z), (0.12, 0.12, 0.35), win, (0, 0, a))
    # colina
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=14, location=(0, 0, -7.7)); h = bpy.context.object
    h.scale = (1.6, 1.0, 0.55); h.data.materials.append(hill); bpy.ops.object.shade_smooth()
    # muralha e corpo principal
    box((0, 0, 2.0), (9.0, 4.0, 4.0), wall)
    for k in range(9):
        box((-4.0 + k, 0, 4.35), (.5, 4.1, .5), wall)
    for k in range(8):
        for f in (-2.02, 2.02):
            box((-3.5 + k, f, 2.6), (0.28, 0.05, 0.6), win)
    # telhado do corpo
    box((0, 0, 4.0), (8.6, 2.9, 2.9), roof, (math.pi / 4, 0, 0))
    # torres
    tower(-4.8, -2.2, 0.9, 6.5); tower(4.8, -2.2, 0.9, 6.0); tower(-4.8, 2.2, 0.8, 5.5); tower(4.8, 2.2, 0.8, 5.8)
    tower(0, 0.5, 1.2, 9.5); tower(-2.3, -1.6, 0.55, 7.2); tower(2.6, -1.4, 0.5, 6.8)
    # muros descendo a colina
    for s in (-1, 1):
        for k in range(5):
            box((s * (6.2 + k * 1.3), -0.5 - k * .6, 0.5 - k * 0.55), (1.4, 0.5, 1.6), wall)
    sun((math.radians(78), 0, math.radians(-30)), 1.6, (0.85, 0.55, 0.55))
    area((0, 12, 6), 3000, 12, (0.9, 0.35, 0.3), (0, 0, 3))   # contraluz vermelha do poente
    area((-10, -10, 8), 800, 10, (0.35, 0.4, 0.8), (0, 0, 3))
    camera((0, -52, 7.0), (0, 0, 2.6), 45)
    render('castle', 1600, 800)

# ---------------- Grande Graal: cálice dourado ----------------
def grail():
    reset()
    gold = mat('gold', (1.0, 0.70, 0.30), 0.18, 1.0)
    gem = mat('gem', (0.8, 0.1, 0.1), 0.05, 0, (1.0, 0.15, 0.1), 6)
    light = mat('light', (1, .9, .6), 0.5, 0, (1.0, 0.85, 0.5), 30)
    # perfil girado (lathe)
    prof = [(0.0, 0.0), (1.4, 0.0), (1.45, 0.12), (0.9, 0.35), (0.35, 0.6), (0.22, 1.4), (0.42, 1.6), (0.22, 1.8), (0.25, 2.2),
            (0.9, 2.5), (1.35, 3.1), (1.55, 3.9), (1.6, 4.3), (1.5, 4.32), (1.42, 3.95), (1.25, 3.2), (0.0, 3.05)]
    me = bpy.data.meshes.new('cup'); bm = bmesh.new(); N = 64; rings = []
    for k in range(N):
        a = k / N * 2 * math.pi; rings.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    for k in range(N):
        A, B = rings[k], rings[(k + 1) % N]
        for j in range(len(prof) - 1):
            bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('cup', me); bpy.context.collection.objects.link(o); me.materials.append(gold)
    for p in me.polygons: p.use_smooth = True
    for k in range(6):
        a = k / 6 * 2 * math.pi; sphere((1.28 * math.cos(a), 1.28 * math.sin(a), 3.25), 0.13, gem, 2)
    # superfície de luz dentro da taça
    cyl((0, 0, 4.05), 1.48, 0.04, light, 48)
    area((-4, -6, 7), 900, 5, (1, .9, .8), (0, 0, 2)); area((5, 3, 4), 600, 6, (1, .5, .3), (0, 0, 2))
    card((-7, -2, 5), (2, 6), 6, (1.0, 0.92, 0.8)); card((7, 1, 3), (1.5, 6), 4, (1.0, 0.6, 0.35)); card((0, 6, 9), (6, 2), 5, (0.9, 0.9, 1.0))
    card((0, -2, -4), (8, 8), 1.2, (0.6, 0.4, 0.25))
    camera((0, -11.0, 6.6), (0, 0, 2.3), 48)
    render('grail', 800, 1000)

import os as _o
W = _o.environ.get("ALTCX_ONLY", "garden,castle,grail").split(",")
for _f in W: globals()[_f]()
print('ALTCX_ASSETS_OK')
