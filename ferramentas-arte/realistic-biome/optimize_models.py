"""Turns the film-weight Poly Haven models into game pieces for the realistic biome.

Run: blender -b --python optimize_models.py -- <source_dir> <output_dir> [slug ...]

- Foliage (leaves, twigs): each leaf is tens of triangles; it becomes one flat card with the same picture, size and
  tilt. Only the largest leaves are kept and they grow to cover the crown. Their normals point away from the crown, so
  the tree is lit as one soft volume instead of thousands of separate sheets.
- Solid parts (trunks, rocks, statues): decimated; the normal map keeps the detail.
- The cut-out map is packed in the alpha of the color texture, and the glb is marked as alpha-tested and two-sided.
"""
import json
import re
import struct
import sys
from pathlib import Path

import bpy
import numpy as np

ALPHA_CUTOFF = 0.35
COLOR_BLEED_PIXELS = 24  # leaf color spread into the transparent area, so distant mipmaps get no dark fringe
MIN_CARD_FILL = 0.12  # leaves whose mesh fills less of its card than this are thin stems; they stay out
MIN_GREEN = 0.92  # green over red of a card's picture; below it the card is bark or a dry stem

# slug -> what to keep. "solid": triangles per object. "cards": {material: (leaf cards, largest growth)}.
# "parts": {material: triangles} for the solid materials of a tree. "only": objects to keep (regex).
RECIPES = {
    "fir_sapling_medium": {
        "cards": {"fir_sapling_medium_twigs": (7000, 2.3)},
        "parts": {"fir_sapling_medium_branches": 2400, "fir_sapling_medium_branches_dead": 300},
    },
    "tree_small_02": {
        "cards": {"tree_small_02_leaves": (9000, 1.9)},
        "parts": {"tree_small_02_branches": 4000, "tree_small_02_trunk": 2500},
    },
    "island_tree_01": {
        "cards": {"island_tree_01_leaves": (12000, 1.9)},
        "parts": {"island_tree_01": 7000, "island_tree_01_branches": 5000},
    },
    "fern_02": {"solid": 2400},
    "shrub_01": {"solid": 9000},
    "shrub_04": {"solid": 5000},
    "nettle_plant": {"solid": 1200, "only": r"(tall|medium)"},
    "weed_plant_02": {"solid": 700},
    "dandelion_01": {"solid": 1200, "only": r"_[abc]_"},
    "celandine_01": {"solid": 600},
    "grass_medium_01": {"solid": 420, "only": r"(large|mid|tall)"},
    "grass_medium_02": {"solid": 420},
    "rock_moss_set_01": {"solid": 3000},
    "rock_moss_set_02": {"solid": 1800},
    "boulder_01": {"solid": 5000},
    "tree_stump_01": {"solid": 4000},
    "dead_tree_trunk_02": {"solid": 5000},
    "modular_fort_01": {"solid": 6000},
    "gothic_statue": {"solid": 12000},
    "wooden_barrels_01": {"solid": 2500, "only": r"(barrel01|barrel02|piece01|piece02|piece03)"},
    "wooden_crate_02": {"solid": 4500},
}


# --- Textures -----------------------------------------------------------------------------------------------------

def bleed_color(pixels):
    """Spreads the color of the opaque pixels into the transparent ones around them."""
    color, filled = pixels[..., :3].copy(), pixels[..., 3] > 0.5
    for _ in range(COLOR_BLEED_PIXELS):
        total = np.zeros_like(color)
        count = np.zeros(filled.shape)
        for axis, shift in ((0, 1), (0, -1), (1, 1), (1, -1)):
            neighbour = np.roll(filled, shift, axis)
            total += np.roll(color, shift, axis) * neighbour[..., None]
            count += neighbour
        grow = ~filled & (count > 0)
        color[grow] = total[grow] / count[grow][:, None]
        filled |= grow
    if filled.any():
        color[~filled] = color[filled].mean(axis=0)
    pixels[..., :3] = color


def read_pixels(image):
    pixels = np.empty(image.size[0] * image.size[1] * 4, np.float32)
    image.pixels.foreach_get(pixels)
    return pixels.reshape(image.size[1], image.size[0], 4)


def pack_cutouts(slug, source):
    """Puts the separate cut-out maps into the alpha of the color textures; returns the materials that have one."""
    cutouts = {path.stem.lower(): path for path in (source / slug / "textures").glob("*.png") if path.stem.lower().endswith("alpha")}
    cut_materials = set()
    for material in bpy.data.materials:
        if not material.use_nodes:
            continue
        shader = next((node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
        links = shader.inputs["Base Color"].links if shader else []
        if not links or links[0].from_node.type != "TEX_IMAGE":
            continue
        texture = links[0].from_node
        part = re.match(rf"{slug}_(.*)diff", Path(texture.image.filepath or texture.image.name).name)
        cutout = cutouts.get((part.group(1) if part else "") + "alpha")
        if cutout is None:
            continue
        mask = bpy.data.images.load(str(cutout))
        mask.colorspace_settings.name = "Non-Color"
        pixels = read_pixels(texture.image)
        pixels[..., 3] = read_pixels(mask)[..., 0]
        bleed_color(pixels)
        packed = bpy.data.images.new(f"{slug}_{material.name}_color", *texture.image.size, alpha=True)
        packed.pixels.foreach_set(pixels.ravel())
        packed.file_format = "PNG"
        packed.pack()
        texture.image = packed
        material.node_tree.links.new(texture.outputs["Alpha"], shader.inputs["Alpha"])
        cut_materials.add(material.name)
    return cut_materials


# --- Geometry -----------------------------------------------------------------------------------------------------

def triangle_arrays(mesh):
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    vertices, loops, materials = np.empty(count * 3, int), np.empty(count * 3, int), np.empty(count, int)
    mesh.loop_triangles.foreach_get("vertices", vertices)
    mesh.loop_triangles.foreach_get("loops", loops)
    mesh.loop_triangles.foreach_get("material_index", materials)
    positions, uvs = np.empty(len(mesh.vertices) * 3), np.empty(len(mesh.loops) * 2)
    mesh.vertices.foreach_get("co", positions)
    mesh.uv_layers[0].data.foreach_get("uv", uvs)
    return vertices.reshape(-1, 3), loops.reshape(-1, 3), materials, positions.reshape(-1, 3), uvs.reshape(-1, 2)


def island_labels(triangles, positions):
    """The connected piece each triangle belongs to (vertices at the same place count as connected)."""
    _, welded = np.unique(np.round(positions, 5), axis=0, return_inverse=True)
    corners = welded.ravel()[triangles]
    labels = np.arange(corners.max() + 1)
    while True:
        smallest = labels[corners].min(axis=1)
        merged = labels.copy()
        for corner in range(3):
            np.minimum.at(merged, corners[:, corner], smallest)
        merged = merged[merged]
        if (merged == labels).all():
            return np.unique(labels[corners[:, 0]], return_inverse=True)[1].ravel()
        labels = merged


def is_green(picture, low, high):
    height, width = picture.shape[:2]
    left, right = (np.array([low[0], high[0]]) % 1.0 * width).astype(int)
    bottom, top = (np.array([low[1], high[1]]) % 1.0 * height).astype(int)
    region = picture[bottom:top + 1, left:right + 1].reshape(-1, 4)
    region = region[region[:, 3] > 0.5]
    return len(region) > 0 and region[:, 1].mean() > region[:, 0].mean() * MIN_GREEN


def color_picture(material):
    shader = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    return read_pixels(shader.inputs["Base Color"].links[0].from_node.image)


def leaf_cards(triangles, loops, positions, uvs, picture, card_count, largest_growth, rng):
    """One flat card per kept leaf: corners (n, 4, 3) and their UVs (n, 4, 2)."""
    labels = island_labels(triangles, positions)
    corners = positions[triangles]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1) * 0.5
    leaf_area = np.bincount(labels, areas)
    order = np.argsort(labels, kind="stable")
    starts = np.searchsorted(labels[order], np.arange(len(leaf_area) + 1))
    ranked = np.argsort(-leaf_area * rng.uniform(0.35, 1.0, len(leaf_area)))
    cards = []
    for leaf in ranked:
        if len(cards) == card_count:
            break
        members = order[starts[leaf]:starts[leaf + 1]]
        points, coords = positions[triangles[members]].reshape(-1, 3), uvs[loops[members]].reshape(-1, 2)
        low, high = coords.min(axis=0), coords.max(axis=0)
        if (high - low).min() < 1e-3:
            continue
        uv_corners = uvs[loops[members]]
        edges = uv_corners[:, 1:] - uv_corners[:, :1]
        filled = np.abs(edges[:, 0, 0] * edges[:, 1, 1] - edges[:, 0, 1] * edges[:, 1, 0]).sum() * 0.5
        if filled / np.prod(high - low) < MIN_CARD_FILL or not is_green(picture, low, high):
            continue
        system = np.column_stack([coords, np.ones(len(coords))])
        mapping = np.linalg.lstsq(system, points, rcond=None)[0]  # where each UV point lies in space
        box = np.array([[low[0], low[1]], [high[0], low[1]], [high[0], high[1]], [low[0], high[1]]])
        cards.append((np.column_stack([box, np.ones(4)]) @ mapping, box, leaf_area[leaf]))
    kept_area = sum(card[2] for card in cards)
    growth = min(largest_growth, float(np.sqrt(leaf_area.sum() / max(kept_area, 1e-9))))
    shapes = np.array([card[0] for card in cards])
    centers = shapes.mean(axis=1, keepdims=True)
    print(f"  {len(leaf_area)} leaves -> {len(cards)} cards, grown {growth:.2f}x")
    return centers + (shapes - centers) * growth, np.array([card[1] for card in cards])


def crown_normals(points):
    """Away from the trunk and a little up: a soft, rounded shading for the whole crown."""
    base = points[:, 2].min()
    height = max(points[:, 2].max() - base, 1e-3)
    axis = np.array([np.median(points[:, 0]), np.median(points[:, 1]), 0.0])
    outward = points - axis
    outward[:, 2] = (points[:, 2] - base - height * 0.35) * 0.6
    outward /= np.maximum(np.linalg.norm(outward, axis=1, keepdims=True), 1e-6)
    normals = outward + np.array([0.0, 0.0, 0.45])
    return normals / np.linalg.norm(normals, axis=1, keepdims=True)


def card_object(name, shapes, uvs, material):
    mesh = bpy.data.meshes.new(name)
    points = shapes.reshape(-1, 3)
    mesh.from_pydata(points.tolist(), [], np.arange(len(points)).reshape(-1, 4).tolist())
    mesh.uv_layers.new(name="UVMap").data.foreach_set("uv", uvs.reshape(-1))
    mesh.materials.append(material)
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices(crown_normals(points).tolist())
    cards = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(cards)
    return cards


def decimate(target, triangle_budget):
    triangles = sum(len(polygon.vertices) - 2 for polygon in target.data.polygons)
    if triangles <= triangle_budget:
        return
    modifier = target.modifiers.new("Decimate", "DECIMATE")
    modifier.ratio = triangle_budget / triangles
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=modifier.name)


def weld(target):
    """Joins vertices split at UV seams by the glTF import; otherwise decimation opens cracks along them."""
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.00005)
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    if target.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    target.data.shade_smooth()


def keep_largest_pieces(target, triangle_limit):
    """Drops the smallest twigs of a part made of many loose pieces, so decimation has something left to simplify."""
    triangles, _, _, positions, _ = triangle_arrays(target.data)
    if len(triangles) <= triangle_limit:
        return
    labels = island_labels(triangles, positions)
    corners = positions[triangles]
    areas = np.linalg.norm(np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0]), axis=1)
    ranked = np.argsort(-np.bincount(labels, areas))
    kept = ranked[np.cumsum(np.bincount(labels)[ranked]) <= triangle_limit]
    if len(kept) == 0:
        return
    import bmesh
    edit = bmesh.new()
    edit.from_mesh(target.data)
    edit.faces.ensure_lookup_table()
    owner = np.array([triangle.polygon_index for triangle in target.data.loop_triangles])
    drop = np.unique(owner[~np.isin(labels, kept)])
    bmesh.ops.delete(edit, geom=[edit.faces[index] for index in drop], context="FACES")
    edit.to_mesh(target.data)
    edit.free()


def split_by_material(target):
    bpy.ops.object.select_all(action="DESELECT")
    target.select_set(True)
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.separate(type="MATERIAL")
    bpy.ops.object.mode_set(mode="OBJECT")
    return list(bpy.context.selected_objects)


def rebuild_tree(tree, recipe, rng):
    name = tree.name
    pieces = []
    for part in split_by_material(tree):
        material = part.data.materials[0]
        if material.name in recipe["cards"]:
            triangles, loops, _, positions, uvs = triangle_arrays(part.data)
            pieces.append(card_object(name + "_leaves", *leaf_cards(triangles, loops, positions, uvs, color_picture(material), *recipe["cards"][material.name], rng), material))
            bpy.data.objects.remove(part)
        else:
            budget = recipe["parts"][material.name]
            keep_largest_pieces(part, budget * 8)
            weld(part)
            decimate(part, budget)
            pieces.append(part)
    bpy.ops.object.select_all(action="DESELECT")
    for piece in pieces:
        piece.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.join()
    pieces[0].name = name
    return pieces[0]


# --- Export -------------------------------------------------------------------------------------------------------

def mark_cutouts(path, cut_materials):
    """Alpha-tested and two-sided in the glb itself (Blender would export the leaves as blended)."""
    data = path.read_bytes()
    length = struct.unpack_from("<I", data, 12)[0]
    document = json.loads(data[20:20 + length])
    for material in document.get("materials", []):
        material.pop("alphaCutoff", None)
        if material["name"] in cut_materials:
            material.update(alphaMode="MASK", alphaCutoff=ALPHA_CUTOFF, doubleSided=True)
        else:
            material["alphaMode"] = "OPAQUE"
    text = json.dumps(document, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    rest = data[20 + length:]
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 20 + len(text) + len(rest)) + struct.pack("<I4s", len(text), b"JSON") + text + rest)


def process(slug, source, output):
    recipe = RECIPES[slug]
    print("##", slug)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.edit.use_global_undo = False  # undo copies of a two-million-triangle tree fill the memory
    bpy.ops.import_scene.gltf(filepath=str(source / slug / f"{slug}.gltf"))
    cut_materials = pack_cutouts(slug, source)
    rng = np.random.default_rng(7)
    for piece in [thing for thing in bpy.data.objects if thing.type == "MESH"]:
        if "only" in recipe and not re.search(recipe["only"], piece.name):
            bpy.data.objects.remove(piece)
            continue
        if "cards" in recipe:
            piece = rebuild_tree(piece, recipe, rng)
        else:
            if not cut_materials:
                weld(piece)
            decimate(piece, recipe["solid"])
        # Every piece stands on the ground at its own origin; the catalogue had them in a row.
        sunk = 0.0 if cut_materials else -min(vertex.co.z for vertex in piece.data.vertices)
        piece.location = (0.0, 0.0, sunk)
        piece.name = re.sub(r"_LOD0$", "", piece.name)
        piece.data.name = piece.name
        print(f"  {piece.name}: {sum(len(polygon.vertices) - 2 for polygon in piece.data.polygons)} triangles")
    path = output / f"{slug}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_image_format="AUTO", export_jpeg_quality=88, export_tangents=False, export_yup=True)
    mark_cutouts(path, cut_materials)
    print(f"  {path.stat().st_size / 1e6:.1f} MB, cut-outs: {sorted(cut_materials)}")


def main():
    arguments = sys.argv[sys.argv.index("--") + 1:]
    source, output = Path(arguments[0]), Path(arguments[1])
    output.mkdir(parents=True, exist_ok=True)
    for slug in arguments[2:] or RECIPES:
        process(slug, source, output)


main()
