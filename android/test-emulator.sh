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

# Install the actual optimized Release binary too. The disposable CI certificate
# is only for this emulator; distribution is signed locally with the persistent key.
mkdir -p app/build/tmp app/build/reports/device
"$ANDROID_HOME/build-tools/36.0.0/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --out app/build/tmp/ci-release.apk app/build/outputs/apk/release/app-release-unsigned.apk
adb install -r app/build/tmp/ci-release.apk
adb shell am instrument -w -e class app.shengge.mobile.InstalledAppTest#collectionSurvivesRestart app.shengge.mobile.test/androidx.test.runner.AndroidJUnitRunner | tee app/build/reports/device/release-test.txt
grep -q 'OK (1 test)' app/build/reports/device/release-test.txt
