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


def bed():
    casting = box((0, 0, .17), (8.84, 2.06, .34), graphite)
    for x in (-4.08, 4.08):
        for y in (-.78, .78):
            bore(casting, (x, y, .17), .092, .5)
            bore(casting, (x, y, .34), .17, .16)
            socket_bolt(x, y, .335)
    bevel(casting, .075)
    bevel(box((0, -1.026, .165), (7.74, .022, .052), brass), .009)
    for x in (-3.69, 3.69):
        for y in (-.66, .66):
            bevel(cylinder((x, y, -.064), .27, .128, graphite), .03)


def upright(point, foot=.34, y=.49):
    x, z = point
    bevel(box((x, y, foot+.08), (1.11, .74, .16), steel), .04)
    for dx in (-.409, .409):
        socket_bolt(x+dx, y, foot+.235)
    bevel(box((x, y, (foot+.16+z)/2), (.56, .49, z-foot-.16), lapis), .04)
    bevel(cylinder((x, y, z), .385, .57, lapis, "Y"), .034)
    bevel(cylinder((x, y-.29, z), .284, .081, steel, "Y"), .012)


def journal(point, front, back, radius=.235):
    """Shouldered pin with bronze bearing, ground washer and socket head."""
    x, z = point
    cylinder((x, (front+back)/2, z), .123, back-front, steel, "Y")
    bevel(cylinder((x, front, z), radius, .085, brass, "Y", 64), .016)
    bevel(cylinder((x, front-.05, z), radius*.68, .045, steel, "Y"), .008)
    head = cylinder((x, front-.09, z), radius*.51, .072, graphite, "Y")
    bore(head, (x, front-.13, z), radius*.28, .077, "Y", 6)
    bevel(head, .009)


def link(start, end, y, radius, mat):
    """A round-ended milled bar. Its local x axis joins the two bore centres."""
    dx, dz = end[0]-start[0], end[1]-start[1]
    length = math.hypot(dx, dz)
    angle = -math.atan2(dz, dx)
    contour = []
    for side in (0, 1):
        for i in range(33):
            a = (side-.5+i/32)*math.pi
            contour.append(((.5-side)*length+radius*math.cos(a), radius*math.sin(a)))
    n = len(contour)
    verts = [(x, depth, z) for depth in (-.09, .09) for x, z in contour]
    edges = [(i, i+n, n+(i+1)%n, (i+1)%n) for i in range(n)]
    mesh = bpy.data.meshes.new("Bored link")
    mesh.from_pydata(verts, [], [tuple(range(n)), tuple(reversed(range(n, 2*n))), *edges])
    mesh.update()
    arm = bpy.data.objects.new("Link", mesh)
    bpy.context.collection.objects.link(arm)
    arm.data.materials.append(mat)
    for x in (-length/2, length/2):
        bore(arm, (x, 0, 0), .126, .4, "Y")
    if length > 1.7:
        slot = bevel(box((0, 0, 0), (length-.85, .46, .68*radius), graphite), .085)
        subtract(arm, slot)
    bevel(arm, .026)
    arm.location = (start[0]+dx/2, y, start[1]+dz/2)
    arm.rotation_euler.y = angle


def mechanism():
    # AB and DC are equal parallel arms. Pin B also drives slider E.
    # A carries an eccentric circular cam behind AB, tangent to the roller at G.
    a, b, c, d = (-2.2, 1.52), (-1.2, 3.62), (2.85, 3.62), (1.85, 1.52)
    e, g, h = (.83, .79), (-3.79, 1.69), (-3.72, 3.70)
    bed()
    for pivot in (a, d, h):
        upright(pivot)
    cam = cylinder((-2.51, 0, 1.69), .96, .24, brass, "Y", 128)
    bore(cam, (a[0], 0, a[1]), .126, .45, "Y")
    for i in range(6):
        t = math.tau*i/6
        bore(cam, (-2.51+.658*math.cos(t), 0, 1.69+.658*math.sin(t)), .15, .4, "Y")
    bevel(cam, .021)
    link(h, g, -.252, .226, steel)
    bevel(cylinder((g[0], 0, g[1]), .32, .234, steel, "Y", 72), .016)
    journal(g, -.372, .12, .176)
    journal(h, -.372, .78, .194)

    # Two ground rails in a bored saddle, with travel stops.
    for z in (.63, .95):
        cylinder((1.1, -.335, z), .072, 5.34, steel, "X")
    for x in (-1.41, 3.61):
        stop = box((x, -.335, .748), (.32, .52, .816), graphite)
        for z in (.63, .95):
            bore(stop, (x, -.335, z), .074, .5, "X")
        bevel(stop, .027)
        socket_bolt(x, -.335, 1.23)
    saddle = box((e[0], -.335, e[1]), (1.09, .48, .614), lapis)
    for z in (.63, .95):
        bore(saddle, (e[0], -.335, z), .115, 1.4, "X")
        sleeve = cylinder((e[0], -.335, z), .113, 1.16, brass, "X")
        bore(sleeve, (e[0], -.335, z), .074, 1.3, "X")
        bevel(sleeve, .007)
    bevel(saddle, .042)
    link(a, b, -.25, .31, lapis)
    link(d, c, -.25, .29, lapis)
    link(b, c, -.49, .244, steel)
    link(b, e, -.724, .205, brass)
    for pivot, front, back in ((a, -.377, .78), (d, -.377, .78), (b, -.842, -.15),
                               (c, -.61, -.15), (e, -.842, -.573)):
        journal(pivot, front, back, .19 if pivot == e else .234)


def fourbar():
    # 30, 90, 60, 100 mm at 0.046 world units/mm, input 60 degrees.
    # The upper assembly and its two rocker limits match kinematics.ts.
    a, d = (-2.3, 1.96), (2.3, 1.96)
    b = (-1.61, 1.96+.69*math.sqrt(3))
    c = (2.223284685423871, 4.71893362742011)
    bed()
    upright(a)
    for y in (.235, .75):
        bevel(box((2.25, y, .412), (3.08, .17, .144), steel), .017)
    upright(d, .484)
    for x in (.93, 3.57):
        bevel(box((x, .49, .62), (.322, .74, .27), graphite), .03)
        socket_bolt(x, .49, .82)
    for i in range(57):
        box((.87+i*.05, .048, .346), (.012, .17 if i%5 == 0 else .085, .012), ivory)

    # Index plate and radial marks behind the crank.
    dial = cylinder((a[0], .036, a[1]), 1.564, .22, lapis, "Y", 144)
    for i in range(8):
        t = math.tau*i/8
        bore(dial, (a[0]+.82*math.cos(t), .036, a[1]+.82*math.sin(t)), .26, .4, "Y", 48)
    bevel(dial, .03)
    rim = cylinder((a[0], -.073, a[1]), 1.556, .051, steel, "Y", 144)
    bore(rim, (a[0], -.073, a[1]), 1.201, .14, "Y", 144)
    bevel(rim, .009)
    for i in range(72):
        t = math.tau*i/72
        length = .258 if i%6 == 0 else .121
        r = 1.51-length/2
        mark = box((a[0]+r*math.cos(t), -.101, a[1]+r*math.sin(t)),
                   (length, .009, .028 if i%6 == 0 else .015), graphite)
        mark.rotation_euler.y = -t

    # Sector scale, centred at D, with both rocker reversals picked out in bronze.
    sector = cylinder((d[0], .038, d[1]), 1.59, .218, graphite, "Y", 128)
    subtract(sector, box((d[0], 0, d[1]-1.0), (4, .7, 1.77), graphite))
    subtract(sector, box((d[0]+1.32, 0, d[1]+.5), (1.52, .7, 3), graphite))
    for i in range(5):
        t = math.radians(82+i*18)
        bore(sector, (d[0]+.89*math.cos(t), 0, d[1]+.89*math.sin(t)), .113, .5, "Y")
    bevel(sector, .025)
    for deg in [*range(76, 171, 2), 86.17744627, 146.44269024]:
        limit = isinstance(deg, float)
        t = math.radians(deg)
        length = .40 if limit else .21 if deg%10 == 0 else .108
        r = 1.531-length/2
        mark = box((d[0]+r*math.cos(t), -.076, d[1]+r*math.sin(t)),
                   (length, .015, .045 if limit else .016), brass if limit else ivory)
        mark.rotation_euler.y = -t

    link(a, b, -.26, .329, brass)
    link(d, c, -.26, .315, lapis)
    link(b, c, -.512, .288, steel)
    for pivot in (a, d):
        journal(pivot, -.405, .78, .285)
    for pivot in (b, c):
        journal(pivot, -.646, -.158, .245)


def rim(x, y, z, outer, inner, depth, mat):
    ring = cylinder((x, y, z), outer, depth, mat, "Y", 128)
    bore(ring, (x, y, z), inner, depth+.2, "Y", 128)
    return bevel(ring, .008)


def graduations(x, y, z, radius, count, major, mat, start=0, arc=360):
    for i in range(count + int(arc < 360)):
        a = math.radians(start+arc*i/count)
        length = (.21 if i % major == 0 else .105)*radius
        r = radius-length/2
        mark = box((x+r*math.cos(a), y, z+r*math.sin(a)), (length, .009, .014), mat)
        mark.rotation_euler.y = -a


def strip(name, sections, mat):
    """Join successive four-corner sections, including the last to the first."""
    faces = []
    for i in range(len(sections)):
        end = 4*((i+1) % len(sections))
        for j in range(4):
            k = (j+1) % 4
            faces.append((4*i+j, 4*i+k, end+k, end+j))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([p for section in sections for p in section], [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def coil(x, z, radius, height, turns):
    curve = bpy.data.curves.new("Return spring", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth, curve.bevel_resolution = .020, 4
    spring = curve.splines.new("POLY")
    steps = turns*48
    spring.points.add(steps)
    for i, point in enumerate(spring.points):
        angle = i*math.tau/48
        point.co = (x+radius*math.cos(angle), radius*math.sin(angle), z+height*i/steps, 1)
    obj = bpy.data.objects.new("Compression spring", curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(steel)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")


def cam():
    # Same coordinates and harmonic rise/dwell/return/dwell as drives.ts.
    # The machined edge lies 8 mm INSIDE the pitch curve along its normal.
    bed()
    x, z, scale = -1.02, 2.03, .032
    e, u0 = 6, math.sqrt(36**2-6**2)
    upright((x, z), y=.58)
    edge = []
    for deg in range(360):
        t = min(deg, 120) if deg < 180 else max(300-deg, 0)
        u = u0+10*(1-math.cos(math.radians(1.5*t)))
        du = (15 if deg < 180 else -15)*math.sin(math.radians(1.5*t))
        ratio = 8/math.hypot(u, e-du)
        a, b = e-ratio*(e-du), u*(1-ratio)
        angle = math.radians(60-deg)
        edge.append((x+scale*(a*math.cos(angle)-b*math.sin(angle)),
                     z+scale*(a*math.sin(angle)+b*math.cos(angle))))
    # Clockwise order viewed from the front.
    n = len(edge)
    mesh = bpy.data.meshes.new("Inward roller envelope")
    mesh.from_pydata([(a, y, b) for y in (-.16, .16) for a, b in edge], [],
                     [tuple(reversed(range(n))), tuple(range(n, 2*n)),
                      *((i, (i+1)%n, n+(i+1)%n, i+n) for i in range(n))])
    mesh.update()
    disc = bpy.data.objects.new("Profiled cam", mesh)
    bpy.context.collection.objects.link(disc)
    disc.data.materials.append(lapis)
    bore(disc, (x, 0, z), .126, .6, "Y")
    for i in range(8):
        theta = math.tau*i/8
        bore(disc, (x+.7*math.cos(theta), 0, z+.7*math.sin(theta)), .108, .6, "Y")
    for theta in (-.46, .04, .54):
        bore(disc, (x+1.102*math.cos(theta), 0, z+1.102*math.sin(theta)), .196, .6, "Y", 48)
    bevel(disc, .018)
    rim(x, -.195, z, .527, .277, .07, steel)
    graduations(x, -.232, z, .5, 72, 6, graphite)
    journal((x, z), -.262, .86, .307)
    box((x+.176, -.236, z+.305), (.14, .012, .039), brass).rotation_euler.y = -math.pi/3

    # Slotted stand with adjustable guide, split fork, bronze roller and return spring.
    rod = x+scale*e
    center = z+scale*(u0+10)
    bevel(box((1.74, .25, .46), (1.18, 1.24, .24), steel), .039)
    for dx in (-.42, .42):
        socket_bolt(1.74+dx, .25, .645)
    pillar = box((1.74, .25, 2.61), (.54, .62, 4.06), graphite)
    subtract(pillar, bevel(box((1.74, .25, 2.58), (.253, 1, 3.2), steel), .118))
    bevel(pillar, .046)
    cross = box((.505, 0, 4.68), (3.24, .68, .38), lapis)
    bore(cross, (rod, 0, 4.68), .224, .8)
    bevel(cross, .036)
    for dx in (1.59, 1.9):
        socket_bolt(dx, .08, 4.936)
    for h, radius, length, mat in [(4.68, .218, .54, steel), (4.46, .26, .084, brass),
                                   (4.907, .26, .074, brass)]:
        sleeve = cylinder((rod, 0, h), radius, length, mat)
        bore(sleeve, (rod, 0, h), .103, .9)
        bevel(sleeve, .012)
    bevel(cylinder((rod, 0, center), .256, .39, brass, "Y", 96), .012)
    for y in (-.29, .29):
        link((rod, center), (rod, center+.32), y, .154, steel)
    journal((rod, center), -.416, .39, .138)
    bevel(cylinder((rod, 0, center+.339), .33, .082, graphite), .012)
    cylinder((rod, 0, (center+.38+5.19)/2), .097, 5.19-center-.38, steel)
    coil(rod, center+.4, .187, 4.397-center-.4, 4)
    bevel(cylinder((rod, 0, 5.118), .167, .145, brass), .012)
    bevel(box((.198, -.459, center+.339), (2.05, .081, .055), steel), .012)
    bevel(box((rod, -.28, center+.339), (.11, .436, .057), steel), .01)
    bevel(box((1.293, -.266, 4.12), (.416, .17, 1.38), steel), .022)
    for i in range(21):
        length = .27 if i % 5 == 0 else .13
        box((1.118+length/2, -.355, center+.339+(i-10)*scale), (length, .012, .014), graphite)
    box((1.158, -.459, center+.339), (.24, .118, .074), brass)


def belt():
    # Radii 48/78 mm, centre distance 245 mm, 0.02 world units/mm.
    # The back of the flat belt just kisses each instrument roller.
    bed()
    x1, x2, z = -2.55, 2.35, 2.26
    r1, r2 = .96, 1.56
    tilt = math.asin((r2-r1)/(x2-x1))
    rubber = finish("Woven neoprene", (.019, .024, .033), .08, .58)
    for y in (.24, .79):
        bevel(box((2.23, y, .416), (3.09, .18, .152), steel), .023)
    upright((x1, z), y=.58)
    upright((x2, z), .492, .58)
    for x in (.92, 3.64):
        bevel(box((x, .53, .59), (.31, .76, .196), graphite), .018)
    cylinder((2.42, .52, .59), .084, 3.25, steel, "X")
    for i in range(31):
        cylinder((.97+i*.09, .52, .59), .099, .036, brass, "X")
    bevel(cylinder((4.01, .52, .59), .223, .27, lapis, "X"), .018)
    for i in range(61):
        box((.75+.05*i, -.11, .346), (.014, .24 if i%5 == 0 else .126, .012), ivory)
    for x, r, holes in [(x1, r1, 6), (x2, r2, 8)]:
        wheel = cylinder((x, 0, z), r, .49, lapis, "Y", 144)
        bore(wheel, (x, 0, z), .125, .72, "Y")
        for i in range(holes):
            a = math.tau*i/holes
            bore(wheel, (x+.596*r*math.cos(a), 0, z+.596*r*math.sin(a)), .185*r, .8, "Y", 48)
        bevel(wheel, .019)
        for y in (-.267, .267):
            rim(x, y, z, r+.035, r-.116, .046, steel)
        rim(x, -.278, z, .36, .242, .075, graphite)
        journal((x, z), -.337, .86, .29)
        # Removable timing rims at the front of the smooth track, 32:52.
        teeth = round(r/.03)
        rim(x, -.334, z, r-.076, r-.17, .093, brass)
        for i in range(teeth):
            a = math.tau*i/teeth
            tooth = box((x+(r-.052)*math.cos(a), -.333, z+(r-.052)*math.sin(a)),
                        (.077, .094, .081), brass)
            tooth.rotation_euler.y = -a
            bevel(tooth, .009)

    path = []
    for x, radius, start, stop in [(x1, r1, math.pi/2+tilt, 1.5*math.pi-tilt),
                                   (x2, r2, 1.5*math.pi-tilt, 2.5*math.pi+tilt)]:
        for i in range(97):
            a = start+(stop-start)*i/96
            path.append([(x+(radius+d)*math.cos(a), y, z+(radius+d)*math.sin(a))
                         for d, y in [(0,-.226), (.074,-.226), (.074,.226), (0,.226)]])
    bevel(strip("Endless belt", path, rubber), .009)
    bevel(box((-.535, .57, 2.24), (.29, .32, 3.8), graphite), .025)
    for side in (1, -1):
        nx, nz = -math.sin(tilt), side*math.cos(tilt)
        radius = r1+(r2-r1)*.45+.074+.22
        x, h = x1+(x2-x1)*.45+nx*radius, z+nz*radius
        bevel(cylinder((x, 0, h), .22, .475, brass, "Y", 80), .014)
        journal((x, h), -.282, .66, .141)
        center = (x, z+side*.473)
        link((x, h), center, -.455, .128, steel)
        journal((x, h), -.59, -.25, .133)
        bevel(cylinder((x, -.49, center[1]), .434, .22, graphite, "Y"), .019)
        cylinder((x, -.607, center[1]), .388, .035, ivory, "Y")
        rim(x, -.613, center[1], .42, .375, .045, steel)
        graduations(x, -.627, center[1], .35, 24, 4, graphite, 15, 150)
        a = math.radians(95-42*side)
        box((x+.115*math.cos(a), -.64, center[1]+.115*math.sin(a)),
            (.367, .027, .035), lapis).rotation_euler.y = -a
        cylinder((x, -.668, center[1]), .061, .048, brass, "Y")


def guideway():
    bed()
    # Raised bridge. A ground prism at the front and a flat rear way avoid
    # locating across the width twice. Cut the matching seat with the same tool.
    for x in (-3.47, 1.34):
        bevel(box((x, .46, 1.13), (.52, .84, 1.58), graphite), .055)
        bevel(box((x, .46, .45), (.96, 1, .22), steel), .024)
        for dx in (-.34, .34):
            socket_bolt(x+dx, .49, .62)
    bevel(box((-1.06, .41, 2.07), (5.94, 1.18, .30), lapis), .045)
    bevel(box((-1.06, .78, 2.31), (5.89, .32, .18), steel), .018)

    def prism():
        bar = box((-1.06, .07, 2.22), (5.89, .38, .38), steel)
        bar.rotation_euler.x = math.pi/4
        return bar

    bevel(prism(), .009)
    shoe = box((-.94, .41, 2.585), (2.28, 1.32, .37), graphite)
    subtract(shoe, prism())
    bevel(shoe, .027)
    bevel(box((-.94, .41, 2.93), (2.42, 1.43, .32), lapis), .045)
    for x in (-1.86, -.02):
        for y in (-.02, .84):
            socket_bolt(x, y, 3.155)
    for y in (.24, .56):
        box((-.94, y, 3.09), (2.38, .062, .008), graphite)
    # Tapered gib, adjusting spindle and eccentric pusher.
    gib = bevel(box((-.94, -.247, 2.535), (2.34, .131, .14), brass), .012)
    gib.rotation_euler.z = .034
    bevel(box((.33, -.165, 2.706), (.18, .235, .41), steel), .014)
    cylinder((.51, -.222, 2.535), .052, .60, graphite, "X")
    bevel(cylinder((.82, -.222, 2.535), .115, .15, brass, "X", 6), .012)
    bevel(box((-1.62, .14, 3.39), (.42, .52, .60), steel), .04)
    cylinder((-2.83, .14, 3.47), .109, 2.52, steel, "X")
    sleeve(-1.91, .14, 3.47, .16, .191, .11, brass)
    bevel(cylinder((-4.02, .14, 3.47), .25, .27, lapis, "X"), .03)
    for i in range(29):
        box((-3.66+i*.18, -.186, 2.106), (.017, .014, .15 if i%4 == 0 else .072), ivory)

    # Lower pair: open race, perforated bronze retainer, movable pressure plate.
    bevel(box((-1.04, -.60, .51), (5.84, .76, .34), steel), .036)
    for x in (-3.79, 1.71):
        bevel(box((x, -.60, .898), (.22, .72, .436), graphite), .025)
        socket_bolt(x, -.6, 1.18)
    cage = box((-1.04, -.60, .88), (3.96, .72, .074), brass)
    for i in range(8):
        x = -2.72+i*.48
        bore(cage, (x, -.6, .88), .212, .25, sides=48)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.2,
                                            location=(x, -.6, .88))
        bpy.context.object.data.materials.append(steel)
        bpy.ops.object.shade_smooth()
    bevel(cage, .012)
    bevel(box((-1.04, -.60, 1.15), (4.54, .74, .14), steel), .016)
    bevel(box((-1.04, -.60, 1.36), (4.32, .80, .28), lapis), .034)
    for x in (-2.76, .68):
        bevel(box((x, -.605, 1.54), (.54, .72, .08), brass), .017)
        socket_bolt(x, -.605, 1.65)
    for i in range(23):
        box((-2.69+i*.15, -1.004, 1.33), (.021, .012, .147 if i%5 == 1 else .068), ivory)

    # Parallel leaf suspension and travel indicator carried by the back column.
    x = 3.02
    bevel(box((x, .65, 1.89), (.43, .41, 3.10), graphite), .043)
    for z in (.55, 2.24):
        bevel(box((x, -.285, z), (1.83, .89, .32), lapis), .036)
        for dx in (-.59, .59):
            bevel(box((x+dx, -.285, z), (.28, .95, .34), steel), .024)
            if z > 2:
                socket_bolt(x+dx, -.285, z+.224)
            else:
                bevel(cylinder((x+dx, -.8, z), .104, .1, graphite, "Y", 6), .012)
    for dx in (-.59, .59):
        bevel(box((x+dx, -.285, 1.39), (.063, .72, 1.38), brass), .012)
    z = 3.43
    bevel(cylinder((x, .195, z), .817, .64, graphite, "Y", 128), .036)
    rim(x, -.164, z, .804, .709, .125, steel)
    cylinder((x, -.165, z), .711, .068, ivory, "Y", 128)
    graduations(x, -.206, z, .672, 60, 5, graphite)
    box((x+.116, -.226, z+.165), (.047, .024, .707), lapis).rotation_euler.y = .615
    cylinder((x, -.25, z), .099, .082, brass, "Y")
    bevel(box((x-.52, -.025, 2.527), (1.04, .22, .15), steel), .017)
    cylinder((x-.997, -.025, 2.527), .075, .255, brass, "X")
    bevel(box((x-1.20, -.025, 2.46), (.15, .30, .69), graphite), .021)


def joint():
    bed()
    # A sunk parallel key. Both parts are broached, leaving clearance above
    # the key. Shaft radius .72, key .4 x .32, working flank height .16.
    x, z = -2.53, 2.10
    bevel(box((x, .68, 1.27), (1.32, .52, 1.86), graphite), .05)
    bevel(cylinder((x, .51, z), .945, .68, steel, "Y", 96), .034)
    hub = cylinder((x, -.11, z), 1.45, .81, lapis, "Y", 128)
    bore(hub, (x, -.11, z), .72, 1.4, "Y", 128)
    subtract(hub, box((x, -.11, z+.74), (.40, 1.3, .32), brass))
    for i in range(8):
        a = (i+.5)*math.pi/4
        bore(hub, (x+1.116*math.cos(a), -.11, z+1.116*math.sin(a)), .162, 1.1, "Y", 48)
    bevel(hub, .023)
    for y in (-.54, .32):
        rim(x, y, z, 1.468, 1.35, .088, steel)
    shaft = cylinder((x, -.224, z), .72, 1.36, steel, "Y", 128)
    subtract(shaft, box((x, -.26, z+.79), (.40, 1.45, .46), brass))
    bevel(shaft, .014)
    bevel(box((x, -.292, z+.72), (.4, 1.26, .32), brass), .012)
    bevel(cylinder((x, -1.063, z), .43, .318, graphite, "Y", 96), .027)
    rim(x, -1.233, z, .342, .259, .047, brass)
    bore_face = cylinder((x, -1.244, z), .252, .086, steel, "Y")
    bore(bore_face, (x, -1.287, z), .145, .09, "Y", 6)
    bevel(bore_face, .008)

    # Locating dowel and screws through a bridge clamp; lap joint below.
    x = .04
    bevel(box((x, .58, 1.59), (1.46, .61, 2.50), graphite), .054)
    bevel(box((x, .14, 2.63), (1.74, 1.3, .42), lapis), .036)
    clamp = box((x, -.086, 2.97), (1.78, .83, .24), steel)
    bore(clamp, (x, -.086, 2.97), .132, .5)
    bevel(clamp, .028)
    bevel(cylinder((x, -.086, 3.04), .131, .56, brass), .012)
    for dx in (-.594, .594):
        bevel(cylinder((x+dx, -.086, 3.115), .202, .05, brass), .01)
        socket_bolt(x+dx, -.086, 3.215)
    for dx, height, mat in [(-.356, 1.86, steel), (.356, 2.06, lapis)]:
        bevel(box((x+dx, -.02, height), (1.17, .76, .16), mat), .017)
    box((x, -.02, 1.96), (.458, .76, .04), brass)
    # Press fit specimen on a short pedestal.
    bevel(box((x, -.358, .48), (.74, .88, .28), steel), .026)
    bevel(cylinder((x, -.358, 1.05), .257, 1.94, steel, "X"), .018)
    sleeve(x, -.358, 1.05, 1.09, .471, .257, brass)
    for dx in (-.424, .424):
        sleeve(x+dx, -.358, 1.05, .043, .48, .47, graphite)

    # Convex optic, relieved mounting seat and notched retaining ring.
    x, z = 2.571, 2.10
    bevel(box((x, .19, .58), (1.36, 1.04, .48), graphite), .049)
    rim(x, .12, z, 1.426, 1.151, 1.36, graphite)
    for y in (-.468, .09, .158, .67):
        rim(x, y, z, 1.442, 1.42, .045, steel)
    rim(x, .026, z, 1.153, 1.013, .098, brass)
    rim(x, -.363, z, 1.12, 1.022, .074, graphite)
    glass = finish("Coated crown glass", (.049, .245, .37), .36, .106)
    shader = glass.node_tree.nodes["Principled BSDF"]
    shader.inputs["Coat Weight"].default_value = .71
    shader.inputs["Transmission Weight"].default_value = .32
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64,
                                        location=(x, -.18, z), radius=1.145)
    bpy.context.object.scale.y = .292
    bpy.context.object.data.materials.append(glass)
    bpy.ops.object.shade_smooth()
    for i in range(6):
        rim(x, -.52+i*.035, z, 1.158, 1.125, .019, steel)
    retainer = cylinder((x, -.524, z), 1.123, .253, brass, "Y", 128)
    bore(retainer, (x, -.524, z), .968, .54, "Y", 128)
    for side in (-1, 1):
        subtract(retainer, box((x+side, -.64, z), (.40, .12, .097), steel))
    bevel(retainer, .009)
    for i in range(3):
        a = math.pi/2+i*math.tau/3
        tab = bevel(box((x+1.125*math.cos(a), -.686, z+1.125*math.sin(a)),
                        (.54, .066, .159), steel), .019)
        tab.rotation_euler.y = -a
        cx, cz = x+1.294*math.cos(a), z+1.294*math.sin(a)
        cylinder((cx, -.619, cz), .094, .184, steel, "Y")
        head = cylinder((cx, -.749, cz), .116, .083, lapis, "Y")
        bore(head, (cx, -.79, cz), .058, .094, "Y", 6)
        bevel(head, .009)


def screw():
    """Two parallel demonstrators. Both saddles slide on keys below their axes."""
    base = box((0, 0, .17), (8.84, 3.16, .34), graphite)
    for x in (-4.10, 4.10):
        for y in (-1.28, 1.28):
            bore(base, (x, y, .17), .09, .6)
            bore(base, (x, y, .34), .18, .18)
            socket_bolt(x, y, .325)
            bevel(cylinder((x, y, -.064), .245, .128, graphite), .025)
    bevel(base, .068)
    bevel(box((0, -1.591, .17), (7.78, .027, .19), steel), .012)
    for i in range(-37, 38):
        h = .127 if i % 5 == 0 else .063
        box((i/10, -1.607, .25-h/2), (.014, .006, h), graphite)

    def helix(start, y, z, pitch, turns, profile, name):
        # One axial pitch swept around +X. Share the root seam with the
        # following turn, so the line drawing contains no stacked rings.
        sides = 64
        n = len(profile)-1
        points, faces = [], []
        for i in range((turns+1)*sides+1):
            a = math.tau*i/sides
            for dx, r in profile[:-1]:
                points.append((start+pitch*i/sides+dx, y+r*math.cos(a), z+r*math.sin(a)))
        for i in range(turns*sides):
            for j in range(n):
                k = n*i+j
                edge = k+1 if j+1<n else n*(i+sides)
                faces.append((k, k+n, edge+n, edge))
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(points, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(steel)
        for face in mesh.polygons:
            face.use_smooth = True
        if name != "Ball race":
            for edge in mesh.edges:
                if abs(edge.vertices[0]-edge.vertices[1]) == n:
                    edge.use_edge_sharp = True

    # The right-hand drive winds through a fixed bronze bush. The left
    # journal floats axially. Two nuts clamped to one shoe take up play.
    y, z = -.78, 1.19
    cylinder((.104, y, z), .196, 7.888, steel, "X", 64)
    for start, pitch, turns in [(-3.0, .19, 17), (.48, .20, 13)]:
        flank = .10*math.tan(math.radians(15))
        w = pitch/4-flank/2
        helix(start, y, z, pitch, turns,
              [(-pitch/2, .20), (-w-flank, .20), (-w, .30), (w, .30),
               (w+flank, .20), (pitch/2, .20)], "Trapezoidal thread")
    sleeve(.35, y, z, .065, .23, .197, graphite)
    bevel(box((-.23, y, .417), (5.77, .46, .154), steel), .018)
    bevel(box((-.62, y, .608), (1.72, 1.06, .228), lapis), .03)
    bevel(box((-.62, y, .72), (1.17, .52, .12), graphite), .014)
    for x in (-.93, -.31):
        sleeve(x, y, z, .56, .445, .302, brass)
        sleeve(x, y, z, .29, .486, .446, lapis)
        bevel(box((x, y, 1.671), (.27, .37, .089), steel), .012)
        socket_bolt(x, y, 1.78)
    sleeve(-.62, y, z, .058, .45, .306, graphite)
    for x in (-1.205, -.035):
        sleeve(x, y, z, .068, .476, .306, steel)
    for dz in (-.17, .17):
        cylinder((-.62, y-.465, z+dz), .035, 1.34, steel, "X")
        for x in (-1.24, 0):
            bevel(cylinder((x, y-.465, z+dz), .075, .09, brass, "X", 6), .007)
            bevel(box((x, y-.407, z+dz), (.065, .20, .136), steel), .01)
    bevel(box((-.62, -1.363, .60), (.14, .16, .22), steel), .014)
    box((-.62, -1.54, .383), (.036, .28, .085), brass)
    for x, hole in [(-3.48, .32), (2.98, .434)]:
        pedestal = box((x, y, .997), (.59, 1.07, 1.314), lapis)
        bore(pedestal, (x, y, z), hole, .9, "X", 64)
        bevel(pedestal, .053)
        for dy in (-.34, .34):
            socket_bolt(x, y+dy, 1.712)
        sleeve(x, y, z, .657, hole-.003, .197 if x<0 else .302, brass)
    sleeve(3.405, y, z, .344, .49, .197, graphite)
    drum_scale(3.264, y, z, .49, .24)
    sleeve(3.62, y, z, .10, .514, .197, brass)
    # Six lightening holes in the wheel web, flanged rim and offset handle.
    wheel = cylinder((3.835, y, z), .729, .15, lapis, "X", 96)
    for i in range(6):
        a = (i+.5)*math.pi/3
        bore(wheel, (3.835, y+.447*math.cos(a), z+.447*math.sin(a)), .15, .35, "X")
    bevel(wheel, .015)
    sleeve(3.835, y, z, .274, .774, .643, steel)
    sleeve(3.835, y, z, .177, .784, .768, graphite)
    sleeve(3.859, y, z, .378, .266, .197, brass)
    bevel(cylinder((4.07, y, z), .176, .076, graphite, "X", 6), .011)
    cylinder((4.11, y-.351, z+.608), .061, .40, steel, "X")
    bevel(cylinder((4.232, y-.351, z+.608), .112, .362, brass, "X"), .036)

    # Raised ball screw: the circular groove has a .09 radius. Two independent
    # return tubes each bridge three leads. A cutaway exposes the helical tracks.
    y, z = .74, 2.96
    for x in (-3.56, 3.68):
        bevel(box((x, y, .46), (1.1, 1.22, .24), steel), .026)
        for dx in (-.39, .39):
            socket_bolt(x+dx, y, .65)
        post = box((x, y, 2.024), (.48, 1.14, 2.888), lapis)
        bore(post, (x, y, z), .39, .7, "X", 64)
        subtract(post, bevel(box((x, y, 1.36), (.72, .54, 1.04), graphite), .14))
        bevel(post, .048)
        sleeve(x, y, z, .532, .387, .221, steel)
        for dx in (-.27, .27):
            sleeve(x+dx, y, z, .07, .33, .221, graphite)
        socket_bolt(x, y, 3.527)
    bevel(cylinder((.05, y, z), .22, 7.95, steel, "X", 64), .018)
    bevel(cylinder((4.109, y, z), .33, .28, brass, "X", 6), .025)
    arc = [(.09*math.sin(a), .333-.09*math.cos(a))
           for a in [math.radians(i*8) for i in range(-9, 10)]]
    helix(-3.04, y, z, .24, 26, [(-.12, arc[0][1]), *arc, (.12, arc[-1][1])], "Ball race")
    bevel(box((.06, y, 2.065), (6.77, .73, .206), graphite), .026)
    bevel(box((.06, y, 2.219), (6.77, .49, .102), steel), .018)
    bevel(box((.80, y, 2.371), (2.51, .82, .202), lapis), .024)
    sleeve(.8, y, z, .10, .615, .32, brass)
    for sign in (-1, 1):
        x = .8+sign*.60
        nut = cylinder((x, y, z), .536, 1.10, steel, "X", 96)
        bore(nut, (x, y, z), .403, 1.3, "X", 96)
        subtract(nut, bevel(box((x, y-.46, z), (.75, .62, .292), graphite), .055))
        bevel(nut, .014)
        sleeve(x-sign*.464, y, z, .17, .613, .535, lapis)
        sleeve(x+sign*.504, y, z, .092, .55, .399, graphite)
        for dx in (-.24, 0, .24):
            for j in (-1, 0, 1):
                a = math.pi+j*.494
                bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=.079,
                    location=(x+dx+j*.494*.24/math.tau, y+.322*math.cos(a), z+.322*math.sin(a)))
                bpy.context.object.data.materials.append(brass)
                bpy.ops.object.shade_smooth()
        tube = bpy.data.curves.new("Ball return", "CURVE")
        tube.dimensions = "3D"
        tube.bevel_depth, tube.bevel_resolution = .098, 4
        path = tube.splines.new("POLY")
        bends = [(-.36, .405)]
        for side in (-1, 1):
            for i in range(13):
                a = (i/12+(side+1)/2)*math.pi/2
                bends.append((side*.20-.16*math.cos(a), .71+.16*math.sin(a)))
        bends.append((.36, .405))
        path.points.add(len(bends)-1)
        # Index both mouths to the groove at the angular position of the pipe.
        offset = .12-.24*math.atan2(.8, .6)/math.tau
        for point, (dx, r) in zip(path.points, bends):
            point.co = (x+offset+dx, y-.6*r, z+.8*r, 1)
        pipe = bpy.data.objects.new("Bronze transfer pipe", tube)
        bpy.context.collection.objects.link(pipe)
        tube.materials.append(brass)
        bpy.ops.object.select_all(action="DESELECT")
        pipe.select_set(True)
        bpy.context.view_layer.objects.active = pipe
        bpy.ops.object.convert(target="MESH")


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
    mechanism: (0, 0, 2.12),
    fourbar: (0, 0, 2.45),
    cam: (0, 0, 2.53),
    belt: (0, 0, 2.10),
    guideway: (0, 0, 1.97),
    joint: (0, 0, 1.85),
    screw: (0, 0, 1.96),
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
