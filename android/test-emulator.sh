#!/usr/bin/env bash
set -euo pipefail
capture() {
  result=$?
  mkdir -p app/build/reports/device
  adb pull /sdcard/Android/data/app.shengge.mobile/files/android-home.png app/build/reports/device/ >/dev/null 2>&1 || true
  adb shell screencap -p /sdcard/shengge-qa.png >/dev/null 2>&1 || true
  adb pull /sdcard/shengge-qa.png app/build/reports/device/ >/dev/null 2>&1 || true
  adb logcat -d -s AndroidRuntime Shengge-ASR > app/build/reports/device/logcat.txt || true
  exit "$result"
}
trap capture EXIT
./gradlew --no-daemon connectedDebugAndroidTest

# Exercise the optimized Release binary with a disposable CI-only key.
# Both APKs must use the same key; Gradle's debug keystore location varies by SDK.
bash test-release.sh app/build/outputs/apk/release/app-release-unsigned.apk app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
