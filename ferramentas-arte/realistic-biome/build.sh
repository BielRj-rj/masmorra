#!/bin/sh
# Rebuilds client-godot/assets/biomes/realistic from the CC0 Poly Haven sources.
# Run: BLENDER=/path/to/blender ./build.sh <source_dir>   [REBUILD=1 redoes every model] (needs about 400 MB there, python3 and ImageMagick)
set -e
here=$(cd "$(dirname "$0")" && pwd)
source_dir=$1
output="$here/../../client-godot/assets/biomes/realistic"
python3 "$here/fetch_polyhaven.py" "$source_dir"
if [ ! -f "$source_dir/.recompressed" ]; then # the originals are nearly lossless; the game does not need that
	find "$source_dir" -path "*/textures/*.jpg" -exec mogrify -quality 84 {} +
	touch "$source_dir/.recompressed"
fi
for gltf in "$source_dir"/*/*.gltf; do # one Blender per model: the trees need about 4 GB of memory each
	slug=$(basename "$gltf" .gltf)
	[ "$output/models/$slug.glb" -nt "$here/optimize_models.py" ] && [ -z "$REBUILD" ] && continue
	"${BLENDER:-blender}" -b --python-exit-code 1 --python "$here/optimize_models.py" -- "$source_dir" "$output/models" "$slug"
done
"$here/pack_ground.sh" "$source_dir/ground" "$output/ground"
mkdir -p "$output/sky"
cp "$source_dir"/sky/*.hdr "$output/sky/"
python3 "$here/tune_imports.py" "$output"
