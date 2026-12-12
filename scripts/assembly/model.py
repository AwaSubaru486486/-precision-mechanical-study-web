"""Build the two-stage gearbox with Blender 4.3, Pillow, NumPy and oidnDenoise on PATH.
Run from the repository root: blender -b -t 4 --python-exit-code 1 -P scripts/assembly/model.py
Append -- cover, -- studies, -- parts, -- reflections, -- startup or -- fallback to rebuild only that pass.
"""
import math
import sys
import tempfile
import subprocess
import numpy as np
from PIL import Image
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


aluminium = finish("Brushed silver aluminium", (.81, .86, .95), .96, .20)
# Fine directional variation in roughness breaks up reflections without painting stripes.
grain = bpy.data.images.new("Brushed finish", width=64, height=128, alpha=False)
grain.colorspace_settings.name = "Non-Color"
pixels = []
for row in range(128):
    for col in range(64):
        roughness = .224 + .043*math.sin(row*1.78 + .4*math.sin(col*math.tau/64)) + .016*math.cos(row*2.61)
        pixels.extend((roughness, roughness, roughness, 1))
grain.pixels[:] = pixels
grain.pack()
texture = aluminium.node_tree.nodes.new("ShaderNodeTexImage")
texture.image = grain
aluminium.node_tree.links.new(texture.outputs["Color"],
                              aluminium.node_tree.nodes["Principled BSDF"].inputs["Roughness"])
aluminium.node_tree.nodes["Principled BSDF"].inputs["Anisotropic"].default_value = .62
graphite = finish("Black oxide", (.022, .033, .051), .76, .26)
steel = finish("Machined stainless steel", (.63, .68, .75), .93, .21)
brass = finish("Bearing bronze", (.75, .39, .12), .84, .25)
cobalt = finish("Cobalt enamel", (.006, .075, .83), .46, .23)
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


def cylinder(pos, radius, length, mat, axis="Z", sides=96):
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


def part(name, objects, travel, start, end, spread=(0, 0, 0)):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = name
    moving.append((obj, Vector(travel), Vector(spread), start, end))


def polar(radius, angle):
    return (radius * math.cos(angle), radius * math.sin(angle))


def ring(name, center, width, contours, material):
    """Extrude an annular section on the X axis from (angle, inner, outer) samples."""
    x, y, z = center
    points, faces = [], []
    for angle, inner, outer in contours:
        for dx, radius in [(-width/2, outer), (width/2, outer), (width/2, inner), (-width/2, inner)]:
            dy, dz = polar(radius, angle)
            points.append((x + dx, y + dy, z + dz))
    for i in range(len(contours)):
        a, b = 4*i, 4*((i+1) % len(contours))
        faces.extend([(a,b,b+1,a+1), (a+1,b+1,b+2,a+2),
                      (a+2,b+2,b+3,a+3), (a+3,b+3,b,a)])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    # Keep the machined sides smooth without rounding the flanks or section edges.
    for band in (1, 2):
        if all(c[band] == contours[0][band] for c in contours):
            for i in range(len(contours)):
                mesh.polygons[i*4 + (2 if band == 1 else 0)].use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def annulus(center, inner, outer, width, material, sides=224):
    return ring("Turned ring", center, width,
                [(math.tau*i/sides, inner, outer) for i in range(sides)], material)


MODULE = .08
SUN, PLANET, CROWN = 18, 18, 54
assert CROWN == SUN + 2*PLANET and (CROWN + SUN) % 3 == 0
spacing = MODULE*(SUN+PLANET)/2


def gear(center, teeth, width, material, phase=0, internal=False):
    """20 degree involute flanks, common module, standard addendum and dedendum."""
    pitch = MODULE*teeth/2
    pressure = math.radians(20)
    base = pitch * math.cos(pressure)
    root = pitch + 1.25*MODULE if internal else pitch - 1.25*MODULE
    tip = pitch - MODULE if internal else pitch + MODULE
    radii = [root]
    start = root if internal else max(root, base)
    if start != root:
        radii.append(start)
    radii += [start + (tip-start)*i/5 for i in range(1,6)]
    flank = []
    for r in radii:
        a = math.acos(min(1, base/r))
        delta = math.tan(a)-a - (math.tan(pressure)-pressure)
        flank.append((math.pi/(2*teeth) + (delta if internal else -delta), r))
    profile = []
    for tooth in range(teeth):
        middle = phase + math.tau*tooth/teeth
        for angle, radius in [(-a, r) for a, r in flank] + list(reversed(flank)):
            inner, outer = (radius, 2.54) if internal else (.246, radius)
            profile.append((middle + angle, inner, outer))
    wheel = ring("Involute gear", center, width, profile, material)
    return wheel if internal else bevel(wheel, .007)


def bolt(x, y, z, length, sign):
    head = cylinder((x,y,z), .148, .17, graphite, "X", 64)
    bore(head, (x+sign*.08,y,z), .083, .13, "X", 6)
    shank = cylinder((x-sign*(length+.16)/2,y,z), .073, length, steel, "X", 20)
    return [bevel(head,.014), shank]


# Two identical 4:1 stages. Each carrier drives the following sun or the output shaft.
for stage, gear_x in enumerate((-.67, .57)):
    side = -1 if stage == 0 else 1
    ring_gear = gear((gear_x,0,0), CROWN, .83, aluminium, internal=True)
    # Shoulder extensions bridge the carrier clearances between the two toothed bands.
    collar_width = .41 if stage == 0 else .31
    collar = annulus((gear_x+.415+collar_width/2,0,0),2.27,2.51,collar_width,aluminium)
    barrel = [ring_gear, collar]
    if stage == 0:
        barrel.append(annulus((gear_x-.435,0,0),2.27,2.51,.04,aluminium))
    for groove in (-.31, -.12, .12, .31):
        barrel.append(bevel(annulus((gear_x+groove,0,0), 2.51, 2.67, .077, aluminium),.015))
    # A section through the near, upper quadrant reveals the two tooth meshes.
    for item in barrel:
        subtract(item, box((gear_x,-2.9,2.9), (2.2,5.8,5.8), graphite))
    for i in range(6):
        a = math.tau*i/6 + math.pi/12
        y,z = polar(2.4,a)
        if y < 0 and z > 0:
            continue
        for item in barrel[:3 if stage == 0 else 2]:
            bore(item,(gear_x,y,z),.083,2.2,"X",16)
    part("Fixed-ring-" + str(stage+1), barrel, (side*2.45,0,0), .14,.63,
         (0, 1.65 if stage == 0 else -1.6, 2.15 if stage == 0 else -2.75))

    planet_centers = []
    for i in range(3):
        a = math.tau*i/3 + stage*math.pi/3
        y,z = polar(spacing,a)
        planet_centers.append((y,z))
        py,pz = polar(2.3 if stage==0 else 2.6,a)
        planet = gear((gear_x,y,z), PLANET, .46, steel if stage == 0 else brass, math.pi/PLANET)
        sleeve = annulus((gear_x,y,z),.184,.246,.47,brass if stage == 0 else steel,80)
        part(f"Planet-{stage+1}-{i+1}", [planet,sleeve], (side*1.31,0,0), .25,.68,(0,py,pz))
        pin = cylinder((gear_x+.18,y,z), .18, .88, steel, "X",32)
        part(f"Planet-pin-{stage+1}-{i+1}", [bevel(pin,.015)], (side*1.31+1.05,0,0), .22,.71,(0,py,pz))

    carrier_x = gear_x+.43
    car = cylinder((carrier_x,0,0), 1.79,.24,aluminium if stage == 0 else graphite,"X",160)
    for y,z in planet_centers:
        bore(car,(carrier_x,y,z),.181,.35,"X",28)
    for i in range(3):
        a = (i+.5)*math.tau/3 + stage*math.pi/3
        y,z = polar(1.06,a)
        bore(car,(carrier_x,y,z),.46,.36,"X",32)
    items = [bevel(car,.033)]
    if stage == 0:
        # The shaft and second sun are rigidly coupled to the first carrier.
        items += [cylinder((.31,0,0),.245,.98,steel,"X"),
                  gear((.57,0,0),SUN,.46,cobalt)]
    else:
        items += [cylinder((1.2625,0,0),.48,.285,steel,"X"),cylinder((2.05,0,0),.369,1.64,steel,"X")]
        subtract(items[-1],box((2.64,0,.37),(.59,.14,.11),graphite))
        # Countersunk lathe centre and narrow witness lines on the output journal.
        bore(items[-1], (2.86,0,0), .063, .16, "X", 64)
        bevel(items[-1],.016)
        items += [annulus((2.8705,0,0), .073, .088, .003, steel),
                  annulus((2.8705,0,0), .303, .308, .003, steel)]
        for rim in (1.88, 1.93):
            items.append(annulus((rim,0,0),.368,.373,.018,graphite))
    part("Intermediate-carrier-and-sun" if stage == 0 else "Output-carrier-and-shaft", items,
         (.17 if stage == 0 else 2.55,0,0),.18,.72)

input_shaft = cylinder((-1.71,0,0),.245,2.4,steel,"X")
subtract(input_shaft,box((-2.74,0,.25),(.42,.11,.08),graphite))
part("Input-shaft-and-sun",[gear((-.67,0,0),SUN,.46,cobalt),input_shaft],(-2.68,0,0),.15,.72)

for side, x, journal in [(-1,-1.27,.245),(1,1.44,.369)]:
    cover = annulus((x,0,0), .754,2.55,.29,aluminium,192)
    for i in range(3):
        y,z = polar(1.48,math.tau*i/3+.25)
        bore(cover,(x,y,z),.57,.45,"X",96)
    for i in range(6):
        y,z = polar(2.4,math.tau*i/6+math.pi/12)
        bore(cover,(x,y,z),.08,.4,"X",20)
        # Leave the cut quadrant open rather than anchoring bolts in a sectioned wall.
        if y<0 and z>0:
            continue
        if side > 0:
            hardware = bolt(x+.22,y,z,3.2,side)
        else:
            nut = cylinder((x-.27,y,z),.159,.19,brass,"X",6)
            bore(nut,(x-.27,y,z),.073,.28,"X",20)
            hardware = [bevel(nut,.012), annulus((x-.16,y,z),.079,.179,.034,steel,32)]
        part(f"Tie-rod-{i}" if side > 0 else f"Retaining-nut-{i}",hardware,
             (side*5.9,0,0),0,.52,(0,y*.45,z*.45))
    boss = bevel(annulus((x+side*.19,0,0),.754,1.00,.20,cobalt),.023)
    details = [
        bevel(annulus((x+side*.16,0,0),2.20,2.233,.035,steel),.009),
        annulus((x+side*.149,0,0),2.14,2.158,.012,graphite),
        bevel(annulus((x+side*.03,0,0),2.54,2.59,.145,cobalt),.01),
        bevel(annulus((x+side*.28,0,0),.77,.819,.045,aluminium),.008),
        annulus((x+side*.292,0,0),.93,.95,.01,steel)
    ]
    # Index the stationary end plate in five degree divisions.
    for i in range(72):
        a = math.tau*i/72
        height = .119 if i % 9 == 0 else .083 if i % 3 == 0 else .047
        y,z = polar(2.14-height/2,a)
        mark = box((x+side*.148,y,z),(.007,height,.022 if i % 3 == 0 else .015), graphite)
        mark.rotation_euler[0] = a
        details.append(mark)
    feet=[]
    for y in (-1.52,1.52):
        foot = box((x,y,-2.21),(.66,.95,.35),aluminium)
        bore(foot,(x,y*1.2,-2.21),.11,.48)
        feet.append(bevel(foot,.04))
    part("End-cover-"+str(side),[bevel(cover,.035),boss,*feet,*details],(side*3.94,0,0),.04,.5)
    # Visible rolling elements run between two concentric races around the shaft.
    pitch = (journal+.75)/2
    radius = (.75-journal)*.27
    races = [annulus((x+.1*side,0,0),journal,pitch-radius,.27,steel),
             annulus((x+.1*side,0,0),pitch+radius,.751,.27,steel)]
    for i in range(10):
        y,z = polar(pitch,math.tau*i/10)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=radius,
                                            location=(x+.1*side,y,z))
        ball=bpy.context.object
        ball.data.materials.append(brass)
        for f in ball.data.polygons:
            f.use_smooth=True
        races.append(ball)
    part("Bearing-"+str(side),races,(side*4.74,0,0),.08,.55)

# Project machining marks onto each silver face in assembly coordinates.
for obj, *_ in moving:
    mesh = obj.data
    if aluminium.name not in mesh.materials:
        continue
    uv = mesh.uv_layers.active or mesh.uv_layers.new(name="Machining")
    for face in mesh.polygons:
        if mesh.materials[face.material_index] != aluminium:
            continue
        axis = max(range(3), key=lambda i: abs(face.normal[i]))
        for loop in face.loop_indices:
            xyz = mesh.vertices[mesh.loops[loop].vertex_index].co
            uv.data[loop].uv = (xyz[(axis+1)%3]*.34, xyz[(axis+2)%3]*1.25)

direction = Vector((11, -13, 9)).normalized()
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
world.node_tree.nodes["Background"].inputs[0].default_value = (.46, .53, .67, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = .32
for pos, size, energy in [((2,-4,10), 7, 930), ((-4,3,5), 5, 1100), ((7,4,3), 4, 570)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
    lamp.data.energy, lamp.data.shape, lamp.data.size = energy, "DISK", size

# Rectangular reflection cards read as distinct bands on the metallic end caps.
for pos, length, width, power in [((6,7,-3), 9, 1.25, 420), ((3,-7,5), 7, .75, 720),
                                 ((5,9,-7), 10, 3.5, 55), ((-6,-3,-5), 9, 2, 670),
                                 ((-7,1,6), 7, 1, 850), ((2,-9,-3), 10, 2.5, 750)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
    lamp.data.shape = "RECTANGLE"
    lamp.data.size, lamp.data.size_y, lamp.data.energy = length, width, power

scene.render.engine = "CYCLES"
scene.cycles.samples = 24
scene.view_settings.look = "AgX - Medium High Contrast"
scene.cycles.use_denoising = False
scene.view_settings.exposure = -1.28
scene.cycles.max_bounces = 5
scene.cycles.sample_clamp_indirect = 3
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = .07
scene.cycles.use_auto_tile = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 3072, 1984
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
def ease(t):
    t = min(1, max(0,t))
    return t*t*(3-2*t)


# The orthographic camera stays parallel throughout the movement.
temp = tempfile.TemporaryDirectory()
bounds = {}
for obj, *_ in moving:
    xs = [v.co.dot(right) for v in obj.data.vertices]
    ys = [v.co.dot(up) for v in obj.data.vertices]
    bounds[obj] = (min(xs), max(xs), min(ys), max(ys))

def render(samples, path):
    scene.cycles.samples = samples
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def clean(path):
    """Denoise the Cycles film, keeping alpha and a small amount of machining grain."""
    original = Image.open(path).convert("RGBA")
    w, h = original.size
    with path.with_suffix(".pfm").open("wb") as stream:
        stream.write(f"PF\n{w} {h}\n-1.0\n".encode())
        (np.asarray(original, dtype="<f4")[::-1, :, :3] / 255).tofile(stream)
    output = path.with_suffix(".clean.pfm")
    subprocess.run(["oidnDenoise", "--ldr", str(path.with_suffix(".pfm")), "--srgb",
                    "--threads", "2", "-o", str(output)], check=True)
    pixels = np.fromfile(output, dtype="<f4", offset=output.stat().st_size - 12*w*h)
    rgb = Image.fromarray(np.clip(pixels.reshape((h, w, 3))[::-1]*255+.5, 0, 255).astype("uint8"))
    image = Image.blend(rgb, original.convert("RGB"), .065)
    image.putalpha(original.getchannel("A"))
    return image


def save_study(image, name):
    image.save(out / f"{name}-detail.webp", quality=94, method=6)
    base = {"cover": "planetary-0", "exploded": "planetary-8"}.get(name, name)
    image.resize((1536,992), Image.Resampling.LANCZOS).save(out / f"{base}.webp", quality=94, method=6)


def studies():
    for obj, *_ in moving:
        obj.hide_render = obj.name.startswith(("End-cover", "Fixed-ring", "Retaining", "Bearing", "Tie-rod"))
    render(22, path)
    save_study(clean(path), "train")
    for obj, *_ in moving:
        obj.hide_render = False
    paper = bpy.data.materials.new("Drawing paper")
    paper.use_nodes = True
    nodes = paper.node_tree.nodes
    nodes.remove(nodes["Principled BSDF"])
    emission = nodes.new("ShaderNodeEmission")
    emission.inputs["Color"].default_value = (.004, .026, .49, 1)
    paper.node_tree.links.new(emission.outputs[0], nodes["Material Output"].inputs[0])
    layer = bpy.context.view_layer
    lines = layer.freestyle_settings.linesets.new("Visible edges")
    lines.linestyle.color = (.79, .89, 1.0)
    lines.linestyle.thickness = 2.8
    layer.freestyle_settings.crease_angle = math.radians(135)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    layer.material_override = paper
    scene.render.use_freestyle = True

    render(4, path)
    save_study(Image.open(path), "drawing")


def position(frame):
    extents = []
    for obj, travel, spread, start, end in moving:
        t = min(1, max(0, (frame - start) / (end - start)))
        obj.location = travel * ease(t) + spread * ease((frame-.53)/.45)
        x1,x2,y1,y2 = bounds[obj]
        dx,dy = obj.location.dot(right), obj.location.dot(up)
        extents.append((x1+dx,x2+dx,y1+dy,y2+dy))
    left, right_edge = min(e[0] for e in extents), max(e[1] for e in extents)
    bottom, top = min(e[2] for e in extents), max(e[3] for e in extents)
    center = right * ((left + right_edge) / 2) + up * ((bottom + top) / 2)
    camera.location = center + direction * 23
    camera_data.ortho_scale = (1.045 + .03*ease(frame)) * max(right_edge - left, (top - bottom) * 960 / 620)

    return center, camera_data.ortho_scale


def reflections():
    """Isolate two banks of studio lights at the exact cover pose and projection."""
    position(0)
    lights = [o for o in scene.objects if o.type == "LIGHT"]
    for obj in lights:
        obj.hide_render = True
    environment = world.node_tree.nodes["Background"].inputs[1]
    strength, bounces = environment.default_value, scene.cycles.max_bounces
    environment.default_value = 0
    scene.cycles.max_bounces = 2
    scene.render.resolution_percentage = 50
    bpy.ops.object.light_add(type="AREA")
    strip = bpy.context.object
    strip.data.shape = "RECTANGLE"
    # A vertical panel travels across the end plate. A longer strip rolls
    # around the housing. Ray tracing handles holes, occlusion and anisotropy.
    for name, positions, length, width, watts in [
        ("face", [(7, 4, -6), (7, 7, -5), (7, 10, -4)], 6, 1.45, 240),
        ("shell", [(-6, 1, 9), (-6, -6, 6), (-6, -9, -2)], 8, 2.3, 780),
    ]:
        strip.data.size, strip.data.size_y, strip.data.energy = length, width, watts
        for index, pos in enumerate(positions):
            strip.location = pos
            strip.rotation_euler = (-strip.location).to_track_quat("-Z", "X" if name == "face" else "Y").to_euler()
            render(12, path)
            # Keep light only, with enough tonal steps for a subtle screen blend.
            rgba = np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32)/255
            light = np.clip((rgba[:, :, :3].mean(axis=2) - .11) / .89, 0, 1)**1.4
            matte = Image.fromarray(np.rint(light * rgba[:, :, 3] * 255).astype("uint8"))
            matte = matte.resize((1152, 744), Image.Resampling.LANCZOS)
            contribution = Image.new("RGB", matte.size, (242, 248, 255))
            contribution.putalpha(matte.point(lambda a: round(a / 8) * 8))
            contribution.save(out / f"light-{name}-{index}.webp", lossless=True, method=6)
    bpy.data.objects.remove(strip, do_unlink=True)
    for obj in lights:
        obj.hide_render = False
    environment.default_value, scene.cycles.max_bounces = strength, bounces
    scene.render.resolution_percentage = 100


def vector(v):
    return [round(v.dot(axis), 5) for axis in (right, up, direction)]


def parts():
    """Orthographic projection preserves a translated part's silhouette and pixel depth.

    Record the camera and each individual component once. The z pass lets the browser
    composite through bores and between teeth even where parts overlap on screen.
    """
    import json
    position(0)
    density, width, pad = 168, 2560, 5
    pieces = []
    for obj, travel, spread, start, end in moving:
        x0,x1,y0,y1 = bounds[obj]
        w = math.ceil((x1-x0)*density)+2*pad
        h = math.ceil((y1-y0)*density)+2*pad
        pieces.append((obj, dict(name=obj.name, rect=[0,0,w,h],
                      center=[round((x0+x1)/2,5),round((y0+y1)/2,5)],
                      move=vector(travel), spread=vector(spread), begin=start, end=end)))
        obj.hide_render = True
    # Pack the tall parts first, then fill the gutters with the small hardware.
    skyline = [0]*width
    pieces.sort(key=lambda item: -item[1]["rect"][3])
    for _, piece in pieces:
        _,_,w,h = piece["rect"]
        y,x = min((max(skyline[i:i+w]),i) for i in range(0,width-w+1,2))
        piece["rect"][:2] = [x,y]
        skyline[x:x+w] = [y+h]*w
    height = max(skyline)
    print("Atlas dimensions",width,height,flush=True)
    color = Image.new("RGBA",(width,height))
    distance = Image.new("L",(width,height))
    # Store camera-space distance at full precision. Convert to linear 8-bit depth
    # only after reading the EXR, outside the color-managed beauty render.
    scene.use_nodes = True
    bpy.context.view_layer.use_pass_z = True
    tree = scene.node_tree
    layers = next(n for n in tree.nodes if n.type == "R_LAYERS")
    zfile = tree.nodes.new("CompositorNodeOutputFile")
    zfile.format.file_format = "OPEN_EXR"
    zfile.format.color_depth = "32"
    zfile.base_path = temp.name
    zfile.file_slots[0].path = "z"
    tree.links.new(layers.outputs["Depth"], zfile.inputs[0])
    for obj, piece in pieces:
        x,y,w,h = piece["rect"]
        cx,cy = piece["center"]
        scene.render.resolution_x = w
        scene.render.resolution_y = h
        camera_data.ortho_scale = max(w,h)/density
        camera.location = right*cx + up*cy + direction*23
        obj.hide_render = False
        render(16, path)
        obj.hide_render = True
        color.paste(Image.open(path), (x,y))
        depth = bpy.data.images.load(str(Path(temp.name)/"z0001.exr"))
        values = np.empty(len(depth.pixels), dtype=np.float32)
        depth.pixels.foreach_get(values)
        z = values.reshape((h,w,4))[::-1,:,0]
        print(obj.name, w,h,"range",float(z.min()),float(z.max()),flush=True)
        assert 18 < z.min() < 28, "Invalid depth output"
        # Store larger values nearer the eye. Cleared pixels have zero depth.
        plane = np.clip((27-z)*32,0,255).astype("uint8")
        distance.paste(Image.fromarray(plane), (x,y))
        bpy.data.images.remove(depth)
    color.save(path)
    color = clean(path)
    # A single RGBA atlas and a compact one-channel depth pass for the whole motion.
    color.save(out / "motion-parts.webp", quality=91, method=6)
    distance.save(out / "motion-depth.webp", lossless=True, method=6)
    atlas = dict(density=density, parts=[part for _,part in pieces])
    (out / "projection.json").write_text(json.dumps(atlas,indent=2)+"\n")
    scene.use_nodes = False
    scene.render.resolution_x, scene.render.resolution_y = 3072, 1984
    for obj, *_ in moving:
        obj.hide_render = False


def startup():
    """Pack a quarter-scale RGB + camera-depth buffer for early scrolls."""
    rgb = Image.open(out / "motion-parts.webp").convert("RGBA")
    depth = Image.open(out / "motion-depth.webp").convert("L")
    assert rgb.size == depth.size and rgb.width % 4 == 0
    # Pad, don't rescale the last row. Projection coordinates are in full texels.
    h = (rgb.height+3)//4
    size = (rgb.width//4, h)
    box = (0, 0, rgb.width, h*4)
    packed = rgb.crop(box).resize(size, Image.Resampling.LANCZOS)
    z = depth.crop(box).resize(size, Image.Resampling.NEAREST)
    packed.putalpha(z.point(lambda value: (value//4)*4))
    packed.save(out / "startup.webp", quality=72, method=6)


path = Path(temp.name) / "film.png"
passes = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
if not passes or "reflections" in passes:
    reflections()
if not passes or "cover" in passes:
    for frame, name in [(0, "cover"), (1, "exploded")]:
        position(frame)
        render(28 if frame == 0 else 16, path)
        save_study(clean(path), name)

if not passes or "parts" in passes:
    parts()
if not passes or "parts" in passes or "startup" in passes:
    startup()
if not passes or "fallback" in passes:
    # The seven intermediate poses are only used if continuous rendering fails.
    scene.render.resolution_x, scene.render.resolution_y = 1536, 992
    for index in range(1, 8):
        position(index / 8)
        render(12, path)
        clean(path).save(out / f"planetary-{index}.webp", quality=90, method=6)
    scene.render.resolution_x, scene.render.resolution_y = 3072, 1984
if not passes or "studies" in passes:
    position(0)
    studies()
temp.cleanup()
