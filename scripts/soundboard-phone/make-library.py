"""PWA の撮影用に、架空のライブラリ（library.json・art/・audio/）を今いるディレクトリに作る。
曲名・名義・ジャケットは soundboard の撮影モード（--snapshot）と同じ作り物。"""
import colorsys
import hashlib
import json
import math
import os
import struct
import wave
from collections import Counter
from PIL import Image, ImageDraw

LIBRARY = [
    ("夜明けのモジュール", "Lumen Drift", "汐見ハル", 214, (0.58, 0.08)),
    ("Glass Arpeggio", "Lumen Drift", "汐見ハル", 187, (0.52, 0.72)),
    ("遠い踏切", "Lumen Drift", "森野ユウ", 243, (0.62, 0.95)),
    ("窓辺のフィルター", "汐見ハル", "汐見ハル", 166, (0.12, 0.42)),
    ("Night Bus Etude", "Kite Orchestra", "森野ユウ", 271, (0.68, 0.78)),
    ("雨音のスケッチ", "Kite Orchestra", "森野ユウ", 198, (0.55, 0.45)),
    ("Signal Garden", "Kite Orchestra", "汐見ハル", 225, (0.35, 0.15)),
    ("紙灯籠のワルツ", "森野ユウ", "森野ユウ", 176, (0.05, 0.12)),
    ("低い雲の和音", "Tidepool Trio", "浅倉ミオ", 302, (0.6, 0.5)),
    ("Blue Hour Changes", "Tidepool Trio", "浅倉ミオ", 259, (0.64, 0.85)),
]
PLAYLISTS = [
    ("練習", ["低い雲の和音", "Blue Hour Changes", "窓辺のフィルター", "紙灯籠のワルツ", "夜明けのモジュール"]),
    ("ドライブ", ["Night Bus Etude", "Signal Garden", "遠い踏切"]),
    ("夜に聴く", ["雨音のスケッチ", "Glass Arpeggio"]),
]
LYRICS = "まだ眠い街に\nゆっくり光がつながる\nケーブルを一本ずつ\n朝のほうへ差し替えて\n\n窓の外で\n低い音が鳴りはじめる"

os.makedirs('art', exist_ok=True)
os.makedirs('audio', exist_ok=True)


def colour(h, s, v):
    return tuple(int(c * 255) for c in colorsys.hsv_to_rgb(h, s, v))


songs = []
for i, (title, artist, composer, seconds, (h1, h2)) in enumerate(LIBRARY):
    sid = hashlib.sha1(title.encode()).hexdigest()[:16]
    # A made-up cover: a gradient between two hues with a few rings.
    im = Image.new('RGB', (512, 512))
    d = ImageDraw.Draw(im)
    c1, c2 = colour(h1, 0.6, 0.35), colour(h2, 0.55, 0.9)
    for y in range(512):
        k = y / 511
        d.line([(0, y), (511, y)], fill=tuple(int(c1[j] + (c2[j] - c1[j]) * k) for j in range(3)))
    for r in range(3):
        size = 120 + ((i + 1) * 53 + r * 97) % 260
        x, y = ((i + 1) * 71 + r * 131) % 360 - 40, ((i + 1) * 29 + r * 173) % 360 - 40
        d.ellipse([x, y, x + size, y + size], outline=(255, 255, 255), width=6 + r * 5)
    Image.blend(im, Image.new('RGB', (512, 512), c2), 0.15).save(f'art/{sid}.jpg', quality=88)
    # A few minutes of plucked notes, mono 16-bit at 8 kHz (small; for the waveform and the duration).
    out = wave.open(f'audio/{sid}.wav', 'wb')
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(8000)
    frames = bytearray()
    scale = [48, 52, 55, 59, 60, 64, 67, 71]
    for n in range(8000 * seconds):
        t = n / 8000
        note = scale[(int(t * 2) * (i + 3)) % 8] - i % 4
        f = 440 * 2 ** ((note - 69) / 12)
        section = 0.55 + 0.4 * math.sin(t / seconds * math.pi * 5 + i) * math.sin(t / seconds * math.pi)
        frames += struct.pack('<h', int(30000 * 0.5 * section * math.exp(-5 * (t % 0.5)) * math.sin(2 * math.pi * f * t)))
    out.writeframes(bytes(frames))
    out.close()
    songs.append(dict(id=sid, file=f'{title}.m4a', title=title, artist=artist, composer=composer,
                      lyrics=LYRICS if i == 0 else None, hasLrc=False, artworkType='custom', youtubeId=None,
                      ext='m4a', size=seconds * 32000, modTime=f'2026-12-0{i % 9 + 1}T10:00:00Z',
                      loops=[dict(name='右手の入り', start=52, end=68)] if i == 0 else []))

ids = {s['title']: s['id'] for s in songs}
songs.sort(key=lambda s: s['title'])


def counts(key):
    return [{'name': n, 'count': c} for n, c in Counter(s[key] for s in songs).items()]


json.dump(dict(refreshedAt='2026-12-12T06:00:00Z', songs=songs,
               playlists=[dict(id=hashlib.sha1(n.encode()).hexdigest()[:12], name=n, songIds=[ids[t] for t in ts]) for n, ts in PLAYLISTS],
               composers=counts('composer'), artists=counts('artist')),
          open('library.json', 'w'), ensure_ascii=False)
print(len(songs), 'songs')
