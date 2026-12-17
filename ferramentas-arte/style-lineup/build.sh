#!/usr/bin/env bash
# Builds the characters of the style line-up from the downloaded packs (../assets-teste, see its README).
# Usage: BLENDER=<blender> ./build.sh [id...]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
packs="$here/../assets-teste"
sculpt="$here/../model-studio/blender/planar_sculpt.py"
run() { "${BLENDER:-blender}" -b --factory-startup -P "$@" 2>&1 | grep -E 'NATIVE|PLANAR|Error'; }
mkdir -p "$packs/built"
for id in ${@:-$(jq -r keys_unsorted[] "$here/characters.json")}; do
  run "$here/native_character.py" -- "$here/characters.json" "$id" "$packs" "$packs/built/$id.raw.glb"
  run "$sculpt" -- "$packs/built/$id.raw.glb" "$packs/built/$id.glb" --crease 50
  rm "$packs/built/$id.raw.glb"
done
