# iOS（Capacitor 8）— RETRIO（レトリオ）

初回リリース **1.0.0（Build 101〜）**。App Store Connect の「App」レコードだけは API で作れないため、
トモアキさんのブラウザ作業が必要（`docs/app-store-connect-setup.md` に値と手順をまとめた）。

> 名称変更メモ（2026-12-19）: 開発中は `RETRO-X` だったが、トモアキさんの指示で正式名を **RETRIO（レトリオ）** に統一した。
> アプリ内のユーザー向け表記・`www/` の内部 ID（`retrio-settings` / `retrio-music` / `retrio-video-tape` / `RETRIO-1`）・
> iOS プロジェクト・Bundle ID をすべて RETRIO に揃えた。`jp.signlink.RetroX` という Bundle ID は **登録していない**。

## 確定値（2026-12-19 時点・ASC API で実行／確認）

| 項目 | 値 |
|---|---|
| Bundle ID | `jp.signlink.Retrio`（ASC bundleId id `JD2J3MNBT7` / name `RETRIO` / platform UNIVERSAL / seed `TGBNH8WJV6`） |
| Bundle ID capability | `IN_APP_PURCHASE` が1件付いている（ASC の既定。v1.0.0 では課金なし・未使用） |
| 配布プロファイル | `RETRIO App Store CI`（profile id `YU9749Z8T4` / UUID `85739617-b643-4274-9b95-e0ec20f0160e` / `IOS_APP_STORE` / ACTIVE / 期限 2027-12-02） |
| 署名証明書 | Apple Distribution: Tomoaki Shimabukuro `9NQH4S4YRU`（期限 2027-12-02）。プロファイル内の証明書はこの1枚のみ |
| Team ID | `TGBNH8WJV6` |
| 表示名 | `RETRIO`（`CFBundleDisplayName`） |
| アプリ名（ASC 候補） | `RETRIO`（iTunes Search で同名アプリなし。ASC 既存アプリ一覧にも同名なし） |
| マーケティングバージョン | `1.0.0`（pbxproj の `MARKETING_VERSION` は `1.0`、CI が `agvtool new-marketing-version 1.0.0` で設定） |
| ビルド番号 | ワークフローが `github.run_number + 100`（手動入力で上書き可）。pbxproj の初期値は `1` |
| 対応OS | iOS 15.0 以上、iPhone/iPad **横画面のみ**（LandscapeLeft / LandscapeRight） |
| 暗号化 | `ITSAppUsesNonExemptEncryption = false`（追加書類不要） |

プロファイルの実体（テスト用ではないことの確認）:
`get-task-allow=false` / `beta-reports-active=true` / `application-identifier=TGBNH8WJV6.jp.signlink.Retrio` /
証明書1枚（Apple Distribution）/ `ProvisionedDevices` なし。
`.mobileprovision` はリポジトリに入れない（`.gitignore` 済み・作業フォルダ保管）。

- 控え: `work/asc/signing/retrio-profile.mobileprovision`（`downloads/RETRIO_App_Store_CI.mobileprovision` にも複製）
- GitHub Secret `IOS_PROVISIONING_PROFILE_BASE64` 用 base64（16,188文字）: `work/asc/signing/retrio-profile-base64.txt`

## プロジェクト構成

```
www/                                   Web 本体（webDir。ビルド工程なしでそのまま Capacitor へコピー）
  index.html / style.css / app.js / pixel.js / camera.js / banner.jpg
capacitor.config.json                  appId jp.signlink.Retrio / appName RETRIO / webDir www
ios/
  debug.xcconfig                       CAPACITOR_DEBUG
  App/App.xcodeproj                    PRODUCT_BUNDLE_IDENTIFIER = jp.signlink.Retrio
  App/App/AppDelegate.swift            AppDelegate + RetrioAudio（AVAudioSession .playback）
                                       + RetrioBridgeViewController（WKWebView 調整）
                                       + RetrioNativeBridge（window.RetrioNative 注入）
                                       + RetrioPhotoPlugin（写真ライブラリ保存／共有シート）
  App/App/SceneDelegate.swift          ルートは RetrioBridgeViewController
  App/App/Info.plist                   表示名 RETRIO / 横画面のみ / Dark / 用途文言3種 / ITSAppUsesNonExemptEncryption=false
  App/App/Assets.xcassets/AppIcon.appiconset   トモアキさん提供アイコン（1254→1024 RGB・透過なし）＋13サイズ＋Contents.json
  App/App/Assets.xcassets/Splash.imageset       2732×2732（#100e11 背景＋アイコン中央）3枚
  App/App/Base.lproj/*.storyboard      Capacitor 標準（LaunchScreen は Splash を scaleAspectFill）
  App/CapApp-SPM                       capacitor-swift-pm 8.6.2（`cap sync` が管理）
  App/App/public                       `npm run ios:sync` が www/ から生成（Git 管理外）
docs/ios-testflight.yml                TestFlight ワークフロー（.github/workflows 版と同一内容）
.github/workflows/ios-testflight.yml   同上（GitHub 画面で新規作成するときは docs 側をコピー）
docs/app-store-connect-setup.md        ASC ブラウザ登録の値と手順
privacy.html                           プライバシーポリシー（日本語＋英語・データ収集なし）
tools/cap-shim.cjs                     コンテナ用 os.userInfo shim
tools/make_icons.py                    提供アイコン → AppIcon 一式・Splash 変換
tools/make_standalone.py               www/ → 単体HTML（RETRIO-No001-B-PIXEL-CAMERA.html）
```

## 同期（ローカル）

```sh
npm ci
npm run ios:sync        # node -r ./tools/cap-shim.cjs ... capacitor sync ios
npm test                # logic.cjs / pixel.cjs / ios_config.cjs
```

CI コンテナなどで `os.userInfo()` が ENOENT になる場合は `tools/cap-shim.cjs` を前置きする（`npm run ios:sync` は済み）。

## ビルド / TestFlight

`.github/workflows/ios-testflight.yml`（＝`docs/ios-testflight.yml`、内容は同一）を
**手動実行のみ**（`workflow_dispatch`）で回す。`signing=manual`・`upload=yes` が既定、ビルド番号は空欄なら `run_number + 100`。
ExportOptions は `method=app-store-connect` / `signingStyle=manual` / `provisioningProfiles[jp.signlink.Retrio] = RETRIO App Store CI`。
ワークフローは同期後に IPA の中の `Info.plist` を検査し、Bundle ID / 1.0.0 / ビルド番号 / 表示名 `RETRIO` が
一致しない場合は TestFlight へ上げる前に止まる。

必要な GitHub Secrets（PENTO シリーズと同じ8つ。**新規リポジトリに貼り直しが必要**）:

| Secret | 値 |
|---|---|
| `APP_STORE_CONNECT_KEY_ID` | `A3HP7J8LCK`（`notes/apple-asc-secrets.md`） |
| `APP_STORE_CONNECT_ISSUER_ID` | `a88c4a38-fcf8-44b6-afe8-0719ff0a8b2b`（同上） |
| `APP_STORE_CONNECT_PRIVATE_KEY` | `AuthKey_A3HP7J8LCK...p8` の中身をそのまま（BEGIN/END 行・改行含む） |
| `IOS_TEAM_ID` | `TGBNH8WJV6` |
| `IOS_DIST_CERT_P12_BASE64` | `base64 -w0 work/asc/signing/distribution-legacy.p12`（4,272字） |
| `IOS_DIST_CERT_PASSWORD` | `work/asc/signing/PASSWORD.txt` の中身 |
| `IOS_PROVISIONING_PROFILE_NAME` | `RETRIO App Store CI` |
| `IOS_PROVISIONING_PROFILE_BASE64` | 任意。`work/asc/signing/retrio-profile-base64.txt`（16,188字）を貼る場合は設定推奨（未設定なら Xcode が名前で取得） |

同じ値は vault の名前付きシークレット（`APP_STORE_CONNECT_PRIVATE_KEY` / `IOS_DIST_CERT_P12_BASE64` /
`IOS_DIST_CERT_PASSWORD` / `IOS_PROVISIONING_PROFILE_BASE64`）にも入っている（前回 MONBLO 登録時に保存）。
ただし `IOS_PROVISIONING_PROFILE_BASE64` は **アプリごとに別プロファイル**なので、RETRIO 用は上記の新しいファイルを使うこと。

## ネイティブ連携（`window.RetrioNative`）

- `RetrioBridgeViewController.capacitorDidLoad()` が `.atDocumentStart` のユーザースクリプトで
  `window.RetrioNative`（`saveImage(base64, filename)` / `shareImage(base64, filename)`）を注入し、
  `CAPPlugin` として `RetrioPhoto`（`RetrioPhotoPlugin`）を登録する。
- ブラウザでは従来どおり `navigator.share` → `<a download>` にフォールバック（`www/camera.js` の `exportPhoto`）。
- iOS アプリ内では `camera.js` が `window.RetrioNative.shareImage()` を先に呼び、共有シートが開けなければ
  `saveImage()` で写真ライブラリ（`PHPhotoLibrary` `.addOnly` / `NSPhotoLibraryAddUsageDescription`）へ直接保存する。
  どちらも失敗した場合のみ Web の書き出しへフォールバックする。
- カメラ: `getUserMedia`（`audio:false`）は iOS 15+ の WKWebView で `capacitor://localhost` が安全なコンテキストとして扱われ、
  Capacitor の `WebViewDelegationHandler` が撮影許可プロンプトを `.grant` で通す。許可文言は `NSCameraUsageDescription`。
  `allowsInlineMediaPlayback` は Capacitor が既定で有効。`server.hostname=localhost` / `iosScheme=capacitor` は変更していない。
- 音声: MUSIC PACK の再生を消音スイッチで止めないよう `AVAudioSession` を `.playback`（`.mixWithOthers`）に設定。
- WKWebView: ピンチ/バウンス無効、`pageZoom=1`、リンクプレビュー無効、Release では `isInspectable=false`（Debug のみ true）。
- Info.plist の用途文言:
  - `NSCameraUsageDescription`: 背面カメラの映像をピクセル写真として撮影するために使用。端末内だけで変換し外部送信しない。
  - `NSPhotoLibraryAddUsageDescription`: 作成したピクセル写真を写真ライブラリに保存するために使用。
  - `NSMicrophoneUsageDescription`: 動画録画で音声を扱う場合にマイクを使用（カメラ撮影では `audio:false` で取得しない）。

## 画面・セーフエリア

- `Info.plist` は LandscapeLeft / LandscapeRight のみ（iPhone・iPad 共通）、`UIRequiresFullScreen=true`、Dark 固定。
- Web 側は `viewport-fit=cover` + `env(safe-area-inset-*)`:
  - ゲーム画面の操作ボタン（`.game-top` / `.touch-left` / `.touch-right`）は safe-area を加算済み。
  - ダイアログ（`dialog` / `#panel.camera-panel`）に safe-area パディングと幅制限を追加（ノッチ横画面で閉じるボタンが欠けないように）。
  - ホーム筐体は 1120×598 を `resize()` で縮小中央配置するため、iPhone 14〜16 系の横画面セーフエリア内に収まる。
- アイコンはトモアキさん提供画像から 1024×1024 正方形フィット（1254→1024、RGB・透過なし）。
  `docs/app-icon/retrio-icon-1024.png` に控え、`downloads/retro-x-preview/00-app-icon-1024.png` で目視確認済み。
- `www/banner.jpg` は旧 `RETRO-X` ロゴ入り画像だったため、提供アイコンの中央ピクセルアート（夕日と城）から
  テキストなしのバナーを切り出して差し替えた（`tools/make_icons.py` とは別処理・切り出し座標 376,392–647,498）。

## 未実施（この環境では確認できないこと）

- Xcode / macOS での実アーカイブ（この環境は Linux。Swift は `swiftc -parse` の構文検査まで）
- TestFlight へのアップロード、実機のカメラ許可・実映像・写真ライブラリ保存・共有シート・音
- ASC の App レコード作成（ブラウザ作業・`docs/app-store-connect-setup.md`）
- GitHub 新規リポジトリ作成・Secrets 貼付・workflow ファイル作成（本人権限境界）
