#!/bin/bash
# roda um script no Blender: bash 3d/r.sh rosto.py [args]
cd "$(dirname "$0")"; B=${BLENDER:-/e/moveis/.blender/blender-5.3.1-windows-x64/blender.exe}
f=$1; shift; timeout ${T:-100} "$B" -b --factory-startup -P "$f" -- "$@" 2>&1 </dev/null | grep -vE "^Fra|WARN|Saved|^$|Blender (5|quit)|^Baking"
