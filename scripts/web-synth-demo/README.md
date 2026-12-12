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

## Silent background loop

`loop.mjs` builds a tangled patch before recording (6 rows, 8 modulators, ~25 cables, dark theme, no scrollbars), then plugs and unplugs cables, moves an effect and back, turns a value and back, scrolls the rack and the modulators and back — ending in the starting state.

```sh
systemd-run --user --wait --collect -p RuntimeMaxSec=15m -p Environment=SCENARIO=loop.mjs -p Environment=AUDIO=0 "$PWD/record.sh" /path/to/loop-take.mp4
# 0.6 s crossfade of the end into the start: output length L − 0.6
ffmpeg -i loop-take.mp4 -filter_complex "[0:v]split[a][b];[a]trim=start=0.6:end=L,setpts=PTS-STARTPTS[A];[b]trim=end=0.6,setpts=PTS-STARTPTS[B];[A][B]xfade=transition=fade:duration=0.6:offset=L-1.2[v]" -map "[v]" -an -c:v libx264 -crf 20 -pix_fmt yuv420p -movflags +faststart web-synth-loop.mp4
```

Re-plugged cables are drawn last, so overlaps can differ from the first frame; the crossfade hides it.

Playwright is imported from `~/dev/games/yuuhios/node_modules`.
