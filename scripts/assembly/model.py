"""Build the original micrometer stage and its compact browser assets with Blender 4.3+.
Run from the repository root: blender -b -t 4 -P scripts/assembly/model.py
"""
import math
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path("src/assembly/assets").resolve()
out.mkdir(exist_ok=True, parents=True)
scene = bpy.context.scene


def finish(name, color, metal, roughness):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    shader = mat.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = roughness
    return mat


teal = finish("Petrol anodised aluminium", (.045, .23, .24), .57, .32)
graphite = finish("Black oxide", (.053, .069, .074), .56, .33)
steel = finish("Machined stainless steel", (.55, .61, .60), .78, .23)
brass = finish("Bearing bronze", (.69, .395, .117), .64, .34)
orange = finish("Vermilion enamel", (.88, .163, .046), .35, .30)
ivory = finish("Engraved graduations", (.86, .84, .71), .22, .42)


def apply(obj, modifier):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def box(pos, size, mat):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def cylinder(pos, radius, length, mat, axis="Z", sides=48):
    rotation = (0, math.pi / 2, 0) if axis == "X" else (0, 0, 0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=radius, depth=length,
                                        location=pos, rotation=rotation)
    obj = bpy.context.object
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = len(face.vertices) == 4
    return obj


def subtract(obj, cutter):
    mod = obj.modifiers.new("Machine bore", "BOOLEAN")
    mod.operation = "DIFFERENCE"
    mod.object = cutter
    apply(obj, mod)
    bpy.data.objects.remove(cutter, do_unlink=True)


def bore(obj, pos, radius, length, axis="Z", sides=32):
    subtract(obj, cylinder(pos, radius, length, graphite, axis, sides))


def bevel(obj, width):
    modifier = obj.modifiers.new("Machined edges", "BEVEL")
    modifier.width, modifier.segments = width, 3
    apply(obj, modifier)
    apply(obj, obj.modifiers.new("Face normals", "WEIGHTED_NORMAL"))
    return obj


moving = []


def part(name, objects, travel, start, end):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = name
    # Blender Z-up to glTF Y-up. Travel and timing are shared by preview and runtime.
    x, y, z = travel
    obj["travel"] = [float(x), float(z), float(-y)]
    obj["interval"] = [float(start), float(end)]
    moving.append((obj, Vector(travel), start, end))


def socket_bolt(x, y, z):
    head = cylinder((x, y, z), .145, .15, graphite)
    bore(head, (x, y, z + .065), .082, .12, sides=6)
    return [bevel(head, .016), cylinder((x, y, z - .22), .069, .35, steel)]


# Base mounting holes and two shallow milled recesses.
base = box((0, 0, .18), (7.65, 3.45, .36), teal)
for x in (-3.42, 3.42):
    for y in (-1.4, 1.4):
        bore(base, (x, y, .18), .103, .6)
        bore(base, (x, y, .35), .185, .18)
for y in (-.58, .58):
    cutter = bevel(box((0, y, .365), (4.75, .41, .13), graphite), .055)
    subtract(base, cutter)
part("Base", [bevel(base, .073)], (0, 0, -.45), .38, .95)

# Both guide assemblies keep their plain bearings on their own shaft.
for side in (-1, 1):
    y = side * .97
    rod = cylinder((0, y, .97), .153, 6.52, steel, "X")
    carrier = box((0, y, 1.07), (2.63, .67, .79), graphite)
    bore(carrier, (0, y, .97), .211, 2.9, "X")
    for x in (-1.01, 1.01):
        bore(carrier, (x, y, 1.45), .074, .28)
    items = [rod, bevel(carrier, .055)]
    for x in (-1.21, 1.21):
        sleeve = cylinder((x, y, .97), .209, .25, brass, "X")
        bore(sleeve, (x, y, .97), .154, .35, "X")
        items.append(bevel(sleeve, .008))
    part("Guide-" + str(side), items, (0, side * 1.22, .24), .49, .97)

# Bearing seats at the ends of the stage, with a visible bearing ring around the screw.
for side in (-1, 1):
    x = side * 3.12
    seat = box((x, 0, .92), (.44, 2.58, 1.12), steel)
    for y in (-.97, .97):
        bore(seat, (x, y, .97), .155, .7, "X")
    bore(seat, (x, 0, .98), .255, .7, "X")
    ring = cylinder((x, 0, .98), .252, .45, graphite, "X")
    bore(ring, (x, 0, .98), .116, .55, "X")
    part("Bearing-seat-" + str(side), [bevel(seat, .08), bevel(ring, .008)],
         (side * .95, 0, 0), .25, .52)

# A single-start external thread. The nut stays engaged as the drive group separates.
thread_parts = [cylinder((0, 0, .98), .115, 7.12, steel, "X")]
verts, faces = [], []
turns, steps = 27, 27 * 28
for i in range(steps + 1):
    t = i / steps
    phi = t * turns * math.tau
    for dx, radius in ((-.063, .114), (-.016, .165), (.016, .165), (.063, .114)):
        verts.append((-2.82 + t * 5.64 + dx, radius * math.sin(phi), .98 + radius * math.cos(phi)))
for i in range(steps):
    for j in range(3):
        k = i * 4 + j
        faces.append((k, k + 1, k + 5, k + 4))
mesh = bpy.data.meshes.new("Continuous helical thread")
mesh.from_pydata(verts, [], faces)
mesh.update()
thread = bpy.data.objects.new("Thread", mesh)
bpy.context.collection.objects.link(thread)
thread.data.materials.append(steel)
nut = box((0, 0, 1.088), (.81, .59, .756), brass)
bore(nut, (0, 0, .98), .167, 1.1, "X")
for x in (-.23, .23):
    bore(nut, (x, 0, 1.43), .06, .2)
part("Drive", [*thread_parts, thread, bevel(nut, .045)], (0, 0, .31), .5, 1)

# The tapped top plate bolts to the two guides and the nut.
plate = box((0, 0, 1.656), (3.71, 2.88, .38), teal)
bolts = []
for x in (-1.01, 1.01):
    for y in (-.97, .97):
        bore(plate, (x, y, 1.66), .077, .55)
        bore(plate, (x, y, 1.84), .151, .15)
        bolts.append((x, y))
for x in (-1.42, -.71, 0, .71, 1.42):
    for y in (-.54, .54):
        bore(plate, (x, y, 1.66), .094, .55)
for x in (-.23, .23):
    bore(plate, (x, 0, 1.66), .067, .6)
    bore(plate, (x, 0, 1.83), .12, .15)
part("Table", [bevel(plate, .065)], (0, 0, 1.78), .15, .8)
for i, (x, y) in enumerate(bolts):
    part("Cap-screw-" + str(i), socket_bolt(x, y, 1.84), (0, 0, 2.56), 0, .72)
for i, x in enumerate((-.23, .23)):
    screw = socket_bolt(x, 0, 1.83)
    for obj in screw:
        obj.scale.x *= .76
        obj.scale.y *= .76
    part("Nut-screw-" + str(i), screw, (0, 0, 2.46), 0, .72)

# Graduated handwheel. Flutes and engraved radial divisions follow the shaft axis.
drum = cylinder((3.85, 0, .98), .565, .83, orange, "X", 96)
for i in range(32):
    a = math.tau * i / 32
    bore(drum, (4.03, .583 * math.cos(a), .98 + .583 * math.sin(a)), .042, .66, "X", 12)
bore(drum, (3.58, 0, .98), .118, .52, "X")
items = [bevel(drum, .016)]
cap = cylinder((4.272, 0, .98), .28, .02, graphite, "X")
bore(cap, (4.272, 0, .98), .092, .05, "X", 6)
items.append(bevel(cap, .006))
for i in range(40):
    a = math.tau * i / 40
    length = .145 if i % 5 == 0 else .076
    mark = box((3.45 + length / 2, .565 * math.cos(a), .98 + .565 * math.sin(a)),
               (length, .009, .011), ivory)
    mark.rotation_euler.x = a
    items.append(mark)
part("Handwheel", items, (1.9, 0, 0), 0, .56)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=str(out / "stage.glb"), use_selection=True,
                          export_format="GLB", export_extras=True, export_texcoords=False,
                          export_yup=True, export_animations=False, export_cameras=False)

# Render local fallback poses from the same meshes, camera and framing as the website.
direction = Vector((9, -14, 9)).normalized()
camera_data = bpy.data.cameras.new("Axonometric")
camera = bpy.data.objects.new("Camera", camera_data)
bpy.context.collection.objects.link(camera)
camera.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
camera_data.type = "ORTHO"
scene.camera = camera
right = camera.rotation_euler.to_matrix() @ Vector((1, 0, 0))
up = camera.rotation_euler.to_matrix() @ Vector((0, 1, 0))
world = bpy.data.worlds.new("Softbox")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (.72, .78, .84, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .68
for pos, size, energy in [((2,-4,10), 7, 1250), ((-4,3,5), 5, 1050), ((7,4,3), 4, 750)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
    lamp.data.energy, lamp.data.shape, lamp.data.size = energy, "DISK", size

scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 960, 620
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 91
for frame, name in [(0, "assembled"), (.5, "opening"), (1, "exploded")]:
    extents = []
    for obj, travel, start, end in moving:
        t = min(1, max(0, (frame - start) / (end - start)))
        obj.location = travel * (t * t * (3 - 2 * t))
        points = [v.co + obj.location for v in obj.data.vertices]
        xs = [p.dot(right) for p in points]
        ys = [p.dot(up) for p in points]
        extents.append((min(xs), max(xs), min(ys), max(ys)))
    left, right_edge = min(e[0] for e in extents), max(e[1] for e in extents)
    bottom, top = min(e[2] for e in extents), max(e[3] for e in extents)
    center = right * ((left + right_edge) / 2) + up * ((bottom + top) / 2)
    camera.location = center + direction * 23
    camera_data.ortho_scale = 1.09 * max(right_edge - left, (top - bottom) * 960 / 620)
    scene.render.filepath = str(out / (name + ".webp"))
    bpy.ops.render.render(write_still=True)
