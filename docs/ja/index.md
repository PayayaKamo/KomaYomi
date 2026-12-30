---
layout: home
titleTemplate: false
description: KomaYomi（格读）の使い方。パソコン、ブラウザー、スマートフォン向けのリーダーを比較し、プロジェクトの移動、Slide での発表、Files での作品検索を案内します。
title: KomaYomi（格读）— ローカル優先の漫画精読ツール

hero:
  name: KomaYomi（格读）
  text: 漫画を一コマずつ読む
  tagline: 同じページを日・中・英で読み比べ、気になる場面にノートや注釈を付けられます。登録は不要です。
  image:
    src: /assets/screenshots/hero-real-library.webp
    alt: 実際のライブラリを使った3言語の比較リーダー。漫画の絵はぼかし処理済み
  actions:
    - theme: brand
      text: はじめる
      link: /ja/guide/introduction
    - theme: alt
      text: 各版を比較
      link: /ja/guide/editions
    - theme: alt
      text: Slide の使い方
      link: https://payayakamo.github.io/KomaYomi-slide/?view=guide&lang=ja

features:
  - title: Desktop · デスクトップ版
    details: 画像フォルダーからコマを自動検出し、訳文の位置を調整。画像とノートをまとめて保存します。
    link: /ja/guide/installation
    linkText: インストールと起動
  - title: Mobile · スマホとタブレット
    details: Android、iOS、HarmonyOS NEXT で作品を持ち歩くために、導入方法と対応形式を確認します。
    link: /ja/guide/mobile
    linkText: モバイル版に取り込む
  - title: Online · ブラウザー版
    details: ブラウザーでプロジェクトを開き、訳文を比較してノートを書き、編集済みのコピーを保存します。
    link: /ja/guide/online
    linkText: ブラウザーで読む
  - title: Slide · マンガのプレゼン
    details: コマをカットに変えて、カメラの動きと字幕を追加。再生や編集、動画に合う形式を選びます。
    link: /ja/guide/slide
    linkText: リーダーと Slide を連携する
  - title: Files · 作品カタログ
    details: タイトルや作者で作品を検索し、収録されている話とダウンロードの可否を確認します。
    link: /ja/guide/files
    linkText: カタログの使い方
  - title: プロジェクトファイル
    details: 端末を替える前に、画像を含める場合と端末にだけ残るデータを確認します。
    link: /ja/guide/project-files
    linkText: .mnproj 形式を知る
---

## なぜ KomaYomi なのか

漫画を外国語で読むとき、たいてい窓が三つ必要です。原作、翻訳、辞書。さらにノートアプリを開き、書きたい一文の位置はだいたいずれています。KomaYomi（格读）は、同じページの日本語・中国語・英語を一つの窓に並べ、まずコマに分け、Markdown ノートと注釈を絵のその場所に貼れるようにします。作業の単位はページではなくコマです。

デスクトップ版では画像を `raw/` に、コマ、ノート、タグ、注釈を `data/` 以下の JSON に保存します。[Online](/ja/guide/online) はブラウザー内に、[Mobile](/ja/guide/mobile) は端末内にデータを保存します。端末を替える前に[移せるデータの違い](/ja/guide/editions)をご確認ください。

作者ページ：[X · @payayakamo](https://x.com/payayakamo) · [note · @payayakamo](https://note.com/payayakamo)。どちらも作者個人のページで、製品サイトではありません。

## デスクトップ版のはじめ方

1. **入れる、または走らせる**：[GitHub Releases](https://github.com/PayayaKamo/KomaYomi/releases) からビルドを入手。または `npm install && npm run dev` で `http://127.0.0.1:5173` を開く。
2. **ページを置く**：`raw/<巻>/<言語>/<話>/001.jpg` に置くか、「ファイル → ライブラリフォルダーを開く…」を使う。
3. **話を開く**：初回はコマが自動検出される（下書きとして扱う）。比較リーダーで読み、ノートを書き、書き出す。

インストール方法の詳細、初回のフォルダー構成、コマの修正は[インストールと起動](/ja/guide/installation)と[はじめに](/ja/guide/introduction)にあります。

## デスクトップ版の機能

KomaYomi（格读）の現行版は **1.2.0** です。開発版では[単語帳の CSV 出力](/ja/guide/notes#vocabulary)も利用できます。

<div class="status-list">
  <div><strong>読む</strong> — 複数作品のルートを含むライブラリのスキャン、サイドバーのページ一覧 3 表示、コマ検出と手動編集、分割と番号の並べ替え、レイアウトテンプレート、言語別マスク付きの比較リーダー、原版ビュー、1:1 の拡大ビュー、ページ・話をまたぐ前後のコマと自動センタリング、集中モードと読み取り専用モード。</div>
  <div><strong>ノートと注釈</strong> — ページ／コマ単位の Markdown ノート、種類付きノート（背景知識・単語・つぶやき、有効な言語ごとに1種類、色を選べるカスタム種類）、絵に貼るピンと件数付きポップオーバー、ノート検索、単一エディター、アンカーと引き出し線付きで言語ごとに分かれたベクター注釈と右クリックメニュー、Undo スタックと連動する操作履歴。</div>
  <div><strong>プロジェクトと出力</strong> — 開いた `.mnproj` へ書き戻す保存、デスクトップ版の「名前を付けて保存…」（ブラウザーではダウンロードにフォールバック）、注釈を既定で焼き込む HTML / PNG / PDF（印刷）/ Word エクスポート、Xiaohongshu（RED）向け共有画像、バックアップ ZIP と定期バックアップ、キャッシュ管理、オフライン書き込みキュー付き WebDAV ソース、スキーマ検証付きのアトミック保存と `.bak` ローテーション・同時書き込みロック、CLI バッチツール。</div>
  <div><strong>内蔵デモ</strong> — デスクトップ版のインストーラーにはデモプロジェクト（インストーラーの約 65 MB）が同梱されます。ウェルカム画面から開くと日・中・英の実データを試せ、デモを終了すると追加されたページが削除され、元の状態に戻ります。</div>
  <div><strong>計画中</strong> — アプリ内での画像形式変換（名前変更と分割は前処理にあります）と、より広範な統合テスト。</div>
</div>

このサイトで <Badge type="warning" text="予定" /> と表示されているものは**まだ実装されていません**。コードにない挙動をページが説明している場合は、この注記を優先し、その機能は利用できないものと考えてください。

## GitHub のプロジェクト

- リーダー · [デスクトップ版](https://github.com/PayayaKamo/KomaYomi) · [Online](https://github.com/PayayaKamo/KomaYomi-online) · [Mobile](https://github.com/PayayaKamo/KomaYomi-mobile)
- 関連ツール · [Slide](https://github.com/PayayaKamo/KomaYomi-slide) · [Files](https://github.com/PayayaKamo/KomaYomi-files)
- サイトの修正はメインリポジトリの[ドキュメント原稿](https://github.com/PayayaKamo/KomaYomi/tree/main/docs)で行います。CI が[公開用リポジトリ](https://github.com/PayayaKamo/KomaYomi-docs)へ自動で反映します。

## 次に読む

- はじめてですか？ [はじめに](/ja/guide/introduction) を読んでから [インストールと起動](/ja/guide/installation) へ。
- 全体像を知りたい？ [基本概念](/ja/concepts) から始めてください。
- JSON を扱う、プラグインを書く？ [データ形式](/ja/data-format) と [レイアウトテンプレートとプラグイン](/ja/extending) へ。
- ページが見つからない、エクスポートが壊れた？ [FAQ とトラブルシューティング](/ja/faq) を見てください。

::: tip ドキュメントの言語
英語が主要な言語です。中国語訳は `/zh/`、日本語訳は `/ja/` にあります。各ページはそれぞれの状態を個別に示します。
:::
