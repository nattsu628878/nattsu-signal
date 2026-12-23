// soundprism の全体像の図（SVG）を書き出す。色と書体は src/styles/global.css の canon
// トークンから読む（値を書き写さない: canon/prohibitions.md）。
//   node scripts/soundprism-overview.mjs  →  src/assets/opus/soundprism-overview.svg
import { readFileSync, writeFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const token = name => {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`token --${name} not found`);
  return match[1].trim();
};
const c = {
  accent: token('accent'), accentLight: token('accent-light'),
  bg: token('bg-primary'), panel: token('bg-secondary'), line: token('border-color'),
  text: token('text-primary'), sub: token('text-secondary'),
  mono: token('font-mono').replaceAll('"', "'"), body: token('font-body').replaceAll('"', "'"),
};
const radius = parseInt(token('radius-sm'), 10);

const W = 960;
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const out = [];
const T = 17, S = 14;

function box(x, y, w, h, { fill = c.panel, stroke = c.line, width = 1 } = {}) {
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`);
}
function text(x, y, s, { size = S, color = c.text, weight = 400, font = c.body, anchor = 'start' } = {}) {
  out.push(`<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`);
}
function card(x, y, w, h, title, lines = [], options = {}) {
  box(x, y, w, h, options);
  text(x + 14, y + 27, title, { size: T, weight: 600 });
  lines.forEach((line, i) => text(x + 14, y + 52 + i * 21, line, { color: c.sub }));
}
const path = points => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
// Sound: thick solid line with filled head; data/window control: thin dashed line with open head.
const stroke = data => data ? 'stroke-width="1.75" stroke-dasharray="5 4"' : 'stroke-width="3.5"';
function arrow(points, { data = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" ${stroke(data)} marker-end="url(#${data ? 'open' : 'head'})"/>`);
}
function line(points, { data = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" ${stroke(data)}/>`);
}

out.push(`<rect width="100%" height="100%" fill="${c.bg}"/>`);
out.push('<g transform="translate(0 -48)">');

// Outside soundprism, above: inputs aligned cleanly over their targets.
const col = [24, 336, 648], cardW = 288;
card(col[0], 72, cardW, 74, 'Logic Pro / Ableton Live', ['DAW の出力音・起動状態・窓位置']);
card(col[1], 72, cardW, 74, 'Mac 全体の音（切替時）', ['ブラウザや他アプリの確認用']);
card(col[2], 72, cardW, 74, 'soundboard', ['リファレンス再生音・曲ライブラリ・状態']);

// soundprism outer frame
const top = 236;
const rh = 248;
const modY = top + rh + 68;
const modH = 104;
const fb = modY + modH + 24;
const fy = 192;
out.push(`<rect x="24" y="${fy}" width="912" height="${fb - fy}" rx="${radius * 2}" fill="none" stroke="${c.accent}" stroke-width="2.5"/>`);
// Frame label placed cleanly in an open horizontal band with zero crossing arrows
out.push(`<rect x="414" y="${fy - 13}" width="132" height="26" fill="${c.bg}"/>`);
text(480, fy + 7, 'soundprism', { size: 18, color: c.accent, weight: 700, font: c.mono, anchor: 'middle' });

// Inside top row: Process Tap (left), DSP + Metal engine (center), Reference + DAW Window (right)
card(48, top, 210, rh, 'Core Audio Tap', [
  'プラグイン不要で',
  'DAW 単体の音を取得',
  '無音化なし（素通り）',
  'soundboard 経由時は',
  '二重取得を自動回避',
]);

const rx = 278, rw = 398;
box(rx, top, rw, rh, { fill: c.accentLight, stroke: c.accent, width: 1.5 });
text(rx + 16, top + 28, 'リアルタイム DSP ＆ 60fps Metal 描画', { size: T, weight: 600 });
text(rx + 16, top + 50, 'vDSP と GPU で低負荷のまま 6 計器を並列更新', { color: c.sub });
const chain = ['RingBuf', 'vDSP FFT', 'BS.1770', 'Metal'];
chain.forEach((name, i) => {
  const x = rx + 16 + i * 94;
  box(x, top + 66, 80, 32);
  text(x + 40, top + 87, name, { size: 12.5, anchor: 'middle', font: c.mono });
  if (i < chain.length - 1) arrow([[x + 80, top + 82], [x + 94, top + 82]]);
});
[
  ['リファレンス重ね表示', '曲の平均スペクトルと LUFS、ピンクノイズ基準'],
  ['ローリング録音', '常時 60 秒をメモリ保持し直近 10〜60 秒を WAV 保存'],
  ['カスタマイズ', '並べ替え・幅変更・プリセット・ホバー数値読み取り'],
].forEach(([title, detail], i) => {
  const y = top + 128 + i * 42;
  text(rx + 16, y, title, { size: 14.5, weight: 600 });
  text(rx + 16, y + 19, detail, { size: 13.5, color: c.sub });
});

// Right column: Reference on top (directly below soundboard), DAW Window below (fed via clean right gutter)
card(696, top, 212, 108, 'リファレンス解析', [
  'soundboard 曲検索＆',
  '再生中スナップをキャッシュ',
]);
card(696, top + 122, 212, rh - 122, 'DAW 連動・窓制御', [
  '起動・Space・画面追従',
  '横幅追従＋縦自動フィット',
  '角丸を逆Rでシームレス埋め',
]);

// Clean non-crossing routing into soundprism:
// 1. DAW sound (solid) straight down into Tap
arrow([[col[0] + 76, 146], [col[0] + 76, top]]);
// 2. Mac all sound (solid) cleanly down-left into Tap
arrow([[col[1] + 40, 146], [col[1] + 40, 174], [154, 174], [154, top]]);
// 3. soundboard sound (solid) cleanly along y=214 inside frame into Tap (below frame label!)
arrow([[col[2] + 46, 146], [col[2] + 46, 214], [218, 214], [218, top]]);
// 4. soundboard library & routing state (dashed) straight down into Reference
arrow([[col[2] + 154, 146], [col[2] + 154, top]], { data: true });
// 5. DAW launch/window state (dashed) cleanly along top rail y=160 -> right gutter x=924 -> DAW Window card!
arrow([[col[0] + 220, 146], [col[0] + 220, 160], [924, 160], [924, top + 184], [908, top + 184]], { data: true });

// Internal connections
arrow([[258, top + 116], [rx, top + 116]]);
arrow([[696, top + 54], [rx + rw, top + 54]], { data: true });

// 6 visualizer modules row inside bottom of frame
const mods = [
  ['Spectrum', ['8192点 FFT', 'M/S・目標線']],
  ['Waveform', ['3帯域色分け', '時間スクロール']],
  ['Oscilloscope', ['ピッチ同期', 'L/R 重ね']],
  ['Spectrogram', ['GPU 熱図', '3 配色']],
  ['Stereo', ['Lissajous', '位相相関']],
  ['Loudness', ['M/S/I LUFS', 'Peak / VU']],
];
const mw = 136, mgap = 10, mStart = 48;
line([[rx + rw / 2, top + rh], [rx + rw / 2, modY - 34]]);
line([[mStart + mw / 2, modY - 34], [mStart + 5 * (mw + mgap) + mw / 2, modY - 34]]);
mods.forEach(([title, lines], i) => {
  const mx = mStart + i * (mw + mgap);
  arrow([[mx + mw / 2, modY - 34], [mx + mw / 2, modY]]);
  box(mx, modY, mw, modH);
  text(mx + 12, modY + 26, title, { size: 14.5, weight: 700, font: c.mono });
  lines.forEach((l, li) => text(mx + 12, modY + 52 + li * 21, l, { size: 13, color: c.sub }));
});

// Outside soundprism, below: outputs
const oy = fb + 48;
const ocol = [24, 257, 490, 723], oW = 213;
card(ocol[0], oy, oW, 96, 'ドックバー表示', ['非アクティブ NSPanel', 'ホバーで Hz・音名・dB']);
card(ocol[1], oy, oW, 96, 'DAW ウィンドウ', ['被り防止の縦フィット', '角丸の隙間を逆Rで一体化']);
card(ocol[2], oy, oW, 96, 'WAV クリップ', ['直近 10〜60 秒を保存', '32-bit float · Desktop']);
card(ocol[3], oy, oW, 96, '単一 JSON 設定', ['配置・プリセット・色', '新しい Mac へそのまま移行']);

ocol.forEach((x, i) => arrow([[x + oW / 2, fb], [x + oW / 2, oy]], { data: i !== 0 }));

out.push('</g>');
const H = oy + 96 + 24 - 48;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">soundprism の全体像</title>
<desc id="d">枠の中が soundprism。上から入ってくる Logic Pro / Ableton Live の音とウィンドウ位置、一時切替時の Mac 全体の音、soundboard の再生音とライブラリ・状態を Core Audio Process Tap で取得し、DSP と Metal で 6 つの計器（Spectrum・Waveform・Oscilloscope・Spectrogram・Stereo・Loudness）を 60fps 描画する。下へ出ていくもの：画面端のドックバー表示、DAW ウィンドウのフィットと角丸の一体化、WAV クリップ保存、単一 JSON 設定。</desc>
<defs><marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c.accent}"/></marker><marker id="open" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="${c.accent}" stroke-width="1.6"/></marker></defs>
${out.join('\n')}
</svg>
`;
writeFileSync(new URL('../src/assets/opus/soundprism-overview.svg', import.meta.url), svg);
console.log('wrote src/assets/opus/soundprism-overview.svg');
