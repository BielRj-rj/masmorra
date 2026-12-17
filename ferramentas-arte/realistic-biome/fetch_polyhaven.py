"""Downloads the CC0 Poly Haven sources of the realistic biome (models, ground textures and sky).

Run: python3 fetch_polyhaven.py <source_dir>
Files already downloaded are kept, so it can be run again after editing the lists.
"""
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

API = "https://api.polyhaven.com/files/"
HEADERS = {"User-Agent": "asset-fetch/1.0"}
RESOLUTION = "1k"
MODELS = [
    "fir_sapling_medium", "tree_small_02", "island_tree_01", "fern_02", "shrub_01", "shrub_04", "nettle_plant",
    "weed_plant_02", "dandelion_01", "celandine_01", "grass_medium_01", "grass_medium_02", "rock_moss_set_01",
    "rock_moss_set_02", "boulder_01", "tree_stump_01", "dead_tree_trunk_02", "modular_fort_01", "gothic_statue",
    "wooden_barrels_01", "wooden_crate_02",
]
TEXTURES = ["leafy_grass", "brown_mud_leaves_01", "forest_ground_04", "mossy_cobblestone"]
TEXTURE_RESOLUTION = "2k"
TEXTURE_MAPS = {"Diffuse": "diffuse", "nor_gl": "normal", "arm": "arm", "Displacement": "height"}
SKY = "kloofendal_48d_partly_cloudy_puresky"


def read_json(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as response:
        return json.load(response)


def download(url, target):
    if target.exists():
        return
    target.parent.mkdir(parents=True, exist_ok=True)
    partial = target.with_suffix(target.suffix + ".part")
    with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=600) as response:
        with open(partial, "wb") as out:
            while chunk := response.read(1 << 20):
                out.write(chunk)
    partial.rename(target)


def model_downloads(slug, root):
    files = read_json(API + slug)
    gltf = files["gltf"][RESOLUTION]["gltf"]
    yield gltf["url"], root / slug / f"{slug}.gltf"
    for relative, entry in gltf["include"].items():
        yield entry["url"], root / slug / relative
    for name, maps in files.items():  # leaf cut-outs are a separate map; the glTF does not reference them
        if name.lower().endswith("alpha"):
            yield maps[RESOLUTION]["png"]["url"], root / slug / "textures" / f"{name}.png"


def texture_downloads(slug, root):
    files = read_json(API + slug)
    for source_map, name in TEXTURE_MAPS.items():
        yield files[source_map][TEXTURE_RESOLUTION]["jpg"]["url"], root / "ground" / f"{slug}_{name}.jpg"


def main():
    root = Path(sys.argv[1])
    jobs = [(read_json(API + SKY)["hdri"]["2k"]["hdr"]["url"], root / "sky" / f"{SKY}.hdr")]
    for slug in MODELS:
        jobs += model_downloads(slug, root)
    for slug in TEXTURES:
        jobs += texture_downloads(slug, root)
    with ThreadPoolExecutor(8) as pool:
        for job in [pool.submit(download, *job) for job in jobs]:
            job.result()
    print(f"{len(jobs)} files ready in {root}")


if __name__ == "__main__":
    main()
