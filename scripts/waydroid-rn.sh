#!/usr/bin/env bash
set -euo pipefail

if ! waydroid status | grep -q "Session:.*RUNNING"; then
  waydroid session start >/dev/null 2>&1 &
fi

until waydroid status | grep -q "Session:.*RUNNING"; do
  sleep 1
done

waydroid show-full-ui >/dev/null 2>&1 &

IP=""
until [[ "$IP" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; do
  IP=$(waydroid status | awk -F': ' '/IP address:/ {print $2}' | tr -d '[:space:]')
  sleep 1
done

echo "Waydroid IP: $IP"

until adb connect "$IP:5555" 2>/dev/null | grep -qE "connected|already connected"; do
  sleep 1
done

adb -s "$IP:5555" wait-for-device

until [ "$(adb -s "$IP:5555" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = "1" ]; do
  sleep 1
done

npx react-native run-android --deviceId="$IP:5555"
