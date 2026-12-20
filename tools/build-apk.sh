#!/usr/bin/env bash
# Compila dist/hogwarts-hotel.apk offline: aapt2 + javac + d8 + zip + zipalign + apksigner.
# Ferramentas Android vem do prefixo Termux e do android.jar (API 36); java/javac/keytool do JDK 17.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
T="${TERMUX_PREFIX:-/tmp/opencode/prefix/data/data/com.termux/files/usr}"
# API 30: o aapt2 do Termux nao le o resources.arsc das plataformas 35/36 ("failed to load include path")
ANDROID_JAR="${ANDROID_JAR:-/tmp/opencode/platform30/android.jar}"
TP="$T/lib:/data/data/com.termux/files/usr/lib"
BUILD="$ROOT/build/apk"
OUT="$ROOT/dist/hogwarts-hotel.apk"
KS="$ROOT/android/hogwarts.keystore"
KS_PASS="hogwartshotel"
KS_ALIAS="hogwarts"

aapt2() { LD_LIBRARY_PATH="$TP" "$T/bin/aapt2" "$@"; }
zipalign() { LD_LIBRARY_PATH="$TP" "$T/bin/zipalign" "$@"; }

for f in "$ROOT/android/AndroidManifest.xml" "$ANDROID_JAR" "$T/bin/aapt2" "$T/bin/zipalign" "$T/share/java/d8.jar" "$T/share/java/apksigner.jar"; do
  [ -e "$f" ] || { echo "faltando: $f" >&2; exit 1; }
done
[ -f "$ROOT/web/game.js" ] || (cd "$ROOT" && npm run build)

rm -rf "$BUILD"
mkdir -p "$BUILD/res" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$BUILD/assets" "$ROOT/dist/web"

# --- assets do jogo (sem sourcemap) ---
cp "$ROOT/web/index.html" "$ROOT/web/styles.css" "$ROOT/web/game.js" "$BUILD/assets/"
cp -r "$ROOT/web/fonts" "$BUILD/assets/fonts"

# --- recursos + manifest + assets -> base.apk e R.java ---
aapt2 compile --dir "$ROOT/android/res" -o "$BUILD/res.zip"
aapt2 link -o "$BUILD/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$ROOT/android/AndroidManifest.xml" \
  --java "$BUILD/gen" \
  -A "$BUILD/assets" \
  "$BUILD/res.zip"

# --- compila Java e converte para DEX ---
find "$BUILD/gen" "$ROOT/android/java" -name '*.java' | sort > "$BUILD/sources.txt"
mapfile -t JAVA_SRC < "$BUILD/sources.txt"
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$BUILD/classes" "${JAVA_SRC[@]}"
find "$BUILD/classes" -name '*.class' | sort > "$BUILD/classes.txt"
mapfile -t CLASSES < "$BUILD/classes.txt"
java -cp "$T/share/java/d8.jar" com.android.tools.r8.D8 \
  --min-api 24 --lib "$ANDROID_JAR" --output "$BUILD/dex" "${CLASSES[@]}"

# --- empacota, alinha e assina ---
python3 "$ROOT/tools/merge_apk.py" "$BUILD/base.apk" "$BUILD/dex/classes.dex" "$BUILD/assets" "$BUILD/unsigned.apk"
zipalign -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" \
    -alias "$KS_ALIAS" -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Hogwarts Hotel, OU=Fan Game, O=Hogwarts Hotel, L=Hogsmeade, C=BR" >/dev/null 2>&1
fi

java -jar "$T/share/java/apksigner.jar" sign \
  --ks "$KS" --ks-key-alias "$KS_ALIAS" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" \
  --out "$OUT" "$BUILD/aligned.apk"
rm -f "$OUT.idsig"

echo "== verificacao =="
java -jar "$T/share/java/apksigner.jar" verify --verbose --print-certs "$OUT" | sed -n '1,12p'
zipalign -c -v 4 "$OUT" >/dev/null && echo "zipalign: OK"
aapt2 dump badging "$OUT" | grep -E "^(package|sdkVersion|targetSdkVersion|application-label|launchable-activity|uses-permission)" || true
ls -la "$OUT"

# --- copia web jogavel para dist/web ---
cp "$ROOT/web/index.html" "$ROOT/web/styles.css" "$ROOT/web/game.js" "$ROOT/web/game.js.map" "$ROOT/dist/web/"
rm -rf "$ROOT/dist/web/fonts"
cp -r "$ROOT/web/fonts" "$ROOT/dist/web/fonts"
echo "web: $ROOT/dist/web/index.html"
