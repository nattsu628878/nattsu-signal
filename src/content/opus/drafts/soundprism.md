---
title: "soundprism"
slug: soundprism
category: dev
description: "Logic Pro・Ableton Live と同時起動・自動スナップする常駐オーディオビジュアライザ。"
image: "../../../assets/opus/soundprism-collage.webp"
imageAlt: "soundprism の実画面を敷き詰めた画像。Spectrum・Loudness・Oscilloscope・Spectrogram・Waveform・Stereo の 6 計器と、それらを 1 本に並べたドックバー全体、中央にアプリアイコン"
date: 2026-12-23
fullBleed: true
featured: true
draft: true
---

<div class="diagram">

![soundprism の全体像。Logic Pro / Ableton Live・soundboard・Mac 全体の音を Core Audio Process Tap で取り込み、vDSP と Metal で Spectrum・Waveform・Oscilloscope・Spectrogram・Stereo・Loudness の 6 計器を 60fps で描画する。あわせて DAW ウィンドウの自動フィットと角丸の一体化、WAV クリップ保存、単一 JSON 設定を扱う](../../../assets/opus/soundprism-overview.svg)

</div>

<div class="shots">
<figure>

![Ableton Live の上端に soundprism を配置した使用画面。バー下側の逆 R で Ableton Live の上端角丸と一体に収まる](../../../assets/opus/soundprism-ableton-top.webp)

<figcaption>Ableton Live の上端に配置</figcaption>
</figure>
<figure>

![Logic Pro の下端に soundprism を配置した使用画面。バー上側の逆 R で Logic Pro の下端角丸と一体に収まる](../../../assets/opus/soundprism-logic-bottom.webp)

<figcaption>Logic Pro の下端に配置</figcaption>
</figure>
</div>

## 6つのビジュアライザ

Spectrum・Waveform・Oscilloscope・Spectrogram・Stereometer・Loudness & Level の 6 系統を、画面の上端または下端に張り付く 1 本のドックバーへ自由に並べられます。見出しのドラッグで順番を入れ替え、境界のドラッグで幅比率やバーの高さを調整し、用途ごとの配置を名前付きプリセットとして保存できます。Spectrum や Spectrogram にカーソルを載せると、その位置の周波数・音名・レベルを読み取れます。

## DAWと同時起動

Core Audio Process Tap を使い、マスターへプラグインを挿さずに Logic Pro や Ableton Live の出力音だけを直接取り込みます。DAW の起動と同時にバーが現れ、別アプリや仮想デスクトップへ移ると自動で休止し、DAW が開いているディスプレイと Space に静かに留まります。DAW の横幅にバーを揃えたうえで縦の重なりだけを自動調整し、macOS のウィンドウ角丸に沿ってバー側から逆 R で埋めることで、DAW の枠と一体に収まる見た目にしています。

## soundboard連携

兄弟アプリの [soundboard](../soundboard/) と連携し、ライブラリ内の曲や今鳴っている音から平均スペクトル曲線と統合 LUFS を計算して、DAW のスペクトラムへ目標線として重ねられます。`soundboard` の出力経路の状態を自動で読み取るため、DAW 停止中にリファレンス曲を流したときの A/B 切替でも、音が二重に重ならずに切り替わります。

## その他の機能

- 音声クリップの保存：鳴っている音を常時 60 秒リング保持し、直近 10・30・60 秒を 32-bit float WAV としてデスクトップへ書き出し（`⌃⌥S`）
- Spectrum の Mid / Side 分離表示、傾き（Tilt）調整、ピークホールド、ピンクノイズ基準線（-3 dB/oct）
- Waveform の 3 帯域色分け（低・中・高域）とスクロール時間幅の切替
- Oscilloscope の自己相関ピッチ同期（40〜2000 Hz）とステレオ重ね表示
- Spectrogram の GPU テクスチャ連続描画と 3 配色切替
- Loudness の ITU-R BS.1770 準拠 LUFS（M / S / I）・Peak・CLIP とアナログ風 VU 切替
- DAW ダークグレー・Canon グリーン（`#628878`）・高コントラストの 3 テーマと不透明度調整
- 非アクティブ `NSPanel` で DAW のキーボード操作を奪わず、ショートカット（`⌃⌥M` 表示切替・`⌃⌥B` A/B 切替・`⌃⌥F` フィット・`⌃⌥S` クリップ保存）で操作
- 全設定を単一の JSON ファイルへ集約し、新しい Mac へそのまま移行可能

Swift・AppKit・Core Audio Process Tap・Accelerate（vDSP）・Metal で制作。
