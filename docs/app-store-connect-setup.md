# App Store Connect — RETRIO 新規アプリ登録メモ（ブラウザ作業用）

ASC API では「App」レコードを新規作成できないため、以下の値でブラウザから作成する。
Bundle ID と配布プロファイルは **登録済み** なので、App 作成画面の Bundle ID 選択に出る。

## 1. 新しい App を作成（マイ App → ＋ → 新規 App）

| 項目 | 入力値 |
|---|---|
| プラットフォーム | iOS |
| アプリ名 | `RETRIO`（30文字以内。iTunes Search / ASC 既存アプリに同名なしを確認済み） |
| プライマリ言語 | 日本語 |
|  Bundle ID | `jp.signlink.Retrio`（一覧から選択。手入力しない） |
| SKU | `RETRIO001` |
| ユーザーアクセス | フルアクセス |

## 2. サブタイトル・カテゴリ・価格の候補（トモアキさんが確定）

| 項目 | 候補 |
|---|---|
| サブタイトル（30字以内） | `3画面レトロ端末＆ピクセルカメラ`（17字） |
| プライマリカテゴリ | 写真／ビデオ（または エンターテインメント。ゲーム3本も入っているので選択は本人判断） |
| 価格 | 未設定（買い切りにするか無料にするかはトモアキさんの判断。v1.0.0 に課金アイテムなし） |
| 年齢 | 4+ |
| 暗号化 | `ITSAppUsesNonExemptEncryption=false` を Info.plist に入れているので、輸出コンプライアンスは追加書類不要 |

## 3. App プライバシー

- 「データを収集していません」で公開（外部送信・解析 SDK なし。カメラ映像・写真・音楽・設定はすべて端末内）。
- プライバシーポリシー URL: このリポジトリの `privacy.html` を GitHub Pages 等で公開して設定する
  （例: `https://signlinkjp.github.io/<repo>/privacy.html`。Pages を有効にしたらその URL を使う）。
- カメラ／写真の利用目的は `privacy.html` の「2. カメラと写真について」に記載済み。

## 4. スクリーンショットの候補

`downloads/retro-x-preview/` に実画面撮影がある（844×390 CSS @2x = 1688×780 の横画面）。
- `01-home-landscape-default.png` — 3画面筐体ホーム
- `04-rear-chassis.png` — 背面（PIXEL CAMERA / VIDEO TAPE）
- `05-camera-live.png` / `06-camera-captured-rgb332.png` / `07-camera-filter-*.png` — ピクセルカメラ
- `09-video-tape-1photo.png` / `10-video-tape-detail.png` — VIDEO TAPE
- `20-game-action.png` / `20-game-shooter.png` / `20-game-puzzle.png` — 既存3ゲーム
- `50-game-rpg-start.png` / `52-game-rpg-magic.png` — PIXEL QUEST
- `60-game-race-start.png` / `61-game-race-accel.png` / `64-game-race-drift.png` — NEON DRIFT
- 6.7インチ／6.5インチ等の必須サイズへは、ASC の要求解像度に合わせて横画面のまま書き出し直す必要がある。

## 5. 審査提出前に確認する項目

- サポート URL（例: GitHub Pages の README か問い合わせページ）
- 連絡先: `t.maks.ts@gmail.com`
- カメラ用途文言（`Info.plist` の `NSCameraUsageDescription` / `NSPhotoLibraryAddUsageDescription`）が
  審査で説明できる文面になっていること（`docs/ios-setup.md` 参照）
- 実機での `getUserMedia`・写真ライブラリ保存・共有シート・音楽再生の確認（TestFlight）
