#!/bin/bash
# Kiểm phần tự cập nhật bằng Java thường, không cần máy Android.
set -e
cd "$(dirname "$0")"
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
SRC=src/io/github/pichu124/giuvuon
javac -encoding UTF-8 -Xlint:-deprecation -d "$OUT" $SRC/FileList.java $SRC/Updater.java test/UpdaterTest.java 2> >(grep -Ev '^(Picked up|Note:)' >&2)
java -Dstdout.encoding=UTF-8 -Dfile.encoding=UTF-8 -cp "$OUT" io.github.pichu124.giuvuon.UpdaterTest 2> >(grep -Ev '^(Picked up|Note:)' >&2)
