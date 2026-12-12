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

const W = 960, H = 960;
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

// Outside soundboard, above: what comes in. Each card stands over what it goes to.
const col = [24, 257, 490, 723], cardW = 213;
heading(24, 62, '入ってくるもの');
card(col[0], 72, cardW, 72, '曲のファイル', ['ファイル・フォルダ・URL']);
card(col[1], 72, cardW, 72, 'Mac の音', ['Mac 全体か、選んだアプリ']);
card(col[2], 72, cardW, 72, '鍵盤', ['USB の音と MIDI']);
card(col[3], 72, cardW, 72, 'マイク', ['配信に送る声']);

// soundboard itself: everything inside the frame.
const fy = 184, fb = 780;
out.push(`<rect x="24" y="${fy}" width="912" height="${fb - fy}" rx="${radius * 2}" fill="none" stroke="${c.accent}" stroke-width="2.5"/>`);
// Its name on the frame, between the arrows coming in.
out.push(`<rect x="150" y="${fy - 13}" width="132" height="26" fill="${c.bg}"/>`);
text(158, fy + 7, 'soundboard', { size: 18, color: c.accent, weight: 700, font: c.mono });

// The library, the rack, and what is sent on.
const top = 228;
card(48, top, 190, 176, '曲のライブラリ', ['プレイリスト・アルバム', '作曲者・アーティスト', 'ジャケット・歌詞', '耳コピの区間']);
const rx = 262, rw = 436, rh = 334;
box(rx, top, rw, rh, { fill: c.accentLight, stroke: c.accent, width: 1.5 });
text(rx + 16, top + 28, 'エフェクトラック：EffeTune の DSP で約 120 種', { size: T, weight: 600 });
const chain = ['EQ', 'Comp', 'Reverb', '…'];
chain.forEach((name, i) => {
  const x = rx + 16 + i * 104;
  box(x, top + 44, 88, 34);
  text(x + 44, top + 66, name, { size: 13, anchor: 'middle', font: c.mono });
  if (i < chain.length - 1) arrow([[x + 88, top + 61], [x + 104, top + 61]]);
});
[['経路', 'Main と Bus 1〜4、左右のチャンネル'],
 ['プリセット', 'ラック全体・エフェクトごと。本家のも読む'],
 ['IR ライブラリ', 'IR Reverb の残響の型を取り込んで残す'],
 ['SoundFont Player', '鍵盤の MIDI で SF2 を鳴らす'],
 ['アナライザ', 'スペクトラム・メーター・Pipeline']].forEach(([title, detail], i) => {
  const y = top + 108 + i * 46;
  text(rx + 16, y, title, { size: 15, weight: 600 });
  text(rx + 16, y + 20, detail, { color: c.sub });
});
card(722, top, 190, 96, 'マイクを混ぜる', ['cable に送る音だけ']);
card(722, top + 112, 190, rh - 112, '保存と同期', ['ラック・プリセット・', '設定・ライブラリを', '自動で保存し、', 'Google Drive へ同期', '1 つのファイルにも', 'バックアップできる']);

// Into soundboard.
arrow([[col[0] + cardW / 2 - 24, 144], [col[0] + cardW / 2 - 24, top]]);
arrow([[col[1] + cardW / 2, 144], [col[1] + cardW / 2, top]]);
arrow([[col[2] + cardW / 2 - 20, 144], [col[2] + cardW / 2 - 20, top]]);
arrow([[col[2] + cardW / 2 + 20, 144], [col[2] + cardW / 2 + 20, top]], { dashed: true });
arrow([[col[3] + cardW / 2 - 6, 144], [col[3] + cardW / 2 - 6, top]]);
// Inside.
arrow([[238, top + 88], [rx, top + 88]]);
arrow([[rx + rw, top + 48], [722, top + 48]]);

// 録る・見る
const cw = 204, gap = 16, ry = 640;
heading(48, ry - 30, '録る・見る');
line([[rx + rw / 2, top + rh], [rx + rw / 2, ry - 16]]);
line([[48 + cw / 2, ry - 16], [48 + 3 * (cw + gap) + cw / 2, ry - 16]]);
[0, 1, 2, 3].forEach(i => arrow([[48 + i * (cw + gap) + cw / 2, ry - 16], [48 + i * (cw + gap) + cw / 2, ry]]));
[['録音', ['聞いている音に', 'Mac の音・鍵盤・', 'マイク・画面も加える']],
 ['演奏の記録', ['弾き始めると自動で', 'MIDI と音を残す', 'DAW の起動中は休む']],
 ['耳コピ・採譜', ['名前付きの A–B 区間', '音高とスペクトラム', '6 パートのソロ・減速']],
 ['ビジュアライザ', ['鍵盤：コード・調・粒', '入力：スペクトラム', '曲：再生中の画面']]].forEach(([title, lines], i) => card(48 + i * (cw + gap), ry, cw, 116, title, lines));

// Outside soundboard, below: where things go.
const oy = fb + 56;
heading(24, fb + 32, '出ていくもの');
card(col[0], oy, cardW, 96, '今の出力先', ['スピーカー・ヘッドフォン', 'ラックを通した音']);
card(col[1], oy, cardW, 96, 'ファイル', ['録音と演奏の記録', 'WAV・MIDI・MP4']);
card(col[2], oy, cardW, 96, 'Google Drive', ['ライブラリと設定', 'iPhone でも聴ける']);
card(col[3], oy, cardW, 96, 'soundboard-cable', ['仮想のオーディオ機器', '通話・配信・収録の入力へ']);
col.forEach((x, i) => arrow([[x + cardW * (i ? 0.5 : 0.7), fb], [x + cardW * (i ? 0.5 : 0.7), oy]]));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">soundboard の全体像</title>
<desc id="d">枠の中が soundboard。上から入ってくるもの（曲のファイル・Mac の音・鍵盤・マイク）が、曲のライブラリとエフェクトラックに入る。ラックの後で録音・演奏の記録・耳コピと採譜・ビジュアライザに分かれる。下へ出ていくもの：今の出力先、ファイル、Google Drive（iPhone でも聴ける）、soundboard-cable。</desc>
<defs><marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c.accent}"/></marker></defs>
${out.join('\n')}
</svg>
`;
writeFileSync(new URL('../src/assets/opus/soundboard-overview.svg', import.meta.url), svg);
console.log('wrote src/assets/opus/soundboard-overview.svg');
