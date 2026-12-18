"""RETRIO — window.RetrioNative（iOSネイティブ連携）のフォールバック検証。
Chromium で window.RetrioNative をモックし、camera.js の exportPhoto が
  1) shareImage が shared:true を返す → ダウンロードせず完了
  2) shareImage が失敗し saveImage が saved:true → 「写真ライブラリに保存しました」
  3) shareImage も saveImage も失敗 → 従来の書き出し（ダウンロード）へフォールバック
を確認する。実機 Swift の動作ではなく Web 側の分岐点検。
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, functools, struct, zlib

ROOT = Path(__file__).resolve().parents[1] / 'www'

def sample_png():
    def chunk(t, d): return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    raw = b''.join(b'\x00' + b''.join(bytes((x * 8, y * 10, (x + y) * 4)) for x in range(32)) for y in range(24))
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', 32, 24, 8, 2, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 844, 'height': 390}, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto('http://127.0.0.1:' + str(server.server_port), wait_until='networkidle')

    # モック注入（document_start で実機ブリッジより先に入る想定と同じ形）
    page.evaluate("""() => {
      window.__nativeCalls = [];
      window.__nativeMode = 'share-ok';
      window.RetrioNative = {
        version: 'ios-test',
        shareImage: (b64, name) => {
          window.__nativeCalls.push(['shareImage', b64.length, name]);
          if (window.__nativeMode === 'share-ok') return Promise.resolve({ shared: true, error: '' });
          if (window.__nativeMode === 'save-ok') return Promise.resolve({ shared: false, error: 'x' });
          return Promise.resolve({ shared: false, error: 'x' });
        },
        saveImage: (b64, name) => {
          window.__nativeCalls.push(['saveImage', b64.length, name]);
          if (window.__nativeMode === 'save-ok') return Promise.resolve({ saved: true, denied: false, error: '' });
          if (window.__nativeMode === 'save-denied') return Promise.resolve({ saved: false, denied: true, error: '' });
          return Promise.resolve({ saved: false, denied: false, error: 'y' });
        }
      };
    }""")

    # 写真を1枚テープへ入れる（TOOLS>カメラ→背面→レンズ→写真を選択→テープ保存）
    page.locator('[data-tool=photo]').click()
    page.locator('#rearLens').click()
    page.wait_for_selector('.camera-preview')
    page.locator('#cameraImportFile').set_input_files({'name': 'fixture.png', 'mimeType': 'image/png', 'buffer': sample_png()})
    page.wait_for_function("document.querySelector('.camera-preview') && !document.querySelector('.camera-preview canvas').hidden")
    page.get_by_text('📼 テープ保存', exact=True).click()
    page.wait_for_function("document.querySelector('.saved-badge').textContent.includes('保存済み')")
    page.locator('dialog .camera-controls').get_by_text('VIDEO TAPE', exact=True).click()
    page.wait_for_selector('.tape-thumb img')
    page.locator('.tape-thumb').first.click()
    page.wait_for_timeout(300)

    # 1) shareImage 成功 → ダウンロードなし・notify
    page.evaluate("window.__nativeMode='share-ok'; window.__nativeCalls=[]")
    downloads = []
    page.on('download', lambda d: downloads.append(d.suggested_filename))
    page.get_by_text('端末へ保存／共有', exact=True).click()
    page.wait_for_timeout(500)
    calls = page.evaluate("window.__nativeCalls")
    assert calls and calls[0][0] == 'shareImage' and calls[0][1] > 100 and calls[0][2].startswith('retrio-pixel-'), calls
    assert not downloads, downloads
    toast = page.locator('#toast').inner_text()
    assert '共有シート' in toast, toast

    # 2) shareImage 失敗 → saveImage 成功
    page.evaluate("window.__nativeMode='save-ok'; window.__nativeCalls=[]")
    page.get_by_text('端末へ保存／共有', exact=True).click()
    page.wait_for_timeout(500)
    calls = page.evaluate("window.__nativeCalls")
    assert [c[0] for c in calls] == ['shareImage', 'saveImage'], calls
    assert not downloads, downloads
    toast = page.locator('#toast').inner_text()
    assert '写真ライブラリに保存しました' in toast, toast

    # 3) 写真への追加が拒否（denied）→ ダウンロードへは進まず、許可を案内
    page.evaluate("window.__nativeMode='save-denied'; window.__nativeCalls=[]")
    page.get_by_text('端末へ保存／共有', exact=True).click()
    page.wait_for_timeout(400)
    assert [c[0] for c in page.evaluate('window.__nativeCalls')] == ['shareImage', 'saveImage']
    assert '許可されていません' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text()

    # 4) shareImage・saveImage とも失敗 → Web の書き出し（share 不可環境なので <a download>）へフォールバック
    page.evaluate("window.__nativeMode='fail'; window.__nativeCalls=[]")
    with page.expect_download() as d:
        page.get_by_text('端末へ保存／共有', exact=True).click()
    assert d.value.suggested_filename.startswith('retrio-pixel-'), d.value.suggested_filename
    calls = page.evaluate("window.__nativeCalls")
    assert [c[0] for c in calls] == ['shareImage', 'saveImage'], calls

    assert not errors, errors
    print('PASS: window.RetrioNative mock — shareImage ok / saveImage fallback / denied notice / both fail → web download fallback; base64 payload & retrio-pixel filename; page errors: 0')
    browser.close()
server.shutdown()
