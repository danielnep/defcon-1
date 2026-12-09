#!/usr/bin/env bash
# Reproducible APK + AAB from a clean tracked revision. Existing signing identity only.
set -Eeuo pipefail
umask 077
cd "$(dirname "$0")/.."
test -z "$(git status --porcelain --untracked-files=no)" || { echo 'Commit tracked changes before packaging'; exit 1; }
sdk=${ANDROID_SDK_ROOT:-${ANDROID_HOME:-/root/Android/Sdk}}
bt="$sdk/build-tools/36.0.0"
jar="$sdk/platforms/android-36/android.jar"
bundle=${HORIZON_BUNDLETOOL_JAR:-/opt/horizon-android/bin/bundletool-all-1.18.3.jar}
rev=$(git rev-parse HEAD)
out=${1:?diretório de saída}
: "${DEFCON_KEYSTORE:?}" "${DEFCON_KEY_PASS_FILE:?}" "${DEFCON_KEY_ALIAS:?}" "${DEFCON_CERT_SHA256:?}"
test -f "$DEFCON_KEYSTORE";test -f "$DEFCON_KEY_PASS_FILE";test -f "$bundle"
mkdir -p "$out";out=$(realpath "$out")
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/classes" "$tmp/dex" "$tmp/assets/game" "$tmp/module/manifest" "$tmp/module/dex" "$tmp/release"
cp -a dist/. "$tmp/assets/game/"
printf '%s\n' "$rev" > "$tmp/assets/game/revision.txt"
sed -i "s/__DEFCON_BUILD_REVISION__/$rev/g" "$tmp/assets/game/index.html"
read -r package version target < <(python3 - <<'PY'
import xml.etree.ElementTree as E
r=E.parse('android/AndroidManifest.xml').getroot(); ns='{http://schemas.android.com/apk/res/android}'
print(r.get('package'),r.get(ns+'versionCode'),r.find('uses-sdk').get(ns+'targetSdkVersion'))
PY
)
test "$target" -ge 36
javac -encoding UTF-8 -source 8 -target 8 -classpath "$jar" -d "$tmp/classes" android/src/*.java
(cd "$tmp/classes" && jar cf "$tmp/classes.jar" .)
"$bt/d8" --min-api 26 --lib "$jar" --output "$tmp/dex" "$tmp/classes.jar"
"$bt/aapt2" link -o "$tmp/game.apk" --manifest android/AndroidManifest.xml -I "$jar" -A "$tmp/assets" --min-sdk-version 26 --target-sdk-version "$target"
(cd "$tmp/dex" && zip -q "$tmp/game.apk" classes.dex)
"$bt/zipalign" -f -P 16 4 "$tmp/game.apk" "$tmp/aligned.apk"
"$bt/apksigner" sign --ks "$DEFCON_KEYSTORE" --ks-key-alias "$DEFCON_KEY_ALIAS" --ks-pass "file:$DEFCON_KEY_PASS_FILE" --v4-signing-enabled false --out "$tmp/release/defcon-1.apk" "$tmp/aligned.apk"
"$bt/zipalign" -c -P 16 4 "$tmp/release/defcon-1.apk"
"$bt/aapt2" link --proto-format -o "$tmp/proto.apk" --manifest android/AndroidManifest.xml -I "$jar" -A "$tmp/assets" --min-sdk-version 26 --target-sdk-version "$target"
unzip -q "$tmp/proto.apk" -d "$tmp/proto"
cp "$tmp/proto/AndroidManifest.xml" "$tmp/module/manifest/"
cp "$tmp/dex/classes.dex" "$tmp/module/dex/"
cp -a "$tmp/proto/assets" "$tmp/module/"
if test -f "$tmp/proto/resources.pb";then cp "$tmp/proto/resources.pb" "$tmp/module/";fi
(cd "$tmp/module" && zip -qr "$tmp/base.zip" .)
java -jar "$bundle" build-bundle --modules="$tmp/base.zip" --output="$tmp/unsigned.aab"
jarsigner -keystore "$DEFCON_KEYSTORE" -storepass:file "$DEFCON_KEY_PASS_FILE" -signedjar "$tmp/release/defcon-1.aab" "$tmp/unsigned.aab" "$DEFCON_KEY_ALIAS"
horizon-android-release-check "$tmp/release/defcon-1.apk" "$tmp/release/defcon-1.aab" --cert-sha256 "$DEFCON_CERT_SHA256" --package "$package" --version-code "$version" --min-target 36 --bundletool "$bundle"
python3 - "$tmp/release" "$rev" <<'PY'
import sys,zipfile,pathlib
out,rev=pathlib.Path(sys.argv[1]),sys.argv[2]
with zipfile.ZipFile(out/'defcon-1.apk') as a,zipfile.ZipFile(out/'defcon-1.aab') as b:
 files=[n for n in a.namelist() if n.startswith('assets/game/') and not n.endswith('/')]
 other=[n[5:] for n in b.namelist() if n.startswith('base/assets/game/') and not n.endswith('/')]
 assert set(files)==set(other) and len(files)>50
 for n in files: assert a.read(n)==b.read('base/'+n),n
 assert a.read('assets/game/revision.txt').decode().strip()==rev
 assert a.read('assets/game/earth-rotation.webp')[:4]==b'RIFF'
 print('EMBEDDED_RUNTIME_MATCH',len(files),rev)
PY
(cd "$tmp/release" && sha256sum defcon-1.apk defcon-1.aab > SHA256SUMS)
printf '%s\n' "$rev" > "$tmp/release/revision.txt"
# Do not overwrite previous builds. Publish only after external authorization/checks.
for f in defcon-1.apk defcon-1.aab SHA256SUMS revision.txt;do test ! -e "$out/$f";done
for f in defcon-1.apk defcon-1.aab SHA256SUMS revision.txt;do mv "$tmp/release/$f" "$out/$f";done
echo "BUILD_VALIDATED $rev"
