#!/usr/bin/env bash
# Rebuilds the "planar" playable body ("Estilizado Planar (PBR leve)") and its clothes from the Quaternius ones (planar_sculpt.py).
# Usage: BLENDER=<blender> ./planar_variant.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
assets="$here/../../client-godot/assets"
models="$assets/model_studio/models"
sculpt() { "${BLENDER:-blender}" -b --factory-startup -P "$here/blender/planar_sculpt.py" -- "$@" 2>&1 | grep -E 'PLANAR|Error'; }

mkdir -p "$models/heroi_masculino_planar"
cp "$models/heroi_masculino_quaternius/"{report,slots}.json "$models/heroi_masculino_planar/"
jq '.name="Estilizado Planar" | .style="planar"' "$models/heroi_masculino_quaternius/meta.json" > "$models/heroi_masculino_planar/meta.json"
worn="$assets/characters/wearables_quaternius"
shirt="$worn/Torso/campones_torso.glb" trousers="$worn/Legs/campones_legs.glb" boots="$worn/Feet/campones_feet.glb"
sculpt "$models/heroi_masculino_quaternius/model.glb" "$models/heroi_masculino_planar/model.glb" --beside "$shirt" "$trousers" "$boots"
sculpt_piece() { # <slot/slug> [planar_sculpt.py options]
  mkdir -p "$assets/characters/wearables_planar/$(dirname "$1")"
  cp "$worn/$1.json" "$assets/characters/wearables_planar/$1.json"
  sculpt "$worn/$1.glb" "$assets/characters/wearables_planar/$1.glb" "${@:2}"
}
sculpt_piece Torso/campones_torso --crease 58 --inflate 0.0025 --tuck 0.004 --sash 1.0 1.15 --beside "$trousers"
sculpt_piece Legs/campones_legs --crease 58 --inflate 0.002 --beside "$shirt" "$boots"
sculpt_piece Feet/campones_feet --crease 58 --inflate 0.002 --beside "$trousers"
sculpt_piece Hair/cabelo_repartido --triangles 900 --crease 34
sculpt_piece Hair/cabelo_raspado --crease 34 # worn under the hood
# Leather and buckles of the ranger's pieces are told apart at runtime by the texture's ORM map (planar_matte.gdshader).
# His other pieces come from planar_loose_parts.sh, with all their triangles.
sculpt_piece Legs/patrulheiro_legs --crease 58 --inflate 0.002 --beside "$worn/Torso/patrulheiro_torso.glb" "$worn/Feet/patrulheiro_feet.glb"
