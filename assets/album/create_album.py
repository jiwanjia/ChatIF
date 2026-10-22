"""Build IF's silk and lace album. Run with Blender --background --python."""
import math
from pathlib import Path

import bpy


OUTPUT = Path(__file__).resolve().parent
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def material(name, color, roughness=0.4, metallic=0):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return result


silk = material("Blush silk", (0.73, 0.49, 0.50), 0.28)
silk.node_tree.nodes.get("Principled BSDF").inputs["Sheen Weight"].default_value = 0.6
ivory = material("Ivory cotton lace", (0.94, 0.87, 0.73), 0.65)
paper = material("Warm archival paper", (0.98, 0.94, 0.84), 0.85)
gold = material("Champagne embroidery", (0.65, 0.43, 0.24), 0.35, 0.55)


def box(name, location, dimensions, surface, parent=None, bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    modifier = obj.modifiers.new("Soft bound edges", "BEVEL")
    modifier.width = bevel
    modifier.segments = 3
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.data.materials.append(surface)
    obj.parent = parent
    return obj


def curve(name, points, surface, radius, parent=None, cyclic=False):
    data = bpy.data.curves.new(name, "CURVE")
    data.dimensions = "3D"
    data.bevel_depth = radius
    data.bevel_resolution = 2
    spline = data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, coordinate in zip(spline.points, points):
        point.co = (*coordinate, 1)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(surface)
    obj.parent = parent
    return obj


box("BackCover", (0, 0, -0.16), (2.22, 3.12, 0.10), silk)
box("PageBlock", (0, 0, -0.005), (2.10, 3.00, 0.22), paper)
for layer in range(9):
    z = -0.09 + layer * 0.022
    curve("Paper edges", [(-1.04, -1.49, z), (1.045, -1.49, z), (1.045, 1.49, z)], ivory, 0.002)

hinge = bpy.data.objects.new("FrontCoverPivot", None)
bpy.context.collection.objects.link(hinge)
hinge.location = (-1.11, 0, 0.145)
box("FrontCover", (1.11, 0, 0), (2.22, 3.12, 0.10), silk, hinge)
box("InsideCover", (1.11, 0, -0.055), (2.05, 2.94, 0.014), paper, hinge, 0.01)

# Each lace scallop is a small woven loop, rather than a flat painted texture.
for side in (-1, 1):
    for index in range(25):
        y = -1.43 + index * 0.119
        points = []
        for step in range(17):
            angle = step * math.tau / 16
            points.append((1.11 + side * (0.94 + 0.055 * math.cos(angle)), y + 0.051 * math.sin(angle), 0.069))
        curve("Lace scallop", points, ivory, 0.009, hinge, True)
    for index in range(17):
        x = 0.16 + index * 0.119
        points = []
        for step in range(17):
            angle = step * math.tau / 16
            points.append((x + 0.051 * math.cos(angle), side * (1.36 + 0.055 * math.sin(angle)), 0.069))
        curve("Lace scallop", points, ivory, 0.009, hinge, True)

for inset in (0, 0.035):
    curve("Silk stitching", [(0.11 + inset, -1.43 + inset, 0.065), (2.11 - inset, -1.43 + inset, 0.065), (2.11 - inset, 1.43 - inset, 0.065), (0.11 + inset, 1.43 - inset, 0.065)], ivory, 0.003, hinge, True)

for sign in (-1, 1):
    points = []
    for step in range(33):
        angle = math.tau * step / 32
        x = 1.11 + sign * 0.31 * (1 - math.cos(angle)) / 2
        y = 0.73 + 0.12 * math.sin(angle)
        points.append((x, y, 0.09 + 0.035 * math.sin(angle)))
    curve("Ribbon bow", points, silk, 0.027, hinge)
    curve("Ribbon tail", [(1.11, 0.73, 0.10), (1.11 + sign * 0.13, 0.51, 0.11), (1.11 + sign * 0.17, 0.32, 0.08)], silk, 0.024, hinge)

for text, y, size in (("little", 0.16, 0.21), ("moments", -0.12, 0.24), ("WITH YOU", -0.75, 0.075)):
    data = bpy.data.curves.new("Embroidery", "FONT")
    data.body = text
    data.align_x = "CENTER"
    data.size = size
    data.extrude = 0.001
    obj = bpy.data.objects.new(text, data)
    bpy.context.collection.objects.link(obj)
    obj.location = (1.11, y, 0.068)
    obj.parent = hinge
    obj.data.materials.append(gold)

# Apply curves to meshes so the portable glTF has no procedural dependencies.
bpy.ops.object.select_all(action="DESELECT")
for obj in list(bpy.context.scene.objects):
    if obj.type in {"CURVE", "FONT"}:
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target="MESH")
        obj.select_set(False)

bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "silk-album.glb"), export_format="GLB", export_yup=False)
print("IF_ALBUM_EXPORTED", OUTPUT / "silk-album.glb")
