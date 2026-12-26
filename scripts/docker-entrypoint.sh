#!/usr/bin/env bash
set -euo pipefail

APP_PACKAGE="com.personalhub.app"

# Mode 1: Mobile Next Cloud — skip local ADB checks
if [ -n "${MOBILENEXT_API_KEY:-}" ]; then
  echo "[nook-mobilewright] MOBILENEXT_API_KEY detected — running against Mobile Next Cloud."
  exec "$@"
fi

# Mode 2: Local / Host / Remote ADB device or emulator
if [ -n "${ADB_CONNECT:-}" ]; then
  echo "[nook-mobilewright] Connecting to wireless/remote ADB at ${ADB_CONNECT}..."
  adb connect "${ADB_CONNECT}" || true
fi

echo "[nook-mobilewright] Checking ADB devices (ADB_SERVER_SOCKET=${ADB_SERVER_SOCKET:-local})..."
adb devices -l

ADB_ARGS=()
if [ -n "${ANDROID_SERIAL:-}" ]; then
  ADB_ARGS=(-s "${ANDROID_SERIAL}")
fi

# Optionally install APK when mounted and requested
if [ "${NOOK_INSTALL_APK:-false}" = "true" ] && [ -f "${NOOK_APK_PATH:-}" ]; then
  echo "[nook-mobilewright] Installing APK: ${NOOK_APK_PATH}"
  adb "${ADB_ARGS[@]}" install -r "${NOOK_APK_PATH}"
fi

# Pre-grant runtime permissions and push deterministic test fixtures if a device is online
if adb "${ADB_ARGS[@]}" get-state >/dev/null 2>&1; then
  adb "${ADB_ARGS[@]}" shell pm grant "${APP_PACKAGE}" android.permission.CAMERA >/dev/null 2>&1 || true
  adb "${ADB_ARGS[@]}" shell pm grant "${APP_PACKAGE}" android.permission.POST_NOTIFICATIONS >/dev/null 2>&1 || true
  adb "${ADB_ARGS[@]}" push /app/tests/fixtures/sample-logo.png /sdcard/Download/sample-logo.png >/dev/null 2>&1 || true
  adb "${ADB_ARGS[@]}" push /app/tests/fixtures/sample-doc.pdf /sdcard/Download/sample-doc.pdf >/dev/null 2>&1 || true
fi

exec "$@"
