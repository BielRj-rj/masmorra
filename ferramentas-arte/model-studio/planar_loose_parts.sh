#!/usr/bin/env bash
# The Quaternius outfit pack's parts as separate wearables of the planar body, to mix them across outfits
# (PlayerBody.PLANAR_OUTFITS). The free edition of the pack only has the peasant and the ranger.
# Each part is fitted to the body from the pack file with all its triangles (the Model Studio's slot budget would
# decimate the bracers and boots), then gets the same look as the other clothes (planar_sculpt.py).
# Usage: BLENDER=<blender> ./planar_loose_parts.sh [slug...]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
assets="$here/../../client-godot/assets"
planar="$assets/characters/wearables_planar"
ranger_pack=".sources/packs/0f118175eb48387e.glb"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
blender() { "${BLENDER:-blender}" -b --factory-startup --python-exit-code 1 -P "$@" 2>&1 | grep -E 'PLANAR|Error' || true; }

# slot | slug | name | meshes | base slots it replaces
parts=(
  "Torso|ranger_vest|Colete|Male_Ranger_Body,Male_Ranger_Arms|Torso"
  "Accessory|ranger_belts|Cintos|Male_Ranger_Body_Belts|"
  "Accessory|ranger_harness|Cintos e Ombreira|Male_Ranger_Body_Belts,Male_Ranger_Acc_Pauldron|"
  "Hands|ranger_bracers|Braçadeiras|Male_Ranger_Arms_Bracer|"
  "Feet|ranger_boots|Botas de Fivela|Male_Ranger_Feet_Boots|Feet"
  "Head|ranger_hood|Capuz|Male_Ranger_Head_Hood|"
)
# slug -> planar_sculpt.py options; the neighbours it is worn with shade it where they meet
options_for() {
  case "$1" in
    ranger_vest) echo "--inflate 0.002 --bare-hands --beside $planar/Legs/patrulheiro_legs.glb" ;;
    ranger_belts|ranger_harness) echo "--inflate 0.003" ;;
    ranger_bracers) echo "--inflate 0.003" ;;
    ranger_boots) echo "--inflate 0.002 --beside $planar/Legs/patrulheiro_legs.glb" ;;
    ranger_hood) echo "--inflate 0.002" ;;
  esac
}

for part in "${parts[@]}"; do
  IFS='|' read -r slot slug name meshes replaces <<< "$part"
  if [ $# -gt 0 ] && [[ " $* " != *" $slug "* ]]; then continue; fi
  mkdir -p "$planar/$slot"
  blender "$here/blender/fit_wearable.py" -- --base "$assets/model_studio/models/heroi_masculino_quaternius/model.glb" \
    --input "$assets/characters/wearables/$ranger_pack" --output "$work/$slug.glb" --slot "$slot" --fit-mode rig \
    --meshes "$meshes" --source-body "$here/rig_templates/quaternius_male.glb" --max-triangles 1000000 --report "$work/$slug.json"
  blender "$here/blender/planar_sculpt.py" -- "$work/$slug.glb" "$planar/$slot/$slug.glb" --crease 58 $(options_for "$slug")
  jq -n --arg slot "$slot" --arg slug "$slug" --arg name "$name" --arg meshes "$meshes" --arg replaces "$replaces" --arg pack "$ranger_pack" \
    --slurpfile report "$work/$slug.json" '{name: $name, slug: $slug, slot: $slot, gender: "m", isHair: false,
      hidesBaseSlots: (if $replaces == "" then [] else [$replaces] end), hidesWornSlots: [],
      source: {file: $pack, meshes: $meshes, sourceBody: "quaternius_male"}, report: $report[0]}' > "$planar/$slot/$slug.json"
  echo "$slot/$slug: $(jq -r '"\(.report.triangles_before) -> \(.report.triangles_after) triangles, hides \(.hidesBaseSlots)"' "$planar/$slot/$slug.json")"
done
