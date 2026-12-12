"""soundboard の窓の画像を、アプリの撮影（tools/mac.sh snapshot の PNG、ダークモード）から作る。

    python3 scripts/soundboard-windows.py <soundboard>/build/snapshot

- src/assets/opus/soundboard-windows/*.webp   全体像の図（soundboard-overview.mjs）に入れる窓
- src/assets/opus/soundboard-collage.webp      カードとページ冒頭の画像（窓を詰めて並べたもの）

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
out = root / 'src/assets/opus/soundboard-windows'
out.mkdir(parents=True, exist_ok=True)
for old in out.glob('*.webp'):
    old.unlink()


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
}


def save(image, path, width):
    height = round(image.height * width / image.width)
    image.resize((width, height), Image.LANCZOS).save(path, 'WEBP', quality=84, method=6)
    print(path.name, width, height)


# For the diagram: shown at about 300 px there, kept at twice that.
for name in ['menubar', 'effects', 'songs', 'nowplaying', 'study', 'takes', 'key', 'chord', 'blocks', 'songinfo']:
    save(windows[name], out / f'{name}.webp', 680 if windows[name].width > 680 else windows[name].width)


# The collage: every window, in a shuffled order, in rows of one height that fill the width
# exactly (a justified layout: no overlaps, even gaps). Of the shuffles tried, the one whose rows
# come closest to the page's height is kept, and the little left over is cropped.
W, H, GAP, PAD = 2560, 1600, 16, 32
BG = (24, 24, 26)
# The MIDI window is left out: still, its notes read as bare lines.
items = [(name, im) for name, im in windows.items() if name != 'midi']


def heights_of(groups):
    return [(W - 2 * PAD - GAP * (len(g) - 1)) / sum(im.width / im.height for _, im in g) for g in groups]


# Five rows of uneven length: a row with fewer windows stands taller. Every split of every
# shuffle tried is scored by how near it fills the height and how even the rows stay.
ROWS = 5
best = None
n = len(items)
for seed in range(150):
    order = items[:]
    random.Random(seed).shuffle(order)
    prefix = [0.0]
    for _, im in order:
        prefix.append(prefix[-1] + im.width / im.height)
    for inner in combinations(range(3, n - 2), ROWS - 1):
        cuts = list(zip((0,) + inner, inner + (n,)))
        if any(e - s < 3 for s, e in cuts):
            continue
        hs = [(W - 2 * PAD - GAP * (e - s - 1)) / (prefix[e] - prefix[s]) for s, e in cuts]
        if min(hs) < 220 or max(hs) > 420:
            continue
        used = sum(hs) + GAP * (ROWS - 1) + 2 * PAD
        score = abs(used - H) + 1.0 * (max(hs) - min(hs))
        if best is None or score < best[0]:
            best = (score, seed, [order[s:e] for s, e in cuts], hs)

_, seed, groups, heights = best
scale = (H - 2 * PAD - GAP * (len(groups) - 1)) / sum(heights)
collage = Image.new('RGB', (W, H), BG)
y = PAD
for group, height in zip(groups, heights):
    h = round(height * scale)
    x = PAD
    widths = [round(height * im.width / im.height) for _, im in group]
    widths[-1] = W - PAD - x - GAP * (len(group) - 1) - sum(widths[:-1])
    for (_, im), w in zip(group, widths):
        # Fill w × h: scale to cover; crop the (small) excess from the sides and the bottom,
        # so each window keeps its title row.
        k = max(w / im.width, h / im.height)
        fitted = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))), Image.LANCZOS)
        left, top = (fitted.width - w) // 2, 0
        tile = fitted.crop((left, top, left + w, top + h))
        mask = Image.new('L', (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=14, fill=255)
        collage.paste(tile, (x, y), mask)
        ImageDraw.Draw(collage).rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=14, outline=(58, 58, 62), width=2)
        x += w + GAP
    y += h + GAP
print('collage seed', seed, 'rows', [len(g) for g in groups], 'scale', round(scale, 3))
collage.resize((1600, 1000), Image.LANCZOS).save(root / 'src/assets/opus/soundboard-collage.webp', 'WEBP', quality=86, method=6)
print('soundboard-collage.webp 1600 1000')
