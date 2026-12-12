"""soundboard の窓のコラージュを、アプリの撮影（tools/mac.sh snapshot の PNG、ダークモード）から作る。

    python3 scripts/soundboard-windows.py <soundboard>/build/snapshot

- src/assets/opus/soundboard-collage.webp  カードとページ冒頭の画像（窓を詰めて並べたもの）

iPhone の画面（phone-*-dark.png）は PWA を iPhone の大きさで、同じ架空のライブラリを返して撮ったもの。

撮影は作り物のデータ（架空の曲名・名義・ジャケット）。窓の撮影では左の列が写らないので、
曲の一覧は別に撮った左の列を重ね、エフェクトの窓とアナライザはカードの部分を切り出す。
"""
import random
from itertools import combinations
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src = Path(sys.argv[1])
root = Path(__file__).resolve().parent.parent


def shot(name):
    return Image.open(src / f'{name}-dark.png').convert('RGB')


def with_sidebar(list_name, panel_name):
    """The song list with its left column put back (it draws blank in a window capture)."""
    songs = shot(list_name)
    side = shot(panel_name)
    side = side.resize((380, round(side.height * 380 / side.width)), Image.LANCZOS)
    blank = (0, 0, 380, 846)
    ImageDraw.Draw(songs).rectangle((0, 0, 379, 845), fill=side.getpixel((side.width - 4, side.height - 4)))
    songs.paste(side.crop((0, 0, 380, blank[3] - 104)), (0, 104))
    return songs


card = (380, 220, 1820, 1190)  # an effect's card in the window (its left column draws blank)
windows = {
    'menubar': shot('popover-full'),
    'effects': shot('window-geq').crop(card),
    'songs': with_sidebar('songs', 'songs-panel'),
    'album': with_sidebar('songs-album', 'songs-album-panel'),
    'songinfo': shot('songinfo'),
    'nowplaying': shot('nowplaying'),
    'nowplaying-car': shot('nowplaying-car'),
    'study': shot('mini'),
    'takes': shot('takes'),
    'key': shot('key'),
    'particles': shot('particles'),
    'columns': shot('columns'),
    'midi': shot('viz-midi'),
    'chord': shot('viz-chord'),
    'blocks': shot('viz-blocks'),
    'smooth': shot('viz-smooth'),
    'level': shot('viz-level'),
    'spectrum': shot('analyzer-SpectrumAnalyzer').crop(card),
    'meter': shot('analyzer-AnalogMeter').crop(card),
    'pitch': shot('analyzer-PitchMeter').crop(card),
    'chroma': shot('analyzer-ChromaSpiral').crop(card),
    'spectrogram': shot('analyzer-Spectrogram').crop(card),
    'scope': shot('analyzer-Oscilloscope').crop(card),
    'rack': shot('window').crop(card),
    'nowplaying-dots': shot('nowplaying-dots'),
    # The iPhone app (the PWA, shot at an iPhone's size with the same made-up library).
    'phone-list': shot('phone-list'),
    'phone-sheet': shot('phone-sheet'),
    'phone-study': shot('phone-study'),
}


def save(image, path, width):
    height = round(image.height * width / image.width)
    image.resize((width, height), Image.LANCZOS).save(path, 'WEBP', quality=84, method=6)
    print(path.name, width, height)


# The collage. The main windows (the effects, the song list, the ear-copying window and the iPhone
# app) are placed large in two bands; the rest fill the spaces left beside them, small, in rows
# of one height that fill each space's width (no overlaps, even gaps). Of the shuffles tried,
# the rows that come nearest each space's height are kept; the little left over is cropped.
W, H, GAP, PAD = 2560, 1600, 16, 32
BG = (24, 24, 26)
BAND = (H - 2 * PAD - GAP) / 2
collage = Image.new('RGB', (W, H), BG)
draw = ImageDraw.Draw(collage)


def place(im, x, y, w, h):
    """Fill w × h: scale to cover; crop the excess from the sides and the bottom (titles stay)."""
    x, y, w, h = round(x), round(y), round(w), round(h)
    k = max(w / im.width, h / im.height)
    fitted = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))), Image.LANCZOS)
    left = (fitted.width - w) // 2
    tile = fitted.crop((left, 0, left + w, h))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=14, fill=255)
    collage.paste(tile, (x, y), mask)
    draw.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=14, outline=(58, 58, 62), width=2)


def aspect(name):
    return windows[name].width / windows[name].height


# Two bands of one height; each band's main windows at full band height, left to right.
bands = [['songs', ('phone-list', 'phone-sheet'), None], [None, 'effects', 'study']]
spaces = []  # (x, y, w, h) left for the small windows
for row, band in enumerate(bands):
    y = PAD + row * (BAND + GAP)
    widths = []
    for entry in band:
        if entry is None:
            widths.append(None)
        elif isinstance(entry, tuple):
            widths.append(sum(BAND * aspect(n) for n in entry) + GAP * (len(entry) - 1))
        else:
            widths.append(BAND * aspect(entry))
    spare = W - 2 * PAD - GAP * (len(band) - 1) - sum(w for w in widths if w)
    x = PAD
    for entry, w in zip(band, widths):
        if entry is None:
            spaces.append((x, y, spare, BAND))
            x += spare + GAP
            continue
        for name in entry if isinstance(entry, tuple) else (entry,):
            part = BAND * aspect(name)
            place(windows[name], x, y, part, BAND)
            x += part + GAP

large = {'songs', 'phone-list', 'phone-sheet', 'effects', 'study'}
pool = [name for name in windows if name not in large | {'midi', 'album', 'rack', 'nowplaying-dots', 'smooth', 'level'}]


def fill(space, pool, tries=20000):
    """Rows of small windows filling `space`; returns the rows and the names used."""
    x0, y0, w, h = space
    best = None
    for seed in range(tries):
        rng = random.Random(seed)
        order = pool[:]
        rng.shuffle(order)
        rows, used, total, i = [], 0, 0, 0
        while total < h and i < len(order):
            target = rng.uniform(150, 280)
            row = []
            while i < len(order) and (not row or sum(aspect(n) for n in row) * target < w - GAP * (len(row) - 1)):
                row.append(order[i])
                i += 1
            height = (w - GAP * (len(row) - 1)) / sum(aspect(n) for n in row)
            if height < 110 or height > 420:
                break
            rows.append((row, height))
            total += height + GAP
        total -= GAP
        if not rows:
            continue
        score = abs(total - h) / h
        if best is None or score < best[0]:
            best = (score, rows)
    _, rows = best
    scale = (h - GAP * (len(rows) - 1)) / sum(height for _, height in rows)
    y = y0
    for row, height in rows:
        rh = height * scale
        x = x0
        for name in row:
            rw = height * aspect(name)
            if name == row[-1]:
                rw = x0 + w - x
            place(windows[name], x, y, rw, rh)
            x += rw + GAP
        y += rh + GAP
    return [n for row, _ in rows for n in row]


for space in sorted(spaces, key=lambda s: s[2] * s[3], reverse=True):
    taken = fill(space, pool)
    pool = [n for n in pool if n not in taken]
    print('space', [round(v) for v in space], taken)

collage.resize((1600, 1000), Image.LANCZOS).save(root / 'src/assets/opus/soundboard-collage.webp', 'WEBP', quality=86, method=6)
print('soundboard-collage.webp 1600 1000')
