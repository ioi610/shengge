#!/usr/bin/env bash
set -euo pipefail
capture() {
  result=$?
  mkdir -p app/build/reports/device
  timeout 15s adb pull /sdcard/Android/data/app.shengge.mobile/files/android-home.png app/build/reports/device/ >/dev/null 2>&1 || true
  timeout 15s adb shell screencap -p /sdcard/shengge-qa.png >/dev/null 2>&1 || true
  timeout 15s adb pull /sdcard/shengge-qa.png app/build/reports/device/ >/dev/null 2>&1 || true
  timeout 15s adb logcat -d > app/build/reports/device/logcat.txt || true
  if [[ -n "${logcat_pid:-}" ]]; then kill "$logcat_pid" 2>/dev/null || true; fi
  exit "$result"
}
trap capture EXIT
# Preserve diagnostics even if the emulator exits during capture/decoding.
mkdir -p app/build/reports/device
adb logcat -c
adb logcat > app/build/reports/device/live-logcat.txt 2>&1 &
logcat_pid=$!
./gradlew --no-daemon connectedDebugAndroidTest

# Exercise the optimized Release binary with a disposable CI-only key.
# Both APKs must use the same key; Gradle's debug keystore location varies by SDK.
bash test-release.sh app/build/outputs/apk/release/app-release-unsigned.apk app/build/outputs/apk/androidTest/debug/app-debug-androidTest.apk
