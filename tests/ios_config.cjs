'use strict';
// RETRIO — iOS プロジェクト / 名前統一 / ワークフローの静的整合チェック（macOS 不要）
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const exists = p => fs.existsSync(path.join(ROOT, p));

// 1. Capacitor 設定
const cap = JSON.parse(read('capacitor.config.json'));
assert.equal(cap.appId, 'jp.signlink.Retrio');
assert.equal(cap.appName, 'RETRIO');
assert.equal(cap.webDir, 'www');
assert.equal(cap.server.hostname, 'localhost');
assert.equal(cap.server.iosScheme, 'capacitor');
assert.equal(cap.ios.contentInset, 'never');
assert.equal(cap.ios.scrollEnabled, false);
assert.equal(cap.ios.zoomEnabled, false);

// 2. Info.plist
const plist = read('ios/App/App/Info.plist');
for (const key of ['NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSPhotoLibraryAddUsageDescription',
  'UIRequiresFullScreen', 'ITSAppUsesNonExemptEncryption', 'CFBundleDisplayName']) {
  assert(plist.includes('<key>' + key + '</key>'), 'Info.plist missing ' + key);
}
assert(plist.includes('<string>RETRIO</string>'));
assert(plist.includes('<string>ja</string>'));
assert(plist.includes('UIInterfaceOrientationLandscapeRight'));
assert(plist.includes('UIInterfaceOrientationLandscapeLeft'));
assert(!plist.includes('<string>UIInterfaceOrientationPortrait</string>'), 'portrait must not be allowed');
assert(!plist.includes('UIInterfaceOrientationPortraitUpsideDown'));
assert(!plist.includes('RETRO-X'));
// 用途文言が空でない
for (const key of ['NSCameraUsageDescription', 'NSMicrophoneUsageDescription', 'NSPhotoLibraryAddUsageDescription']) {
  const m = plist.match(new RegExp('<key>' + key + '</key>\\s*<string>([^<]+)</string>'));
  assert(m && m[1].length > 8, key + ' text is empty');
}

// 3. Xcode プロジェクト
const pbx = read('ios/App/App.xcodeproj/project.pbxproj');
assert.equal((pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = jp\.signlink\.Retrio;/g) || []).length, 2);
assert(!pbx.includes('jp.signlink.RetroX'));
assert(/MARKETING_VERSION = 1\.0;/.test(pbx));
assert(/IPHONEOS_DEPLOYMENT_TARGET = 15\.0;/.test(pbx));
assert(pbx.includes('CURRENT_PROJECT_VERSION = 1;'));
const swift = read('ios/App/App/AppDelegate.swift') + read('ios/App/App/SceneDelegate.swift');
for (const sym of ['RetrioBridgeViewController', 'RetrioPhotoPlugin', 'RetrioNativeBridge', 'RetrioAudio', 'window.RetrioNative']) {
  assert(swift.includes(sym), 'Swift missing ' + sym);
}
assert(swift.includes('registerPluginInstance(RetrioPhotoPlugin())'));
assert(!swift.includes('RetroX'));
assert(read('www/camera.js').includes("window.RetrioNative"));
// SceneDelegate は RetroX ではなく RetrioBridgeViewController を root にする
assert(read('ios/App/App/SceneDelegate.swift').includes('rootViewController = RetrioBridgeViewController()'));

// 4. アイコン一式（1024 マスター + iPhone/iPad サイズ + Contents.json の参照）
const iconDir = 'ios/App/App/Assets.xcassets/AppIcon.appiconset';
const contents = JSON.parse(read(iconDir + '/Contents.json'));
assert(contents.images.length >= 13);
for (const img of contents.images) assert(exists(iconDir + '/' + img.filename), 'missing icon ' + img.filename);
const master = fs.readFileSync(path.join(ROOT, iconDir, 'icon-1024x1024@1x.png'));
assert.equal(master.readUInt32BE(16), 1024, 'icon width');
assert.equal(master.readUInt32BE(20), 1024, 'icon height');
assert.equal(master[25], 2, 'PNG color type must be RGB (no alpha)');
assert.equal(master[24], 8, 'bit depth');
assert(master.includes(Buffer.from('IEND')));
assert(fs.existsSync(path.join(ROOT, 'ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732.png')));

// 5. アプリ内のユーザー向け表記が RETRIO に統一されている
for (const f of ['www/index.html', 'www/app.js', 'www/camera.js', 'www/pixel.js']) {
  const s = read(f);
  assert(!s.includes('RETRO-X'), f + ' still has RETRO-X');
  assert(!/retro-x/i.test(s), f + ' still has retro-x');
}
assert(read('www/index.html').includes('<title>RETRIO</title>'));
assert(read('www/index.html').includes('RETRIO ホーム'));
assert(read('www/app.js').includes("'RETRIO-1'"));
assert(exists('www/banner.jpg'));
// 単体HTML（オフライン版）は www と同一内容
if (exists('RETRIO-No001-B-PIXEL-CAMERA.html')) {
  const standalone = read('RETRIO-No001-B-PIXEL-CAMERA.html');
  assert(standalone.includes('<title>RETRIO</title>'));
  assert(standalone.includes(read('www/camera.js').trim()));
  assert(!standalone.includes('RETRO-X'));
  assert(!exists('RETRO-X-No001-B-PIXEL-CAMERA.html'));
}

// 6. TestFlight ワークフロー（手動のみ・manual 既定・upload yes 既定・docs と .github が同一）
const docYml = read('docs/ios-testflight.yml');
const wfYml = read('.github/workflows/ios-testflight.yml');
assert.equal(docYml, wfYml, 'docs/ios-testflight.yml and .github/workflows/ios-testflight.yml differ');
assert(docYml.includes('name: RETRIO iOS TestFlight'));
assert(docYml.includes('workflow_dispatch:'));
assert(!/^\s+push:/m.test(docYml), 'workflow must be manual only');
assert(/options: \[manual, automatic\]\s+default: manual/.test(docYml));
assert(docYml.includes('BUNDLE_ID: jp.signlink.Retrio'));
assert(docYml.includes('RETRIO App Store CI'));
assert(docYml.includes('grep -qx "RETRIO"'));
assert(docYml.includes('npm test'));
assert(docYml.includes('npm run ios:sync'));
assert(!/MONBLO|Monblo|monblo/.test(docYml), 'MONBLO leftovers in workflow');
/options: \["yes", "no"\]\s+default: "yes"/.test(docYml) || assert.fail('upload default must be yes');

// 7. GitHub Secrets 名（ワークフローが参照する必須シークレット）
for (const sec of ['APP_STORE_CONNECT_KEY_ID', 'APP_STORE_CONNECT_ISSUER_ID', 'APP_STORE_CONNECT_PRIVATE_KEY',
  'IOS_TEAM_ID', 'IOS_DIST_CERT_P12_BASE64', 'IOS_DIST_CERT_PASSWORD', 'IOS_PROVISIONING_PROFILE_NAME']) {
  assert(docYml.includes('secrets.' + sec), 'workflow missing secret ' + sec);
}

console.log('PASS: iOS config (capacitor/Swift symbols/Info.plist landscape+usage texts/pbxproj Bundle ID jp.signlink.Retrio/icon set 1024 RGB no-alpha/RETRIO naming/TestFlight workflow manual+manual default+identical copies)');
