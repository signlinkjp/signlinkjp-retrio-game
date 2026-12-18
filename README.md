# RETRIO（レトリオ）No.001-B — 3画面端末・ピクセルカメラ

正式名: **RETRIO**（2026-12-19、開発中の仮名 RETRO-X から改称）。
最新のカメラ・ビデオテープ機能は CAMERA-HANDOFF.md、iOS/TestFlight 整備は `docs/ios-setup.md` を参照してください。

# RETRIO No.001-A — 3画面端末・アプリ基盤

2026-12-19 / v0.1.0
ユーザーのRETRIOコンセプト画像を基準に、既存ゲーム機のロゴ・外部ゲーム素材を使用せず、独自の3画面筐体を作成したブラウザ型試作です。

## 起動
- `www/index.html` を静的HTTPサーバーで開く（例: `python3 -m http.server 8080 --directory www`）。
- 同梱の単体HTML（`RETRIO-No001-B-PIXEL-CAMERA.html`、`python3 tools/make_standalone.py` で再生成）はCSS、JavaScript、バナー画像を内蔵。オフラインで画面・ゲームを動かせる構成。ただしfile://やアプリ内プレビューでは音楽保存、ダウンロード等のブラウザ機能が制限されることがあるため、HTTP(S)での起動を推奨。
- 横画面向け。キーボードは矢印キー、A/Enter、B、X、Y。ゲーム中はタッチボタン／キーボード対応。

## 画面・機能
- 左上MUSIC／中央縦長ゲーム選択／右上TOOLSの3画面。上部カートリッジ、左下十字キー、右下4丸ボタンを固定。HOMEは左側で十字キーより上。
- 本体12色、LCD 3テーマ、CRT走査線、設定保存。
- MUSIC PACK: ローカル音楽ファイルの追加・削除・再生・前後選曲、IndexedDB保存。1ファイル40MBまで。音楽を同梱せず、サーバーへのアップロードもしない。
- 遊べる5ゲーム: CRYSTAL TRAIL（アクション）、STAR CIRCUIT（シューティング）、PRISM LINK（パズル）、PIXEL QUEST（見下ろしミニRPG）、NEON DRIFT（レトロアーケードレーシング）。
- PIXEL QUEST: 十字キー移動、Aで剣攻撃／宝箱を開ける、Bで盾ガード（HPが減っているときは回復スキル）、Xでポーション、Yでサンダー魔法。スライム・スケルトンを倒してレベルアップし、鍵で2つの扉を開けて最奥のボス（キングスライム）を倒すとGAME CLEAR。
- NEON DRIFT: ←→ステアリング、Aアクセル（長押し／連打でターボゲージが溜まり満タンでTURBO発動）、Bブレーキ／ドリフト。カーブ・ライバル車・オイル・コーンを避けながら3周（制限時間60秒＋周回ごと＋25秒）でゴール。
- ゲーム中は筐体を隠し、画面全体にCanvasを表示（縦横比維持）。最小限の半透明の方向・操作ボタン、HOME/一時停止/写真/動画。PIXEL QUEST と NEON DRIFT では B ボタンがゲーム操作（ガード／ブレーキ）に割り当てられ、一時停止は画面の Ⅱ ボタンかキーボードの P キー。
- ゲームのPNG書き出し。MediaRecorder対応環境のみ最大60秒動画書き出し（映像のみ）。iOSアプリでは `window.RetrioNative`（`RetrioPhotoPlugin`）経由で共有シート／写真ライブラリ保存に対応（`docs/ios-setup.md`）。
- お気に入り、ハイスコア、設定JSONのバックアップ/復元。音楽はバックアップ対象外。

## iOS（Capacitor 8）— TestFlight 整備済み
- Bundle ID `jp.signlink.Retrio` / 表示名 `RETRIO` / iOS 15.0 以上 / 横画面のみ。ASC に Bundle ID と配布プロファイル `RETRIO App Store CI` を登録済み。
- Capacitor 8.6.2 の `ios/` プロジェクト、`Info.plist` 用途文言、`RetrioPhotoPlugin`（写真保存・共有）、`docs/ios-testflight.yml`（`signing=manual` 既定・手動実行のみ）を同梱。
- アイコンはトモアキさん提供の1254×1254画像を1024×1024 RGB・透過なしへ変換し、iPhone/iPad 一式を `AppIcon.appiconset` に組み込み済み。
- 次工程: GitHub 新規リポジトリ作成＋Secrets 貼付＋Actions 実行 → 実機カメラ／写真保存の確認 → ASC 新規アプリ作成。詳細は `docs/ios-setup.md` / `docs/app-store-connect-setup.md`。

## 検証（2026-12-19）
- Node.js: `tests/logic.cjs` PASS / `tests/pixel.cjs` PASS / `tests/ios_config.cjs` PASS（`npm test`）。
- Playwright（Chromium 仮想カメラ）: `tests/smoke.py` PASS / `tests/camera_smoke.py` PASS（仮想カメラで Live→撮影→テープ保存→再読込→書き出し→画像読込→フィルター→削除→既存ゲームまで完走）。
  - `camera_smoke.py` は `VIDEO TAPE` ボタンのセレクタが3要素に一致して strict mode で落ちていたため、`dialog .camera-controls` 内に限定する修正を入れている。
- 商標調査、実機カメラ／写真ライブラリ保存、TestFlight配布は未実施。
