#!/usr/bin/env bash
set -euo pipefail

echo "⏳ Starting Waydroid session…"
if ! waydroid status 2>/dev/null | grep -q "Session: RUNNING"; then
  nohup waydroid session start >/tmp/waydroid-session.log 2>&1 &
fi

# Wait for session to be running
for i in {1..30}; do
  if waydroid status 2>/dev/null | grep -q "Session: RUNNING"; then
    break
  fi
  sleep 1
done

echo "⏳ Waiting for IP address…"
IP=""
for i in {1..30}; do
  # Extract only the IP, not the "IP address:" label
  IP=$(waydroid status 2>/dev/null | grep -oP 'IP address:\s*\K[\d.]+' || true)
  if [[ -n "$IP" ]]; then
    break
  fi
  sleep 1
done

if [[ -z "$IP" ]]; then
  echo "⚠️  Could not detect Waydroid IP (status may show 'UNKNOWN'). Falling back to 192.168.240.112."
  echo "   If ADB still fails, check your firewall (UDP 67 and port 53 must be allowed on waydroid0)."
  IP="192.168.240.112"
fi

DEVICE="${IP}:5555"
echo "📱 Using device: ${DEVICE}"

# Show the Waydroid UI so you can accept the RSA prompt if needed
nohup waydroid show-full-ui >/tmp/waydroid-ui.log 2>&1 &

echo "🔄 Restarting ADB server…"
adb kill-server >/dev/null 2>&1 || true
adb start-server >/dev/null 2>&1

echo "🔌 Connecting to ${DEVICE}…"
adb connect "${DEVICE}" >/dev/null 2>&1 || true

# Check device state
STATE=$(adb -s "${DEVICE}" get-state 2>/dev/null || echo "unknown")
if [[ "$STATE" != "device" ]]; then
  echo "⚠️  Device state is '${STATE}', not 'device'."
  if [[ "$STATE" == "unauthorized" ]]; then
    echo "   👉 Open the Waydroid window and accept the “Allow USB debugging?” prompt."
  elif [[ "$STATE" == "offline" ]]; then
    echo "   👉 Trying to reconnect offline device…"
    adb disconnect "${DEVICE}" >/dev/null 2>&1 || true
    adb connect "${DEVICE}" >/dev/null 2>&1 || true
  fi
fi

echo "🔁 Forwarding Metro port 8081…"
adb -s "${DEVICE}" reverse tcp:8081 tcp:8081 >/dev/null 2>&1 || true

echo "🚀 Running React Native app on ${DEVICE}…"
npx react-native run-android --device "${DEVICE}"
