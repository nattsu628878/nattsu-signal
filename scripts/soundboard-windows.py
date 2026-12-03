"""soundboard の窓の画像（図に入れる）を、アプリの撮影（tools/mac.sh snapshot の PNG）から作る。

    python3 scripts/soundboard-windows.py <soundboard>/build/snapshot

撮影は作り物のデータ（曲は本人の「移ろふ」「明日へ降る雨」）。窓の撮影では左の列が写らないので、
エフェクトの窓はその部分を切り落とし、曲の一覧は別に撮った左の列を重ねる。
"""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / 'src/assets/opus/soundboard-windows'
out.mkdir(parents=True, exist_ok=True)

def save(image, name, width):
    image = image.convert('RGB')
    height = round(image.height * width / image.width)
    image.resize((width, height), Image.LANCZOS).save(out / f'{name}.webp', 'WEBP', quality=84, method=6)
    print(name, width, height)

save(Image.open(src / 'popover-full-light.png'), 'menubar', 340)
save(Image.open(src / 'window-geq-light.png').crop((450, 0, 2200, 1400)), 'effects', 680)
songs = Image.open(src / 'songs-light.png').convert('RGB')
side = Image.open(src / 'songs-panel-light.png').convert('RGB')
side = side.resize((380, round(side.height * 380 / side.width)), Image.LANCZOS)
songs.paste(side, (0, 104))
save(songs, 'songs', 780)
save(Image.open(src / 'nowplaying-car-light.png'), 'nowplaying', 420)
save(Image.open(src / 'key-dark.png'), 'keyboard', 700)
save(Image.open(src / 'takes-light.png'), 'takes', 640)
save(Image.open(src / 'mini-light.png'), 'mini', 760)
