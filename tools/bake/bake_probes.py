"""Path-trace a room's bounced light into a grid of ambient cubes.

  blender -b --factory-startup -P bake_probes.py -- room.soup room.light [--step 0.4] [--samples 512]

Reads the file written by export-room.mjs. Every grid point stores the light a
white surface would show there facing each of six ways. RGB is daylight (sky,
skylights and bounced sun, but not the direct sun, which the app draws with
shadows). Alpha is lamp light. Values are stored as sqrt(value / scale).
The output is gzip: [u32 length][JSON header][bytes], x fastest, with the six
faces +x -x +y -y +z -z stacked along the depth of the 3D texture.
"""
import gzip
import json
import struct
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index('--') + 1:]


def option(name, default):
    return type(default)(ARGS[ARGS.index(name) + 1]) if name in ARGS else default


SOURCE, TARGET = ARGS[0], ARGS[1]
STEP = option('--step', 0.4)
SAMPLES = option('--samples', 512)
SUN = option('--sun', 5.0)
SKY = option('--sky', 4.0)
LAMP = option('--lamp', 5.0)
SKYLIGHT = option('--skylight', 7.0)
COVE = option('--cove', 1.2)
EXPOSURE = option('--exposure', 1.7)
# Room coordinates have y up; Blender has z up.
AXES = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]


def upright(v):
    return np.stack([v[..., 0], -v[..., 2], v[..., 1]], axis=-1)


def read_soup(path):
    data = open(path, 'rb').read()
    length = struct.unpack('<I', data[:4])[0]
    header = json.loads(data[4:4 + length])
    count = header['count']
    floats = np.frombuffer(data, dtype='<f4', offset=4 + length)
    take = lambda block: floats[block * count * 3:(block + 1) * count * 3].reshape(-1, 3)
    return header, take(0), take(2), take(3), floats[12 * count:13 * count]


def material(name, shader, attribute):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    bsdf = nodes.new(shader)
    if attribute:
        source = nodes.new('ShaderNodeAttribute')
        source.attribute_name = attribute
        links.new(source.outputs['Color'], bsdf.inputs['Color'])
    links.new(bsdf.outputs[0], out.inputs['Surface'])
    return mat, bsdf


def add_object(name, vertices, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices.tolist(), [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def paint(mesh, name, colors):
    layer = mesh.color_attributes.new(name, 'FLOAT_COLOR', 'CORNER')
    rgba = np.ones((len(colors), 4), dtype=np.float32)
    rgba[:, :3] = colors
    layer.data.foreach_set('color', rgba.ravel())


def build_room(positions, albedo, glow, kind):
    triangles = len(positions) // 3
    faces = [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(triangles)]
    room = add_object('room', upright(positions), faces)
    paint(room.data, 'albedo', albedo)
    paint(room.data, 'glow', glow)
    surface, _ = material('surface', 'ShaderNodeBsdfDiffuse', 'albedo')
    lamp, lamp_shader = material('lamp', 'ShaderNodeEmission', 'glow')
    opening, opening_shader = material('opening', 'ShaderNodeEmission', 'glow')
    washed, wood_shader = material('washed', 'ShaderNodeBsdfDiffuse', 'albedo')
    nodes, links = washed.node_tree.nodes, washed.node_tree.links
    strip = nodes.new('ShaderNodeEmission')
    tone = nodes.new('ShaderNodeAttribute')
    tone.attribute_name = 'albedo'
    links.new(tone.outputs['Color'], strip.inputs['Color'])
    both = nodes.new('ShaderNodeAddShader')
    links.new(wood_shader.outputs[0], both.inputs[0])
    links.new(strip.outputs[0], both.inputs[1])
    links.new(both.outputs[0], nodes['Material Output'].inputs['Surface'])
    for mat in (surface, lamp, opening, washed):
        room.data.materials.append(mat)
    room.data.polygons.foreach_set('material_index', kind[::3].astype(np.int32))
    return room, lamp_shader.inputs['Strength'], opening_shader.inputs['Strength'], strip.inputs['Strength']


def add_ground():
    """The campus outside, below the windows: without it the sky shines up from under the floor."""
    size, depth = 150.0, -8.0
    corners = np.array([[-size, depth, -size], [-size, depth, size], [size, depth, size], [size, depth, -size]])
    ground = add_object('ground', upright(corners), [(0, 1, 2, 3)])
    soil, shader = material('ground', 'ShaderNodeBsdfDiffuse', None)
    shader.inputs['Color'].default_value = (0.2, 0.19, 0.16, 1)
    ground.data.materials.append(soil)


def probe_grid(positions):
    low, high = positions.min(axis=0), positions.max(axis=0)
    # The lowest layer sits just above the floor, never beneath it.
    low = np.array([low[0], max(low[1], 0.1), low[2]])
    dims = np.ceil((high - low) / STEP).astype(int) + 1
    axes = [low[i] + STEP * np.arange(dims[i]) for i in range(3)]
    z, y, x = np.meshgrid(axes[2], axes[1], axes[0], indexing='ij')
    return low, dims, np.stack([x, y, z], axis=-1).reshape(-1, 3)


def open_probes(room, points):
    """Points in the room's air: not inside a solid, with something overhead."""
    tree = BVHTree.FromPolygons([v.co.copy() for v in room.data.vertices],
                                [tuple(p.vertices) for p in room.data.polygons])
    directions = [Vector(upright(np.array(a, dtype=float))) for a in AXES]
    up = Vector((0, 0, 1))
    good = np.zeros(len(points), dtype=bool)
    for index, point in enumerate(upright(points)):
        origin = Vector(point)
        if tree.ray_cast(origin, up)[0] is None:
            continue
        inside = 0
        for direction in directions:
            hit, normal, _, _ = tree.ray_cast(origin, direction)
            inside += hit is not None and normal.dot(direction) > 0
        good[index] = inside < 4
    return good


def build_probes(points):
    """Six small white squares per point, each owning a 2x2 block of the image."""
    count = len(points) * 6
    columns = int(np.ceil(np.sqrt(count)))
    rows = int(np.ceil(count / columns))
    half = 0.008
    quads = []
    for axis in AXES:
        n = np.array(axis, dtype=float)
        u = np.roll(np.abs(n), 1)
        v = np.cross(n, u)
        quads.append(half * np.array([n - u - v, n + u - v, n + u + v, n - u + v]))
    vertices = (points[:, None, None, :] + np.array(quads)[None, :, :, :]).reshape(-1, 3)
    faces = [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(count)]
    probes = add_object('probes', upright(vertices), faces)
    index = np.arange(count)
    corner = np.stack([index % columns, index // columns], axis=-1)[:, None, :]
    square = np.array([[0, 0], [1, 0], [1, 1], [0, 1]])[None, :, :]
    uv = (corner + square) / np.array([columns, rows])
    probes.data.uv_layers.new(name='bake').data.foreach_set('uv', uv.astype(np.float32).ravel())
    white, shader = material('probe', 'ShaderNodeBsdfDiffuse', None)
    shader.inputs['Color'].default_value = (1, 1, 1, 1)
    image = bpy.data.images.new('probes', columns * 2, rows * 2, float_buffer=True)
    target = white.node_tree.nodes.new('ShaderNodeTexImage')
    target.image = image
    white.node_tree.nodes.active = target
    probes.data.materials.append(white)
    probes.visible_shadow = False
    probes.visible_diffuse = False
    probes.visible_glossy = False
    return probes, image, columns, rows


def use_gpu(scene):
    preferences = bpy.context.preferences.addons['cycles'].preferences
    preferences.compute_device_type = 'OPTIX'
    preferences.get_devices()
    for device in preferences.devices:
        device.use = device.type == 'OPTIX'
    names = [d.name for d in preferences.devices if d.use]
    if not names:
        raise SystemExit('no OptiX device: refusing to bake on the CPU')
    scene.cycles.device = 'GPU'
    return names


def bake(image, columns, rows, count, passes):
    bpy.ops.object.bake(type='DIFFUSE', pass_filter=passes, margin=0, use_clear=True)
    pixels = np.empty(image.size[0] * image.size[1] * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    blocks = pixels.reshape(rows, 2, columns, 2, 4).mean(axis=(1, 3))
    # The last row of blocks is only partly used.
    return blocks.reshape(-1, 4)[:count, :3]


def spread(values, known):
    """Give buried points their neighbours' light, so walls do not bleed dark."""
    values, known = values.copy(), known.copy()
    for _ in range(40):
        if known.all():
            break
        total = np.zeros_like(values)
        number = np.zeros(known.shape, dtype=np.float32)
        for axis in range(3):
            for shift in (1, -1):
                moved = np.roll(values, shift, axis=axis)
                seen = np.roll(known, shift, axis=axis)
                edge = [slice(None)] * 3
                edge[axis] = 0 if shift == 1 else -1
                seen[tuple(edge)] = False
                total += moved * seen[..., None, None]
                number += seen
        grow = (~known) & (number > 0)
        values[grow] = total[grow] / number[grow][:, None, None]
        known |= grow
    return values


def main():
    started = time.time()
    header, positions, albedo, glow, kind = read_soup(SOURCE)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    devices = use_gpu(scene)
    scene.cycles.samples = SAMPLES
    scene.cycles.sample_clamp_indirect = 10.0
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 6

    room, lamp_strength, opening_strength, cove_strength = build_room(positions, albedo, glow, kind)
    world = bpy.data.worlds.new('sky')
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes['Background']
    background.inputs['Color'].default_value = (0.55, 0.68, 0.92, 1)

    sun = bpy.data.lights.new('sun', 'SUN')
    sun.color = (1.0, 0.91, 0.78)
    sun.angle = 0.0093
    sun_object = bpy.data.objects.new('sun', sun)
    bpy.context.collection.objects.link(sun_object)
    toward = Vector(upright(np.array(header['sun'], dtype=float))).normalized()
    sun_object.rotation_mode = 'QUATERNION'
    sun_object.rotation_quaternion = (-toward).to_track_quat('-Z', 'Y')

    add_ground()
    low, dims, points = probe_grid(positions)
    good = open_probes(room, points)
    probes, image, columns, rows = build_probes(points[good])
    for obj in scene.objects:
        obj.select_set(False)
    probes.select_set(True)
    bpy.context.view_layer.objects.active = probes
    print(f'grid {tuple(dims)}, {good.sum()} of {len(points)} points in the air, '
          f'image {image.size[0]}x{image.size[1]}, {devices}', flush=True)

    def light(sun_energy, sky, lamps, openings):
        sun.energy = sun_energy
        background.inputs['Strength'].default_value = sky
        lamp_strength.default_value = lamps
        opening_strength.default_value = openings
        cove_strength.default_value = lamps and COVE

    count = int(good.sum()) * 6
    light(SUN, SKY, 0, SKYLIGHT)
    everything = bake(image, columns, rows, count, {'DIRECT', 'INDIRECT'})
    light(SUN, 0, 0, 0)
    direct_sun = bake(image, columns, rows, count, {'DIRECT'})
    light(0, 0, LAMP, 0)
    lamps = bake(image, columns, rows, count, {'DIRECT', 'INDIRECT'})
    day = np.maximum(everything - direct_sun, 0)

    weight = lamps @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    tint = lamps.sum(axis=0)
    tint = tint / max(float(tint @ np.array([0.2126, 0.7152, 0.0722])), 1e-6)
    # A camera balances the lamps toward white.
    tint = 0.5 * tint + 0.5
    faces = np.zeros((len(points), 6, 4), dtype=np.float32)
    faces[good] = np.concatenate([day, weight[:, None]], axis=1).reshape(-1, 6, 4)
    # A few buried points pass the ray test and come out black. Fill them too.
    good &= faces.max(axis=(1, 2)) > 1e-4
    nx, ny, nz = (int(d) for d in dims)
    volume = spread(faces.reshape(nz, ny, nx, 6, 4), good.reshape(nz, ny, nx))
    scale = float(np.percentile(volume, 99.7)) or 1.0
    encoded = np.rint(np.sqrt(np.clip(volume / scale, 0, 1)) * 255).astype(np.uint8)
    body = np.moveaxis(encoded, 3, 0).tobytes()

    info = {'room': header['room'], 'min': [float(v) for v in low], 'step': STEP,
            'dims': [nx, ny, nz], 'scale': scale, 'lampTint': [float(v) for v in tint],
            'sun': header['sun'], 'sunStrength': SUN, 'exposure': EXPOSURE}
    text = json.dumps(info).encode()
    text += b' ' * (-len(text) % 4)
    with open(TARGET, 'wb') as out:
        out.write(gzip.compress(struct.pack('<I', len(text)) + text + body, 9, mtime=0))
    print(f'day mean {day.mean():.3f} max {day.max():.2f}; lamp mean {weight.mean():.3f} '
          f'max {weight.max():.2f}; scale {scale:.3f}; {time.time() - started:.0f} s', flush=True)


main()
