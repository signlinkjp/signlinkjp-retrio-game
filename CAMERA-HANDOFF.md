# RETRIO No.001-B — PIXEL CAMERA & VIDEO TAPE
2026-12-19 / Camera extension v0.2

## 操作
1. ホームの右上TOOLSからカメラをタップ → 端末背面表示。筐体色は選択中の12色と同じ。
2. レンズ／CAMERA ONをタップ → 背面カメラ優先の映像取得（音声は要求しない）。
3. 撮影 → 6種類のカラーモードと5段階のドット密度、ディザリングON/OFFを調整。
4. 「テープ保存」でアプリ内VIDEO TAPEにPNGを保存。「端末へ保存／共有」で共有シートまたはPNGダウンロード。両方が必要な場合は両ボタンを押す。
5. 背面のVIDEO TAPEまたは表面TOOLSのVIDEO TAPEから閲覧・拡大・書き出し・削除。MUSIC PACKとは別ストア。

## データと画質
- 写真は端末内のCanvasで変換（サーバー送信なし）。元の撮影写真は変換時のメモリのみで保持し、テープには変換後PNGだけを保存。ドットの長辺最大320、書き出し長辺最大1536、整数倍の最近傍スケーリング。
- ブラウザ内IndexedDBに200枚／合計100MBの上限で保存。自動削除なし。端末のOSやブラウザによる保存領域の消去・アプリのアンインストール等ではデータが失われることがあるため、大切な写真は端末にも書き出す。
- カメラ許可拒否、API未対応時は端末カメラのファイル選択・既存写真読み込みを利用可能な環境で使用。直接カメラの起動は安全なコンテキスト（通常HTTPSまたはlocalhost）と許可が必要。
- 撮影時、画面終了時、非表示になった時にカメラストリームを停止。許可ダイアログの遅延で画面を移動した際も取得したトラックを停止。

## 既存機能
前面3画面・十字キー・A/B/X/Y・12色・画面3テーマ、3ゲーム、音楽管理、ゲーム中のPNG・動画REC、設定保存は維持。TOOLSの写真撮影・動画RECへの入口をそれぞれ「カメラ」「VIDEO TAPE」に更新。ゲーム中の写真・動画RECは元のUIから使える。VIDEO TAPEは今回、カメラ写真のみ保存。

## 実装状況と次工程
- 実装: Web版。変換・テープ保管・共有/ダウンロードの処理を追加。
- 単体検証: Node構文検証、既存ゲームロジック、6色モード・ドット密度・アルファ合成・ディザリング・実PNG生成/再読込・最近傍ブロックを検証（PASS）。
- ブラウザ結合検証（2026-12-19完了）: Chromium＋仮想カメラで `tests/camera_smoke.py` を完走（PASS）。`tests/smoke.py` も PASS。`camera_smoke.py` の `VIDEO TAPE` セレクタは3要素一致の strict mode エラーを `dialog .camera-controls` 内に限定して修正済み。
- iOS（Capacitor 8）: `ios/` プロジェクトを追加。Info.plist に `NSCameraUsageDescription` / `NSMicrophoneUsageDescription` / `NSPhotoLibraryAddUsageDescription`、横画面固定、`window.RetrioNative`（`RetrioPhotoPlugin`: 共有シート／写真ライブラリ保存）を実装。詳細は `docs/ios-setup.md`。
- 未検証: 実機カメラ／実映像、IndexedDB結合、実機の写真アプリへの保存、TestFlight実機。
- ネイティブ側の残課題: 実機で `getUserMedia`・共有シート・写真保存・MediaRecorder（ゲーム中REC）・音楽再生の確認。Android は未着手。
- test-evidence/pixel-filter-test.png は同じ合成テストパターンを6種の実装フィルターに通して生成した確認画像。実機カメラ写真ではない。

No.001-AのREADMEに記載したプロトタイプ全体の前提は継続。新しいREADMEでは本資料を先に読む。
