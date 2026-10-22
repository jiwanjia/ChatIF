"""IF's padded satin album: sculpted fabric, gathered ruffles and embroidery."""
import math
from pathlib import Path

import bpy

OUTPUT = Path(__file__).resolve().parent
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)


def material(name, color, roughness):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    return result


satin = material("Pearl padded satin", (0.65, 0.68, 0.67), 0.19)
shader = satin.node_tree.nodes.get("Principled BSDF")
shader.inputs["Sheen Weight"].default_value = 0.55
shader.inputs["Anisotropic"].default_value = 0.65
thread = material("Seafoam embroidery", (0.12, 0.37, 0.36), 0.52)
paper = material("Ivory photograph sleeves", (0.93, 0.91, 0.85), 0.7)
edge = material("Paper edge shadows", (0.58, 0.63, 0.59), 0.8)
lace = material("Fine ivory lace thread", (0.78, 0.83, 0.78), 0.62)
# A subtle packed normal map represents the fine satin weave, not the reference photo.
weave = bpy.data.images.new("Satin weave", width=256, height=256)
weave.colorspace_settings.name = "Non-Color"
pixels = []
for y in range(256):
    for x in range(256):
        pixels.extend((0.5 + 0.035 * math.sin(x * 2.1 + y * 0.5), 0.5 + 0.02 * math.sin(y * 2.6), 1.0, 1.0))
weave.pixels = pixels
weave.pack()
texture = satin.node_tree.nodes.new("ShaderNodeTexImage")
texture.image = weave
normal = satin.node_tree.nodes.new("ShaderNodeNormalMap")
normal.inputs["Strength"].default_value = 0.35
satin.node_tree.links.new(texture.outputs["Color"], normal.inputs["Color"])
satin.node_tree.links.new(normal.outputs["Normal"], shader.inputs["Normal"])


def height(u, v):
    pillow = max(0, math.cos(u * math.pi / 2) * math.cos(v * math.pi / 2)) ** 0.38
    edge_x = math.exp(-((1 - abs(u)) / 0.19) ** 2)
    edge_y = math.exp(-((1 - abs(v)) / 0.19) ** 2)
    gathered = 0.027 * (edge_x * math.sin(v * 61 + u * 8) + edge_y * math.sin(u * 58 + v * 5))
    folds = 0.022 * math.sin(u * 14 + v * 8) * math.cos(v * 5) * pillow
    return 0.045 + 0.17 * pillow + gathered + folds


def mesh(name, vertices, faces, surface, parent=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    data.materials.append(surface)
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    for polygon in data.polygons:
        polygon.use_smooth = True
    uv = data.uv_layers.new(name="Fabric UV")
    for polygon in data.polygons:
        for loop_index in polygon.loop_indices:
            coordinate = data.vertices[data.loops[loop_index].vertex_index].co
            uv.data[loop_index].uv = ((coordinate.x % 2.6) / 2.6, (coordinate.y + 1.8) / 3.6)
    return obj


def cushion(name, center_x, base_z, parent=None):
    columns, rows = 60, 84
    vertices, faces = [], []
    for side in (1, -1):
        for row in range(rows + 1):
            v = 2 * row / rows - 1
            for column in range(columns + 1):
                u = 2 * column / columns - 1
                x = 1.11 * u * (1 - 0.065 * abs(v) ** 14)
                y = 1.55 * v * (1 - 0.04 * abs(u) ** 14)
                vertices.append((center_x + x, y, base_z + side * height(u, v)))
    layer = (columns + 1) * (rows + 1)
    for offset in (0, layer):
        for row in range(rows):
            for column in range(columns):
                a = offset + row * (columns + 1) + column
                face = (a, a + 1, a + columns + 2, a + columns + 1)
                faces.append(face if offset == 0 else tuple(reversed(face)))
    border = list(range(columns + 1))
    border += [row * (columns + 1) + columns for row in range(1, rows + 1)]
    border += [rows * (columns + 1) + column for column in range(columns - 1, -1, -1)]
    border += [row * (columns + 1) for row in range(rows - 1, 0, -1)]
    for index, a in enumerate(border):
        b = border[(index + 1) % len(border)]
        faces.append((a, a + layer, b + layer, b))
    return mesh(name, vertices, faces, satin, parent)


def outline(width, height, radius, count):
    path = []
    corners = ((width - radius, height - radius, 0), (-width + radius, height - radius, 1), (-width + radius, -height + radius, 2), (width - radius, -height + radius, 3))
    for x, y, quadrant in corners:
        for step in range(17):
            angle = (quadrant + step / 16) * math.pi / 2
            path.append((x + radius * math.cos(angle), y + radius * math.sin(angle)))
    path.append(path[0])
    distances = [0]
    for start, end in zip(path, path[1:]):
        distances.append(distances[-1] + math.dist(start, end))
    points = []
    segment = 0
    for step in range(count):
        distance = distances[-1] * step / count
        while distances[segment + 1] < distance:
            segment += 1
        fraction = (distance - distances[segment]) / (distances[segment + 1] - distances[segment])
        x = path[segment][0] + fraction * (path[segment + 1][0] - path[segment][0])
        y = path[segment][1] + fraction * (path[segment + 1][1] - path[segment][1])
        points.append((x, y))
    result = []
    for index, (x, y) in enumerate(points):
        before, after = points[index - 1], points[(index + 1) % count]
        length = math.dist(before, after)
        result.append((x, y, (after[1] - before[1]) / length, (before[0] - after[0]) / length))
    return result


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
    obj.parent = parent
    obj.data.materials.append(surface)
    return obj


cushion("SoftBackCover", 0, -0.32)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.12))
pages = bpy.context.object
pages.name = "PageBlock"
pages.dimensions = (2.0, 2.87, 0.18)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
bevel = pages.modifiers.new("Soft sleeves", "BEVEL")
bevel.width = 0.045
bevel.segments = 4
bpy.ops.object.modifier_apply(modifier=bevel.name)
pages.data.materials.append(paper)
for index in range(7):
    curve("Sleeve edges", [(-0.99, -1.43, -0.2 + index * 0.026), (0.99, -1.43, -0.2 + index * 0.026), (0.99, 1.43, -0.2 + index * 0.026)], paper, 0.002)
hinge = bpy.data.objects.new("FrontCoverPivot", None)
bpy.context.collection.objects.link(hinge)
hinge.location = (-1.1, 0, 0.05)
cushion("SoftPaddedCover", 1.1, 0, hinge)

# Gathered satin strips extend beyond the padded cover with a rippled hem.
vertices, faces = [], []
segments, bands = 384, 8
for step, (x, y, normal_x, normal_y) in enumerate(outline(1.08, 1.51, 0.18, segments)):
    angle = math.tau * step / segments
    pleat = math.sin(angle * 72) + 0.3 * math.sin(angle * 127)
    for band in range(bands + 1):
        spread = band / bands
        width = spread * (0.065 + 0.009 * math.cos(angle * 72))
        vertices.append((1.1 + x + normal_x * width, y + normal_y * width, 0.018 + pleat * 0.009 * spread + 0.012 * math.sin(spread * math.pi)))
for step in range(segments):
    for band in range(bands):
        a = step * (bands + 1) + band
        b = ((step + 1) % segments) * (bands + 1) + band
        faces.append((a, b, b + 1, a + 1))
mesh("GatheredSatinRuffle", vertices, faces, satin, hinge)

for inset in (0, 0.027):
    points = []
    for step, (x, y, normal_x, normal_y) in enumerate(outline(0.83 - inset, 1.15 - inset, 0.14, 640)):
        angle = math.tau * step / 640
        scallop = 0.013 * math.cos(angle * 48)
        x += normal_x * scallop
        y += normal_y * scallop
        points.append((1.1 + x, y, height(x / 1.11, y / 1.55) + 0.007))
    curve("ScallopedEmbroidery", points, thread, 0.0035, hinge, True)

# One shared curve holds the openwork lace, avoiding hundreds of draw calls.
lace_data = bpy.data.curves.new("Floral openwork lace", "CURVE")
lace_data.dimensions = "3D"
lace_data.bevel_depth = 0.0025
lace_data.bevel_resolution = 1
lace_object = bpy.data.objects.new("FineFloralLace", lace_data)
bpy.context.collection.objects.link(lace_object)
lace_object.parent = hinge
lace_data.materials.append(lace)


def lace_path(points, cyclic=True):
    spline = lace_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, coordinate in zip(spline.points, points):
        point.co = (*coordinate, 1)
    spline.use_cyclic_u = cyclic


for x, y, normal_x, normal_y in outline(1.16, 1.59, 0.19, 96):
    for petal in range(6):
        rotation = petal * math.tau / 6
        points = []
        for step in range(13):
            angle = step * math.tau / 12
            u = 0.018 * (1 + math.cos(angle))
            v = 0.008 * math.sin(angle)
            points.append((1.1 + x + u * math.cos(rotation) - v * math.sin(rotation), y + u * math.sin(rotation) + v * math.cos(rotation), 0.032))
        lace_path(points)
    lace_path([(1.1 + x + 0.007 * math.cos(step * math.tau / 12), y + 0.007 * math.sin(step * math.tau / 12), 0.033) for step in range(13)])
    lace_path([(1.1 + x - normal_x * 0.04, y - normal_y * 0.04, 0.03), (1.1 + x - normal_x * 0.02, y - normal_y * 0.02, 0.032)], False)

for offset in (-0.044, 0.044):
    points = []
    for step, (x, y, normal_x, normal_y) in enumerate(outline(1.16, 1.59, 0.19, 768)):
        scallop = offset + (0.009 * math.cos(step * math.tau / 8) if offset > 0 else 0)
        points.append((1.1 + x + normal_x * scallop, y + normal_y * scallop, 0.03))
    lace_path(points)

arch = bpy.data.objects.new("ArchedPages", None)
bpy.context.collection.objects.link(arch)
arch.location = (-1.1, 0, -0.02)
for leaf in range(25):
    angle = 0.035 + (math.pi - 0.07) * leaf / 24
    vertices, faces = [], []
    for row in range(3):
        y = -1.39 + row * 1.39
        for step in range(25):
            spread = step / 24
            x = 2.02 * math.cos(angle) * spread
            z = 2.02 * math.sin(angle) * spread ** 0.92
            z += 0.035 * math.sin(spread * math.pi) * math.cos(angle)
            vertices.append((x, y, z))
    for row in range(2):
        for step in range(24):
            a = row * 25 + step
            faces.append((a, a + 1, a + 26, a + 25))
    mesh(f"ArchedLeaf{leaf:02d}", vertices, faces, paper, arch)
    curve(f"PageRim{leaf:02d}", vertices[:25], edge, 0.002, arch)

bpy.ops.object.select_all(action="DESELECT")
for obj in list(bpy.context.scene.objects):
    if obj.type in {"CURVE", "FONT"}:
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.convert(target="MESH")
        obj.select_set(False)
bpy.ops.export_scene.gltf(filepath=str(OUTPUT / "silk-album.glb"), export_format="GLB", export_yup=False)
print("IF_SOFT_ALBUM_EXPORTED")
