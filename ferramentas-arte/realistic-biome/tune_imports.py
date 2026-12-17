"""Sets how Godot imports the biome's textures; run it after the editor created the .import files, then import again.

- Ground: video-memory compression and mipmaps (the engine's default for loose pictures is neither).
- Leaf cut-outs: mipmaps keep the same leaf coverage, so crowns and grass do not thin out with distance.
Run: python3 tune_imports.py <client-godot/assets/biomes/realistic>
"""
import re
import sys
from pathlib import Path

GROUND = {"compress/mode": "2", "mipmaps/generate": "true", "detect_3d/compress_to": "0"}
CUTOUT = {"mipmaps/preserve_alpha_test_coverage": "true", "mipmaps/alpha_test_threshold": "0.35"}


def update(path, settings):
    text = path.read_text()
    for key, value in settings.items():
        text = re.sub(rf"^{re.escape(key)}=.*$", f"{key}={value}", text, flags=re.M)
    path.write_text(text)


def main():
    root = Path(sys.argv[1])
    for path in (root / "ground").glob("*.jpg.import"):
        update(path, GROUND | ({"compress/normal_map": "1"} if "_normal" in path.name else {}))
    for path in (root / "models").glob("*_color.png.import"):
        update(path, CUTOUT)


if __name__ == "__main__":
    main()
