#!/usr/bin/env bash
# Rigid pieces of the Modular Warrior (CC BY 4.0, CH0SAN) hung on the hero's bones. See rigid_piece.py.
# Usage: BLENDER=<blender> ./rigid_pieces.sh
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
assets="$here/../../client-godot/assets"
out="$assets/characters/rigid_pieces"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
run() { "${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P "$@" 2>&1 | grep -E 'RIGID|PLANAR|Error'; }
mkdir -p "$out"
run "$here/rigid_piece.py" -- "$here/characters.json" modular_warrior "$here/../assets-teste" \
  "$assets/model_studio/models/heroi_masculino_planar/model.glb" Shoulder.I.001 DEF-upper_arm upperarm "$work" steel_pauldron
for side in l r; do
  run "$here/../model-studio/blender/planar_sculpt.py" -- "$work/steel_pauldron_$side.glb" "$out/steel_pauldron_$side.glb" --crease 50
done
