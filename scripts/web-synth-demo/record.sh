#!/bin/bash
# Usage: record.sh <out.mp4>. Records the scenario on a private X display with audio from a private sink.
set -u
OUT=$1; D=:87
MOD=$(pactl load-module module-null-sink sink_name=websynth_rec sink_properties=device.description=websynth_rec)
Xvfb $D -screen 0 2000x1300x24 -nolisten tcp & XP=$!
trap 'kill $XP 2>/dev/null; pactl unload-module $MOD' EXIT
sleep 1
cd "$(dirname "$0")"
env -u WAYLAND_DISPLAY DISPLAY=$D PULSE_SINK=websynth_rec node record.mjs "$OUT"; rc=$?
exit $rc
