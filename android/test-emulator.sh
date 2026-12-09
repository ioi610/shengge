#!/usr/bin/env bash
set -euo pipefail
capture() {
  result=$?
  mkdir -p app/build/reports/device
  adb pull /sdcard/Android/data/app.shengge.mobile/files/android-home.png app/build/reports/device/ >/dev/null 2>&1 || true
  adb logcat -d -s AndroidRuntime Shengge-ASR > app/build/reports/device/logcat.txt || true
  exit "$result"
}
trap capture EXIT
./gradlew --no-daemon connectedDebugAndroidTest
