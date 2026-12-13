"""Build the chapter plates (render and registered technical lines) with Blender 4.3+.
Use "-- orbit" for the registration sequence. Add "--model beam" after the separator
to rebuild only the named chapter, e.g. "-- orbit --model beam".
Run from the repository root: blender -b -t 4 -P scripts/assembly/plates.py
"""
import argparse
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path("src/plates").resolve()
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


lapis = finish("Lapis anodised aluminium", (.010, .056, .54), .48, .26)
graphite = finish("Black oxide", (.028, .037, .065), .56, .33)
steel = finish("Machined stainless steel", (.61, .66, .75), .78, .23)
brass = finish("Bearing bronze", (.85, .398, .098), .76, .25)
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
    rotation = (0, math.pi / 2, 0) if axis == "X" else (math.pi/2 if axis == "Y" else 0, 0, 0)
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


def socket_bolt(x, y, z):
    head = cylinder((x, y, z), .145, .15, graphite)
    bore(head, (x, y, z + .065), .082, .12, sides=6)
    return [bevel(head, .016), cylinder((x, y, z - .22), .069, .35, steel)]


def stage():
    # Base mounting holes and two shallow milled recesses.
    base = box((0, 0, .18), (7.65, 3.45, .36), lapis)
    for x in (-3.42, 3.42):
        for y in (-1.4, 1.4):
            bore(base, (x, y, .18), .103, .6)
            bore(base, (x, y, .35), .185, .18)
    for y in (-.58, .58):
        cutter = bevel(box((0, y, .365), (4.75, .41, .13), graphite), .055)
        subtract(base, cutter)
    bevel(base, .073)

    # Both guide assemblies keep their plain bearings on their own shaft.
    for side in (-1, 1):
        y = side * .97
        rod = cylinder((0, y, .97), .153, 6.52, steel, "X")
        carrier = box((0, y, 1.07), (2.63, .67, .79), graphite)
        bore(carrier, (0, y, .97), .211, 2.9, "X")
        for x in (-1.01, 1.01):
            bore(carrier, (x, y, 1.45), .074, .28)
        bevel(carrier, .055)
        for x in (-1.21, 1.21):
            sleeve = cylinder((x, y, .97), .209, .25, brass, "X")
            bore(sleeve, (x, y, .97), .154, .35, "X")
            bevel(sleeve, .008)

    # Bearing seats at the ends of the stage, with a visible bearing ring around the screw.
    for side in (-1, 1):
        x = side * 3.12
        seat = box((x, 0, .92), (.44, 2.58, 1.12), steel)
        for y in (-.97, .97):
            bore(seat, (x, y, .97), .155, .7, "X")
        bore(seat, (x, 0, .98), .255, .7, "X")
        ring = cylinder((x, 0, .98), .252, .45, graphite, "X")
        bore(ring, (x, 0, .98), .116, .55, "X")
        bevel(seat, .08)
        bevel(ring, .008)

    # A single-start external thread. The bronze nut is attached to the table.
    cylinder((0, 0, .98), .115, 7.12, steel, "X")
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
    bevel(nut, .045)

    # The tapped top plate bolts to the two guides and the nut.
    plate = box((0, 0, 1.656), (3.71, 2.88, .38), lapis)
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
    bevel(plate, .065)
    for x, y in bolts:
        socket_bolt(x, y, 1.84)
    for x in (-.23, .23):
        screw = socket_bolt(x, 0, 1.83)
        for obj in screw:
            obj.scale.x *= .76
            obj.scale.y *= .76

    # Graduated handwheel. Flutes and engraved radial divisions follow the shaft axis.
    drum = cylinder((3.85, 0, .98), .565, .83, brass, "X", 96)
    for i in range(32):
        a = math.tau * i / 32
        bore(drum, (4.03, .583 * math.cos(a), .98 + .583 * math.sin(a)), .042, .66, "X", 12)
    bore(drum, (3.58, 0, .98), .118, .52, "X")
    bevel(drum, .016)
    cap = cylinder((4.272, 0, .98), .28, .02, graphite, "X")
    bore(cap, (4.272, 0, .98), .092, .05, "X", 6)
    bevel(cap, .006)
    for i in range(40):
        a = math.tau * i / 40
        length = .145 if i % 5 == 0 else .076
        mark = box((3.45 + length / 2, .565 * math.cos(a), .98 + .565 * math.sin(a)),
                   (length, .009, .011), ivory)
        mark.rotation_euler.x = a



def beam():
    # An educational beam rig. Two clevises sit on a fixed base and on free rollers.
    web = box((0, 0, 1.63), (8, .38, 1.02), lapis)
    for i in range(-3, 4):
        bore(web, (i*.8, 0, 1.63), .264, .7, "Y", 64)
    for x in [-3.44, 3.44]:
        bore(web, (x, 0, 1.63), .20, .7, "Y")
    bevel(web, .036)
    bevel(box((0, 0, 2.2), (8, 1.04, .14), lapis), .035)
    bevel(box((0, 0, 1.07), (6.2, 1.04, .14), lapis), .035)
    for i in range(-38,39):
        length = .22 if i%5 == 0 else .105
        box((i*.1, -.50 + length/2, 2.272), (.011, length, .004), ivory)
    for x in [-3.44,3.44]:
        base = box((x, 0, .107), (1.86, 2.14, .214), graphite)
        for dx in [-.65,.65]:
            for y in [-.87,.87]:
                bore(base, (x+dx, y, .12), .086, .35)
                socket_bolt(x+dx, y, .268)
        bevel(base, .042)
        if x < 0:
            bevel(box((x, 0, .422), (1.3, 1.26, .416), steel), .04)
        else:
            for dx in [-.372,.372]:
                bevel(cylinder((x+dx, 0, .422), .208, 1.45, brass, 'Y'), .021)
        bevel(box((x, 0, .717), (1.39, 1.26, .174), steel), .034)
        for y in [-.4,.4]:
            fork = box((x, y, 1.21), (.90, .32, .9), steel)
            bore(fork, (x,y,1.63), .198, .43, "Y")
            bevel(fork, .029)
            ring = cylinder((x,y,1.63), .45, .318, steel, "Y", 64)
            bore(ring, (x,y,1.63), .198, .43, "Y")
            bevel(ring, .018)
        bevel(cylinder((x, 0, 1.63), .197, 1.27, brass, "Y"), .02)
        cap = cylinder((x, -.61, 1.63), .32, .12, brass, "Y", 64)
        bore(cap, (x, -.666, 1.63), .116, .06, "Y", 6)
        bevel(cap, .02)


def test_bed(depth):
    """Datum surface z=.32. Counterbored hold-downs and an inset witness scale."""
    bed = box((0, 0, .16), (8.6, depth, .32), lapis)
    for x in (-3.94, 3.94):
        for y in (-depth/2+.28, depth/2-.28):
            bore(bed, (x, y, .16), .076, .5)
            bore(bed, (x, y, .32), .17, .18)
            socket_bolt(x, y, .305)
    bevel(bed, .065)
    y = -depth/2
    bevel(box((0, y-.015, .16), (7.34, .03, .2), graphite), .012)
    for i in range(-35, 36):
        length = .13 if i % 5 == 0 else .063
        box((i/10, y-.032, .24-length/2), (.013, .004, length), ivory)


def sleeve(x, y, z, length, outer, inner, mat):
    part = cylinder((x, y, z), outer, length, mat, "X", 64)
    bore(part, (x, y, z), inner, length+.1, "X", 64)
    return bevel(part, min(.022, (outer-inner)/4, length/5))


def drum_scale(x, y, z, radius, length):
    for i in range(40):
        a = math.tau*i/40
        tick = length if i % 5 == 0 else length/2
        mark = box((x+tick/2, y+radius*math.cos(a), z+radius*math.sin(a)),
                   (tick, .006, .015), ivory)
        mark.rotation_euler.x = a


def specimen():
    test_bed(3.2)
    y, z = .43, 1.72
    # Revolve one continuous turned specimen. Each shoulder blends into the gauge.
    profile = [(1.46, .15), (1.53, .155), (1.61, .18), (1.73, .256),
               (1.8, .281), (1.89, .29), (2.82, .29)]
    rings = [(-x, r) for x, r in reversed(profile)] + profile
    verts = [(x, y+r*math.cos(i*math.tau/64), z+r*math.sin(i*math.tau/64))
             for x, r in rings for i in range(64)]
    faces = []
    for j in range(len(rings)-1):
        for i in range(64):
            a, b = j*64+i, j*64+(i+1)%64
            faces.append((a, b, b+64, a+64))
    mesh = bpy.data.meshes.new("Turned tensile bar")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for face in mesh.polygons:
        face.use_smooth = True
    rod = bpy.data.objects.new("Gauge section", mesh)
    bpy.context.collection.objects.link(rod)
    rod.data.materials.append(steel)
    for sign in (-1, 1):
        # Fixed and sliding heads. A split collet closes around each full shank.
        x = sign*3.04
        bevel(box((x, y, .435), (1.41, 1.6, .23), graphite), .045)
        head = box((x, y, 1.475), (.8, 1.32, 1.85), lapis)
        bore(head, (x, y, z), .465, 1, "X", 64)
        for dy in (-.46, .46):
            bore(head, (x, y+dy, 2.34), .087, .28, sides=6)
        bevel(head, .085)
        sleeve(x, y, z, .83, .46, .303, brass)
        jaw = cylinder((sign*2.32, y, z), .51, .6, graphite, "X", 64)
        bore(jaw, (sign*2.32, y, z), .292, .7, "X", 64)
        for a in range(3):
            slit = box((sign*2.21, y, z), (.45, .04, 1.15), steel)
            slit.rotation_euler.x = math.pi*a/3
            subtract(jaw, slit)
        bevel(jaw, .014)
        bevel(cylinder((sign*3.27, y, z), .3, .9, steel, "X"), .01)
        cap = cylinder((sign*3.89, y, z), .53, .34, brass, "X", 64)
        bore(cap, (sign*4.05, y, z), .17, .15, "X", 6)
        bevel(cap, .03)
        drum_scale(sign*3.89-.13, y, z, .53, .24)
        # The two collars have separate arms. A pointer slides in front of the rule.
        x = sign*1.16
        sleeve(x, y, z, .19, .313, .151, brass)
        bevel(box((x, y, 2.2615), (.19, .21, .457), steel), .018)
        bevel(cylinder((x, y-.12, 2.225), .067, .03, graphite, "Y"), .009)
    bevel(box((.13, y, 2.59), (2.77, .21, .2), graphite), .023)
    for i in range(51):
        h = .115 if i % 5 == 0 else .06
        box((-1.15+i*.05, y-.108, 2.66-h/2), (.01, .006, h), ivory)
    bevel(box((1.16, y-.151, 2.47), (.055, .08, .33), brass), .01)
    box((1.16, y-.108, 2.4), (.055, .006, .1), brass)

    # Five coupons, a hardness traverse with a row of impressions, and stepped finishes.
    for i, mat in enumerate((steel, graphite, brass, ivory, lapis)):
        x = -3.2+i*.36
        bevel(cylinder((x, -.96, .615), .165, .59, mat), .018)
    block = box((0, -.96, .53), (2.73, .86, .42), steel)
    for i in range(9):
        radius = .104-i*.008
        bore(block, ((i-4)*.28, -.96, .747), radius, .065, sides=24)
    bevel(block, .027)
    for i, mat in enumerate((graphite, steel, brass, lapis)):
        x, h = 1.94+.427*i, .17+.105*i
        bevel(box((x, -.96, .32+h/2), (.424, .86, h), steel), .015)
        bevel(box((x, -.96, .343+h), (.424, .86, .046), mat), .009)


def shaft():
    test_bed(2.42)
    z = 1.63
    # Axial drawbar and an open proving ring. The tie ends seat on milled flats.
    for x, radius in ((-3.37, .24), (1.54, .29)):
        bevel(box((x, 0, .435), (1, 1.57, .23), graphite), .038)
        tower = box((x, 0, 1.4), (.56, 1.26, 1.7), lapis)
        bore(tower, (x, 0, z), radius+.12, .8, "X", 64)
        bevel(tower, .075)
        sleeve(x, 0, z, .59, radius+.117, radius+.002, steel)
        for h in (.82, 1.98):
            bevel(cylinder((x, -.655, h), .081, .05, graphite, "Y", 6), .009)
    bevel(cylinder((-3.525, 0, z), .239, 1.29, steel, "X"), .018)
    nut = cylinder((-3.88, 0, z), .48, .4, brass, "X", 6)
    bore(nut, (-3.88, 0, z), .24, .6, "X", 64)
    bevel(nut, .035)
    ring = cylinder((-2.34, 0, z), .59, .38, steel, "Y", 80)
    bore(ring, (-2.34, 0, z), .369, .5, "Y", 80)
    for sign in (-1, 1):
        subtract(ring, box((-2.34+sign*.64, 0, z), (.2, .5, 1), graphite))
    bevel(ring, .023)
    # A tongue between two cheeks. Only the pin runs through all three.
    tongue = box((-1.305, 0, z), (.99, .36, .54), steel)
    bore(tongue, (-1.1, 0, z), .173, .5, "Y", 48)
    bevel(tongue, .038)
    for y in (-.322, .322):
        cheek = box((-.985, y, z), (.84, .276, .76), lapis)
        bore(cheek, (-1.1, y, z), .173, .36, "Y", 48)
        bevel(cheek, .06)
    bevel(box((-.43, 0, z), (.27, .92, .76), lapis), .03)
    bevel(cylinder((-1.1, 0, z), .171, 1, steel, "Y"), .012)
    cap = cylinder((-1.1, -.56, z), .31, .12, brass, "Y", 64)
    bore(cap, (-1.1, -.605, z), .105, .086, "Y", 6)
    bevel(cap, .015)
    # Torsion drum, index and restraint. The cantilever is clamped to its right.
    bevel(cylinder((.77, 0, z), .289, 2.13, steel, "X", 64), .018)
    sleeve(.78, 0, z, .53, .64, .291, graphite)
    sleeve(.48, 0, z, .07, .648, .291, brass)
    drum_scale(.55, 0, z, .64, .44)
    bevel(box((1.32, -.668, z), (.59, .076, .042), brass), .009)
    beam = box((2.986, 0, z), (2.302, .6, .34), lapis)
    for i in range(4):
        bore(beam, (2.12+i*.44, 0, z), .084, .72, "Y")
    bevel(beam, .025)
    for i in range(19):
        length = .16 if i % 5 == 0 else .081
        box((2+i*.1, -.28+length/2, 1.802), (.011, length, .004), ivory)
    # Dial stand is behind the beam. The spindle tip touches the free end.
    x = 3.66
    bevel(cylinder((x, .66, 1.65), .099, 2.66, steel), .013)
    sleeve_z = cylinder((x, .66, .48), .217, .32, graphite)
    bore(sleeve_z, (x, .66, .48), .1, .4)
    bevel(sleeve_z, .016)
    clamp = box((x, .53, 2.84), (.35, .7, .24), lapis)
    bore(clamp, (x, .66, 2.84), .1, .35)
    bevel(clamp, .02)
    bevel(cylinder((x, 0, 2.057), .051, .514, steel), .01)
    bevel(cylinder((x, 0, 2.84), .526, .36, graphite, "Y", 80), .024)
    bevel(cylinder((x, -.199, 2.84), .461, .038, brass, "Y", 80), .01)
    cylinder((x, -.22, 2.84), .42, .004, ivory, "Y", 80)
    for i in range(40):
        a = i*math.tau/40
        h = .094 if i % 5 == 0 else .048
        r = .39-h/2
        tick = box((x+r*math.sin(a), -.225, 2.84+r*math.cos(a)), (.013, .006, h), graphite)
        tick.rotation_euler.y = a
    needle = box((x+.07, -.234, 2.935), (.03, .012, .423), lapis)
    needle.rotation_euler.y = .635
    bevel(cylinder((x, -.25, 2.84), .055, .024, graphite, "Y"), .006)


direction = Vector((8, -15, 8)).normalized()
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
for pos, size, energy in [((2,-4,10), 6, 720), ((-4,3,6), 4, 990), ((7,4,2), 3, 750),
                          ((-8,-5,2), 6, 550), ((1,-6,-1), 3, 100)]:
    bpy.ops.object.light_add(type="AREA", location=pos)
    lamp = bpy.context.object
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
    lamp.data.energy, lamp.data.shape, lamp.data.size = energy, "RECTANGLE", size
    lamp.data.size_y = 1.5

scene.render.engine = "CYCLES"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = -.6
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 960, 590
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 94

paper = bpy.data.materials.new("Drawing paper")
paper.use_nodes = True
nodes = paper.node_tree.nodes
nodes.remove(nodes["Principled BSDF"])
emission = nodes.new("ShaderNodeEmission")
paper.node_tree.links.new(emission.outputs[0], nodes["Material Output"].inputs[0])
layer = bpy.context.view_layer
lines = layer.freestyle_settings.linesets.new("Visible edges")
lines.linestyle.color = (.014, .054, .45)
lines.linestyle.thickness = 1.95
layer.freestyle_settings.crease_angle = math.radians(166)


def orbit(build, points, target):
    """Rotate from the plate to a true elevation. Keep the origin registered to the diagrams."""
    dest = out / "orbit"
    dest.mkdir(exist_ok=True)
    scene.render.resolution_x, scene.render.resolution_y = 720, 440
    scene.render.image_settings.quality = 85
    for i in range(1, 21):
        t = i / 20
        eye = Vector((8*(1-t), -15, 8*(1-t))).normalized()
        camera.rotation_euler = (-eye).to_track_quat("-Z","Y").to_euler()
        axes = camera.rotation_euler.to_matrix()
        def bounds(axis):
            dots = [p.dot(axis) for p in points]
            return min(dots), max(dots)
        a, b = bounds(axes.col[0])
        c, d = bounds(axes.col[1])
        center = axes @ Vector(((a+b)/2,(c+d)/2,0))
        camera.location = center.lerp(target, t) + eye*23
        camera_data.ortho_scale = max(1.045*max(b-a,(d-c)*720/440), 9.5*t)
        scene.render.use_freestyle = False
        scene.view_settings.view_transform = "AgX"
        scene.view_settings.look = "AgX - Medium High Contrast"
        scene.view_settings.exposure = -.6
        layer.material_override = None
        scene.cycles.samples = 14 if i<20 else 48
        scene.render.filepath = str(dest / f"{build.__name__}-{i:02d}.webp")
        bpy.ops.render.render(write_still=True)
    scene.render.use_freestyle = True
    layer.material_override = paper
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    scene.cycles.samples = 4
    scene.render.filepath = str(dest / f"{build.__name__}-line.webp")
    bpy.ops.render.render(write_still=True)


# The final camera must register with the chapter's 720 × 440 SVG.
# Each model declares its own optical centre in world coordinates.
models = {
    stage: (.22, 0, 1.04),
    beam: (0, 0, 1.35),
    specimen: (0, 0, 1.72),
    shaft: (0, 0, 1.63),
}
parser = argparse.ArgumentParser(prog="plates.py")
parser.add_argument("mode", nargs="?", choices=["plate", "orbit"], default="plate")
parser.add_argument("--model", choices=[build.__name__ for build in models])
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])

for build, target in models.items():
    if args.model and args.model != build.__name__:
        continue
    build()
    layer.update()
    objects = [obj for obj in scene.objects if obj.type == "MESH"]
    points = [obj.matrix_world @ v.co for obj in objects for v in obj.data.vertices]
    if args.mode == "orbit":
        orbit(build, points, Vector(target))
    else:
        xs, ys = [p.dot(right) for p in points], [p.dot(up) for p in points]
        center = right * ((min(xs)+max(xs))/2) + up * ((min(ys)+max(ys))/2)
        camera.location = center + direction * 23
        camera_data.ortho_scale = 1.045 * max(max(xs)-min(xs), (max(ys)-min(ys))*960/590)
        for ink in (False, True):
            scene.view_settings.view_transform = "Standard" if ink else "AgX"
            scene.view_settings.look = "None" if ink else "AgX - Medium High Contrast"
            scene.view_settings.exposure = 0 if ink else -.6
            layer.material_override = paper if ink else None
            scene.render.use_freestyle = ink
            scene.cycles.samples = 4 if ink else 64
            scene.render.filepath = str(out / (build.__name__ + ("-ink" if ink else "") + ".webp"))
            bpy.ops.render.render(write_still=True)
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)
