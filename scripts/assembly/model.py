"""Build the original two-stage planetary gearbox and its compact scroll sequence with Blender 4.3 and Pillow.
Run from the repository root: blender -b -t 4 --python-exit-code 1 -P scripts/assembly/model.py
Append -- studies to render only the two alternate cover views.
"""
import math
import sys
import tempfile
from PIL import Image, ImageFilter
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
        roughness = .217 + .077*math.sin(row*1.78 + .4*math.sin(col*math.tau/64)) + .016*math.cos(row*2.61)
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
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def annulus(center, inner, outer, width, material, sides=140):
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
    radii += [start + (tip-start)*i/3 for i in range(1,4)]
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
    return ring("Involute gear", center, width, profile, material)


def bolt(x, y, z, length, sign):
    head = cylinder((x,y,z), .148, .17, graphite, "X", 32)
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
        sleeve = annulus((gear_x,y,z),.184,.246,.47,brass if stage == 0 else steel,40)
        part(f"Planet-{stage+1}-{i+1}", [planet,sleeve], (side*1.31,0,0), .25,.68,(0,py,pz))
        pin = cylinder((gear_x+.18,y,z), .18, .88, steel, "X",32)
        part(f"Planet-pin-{stage+1}-{i+1}", [bevel(pin,.015)], (side*1.31+1.05,0,0), .22,.71,(0,py,pz))

    carrier_x = gear_x+.43
    car = cylinder((carrier_x,0,0), 1.79,.24,aluminium if stage == 0 else graphite,"X",96)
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
        bevel(items[-1],.02)
        for rim in (1.88, 1.93):
            items.append(annulus((rim,0,0),.368,.373,.018,graphite))
    part("Intermediate-carrier-and-sun" if stage == 0 else "Output-carrier-and-shaft", items,
         (.17 if stage == 0 else 2.55,0,0),.18,.72)

input_shaft = cylinder((-1.71,0,0),.245,2.4,steel,"X")
subtract(input_shaft,box((-2.74,0,.25),(.42,.11,.08),graphite))
part("Input-shaft-and-sun",[gear((-.67,0,0),SUN,.46,cobalt),input_shaft],(-2.68,0,0),.15,.72)

for side, x, journal in [(-1,-1.27,.245),(1,1.44,.369)]:
    cover = annulus((x,0,0), .754,2.55,.29,aluminium,96)
    for i in range(3):
        y,z = polar(1.48,math.tau*i/3+.25)
        bore(cover,(x,y,z),.57,.45,"X",36)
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
        height = .088 if i % 3 == 0 else .042
        y,z = polar(2.14-height/2,a)
        mark = box((x+side*.148,y,z),(.007,height,.014), graphite)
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
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=radius,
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
scene.view_settings.exposure = -1.15
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 768, 496
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
def ease(t):
    t = min(1, max(0,t))
    return t*t*(3-2*t)


# Eight neighboring poses per sheet. Keep the coarse poses for reduced motion and slow links.
temp = tempfile.TemporaryDirectory()
bounds = {}
for obj, *_ in moving:
    xs = [v.co.dot(right) for v in obj.data.vertices]
    ys = [v.co.dot(up) for v in obj.data.vertices]
    bounds[obj] = (min(xs), max(xs), min(ys), max(ys))


def studies():
    """Two more passes through the same camera. Keep the bores and axes in register."""
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 96
    for obj, *_ in moving:
        obj.hide_render = obj.name.startswith(("End-cover", "Fixed-ring", "Retaining", "Bearing", "Tie-rod"))
    scene.render.filepath = str(out / "train.webp")
    bpy.ops.render.render(write_still=True)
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
    lines.linestyle.thickness = 1.8
    layer.freestyle_settings.crease_angle = math.radians(135)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    layer.material_override = paper
    scene.render.use_freestyle = True
    scene.cycles.samples = 4
    scene.render.filepath = str(out / "drawing.webp")
    bpy.ops.render.render(write_still=True)


for step in range(65):
    # The two resting frames double as detail views on high-density screens.
    hero = step in (0, 64)
    scene.render.resolution_percentage = 200 if hero else 100
    scene.cycles.samples = 96 if hero else 24
    frame = step/64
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
    if step == 0 and "studies" in sys.argv:
        studies()
        break
    path = Path(temp.name) / "pose.png"
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    with Image.open(path) as rendered:
        # Suppress isolated sampling speckles but retain the alpha silhouette and fine teeth.
        rgb = rendered.convert("RGB")
        image = Image.blend(rgb, rgb.filter(ImageFilter.MedianFilter(3)), .62)
        image.putalpha(rendered.getchannel("A"))
        if step % 8 == 0:
            image.save(out / f"planetary-{step//8}.webp", quality=94)
        if step == 64:
            break
        if hero:
            image = image.resize((768,496), Image.Resampling.LANCZOS)
        tile = step % 8
        if tile == 0:
            sheet = Image.new("RGBA", (image.width*4,image.height*2))
        sheet.paste(image, ((tile%4)*image.width, (tile//4)*image.height))
        if tile == 7:
            sheet.save(out / f"motion-{step//8}.webp", quality=84, method=4)
temp.cleanup()
