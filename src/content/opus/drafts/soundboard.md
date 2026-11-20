---
title: "soundboard"
slug: soundboard
category: dev
description: "Macの音や鍵盤の演奏にエフェクトをかけ、聴く・録る・配信するためのメニューバーアプリ。"
image: "../../../assets/opus/soundboard.webp"
imageAlt: "グランドピアノを真上から見た形を使ったsoundboardのアプリアイコン"
date: 2026-11-20
draft: true
---

## 聴く音を作る

Mac全体の音、特定のアプリの音、鍵盤の入力を選び、エフェクトラックを通して聴けます。メニューバーからラックを開いて、EQやリバーブの設定を変えたり、組み合わせをプリセットに保存したりできます。

## 演奏を見て、別のアプリへ送る

鍵盤演奏を可視化し、音声とMIDIを記録できます。仮想オーディオ機器の soundboard-cable を使うと、処理後の音を画面収録や通話アプリの入力に送れます。配信に送る音には、マイクの声も混ぜられます。

SwiftとCore Audioで制作。エフェクトの音声処理には、Frieve-Aの[EffeTune](https://github.com/Frieve-A/effetune)のDSPコアを使用しています。
