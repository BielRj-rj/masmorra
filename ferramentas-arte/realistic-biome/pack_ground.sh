#!/bin/sh
# Ground textures for the game: 2K color, 1K normal, and one 1K map with occlusion (R), roughness (G) and height (B).
# Run: pack_ground.sh <source_dir>/ground <output_dir>
set -e
mkdir -p "$2"
for color in "$1"/*_diffuse.jpg; do
	name=$(basename "$color" _diffuse.jpg)
	convert "$color" -quality 88 "$2/${name}_color.jpg"
	convert "$1/${name}_normal.jpg" -resize 1024x1024 -quality 92 "$2/${name}_normal.jpg"
	convert \( "$1/${name}_arm.jpg" -resize 1024x1024 -channel R -separate \) \( "$1/${name}_arm.jpg" -resize 1024x1024 -channel G -separate \) \
		\( "$1/${name}_height.jpg" -resize 1024x1024 -colorspace Gray -normalize \) -set colorspace sRGB -combine -quality 90 "$2/${name}_surface.jpg"
done
