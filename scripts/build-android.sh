#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
sdk=${ANDROID_HOME:-/root/Android/Sdk}
bt="$sdk/build-tools/35.0.0"
jar="$sdk/platforms/android-35/android.jar"
rev=$(git rev-parse HEAD)
out=${1:?diretório de saída}
mkdir -p "$out"
out=$(realpath "$out")
tmp=$(mktemp -d)
mkdir -p "$tmp/classes" "$tmp/dex" "$tmp/assets/game"
cp -a dist/. "$tmp/assets/game/"
printf '%s\n' "$rev" > "$tmp/assets/game/revision.txt"
"$bt/aapt" package -f -M android/AndroidManifest.xml -A "$tmp/assets" -I "$jar" -F "$tmp/game.apk"
javac -encoding UTF-8 -source 8 -target 8 -classpath "$jar" -d "$tmp/classes" android/src/*.java
(cd "$tmp/classes" && jar cf "$tmp/classes.jar" .)
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp/classes.jar"
(cd "$tmp/dex" && zip -q "$tmp/game.apk" classes.dex)
"$bt/zipalign" -f 4 "$tmp/game.apk" "$tmp/aligned.apk"
: "${DEFCON_KEYSTORE:?}" "${DEFCON_KEY_PASS:?}"
"$bt/apksigner" sign --ks "$DEFCON_KEYSTORE" --ks-pass env:DEFCON_KEY_PASS --out "$out/defcon-1.apk" "$tmp/aligned.apk"
"$bt/apksigner" verify --verbose "$out/defcon-1.apk"
