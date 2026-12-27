#!/bin/sh
# Rebuild every generated asset. $1 = unzipped MakeHuman CC0 asset pack. Needs Blender with the MPFB extension.
set -e; B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
"$B" -b -P tools/build_player.py -- "$1" raw/player.glb
"$B" -b raw/player.blend -P tools/author_moves.py -- raw/moves.glb raw/player_rig.blend
python tools/retarget.py raw/player.glb raw/bvh tools/clips.json public/assets raw/moves.glb
mv raw/player.glb public/assets/player.glb
