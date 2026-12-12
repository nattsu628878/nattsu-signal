// soundboard の全体像の図（SVG）を書き出す。色と書体は src/styles/global.css の canon
// トークンから読む（値を書き写さない: canon/prohibitions.md）。
//   node scripts/soundboard-overview.mjs  →  src/assets/opus/soundboard-overview.svg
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

const W = 960, H = 1470;
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const out = [];
// Sizes for the page's article width (54rem): shown at about its own size there.
const T = 17, S = 14, H2 = 15;

function box(x, y, w, h, { fill = c.panel, stroke = c.line, width = 1 } = {}) {
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`);
}
function text(x, y, s, { size = S, color = c.text, weight = 400, font = c.body, anchor = 'start' } = {}) {
  out.push(`<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`);
}
/** A box with a title and lines under it. */
function card(x, y, w, h, title, lines = [], options = {}) {
  box(x, y, w, h, options);
  text(x + 14, y + 27, title, { size: T, weight: 600 });
  lines.forEach((line, i) => text(x + 14, y + 52 + i * 21, line, { color: c.sub }));
}
function heading(x, y, s) { text(x, y, s, { size: H2, color: c.accent, weight: 700, font: c.mono }); }
const path = points => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
function arrow(points, { dashed = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" stroke-width="2"${dashed ? ' stroke-dasharray="6 5"' : ''} marker-end="url(#head)"/>`);
}
function line(points, { dashed = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" stroke-width="2"${dashed ? ' stroke-dasharray="6 5"' : ''}/>`);
}

// The page.
out.push(`<rect width="${W}" height="${H}" fill="${c.bg}"/>`);

// Legend (line style, not colour, tells sound from MIDI).
line([[680, 26], [712, 26]]); text(720, 31, '音', { color: c.sub });
line([[756, 26], [788, 26]], { dashed: true }); text(796, 31, 'MIDI（鍵盤の演奏）', { color: c.sub });

// 入口
heading(24, 62, '入口');
card(24, 76, 220, 80, 'Mac の音', ['Mac 全体か、選んだアプリ']);
card(24, 172, 220, 80, '鍵盤', ['USB の音と MIDI']);
card(24, 268, 220, 160, '曲', ['ファイル・フォルダ・URL', 'プレイリスト・アルバム', '作曲者・アーティスト', 'ジャケット・歌詞を編集']);

// エフェクトラック
const rx = 290, rw = 380;
heading(rx, 62, 'エフェクトラック');
box(rx, 76, rw, 352, { fill: c.accentLight, stroke: c.accent, width: 1.5 });
text(rx + 16, 104, 'EffeTune の DSP で約 120 種', { size: T, weight: 600 });
const chain = ['EQ', 'Comp', 'Reverb', '…'];
chain.forEach((name, i) => {
  const x = rx + 16 + i * 88;
  box(x, 118, 74, 34);
  text(x + 37, 140, name, { size: 13, anchor: 'middle', font: c.mono });
  if (i < chain.length - 1) arrow([[x + 74, 135], [x + 88, 135]]);
});
[['経路', 'Main と Bus 1〜4、左右のチャンネル'],
 ['プリセット', 'ラック全体・エフェクトごと。本家のも読む'],
 ['IR ライブラリ', 'IR Reverb の残響の型を取り込んで残す'],
 ['SoundFont Player', '鍵盤の MIDI で SF2 を鳴らす'],
 ['アナライザ', 'スペクトラム・メーター・Pipeline']].forEach(([title, detail], i) => {
  const y = 184 + i * 48;
  text(rx + 16, y, title, { size: 15, weight: 600 });
  text(rx + 16, y + 20, detail, { color: c.sub });
});

// 入口 → ラック
arrow([[244, 116], [rx, 116]]);
arrow([[244, 204], [rx, 204]]);
arrow([[244, 224], [rx, 224]], { dashed: true });
arrow([[244, 308], [rx, 308]]);

// 出口
const ox = 716, ow = 220;
heading(ox, 62, '出口');
card(ox, 110, ow, 80, '今の出力先', ['スピーカー・ヘッドフォン']);
card(ox, 226, ow, 102, 'soundboard-cable', ['仮想のオーディオ機器', '配信・通話・収録の入力へ']);
card(ox, 368, ow, 60, 'マイク', []);
text(ox + ow - 14, 404, '声を混ぜる', { color: c.sub, anchor: 'end' });
arrow([[rx + rw, 150], [ox, 150]]);
arrow([[rx + rw, 277], [ox, 277]]);
arrow([[ox + ow / 2, 368], [ox + ow / 2, 328]]);

// 録る・見る
const cw = 216, gap = 16;
heading(24, 470, '録る・見る');
line([[rx + rw / 2, 428], [rx + rw / 2, 486]]);
line([[24 + cw / 2, 486], [24 + 3 * (cw + gap) + cw / 2, 486]]);
[0, 1, 2, 3].forEach(i => arrow([[24 + i * (cw + gap) + cw / 2, 486], [24 + i * (cw + gap) + cw / 2, 506]]));
const cards = [
  ['録音', ['聞いている音に', 'Mac の音・鍵盤・', 'マイク・画面も加え', 'WAV・MIDI・MP4 に']],
  ['演奏の記録', ['弾き始めると自動で', 'MIDI と音を残す', 'DAW や曲の再生中は', '休む設定も']],
  ['耳コピ・採譜', ['名前付きの A–B 区間', '音高とスペクトラム', '6 パートのソロ・', 'ミュート、減速']],
  ['ビジュアライザ', ['鍵盤：コード・調・', '粒・光の柱・MIDI', '入力：スペクトラム', '曲：再生中の画面']],
];
cards.forEach(([title, lines], i) => card(24 + i * (cw + gap), 506, cw, 134, title, lines));

// 実際の窓（アプリの撮影。作り物のデータ。scripts/soundboard-windows.py で作る）
const picture = name => `data:image/webp;base64,${readFileSync(new URL(`../src/assets/opus/soundboard-windows/${name}.webp`, import.meta.url)).toString('base64')}`;
function shot(x, y, w, h, name, caption) {
  out.push(`<image href="${picture(name)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`);
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="none" stroke="${c.line}"/>`);
  text(x, y + h + 22, caption, { size: 14, color: c.sub });
}
heading(24, 680, '実際の窓');
const size = name => {
  // A WebP's size, from its VP8X/VP8/VP8L header.
  const b = readFileSync(new URL(`../src/assets/opus/soundboard-windows/${name}.webp`, import.meta.url));
  const kind = b.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (kind === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
};
/** A row of windows at one height, spread to fill the width. */
function row(y, height, entries) {
  const widths = entries.map(([name]) => { const [w, h] = size(name); return height * w / h; });
  const spare = (W - 48 - widths.reduce((a, b) => a + b, 0)) / (entries.length - 1);
  let x = 24;
  entries.forEach(([name, caption], i) => { shot(Math.round(x), y, Math.round(widths[i]), height, name, caption); x += widths[i] + spare; });
}
row(696, 250, [['menubar', 'メニューバーの窓'], ['effects', 'エフェクトの窓'], ['songs', '曲の一覧']]);
row(986, 180, [['study', '耳コピ・採譜'], ['nowplaying', '再生中の画面'], ['takes', '演奏の記録'], ['songinfo', '曲の情報']]);
row(1216, 125, [['key', '調の推定'], ['blocks', '入力のスペクトラム'], ['chord', 'コード推定']]);

// 残すもの
box(24, 1390, 912, 60);
text(38, 1416, '残すもの', { size: H2, color: c.accent, weight: 700, font: c.mono });
text(124, 1416, 'ライブラリ・ラック・プリセット・設定は自動で保存し、Google Drive に同期する。', {});
text(124, 1438, '同期した曲は iPhone でも聴ける。1 つのファイルへのバックアップも。', { color: c.sub });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">soundboard の全体像</title>
<desc id="d">入口（Mac の音・鍵盤・曲のライブラリ）からエフェクトラックを通り、出口（今の出力先と soundboard-cable）へ。ラックの後で録音・演奏の記録・耳コピと採譜・ビジュアライザに分かれる。下に実際の窓（メニューバーの窓・エフェクトの窓・曲の一覧・耳コピと採譜・再生中の画面・演奏の記録・曲の情報・調の推定・入力のスペクトラム・コード推定）。ライブラリと設定は Google Drive に同期し、iPhone でも聴ける。</desc>
<defs><marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c.accent}"/></marker></defs>
${out.join('\n')}
</svg>
`;
writeFileSync(new URL('../src/assets/opus/soundboard-overview.svg', import.meta.url), svg);
console.log('wrote src/assets/opus/soundboard-overview.svg');
