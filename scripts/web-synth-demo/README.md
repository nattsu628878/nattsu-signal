# Web Synth demo video

Records Web Synth building a patch from scratch (Osc → LPF Res → LFO → Seq-16 → Envelope → Delay/Reverb), picture and sound, with no window on the desktop.

- `scenario.mjs` — the steps. Parameters move by wheel events with a fixed deltaY (real wheel deltas vary with the display).
- `record.mjs` — Chromium on a private X display at 1536×864 CSS, scale 1.25 → 1920×1080; finds the page on the screen and records it with ffmpeg (x11grab + PulseAudio).
- `record.sh` — creates the null sink `websynth_rec` and Xvfb `:87`, removes both afterwards. Unsets `WAYLAND_DISPLAY`: without it Chromium opens on the real desktop.

```sh
# Web Synth served on 127.0.0.1:4417, e.g.
systemd-run --user --unit=websynth-demo-http -p RuntimeMaxSec=2h --working-directory=$HOME/dev/apps/web-synth python3 -m http.server 4417 --bind 127.0.0.1
systemd-run --user --wait --collect -p RuntimeMaxSec=10m "$PWD/record.sh" /path/to/take.mp4
# loudness and fades
ffmpeg -i take.mp4 -af "loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.3,afade=t=out:st=<dur-1.5>:d=1.5" -vf "fade=t=out:st=<dur-1>:d=1" -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart web-synth-demo.mp4
```

Playwright is imported from `~/dev/games/yuuhios/node_modules`.
