"""Renders the style guide sprites: the same hero in several art styles and themes.

Usage (from the repo root): python3 ferramentas-arte/sprite-forge/style_guide.py [variant ...]
With variant names (e.g. style_chibi theme_fey_grove) only those are rendered again.
Writes docs/visao/guia-de-estilos/sprites/<variant>/ and sprites/catalog.js.
"""
import copy
import json
import pathlib
import shutil
import subprocess
import sys

TOOL_DIR = pathlib.Path(__file__).resolve().parent
REPO = TOOL_DIR.parent.parent
GAME = REPO / "client-godot"
GUIDE_SPRITES = REPO / "docs/visao/guia-de-estilos/sprites"
RECIPE_DIR = GAME / "tools/sprite_forge/output/style_guide_recipes"
ACTIONS = ["idle", "run", "attack_1", "attack_3"]
PREVIEW_ROW = 1  # three-quarter view, facing down-right
BASE_PIXELS_PER_METER = 96

DEFAULT_PALETTE = {
    "cloth": "#2f4a80", "trim": "#2b2f45", "cape": "#b3202c", "hair": "#7a4426",
    "steel": "#cfdcec", "gold": "#d8a53c", "trail": "#49a8ff", "pauldron": "#dfe8f5",
}

STYLES = {
    "cel": {},
    "painted": {"outline_width": 0, "style": {"shade_softness": 0.2, "rim_strength": 0.6, "shade_color": "#8f7f9c"}},
    "ink": {"outline_width": 0.022, "style": {"shade_color": "#38324f", "rim_strength": 0.0, "saturation": 1.25, "outline_color": "#05030a"}},
    "pixel_hd": {"pixels_per_meter": 32, "supersampling": 1, "hard_alpha": True, "color_levels": 10, "outline_width": 0.03},
    "pixel_retro": {"pixels_per_meter": 24, "supersampling": 1, "hard_alpha": True, "color_levels": 7, "outline_width": 0.042, "style": {"saturation": 1.2}},
    "neon": {"outline_width": 0.016, "palette": {"trail": "#ff2bd6"},
             "style": {"brightness": 0.38, "saturation": 0.6, "outline_color": "#3df2ff", "rim_color": "#ff3df2", "rim_strength": 1.1}},
    "flat": {"outline_width": 0, "style": {"flat_shading": 1.0, "texture_blur": 5.0, "saturation": 1.3, "shade_color": "#8a7ab0", "rim_strength": 0.0}},
    "anime": {"outline_width": 0.007, "bone_scales": {"Head": 1.12},
              "palette": {"hair": "#e8622e", "cape": "#e8344a", "trail": "#7fd8ff"},
              "style": {"brightness": 1.3, "saturation": 1.3, "texture_blur": 2.5, "shade_color": "#c8a0cc", "rim_color": "#ffffff", "rim_strength": 1.0, "outline_color": "#4a2838"}},
    "cartoon": {"outline_width": 0.024, "bone_scales": {"Head": 1.4, "hand_l": 1.35, "hand_r": 1.35, "foot_l": 1.2, "foot_r": 1.2},
                "style": {"saturation": 1.4, "brightness": 1.08, "shade_color": "#5e4c96", "rim_strength": 0.0, "outline_color": "#000000"}},
    "watercolor": {"outline_width": 0.005, "style": {"shade_softness": 0.35, "saturation": 0.62, "brightness": 1.3, "texture_blur": 3.0, "shade_color": "#c4bcd4",
                                                     "rim_strength": 0.25, "outline_color": "#5a3e2e"}},
    "noir": {"outline_width": 0.016, "palette": {"hair": "#8a8a8a", "gold": "#9a9a9a", "trail": "#ffffff", "cape": "#d4121e", "pauldron": "#d0d0d0"},
             "style": {"saturation": 0.0, "shade_color": "#2c2c34", "rim_color": "#ffffff", "rim_strength": 0.5, "outline_color": "#000000"}},
    "chibi": {"outline_width": 0.014, "bone_scales": {"Head": 1.85, "hand_l": 1.25, "hand_r": 1.25}},
}

THEMES = {
    "valdoria": ({}, {}),
    "ashen_crown": ({"cloth": "#3a2b2b", "trim": "#1e1a1f", "cape": "#5b1020", "hair": "#2a201c", "steel": "#a8a39a",
                     "gold": "#8f6a2f", "trail": "#ff6a2a", "pauldron": "#7d7770"},
                    {"shade_color": "#5c4a5a", "rim_color": "#ff9a4a", "rim_strength": 0.55, "saturation": 0.8}),
    "marble_pantheon": ({"cloth": "#e6dcc4", "trim": "#5e4326", "cape": "#1f6f78", "hair": "#2b1d14", "steel": "#f1ead8",
                         "gold": "#e8b93c", "trail": "#7fe7ff", "pauldron": "#e8b93c"},
                        {"shade_color": "#8a86a8", "rim_color": "#fff1c4", "rim_strength": 0.5}),
    "fey_grove": ({"cloth": "#2c5e4a", "trim": "#23303a", "cape": "#6a3fa0", "hair": "#c9d6e8", "steel": "#bfe9d8",
                   "gold": "#9fd3c0", "trail": "#9dff7a", "pauldron": "#a4c8ba"},
                  {"shade_color": "#4e5c86", "rim_color": "#9dffcf", "rim_strength": 0.6}),
    "winter_frontier": ({"cloth": "#5a6b7a", "trim": "#3b3530", "cape": "#8c2f2a", "hair": "#d8b56a", "steel": "#e3eef7",
                         "gold": "#b9a27a", "trail": "#bfe8ff", "pauldron": "#eef3f7"},
                        {"shade_color": "#7f8fb3", "rim_color": "#e4f6ff", "rim_strength": 0.5, "saturation": 0.85}),
    "runic_gears": ({"cloth": "#2e5a5a", "trim": "#3a2a20", "cape": "#2b2b33", "hair": "#1d1d1d", "steel": "#c7c0b0",
                     "gold": "#c9862f", "trail": "#3dffd0", "pauldron": "#c9862f"},
                    {"shade_color": "#5f5470", "rim_color": "#ffc070", "rim_strength": 0.45}),
    "enchanted_sertao": ({"cloth": "#b5532a", "trim": "#4a3424", "cape": "#1f6b45", "hair": "#1a1210", "steel": "#d9d2c3",
                          "gold": "#f2c230", "trail": "#ffd34a", "pauldron": "#c9a46a"},
                         {"shade_color": "#7a5a78", "rim_color": "#ffcf7a", "rim_strength": 0.5, "saturation": 1.1}),
    "neon_district": ({"cloth": "#1b1b2a", "trim": "#2a1f3a", "cape": "#ff2a6d", "hair": "#3dd6ff", "steel": "#d0f8ff",
                       "gold": "#c0c8d8", "trail": "#00f0ff", "pauldron": "#c0c8d8"},
                      {"shade_color": "#3a2a6a", "rim_color": "#ff2a9d", "rim_strength": 0.9}),
    "synth_horizon": ({"cloth": "#2b1a4a", "trim": "#1a1030", "cape": "#ff6ad5", "hair": "#ffd36a", "steel": "#e0d0ff",
                       "gold": "#ffb347", "trail": "#ff6ad5", "pauldron": "#e0d0ff"},
                      {"shade_color": "#5a2a7a", "rim_color": "#29e0ff", "rim_strength": 0.8}),
    "solar_garden": ({"cloth": "#3f8f5a", "trim": "#6b5a3a", "cape": "#f2b33a", "hair": "#6a3a20", "steel": "#e8f2e0",
                      "gold": "#c9a24a", "trail": "#8fff9a", "pauldron": "#e8f2e0"},
                     {"shade_color": "#7a8a9a", "rim_color": "#fff0b0", "rim_strength": 0.5}),
    "scorched_earth": ({"cloth": "#6b5a42", "trim": "#3a3228", "cape": "#8a6a3a", "hair": "#3a2a1c", "steel": "#9a9488",
                        "gold": "#7a6a4a", "trail": "#ffb070", "pauldron": "#8a8478"},
                       {"shade_color": "#6a5a50", "rim_color": "#ffb070", "rim_strength": 0.4, "saturation": 0.75}),
    "lost_orbit": ({"cloth": "#d8dde6", "trim": "#3a4250", "cape": "#e85a2a", "hair": "#2a1d14", "steel": "#bfe6ff",
                    "gold": "#9ab0c8", "trail": "#7ab8ff", "pauldron": "#e8edf3"},
                   {"shade_color": "#4a5a8a", "rim_color": "#8ad0ff", "rim_strength": 0.6}),
}


def build_recipe(base, palette, recipe_overrides, material_style):
    recipe = copy.deepcopy(base)
    colors = {**DEFAULT_PALETTE, **palette}
    for part in recipe["parts"]:
        name = part["file"]
        if "Hair" in name:
            part["tint"] = colors["hair"]
        elif "Pauldron" in name:
            part["tint"] = colors["pauldron"]
        elif "Male_Ranger" in name:
            part["green_to"] = colors["cloth"] if ("Body." in name or "Arms." in name) else colors["trim"]
    recipe["cape"]["tint"] = colors["cape"]
    sword = recipe["sword"]
    sword["trail_color"] = colors["trail"]
    sword["steel"]["tint"] = colors["steel"]
    sword["gold"]["tint"] = colors["gold"]
    for key, value in recipe_overrides.items():
        if key not in ("style", "palette"):
            recipe[key] = value
    recipe["style"] = {**recipe_overrides.get("style", {}), **material_style}
    return recipe


def render(variant, recipe):
    RECIPE_DIR.mkdir(parents=True, exist_ok=True)
    recipe_path = RECIPE_DIR / f"{variant}.json"
    recipe_path.write_text(json.dumps(recipe, indent="\t"))
    out = GUIDE_SPRITES / variant
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    subprocess.run(["godot", "--path", str(GAME), "res://tools/sprite_forge/forge.tscn", "--", f"--recipe={recipe_path}", f"--only={','.join(ACTIONS)}",
                    f"--preview-row={PREVIEW_ROW}", f"--out={out}"], check=True, capture_output=True)
    manifest = json.loads((out / "manifest.json").read_text())
    (out / "manifest.json").unlink()
    animations = {name: {key: entry[key] for key in ("sheet", "frames", "seconds", "loop", "frameWidth", "frameHeight", "originX", "originY")}
                  for name, entry in manifest["animations"].items()}
    for entry in animations.values():
        entry["sheet"] = f"sprites/{variant}/{entry['sheet']}"
    print(variant, "ok")
    return {"pixelated": manifest["pixelated"], "scale": BASE_PIXELS_PER_METER / manifest["pixelsPerMeter"], "animations": animations}


def ai_illustration_entry():
    """The hero drawn by image AI in the Sprite Studio: 4x4 grid sheets of 256px cells, row 3 faces right."""
    out = GUIDE_SPRITES / "ai_illustration"
    out.mkdir(parents=True, exist_ok=True)
    for sheet in ("walk", "attack"):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(REPO / f"client-godot/assets/studio/hero_valdoria_{sheet}/sheet.png"),
                        "-vf", "crop=1024:256:0:768", "-quality", "88", str(out / f"{sheet}.webp")], check=True)
    cell = {"frameWidth": 256, "frameHeight": 256, "originX": 128, "originY": 246}
    return {
        "pixelated": False,
        "scale": 0.93,  # same on-screen height as the forged hero in the game
        "animations": {
            "idle": {**cell, "sheet": "sprites/ai_illustration/attack.webp", "frames": 1, "frameList": [3], "seconds": 1, "loop": True},
            "run": {**cell, "sheet": "sprites/ai_illustration/walk.webp", "frames": 4, "frameList": [0, 3, 1, 3], "seconds": 0.44, "loop": True},
            "attack_1": {**cell, "sheet": "sprites/ai_illustration/attack.webp", "frames": 4, "seconds": 0.3, "loop": False},
        },
    }


def main():
    base = json.loads((GAME / "assets/forge3d/recipes/valdoria_warrior.json").read_text())
    wanted = set(sys.argv[1:])
    catalog_file = GUIDE_SPRITES / "catalog.js"
    catalog = {"styles": {}, "themes": {}}
    if wanted and catalog_file.exists():
        catalog = json.loads(catalog_file.read_text().split("= ", 1)[1].rstrip(";\n"))
    for style, overrides in STYLES.items():
        if not wanted or f"style_{style}" in wanted:
            catalog["styles"][style] = render(f"style_{style}", build_recipe(base, overrides.get("palette", {}), overrides, {}))
    catalog["styles"]["ai_illustration"] = ai_illustration_entry()
    for theme, (palette, light) in THEMES.items():
        if not wanted or f"theme_{theme}" in wanted:
            catalog["themes"][theme] = render(f"theme_{theme}", build_recipe(base, palette, {}, light))
    (GUIDE_SPRITES / "catalog.js").write_text("// Generated by ferramentas-arte/sprite-forge/style_guide.py\nwindow.SPRITE_CATALOG = "
                                              + json.dumps(catalog, indent=1) + ";\n")


if __name__ == "__main__":
    main()
