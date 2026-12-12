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

const W = 960;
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
// Sound and data are told apart by the arrow's shape, not by a legend: sound is a thick
// solid line with a filled head, data (files, MIDI, sync) a thin dashed line with an open head.
const stroke = data => data ? 'stroke-width="1.75" stroke-dasharray="5 4"' : 'stroke-width="3.5"';
function arrow(points, { data = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" ${stroke(data)} marker-end="url(#${data ? 'open' : 'head'})"/>`);
}
function line(points, { data = false } = {}) {
  out.push(`<path d="${path(points)}" fill="none" stroke="${c.accent}" ${stroke(data)}/>`);
}

// The page.
out.push('<rect width="100%" height="100%" fill="BG"/>'.replace('BG', c.bg));

// Everything is drawn 48 higher (the space once kept for a legend).
out.push('<g transform="translate(0 -48)">');

// Outside soundboard, above: what comes in. Each card stands over what it goes to.
const col = [24, 257, 490, 723], cardW = 213;
card(col[0], 72, cardW, 72, '曲のファイル', ['ファイル・フォルダ・URL']);
card(col[1], 72, cardW, 72, 'Mac の音', ['Mac 全体か、選んだアプリ']);
card(col[2], 72, cardW, 72, '鍵盤', ['USB の音と MIDI']);
card(col[3], 72, cardW, 72, 'マイク', ['配信に送る声']);

// soundboard itself: everything inside the frame.
// The frame: from above the library and the rack to below 録る・見る (the same sums as further down).
const fy = 184, fb = 228 + 262 + 84 + 116 + 24;
out.push(`<rect x="24" y="${fy}" width="912" height="${fb - fy}" rx="${radius * 2}" fill="none" stroke="${c.accent}" stroke-width="2.5"/>`);
// Its name on the frame, between the arrows coming in.
out.push(`<rect x="150" y="${fy - 13}" width="132" height="26" fill="${c.bg}"/>`);
text(158, fy + 7, 'soundboard', { size: 18, color: c.accent, weight: 700, font: c.mono });

// The library, the rack, and what is sent on.
const top = 228;
card(48, top, 190, 176, '曲のライブラリ', ['プレイリスト・アルバム', '作曲者・アーティスト', 'ジャケット・歌詞', '耳コピの区間']);
const rx = 262, rw = 436, rh = 262;
box(rx, top, rw, rh, { fill: c.accentLight, stroke: c.accent, width: 1.5 });
text(rx + 16, top + 28, 'エフェクトラック：EffeTune の DSP で約 120 種', { size: T, weight: 600 });
text(rx + 16, top + 50, '本家の測定・補正以外のエフェクトをすべて使える', { color: c.sub });
const chain = ['EQ', 'Comp', 'Reverb', '…'];
chain.forEach((name, i) => {
  const x = rx + 16 + i * 104;
  box(x, top + 66, 88, 34);
  text(x + 44, top + 88, name, { size: 13, anchor: 'middle', font: c.mono });
  if (i < chain.length - 1) arrow([[x + 88, top + 83], [x + 104, top + 83]]);
});
[['経路', 'Main と Bus 1〜4、左右のチャンネル'],
 ['プリセット', 'ラック全体・エフェクトごと。本家のも読む'],
 ['アナライザ', 'スペクトラム・メーター・Pipeline']].forEach(([title, detail], i) => {
  const y = top + 134 + i * 44;
  text(rx + 16, y, title, { size: 15, weight: 600 });
  text(rx + 16, y + 20, detail, { color: c.sub });
});
card(722, top, 190, 96, 'マイクを混ぜる', ['cable に送る音だけ']);
card(722, top + 112, 190, rh - 112, '保存と同期', ['ラック・設定・', 'ライブラリを保存し、', 'Google Drive へ同期']);

// Into soundboard.
arrow([[col[0] + cardW / 2 - 24, 144], [col[0] + cardW / 2 - 24, top]], { data: true });
arrow([[col[1] + cardW / 2, 144], [col[1] + cardW / 2, top]]);
arrow([[col[2] + cardW / 2 - 20, 144], [col[2] + cardW / 2 - 20, top]]);
arrow([[col[2] + cardW / 2 + 20, 144], [col[2] + cardW / 2 + 20, top]], { data: true });
text(col[2] + cardW / 2 + 30, 172, 'MIDI', { size: 13, color: c.sub, font: c.mono });
arrow([[col[3] + cardW / 2 - 6, 144], [col[3] + cardW / 2 - 6, top]]);
// Inside.
arrow([[238, top + 88], [rx, top + 88]]);
arrow([[rx + rw, top + 48], [722, top + 48]]);

// 録る・見る
const cw = 204, gap = 16, ry = top + rh + 84;
line([[rx + rw / 2, top + rh], [rx + rw / 2, ry - 44]]);
line([[48 + cw / 2, ry - 44], [48 + 3 * (cw + gap) + cw / 2, ry - 44]]);
[0, 1, 2, 3].forEach(i => arrow([[48 + i * (cw + gap) + cw / 2, ry - 44], [48 + i * (cw + gap) + cw / 2, ry]]));
[['録音', ['聞いている音に', 'Mac の音・鍵盤・', 'マイク・画面も加える']],
 ['演奏の記録', ['弾き始めると自動で', 'MIDI と音を残す', 'DAW の起動中は休む']],
 ['耳コピ・採譜', ['名前付きの A–B 区間', '音高とスペクトラム', '6 パートのソロ・減速']],
 ['ビジュアライザ', ['鍵盤：コード・調・粒', '入力：スペクトラム', '曲：再生中の画面']]].forEach(([title, lines], i) => card(48 + i * (cw + gap), ry, cw, 116, title, lines));

// Outside soundboard, below: where things go.
const oy = fb + 48;
card(col[0], oy, cardW, 96, '今の出力先', ['スピーカー・ヘッドフォン', 'ラックを通した音']);
card(col[1], oy, cardW, 96, 'ファイル', ['録音と演奏の記録', 'WAV・MIDI・MP4']);
card(col[2], oy, cardW, 96, 'Google Drive', ['ライブラリと設定', 'iPhone でも聴ける']);
card(col[3], oy, cardW, 96, 'soundboard-cable', ['仮想のオーディオ機器', '通話・配信・収録の入力へ']);
// Sound to the speakers and the cable; data to the files and Google Drive.
col.forEach((x, i) => arrow([[x + cardW / 2, fb], [x + cardW / 2, oy]], { data: i === 1 || i === 2 }));
out.push('</g>');
const H = oy + 96 + 24 - 48;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">
<title id="t">soundboard の全体像</title>
<desc id="d">枠の中が soundboard。上から入ってくるもの（曲のファイル・Mac の音・鍵盤・マイク）が、曲のライブラリとエフェクトラックに入る。ラックの後で録音・演奏の記録・耳コピと採譜・ビジュアライザに分かれる。下へ出ていくもの：今の出力先、ファイル、Google Drive（iPhone でも聴ける）、soundboard-cable。</desc>
<defs><marker id="head" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${c.accent}"/></marker><marker id="open" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="13" markerHeight="13" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9" fill="none" stroke="${c.accent}" stroke-width="1.6"/></marker></defs>
${out.join('\n')}
</svg>
`;
writeFileSync(new URL('../src/assets/opus/soundboard-overview.svg', import.meta.url), svg);
console.log('wrote src/assets/opus/soundboard-overview.svg');
