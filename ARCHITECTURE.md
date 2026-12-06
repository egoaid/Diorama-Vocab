# ARCHITECTURE.md — Diorama Vocab (v0.4.0-beta.1)

## ディレクトリ構成（JSONデータ分離アーキテクチャ）

```text
/
├── index.html                 # エントリーHTML
├── manifest.json              # PWAマニフェスト
├── service-worker.js          # オフラインキャッシュ＆バージョン更新
├── version.json               # サーバー側バージョン定義
├── LICENSE                    # 著作権表示 (@egoaid)
├── robots.txt / sitemap.xml / llms.txt
├── icons/                     # ファビコン・PWAアイコン・OGP画像一式
├── css/
│   ├── layout.css             # レイアウト・カテゴリタブ・アップデートバナー
│   └── diorama-stage.css      # 2.5Dドールハウス・4層カード・デバッグコンソール
├── data/                      # 【分離された英語コンテンツJSON】
│   ├── pairs.json             # 22種類の関係性ペア定義
│   ├── situations.json        # 9種類の状況・トーンカード定義
│   └── scenes.json            # 37種類の4層セリフ＆単語ノートデータ
└── js/
    ├── version.js             # バージョン管理・サーバー照合・リロード更新
    ├── debug-logger.js        # デバッグログ収集・書き出し
    ├── data-loader.js         # JSON非同期ロード＆未定義組み合わせの自動フォールバック解決
    ├── audio-core.js          # Web Speech API 音声合成制御
    ├── ui-render.js           # カテゴリフィルタ・UI描画・ハイライト・比較ビュー
    └── app-main.js            # 初期化・イベント制御・Live AI生成
```

## データ分離のメリット
- 英語フレーズ・和訳・語彙解説を追加・修正する際、JavaScriptのロジックを一切触らずに `data/*.json` のみを編集・追加するだけで反映できます。
- `data/scenes.json` のキー規則は `"<pair_id>__<situation_id>"` です。新しい組み合わせを追加するだけで自動的に専用シーンとして認識されます。
