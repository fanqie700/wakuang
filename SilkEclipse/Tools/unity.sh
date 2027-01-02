#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${1:-}" == serve ]]; then exec python3 -m http.server 8300 --bind 127.0.0.1 --directory Build/Web; fi
editor="${UNITY_EDITOR:-/Applications/Unity/Hub/Editor/6000.0.38f1/Unity.app/Contents/MacOS/Unity}"
[[ -x "$editor" ]] || { echo "找不到 Unity 6000.0.38f1。可通过 UNITY_EDITOR 指定已激活的编辑器。"; exit 2; }
mkdir -p Build
args=(-batchmode -projectPath "$PWD")
case "${1:-test}" in
test)
 for mode in EditMode PlayMode; do
   "$editor" "${args[@]}" -runTests -testPlatform "$mode" -testResults "$PWD/Build/$mode.xml" -logFile "$PWD/Build/$mode.log"
   test -s "Build/$mode.xml"
   python3 -c 'import sys, xml.etree.ElementTree as ET; r=ET.parse(sys.argv[1]).getroot(); sys.exit(0 if r.get("result") == "Passed" and int(r.get("passed",0)) else 1)' "Build/$mode.xml"
 done;;
web) "$editor" "${args[@]}" -quit -buildTarget WebGL -executeMethod SilkBuild.Web -logFile "$PWD/Build/Web.log"
     test -s Build/Web/index.html
     python3 -m zipfile -c Build/SilkEclipse-Web.zip Build/Web;;
mac) "$editor" "${args[@]}" -quit -buildTarget StandaloneOSX -executeMethod SilkBuild.Mac -logFile "$PWD/Build/Mac.log";;
*) echo "test | web | mac | serve"; exit 2;;
esac
