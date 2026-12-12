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
from PIL import Image, ImageChops, ImageDraw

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


def effect_card(name):
    """An effect's card cut from the window: what differs from the window's background, between
    the meters and the player (the window's left column draws blank in a capture)."""
    im = shot(name)
    body = im.crop((300, 210, im.width, 1195))
    background = Image.new('RGB', body.size, im.getpixel((100, 600)))
    box = ImageChops.difference(body, background).convert('L').point(lambda v: 255 if v > 6 else 0).getbbox()
    left, top, right, bottom = box
    return body.crop((max(0, left - 20), max(0, top - 20), min(body.width, right + 20), min(body.height, bottom + 20)))


def effects_window():
    """The effects window whole: the effect list (shot apart) beside the window, its blank column cut."""
    window = shot('window-geq')
    side = shot('sidebar')
    body = window.crop((270, 0, window.width, window.height))
    whole = Image.new('RGB', (side.width + body.width, window.height), window.getpixel((100, 600)))
    whole.paste(body, (side.width, 0))
    whole.paste(side.crop((0, 0, side.width, window.height)), (0, 0))
    return whole


ANALYZERS = ['AMRadioSimulator', 'AnalogMeter', 'ChromaSpiral', 'Compressor', 'FiveBandFIRPEQ', 'FMRadioSimulator',
             'GroupDelayEQ', 'GroupDelayPEQ', 'LevelMeter', 'Matrix', 'MultibandCompressor', 'NoteSpectrogram',
             'Oscilloscope', 'PhaseSelectEQ', 'PitchMeter', 'PowerAmpSag', 'RhythmAnalyzer', 'SoundFontPlayer',
             'Spectrogram', 'SpectrumAnalyzer', 'StereoMeter', 'SWRadioSimulator', 'TonalBalanceEQ',
             'TVAudioSimulator', 'VinylSimulator']
windows = {
    # Large
    'effects': effects_window(),
    'songs': with_sidebar('songs', 'songs-panel'),
    'study': shot('mini'),
    'phone-sheet': shot('phone-sheet'),
    'menubar': shot('popover-full'),
    # Small
    'album': with_sidebar('songs-album', 'songs-album-panel'),
    'songinfo': shot('songinfo'),
    'nowplaying-car': shot('nowplaying-car'),
    'takes': shot('takes'),
    'record': shot('record'),
    'songrow': shot('music'),
    'key': shot('key'),
    'particles': shot('particles'),
    'columns': shot('columns'),
    'chord': shot('viz-chord'),
    'blocks': shot('viz-blocks'),
    'smooth': shot('viz-smooth'),
    'level': shot('viz-level'),
    'phone-list': shot('phone-list'),
    'phone-study': shot('phone-study'),
    **{f'fx-{n}': effect_card(f'analyzer-{n}') for n in ANALYZERS},
}
icon = Image.open(src / 'appicon.png').convert('RGBA')

# The collage. The main windows (the effects, the song list, the ear-copying window and the iPhone
# app) are placed large in two bands; the rest fill the spaces left beside them, small, in rows
# of one height that fill each space's width (no overlaps, even gaps). Of the shuffles tried,
# the rows that come nearest each space's height are kept; the little left over is cropped.
W, H, GAP, PAD = 2560, 1600, 16, 32
BG = (24, 24, 26)
BAND = (H - 2 * PAD - GAP) / 2
collage = Image.new('RGB', (W, H), BG)
draw = ImageDraw.Draw(collage)


def place(im, x, y, w, h, keep_left=False):
    """Fill w × h: scale to cover; crop the excess from the sides (or the right only) and the
    bottom, so titles and the left column stay."""
    x, y, w, h = round(x), round(y), round(w), round(h)
    k = max(w / im.width, h / im.height)
    fitted = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))), Image.LANCZOS)
    left = 0 if keep_left else (fitted.width - w) // 2
    tile = fitted.crop((left, 0, left + w, h))
    mask = Image.new('L', (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=14, fill=255)
    collage.paste(tile, (x, y), mask)
    draw.rounded_rectangle((x, y, x + w - 1, y + h - 1), radius=14, outline=(58, 58, 62), width=2)


def aspect(name):
    return windows[name].width / windows[name].height


# Three columns. Left: the song list over the ear-copying window. Right: the effects window
# over the menu bar window and the iPhone's now-playing screen. Centre: the app icon, large.
# Every space left over is filled with the small windows.
X0, Y0, IW, IH = PAD, PAD, W - 2 * PAD, H - 2 * PAD
LEFT, RIGHT = 950, 1000
spaces = []
# Left column
songs_h = LEFT / aspect('songs')
study_h = LEFT / aspect('study')
place(windows['songs'], X0, Y0, LEFT, songs_h)
place(windows['study'], X0, Y0 + IH - study_h, LEFT, study_h)
spaces.append((X0, Y0 + songs_h + GAP, LEFT, IH - songs_h - study_h - 2 * GAP))
# Right column
rx = X0 + IW - RIGHT
pair_h = (RIGHT - GAP) / (aspect('menubar') + aspect('phone-sheet'))
place(windows['effects'], rx, Y0, RIGHT, IH - pair_h - GAP, keep_left=True)
place(windows['menubar'], rx, Y0 + IH - pair_h, pair_h * aspect('menubar'), pair_h)
place(windows['phone-sheet'], rx + pair_h * aspect('menubar') + GAP, Y0 + IH - pair_h, RIGHT - pair_h * aspect('menubar') - GAP, pair_h)
# Centre column
cx, cw = X0 + LEFT + GAP, IW - LEFT - RIGHT - 2 * GAP
side = cw
ix, iy = cx, Y0 + (IH - side) / 2
# The icon's square drawn with an app icon's rounded corners, a little inside the column.
inset = round(side * 0.06)
size = round(side) - 2 * inset
mark = icon.resize((size, size), Image.LANCZOS)
corners = Image.new('L', (size, size), 0)
ImageDraw.Draw(corners).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.225), fill=255)
corners = ImageChops.multiply(corners, mark.getchannel('A'))
collage.paste(mark.convert('RGB'), (round(ix) + inset, round(iy) + inset), corners)
spaces.append((cx, Y0, cw, iy - GAP - Y0))
spaces.append((cx, iy + side + GAP, cw, Y0 + IH - iy - side - GAP))

large = {'songs', 'study', 'effects', 'menubar', 'phone-sheet'}
pool = [name for name in windows if name not in large]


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
            target = rng.uniform(120, 230)
            row = []
            while i < len(order) and (not row or sum(aspect(n) for n in row) * target < w - GAP * (len(row) - 1)):
                row.append(order[i])
                i += 1
            height = (w - GAP * (len(row) - 1)) / sum(aspect(n) for n in row)
            if height < 100 or height > 330:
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
