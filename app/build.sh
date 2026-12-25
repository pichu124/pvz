#!/bin/bash
# Dựng app/giu-vuon.apk. Cần: ANDROID_HOME có platforms;android-35 và build-tools;35.0.0, JDK 17 trở lên, và khóa ký.
#
# Sửa game thì KHÔNG cần dựng lại: chạy `npm run ban` rồi gộp vào main, app tự tải bản mới.
# Chỉ dựng lại khi sửa vỏ app (thư mục này). Khi đó tăng versionCode và versionName trong AndroidManifest.xml trước.
#
# Khóa ký nằm ở app/khoa/ (không bao giờ đưa lên git): giu-vuon.jks và mat-khau.txt.
# Phải dùng đúng khóa cũ, nếu không Android sẽ không cho cài đè lên app đang có.
#
# Dựng bản để thử: NGUON=http://10.0.2.2:8080/ OUT=/tmp/thu.apk app/build.sh
set -euo pipefail
cd "$(dirname "$0")"
BT=${ANDROID_HOME:?chưa đặt ANDROID_HOME}/build-tools/35.0.0 JAR=$ANDROID_HOME/platforms/android-35/android.jar
[ -z "${NGUON:-}" ] || [ -n "${OUT:-}" ] || { echo "Bản thử cần OUT=... để không đè lên bản phát hành" >&2; exit 1; }
KEY=${KHOA:-khoa/giu-vuon.jks} PASS=${MAT_KHAU:-khoa/mat-khau.txt} OUT=${OUT:-$PWD/giu-vuon.apk}
[ -f "$KEY" ] && [ -f "$PASS" ] || { echo "Thiếu khóa ký: $KEY và $PASS" >&2; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT

node ../tools/ban.mjs --neu-doi
mkdir -p "$T/assets/web" "$T/classes" "$T/gen" "$T/dex"
cp ban.txt "$T/assets/"
(cd .. && tail -n +2 app/ban.txt | cut -d' ' -f3 | xargs cp --parents -t "$T/assets/web")

cp -r res "$T/res" && cp AndroidManifest.xml "$T/"
DEBUG=()
if [ -n "${NGUON:-}" ]; then # bản thử: tải từ máy này và cho soi bằng Chrome
  sed -i "s#https://raw[^<]*#$NGUON#" "$T/res/values/app.xml"
  sed -i 's#<application #<application android:usesCleartextTraffic="true" #' "$T/AndroidManifest.xml"
  DEBUG=(--debug-mode)
fi
"$BT/aapt2" compile --dir "$T/res" -o "$T/res.zip"
"$BT/aapt2" link -o "$T/app.apk" -I "$JAR" --manifest "$T/AndroidManifest.xml" --java "$T/gen" -A "$T/assets" --min-sdk-version 25 --target-sdk-version 35 "${DEBUG[@]}" "$T/res.zip"
javac -encoding UTF-8 -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d "$T/classes" $(find src "$T/gen" -name '*.java')
"$BT/d8" --release --min-api 25 --lib "$JAR" --output "$T/dex" $(find "$T/classes" -name '*.class')
(cd "$T/dex" && zip -q "$T/app.apk" classes.dex)
"$BT/zipalign" -f 4 "$T/app.apk" "$T/aligned.apk"
"$BT/apksigner" sign --ks "$KEY" --ks-pass "file:$PASS" --out "$OUT" "$T/aligned.apk"
rm -f "$OUT.idsig"

if [ "$OUT" = "$PWD/giu-vuon.apk" ]; then # app đang cài đọc file này để biết có vỏ mới
  CODE=$(grep -o 'versionCode="[0-9]*"' AndroidManifest.xml | tr -dc 0-9)
  echo "$CODE $(sha256sum giu-vuon.apk | cut -d' ' -f1) $(stat -c %s giu-vuon.apk) app/giu-vuon.apk" > apk.txt
fi
echo "Xong: $OUT ($(stat -c %s "$OUT") byte)"
