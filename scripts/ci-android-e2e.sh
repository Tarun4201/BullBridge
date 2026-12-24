#!/usr/bin/env bash
set -euo pipefail

mkdir -p e2e-artifacts

adb wait-for-device
adb shell settings put secure autofill_service null || true
adb shell wm dismiss-keyguard || true
# Keep system "isn't responding" dialogs from a starved emulator off the app under test
adb shell settings put global hide_error_dialogs 1 || true
adb reverse tcp:8081 tcp:8081

# Start Metro bundler in E2E mode (deterministic fixtures)
CI=1 EXPO_PUBLIC_E2E_MODE=1 nohup npx expo start --port 8081 > e2e-artifacts/metro.log 2>&1 &
METRO_PID=$!

adb logcat -c
adb logcat > e2e-artifacts/logcat.txt 2>&1 &
LOGCAT_PID=$!

cleanup() {
  kill "$METRO_PID" 2>/dev/null || true
  kill "$LOGCAT_PID" 2>/dev/null || true
}
trap cleanup EXIT

READY=0
for _ in $(seq 1 45); do
  if curl -sf http://127.0.0.1:8081/status | grep -q "packager-status:running"; then
    READY=1
    echo "Metro bundler ready."
    break
  fi
  sleep 2
done

if [ "$READY" != "1" ]; then
  echo "::error::Metro bundler failed to start"
  cat e2e-artifacts/metro.log || true
  exit 1
fi

# Warm up the exact bundle the app requests, so cold compilation does not delay first screen render.
# Expo adds Hermes transform options to this virtual entry; a request for another entry or variant is transformed separately.
curl -sf --max-time 180 "http://127.0.0.1:8081/.expo/.virtual-metro-entry.bundle?platform=android&dev=true&lazy=true&minify=false&app=com.anonymous.BullBridge&modulesOnly=false&runModule=true&excludeSource=true&sourcePaths=url-server" -o /dev/null || true

adb install -r android/app/build/outputs/apk/debug/app-debug.apk

set +e
"$HOME/.maestro/bin/maestro" test .maestro/smoke-flow.yaml --debug-output e2e-artifacts/maestro-debug
MAESTRO_RC=$?
set -e

if [ "$MAESTRO_RC" != "0" ]; then
  adb exec-out screencap -p > e2e-artifacts/final-screen.png || true
  adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1 || true
  adb pull /sdcard/ui.xml e2e-artifacts/ui-hierarchy.xml >/dev/null 2>&1 || true
fi

if [ -d e2e-artifacts/maestro-debug/.maestro ]; then
  cp -r e2e-artifacts/maestro-debug/.maestro e2e-artifacts/maestro-reports || true
fi

if grep -qE "FATAL EXCEPTION|AndroidRuntime: FATAL" e2e-artifacts/logcat.txt; then
  echo "::error::Fatal Android crash detected in logcat!"
  grep -A 15 -E "FATAL EXCEPTION|AndroidRuntime: FATAL" e2e-artifacts/logcat.txt
  exit 1
fi

exit "$MAESTRO_RC"
