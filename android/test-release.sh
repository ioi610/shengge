#!/usr/bin/env bash
set -euo pipefail
release_apk=$(realpath "$1")
test_apk=$(realpath "$2")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
keytool -genkeypair -keystore "$work/ci.p12" -storetype PKCS12 -storepass android -alias ci -keyalg RSA -keysize 2048 -validity 2 -dname 'CN=Shengge disposable CI'
signer="$ANDROID_HOME/build-tools/36.0.0/apksigner"
"$signer" sign --ks "$work/ci.p12" --ks-pass pass:android --out "$work/release.apk" "$release_apk"
"$signer" sign --ks "$work/ci.p12" --ks-pass pass:android --out "$work/test.apk" "$test_apk"
adb uninstall app.shengge.mobile.test >/dev/null 2>&1 || true
adb uninstall app.shengge.mobile >/dev/null 2>&1 || true
adb install "$work/release.apk"
adb install "$work/test.apk"
mkdir -p app/build/reports/device
adb shell am instrument -w -e class app.shengge.mobile.InstalledAppTest app.shengge.mobile.test/androidx.test.runner.AndroidJUnitRunner | tee app/build/reports/device/release-test.txt
grep -q 'OK (2 tests)' app/build/reports/device/release-test.txt
adb logcat -d -s AndroidRuntime Shengge-ASR > app/build/reports/device/release-logcat.txt
