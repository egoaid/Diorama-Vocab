# DEVELOPER_NOTES.md — 設計メモ・進捗・TODO

## 現在の進捗（v0.4.0-beta.1）
- [x] 英語コンテンツの外部JSON化（`data/pairs.json`, `data/situations.json`, `data/scenes.json`）
- [x] 22関係性ペア × 9状況カード（計37専用シーン）の収録
- [x] カテゴリ絞り込みタブとスマートシーン誘導の実装
- [x] PWA対応＆サーバーバージョン比較リロード機能

## シーン追加方法（JSON編集ガイド）
1. `data/scenes.json` に `"関係性ID__状況ID"` のキーでオブジェクトを追加します。
2. `speaker_a`, `speaker_b`, `inner_voice`, `narration`, `vocabulary_notes` の5項目を記述するだけで、アプリ側が自動的に専用シーンとして読み込みます。

## 今後のTODO
- [ ] 全22ペア×全9状況（198通り）のクロスバリエーションのさらなる拡充
- [ ] お気に入り単語のローカル保存（復習デッキ）機能
- [ ] Three.js による3Dドールハウスステージへのアップグレード
