"""Run after installing Playwright Chromium: python -m playwright install chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, functools, struct, zlib
ROOT=Path(__file__).resolve().parents[1]/'www'
def sample_png():
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',32,24,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(b'\x00'+b''.join(bytes((x*8,y*10,(x+y)*4)) for x in range(32)) for y in range(24))))+chunk(b'IEND',b'')
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    context=browser.new_context(viewport={'width':844,'height':390},permissions=['camera'],accept_downloads=True)
    page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto('http://127.0.0.1:'+str(server.server_port),wait_until='networkidle')
    assert page.locator('.side-screen').count()==2 and page.locator('.main-screen').count()==1
    page.locator('[data-tool=photo]').click();assert page.locator('#rearChassis').is_visible() and not page.locator('#chassis').is_visible()
    page.locator('#rearLens').click()
    page.wait_for_function("document.querySelector('.camera-preview video').videoWidth>0")
    page.get_by_text('● 撮影',exact=True).click()
    page.wait_for_function("!document.querySelector('.camera-preview canvas').hidden")
    page.wait_for_function("document.querySelector('.camera-preview video').srcObject===null")
    page.get_by_text('📼 テープ保存',exact=True).click()
    page.wait_for_selector('.saved-badge',state='visible')
    page.wait_for_function("document.querySelector('.saved-badge').textContent.includes('保存済み')")
    page.locator('dialog .camera-controls').get_by_text('VIDEO TAPE',exact=True).click()
    page.wait_for_selector('.tape-thumb img')
    assert page.locator('.tape-thumb').count()==1
    page.locator('#closePanel').click()
    page.reload()
    page.locator('[data-tool=record]').click()
    page.wait_for_selector('.tape-thumb img')
    assert page.locator('.tape-thumb').count()==1
    page.locator('.tape-thumb').click()
    with page.expect_download() as download: page.get_by_text('端末へ保存／共有',exact=True).click()
    assert download.value.suggested_filename.endswith('.png')
    page.get_by_text('テープに戻る',exact=True).click()
    page.get_by_text('＋ カメラ',exact=True).click()
    page.locator('#cameraImportFile').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':sample_png()})
    page.wait_for_function("!document.querySelector('.camera-preview canvas').hidden")
    page.locator('.camera-controls select').first.select_option('green')
    page.locator('.camera-controls select').nth(1).select_option('320')
    page.get_by_text('📼 テープ保存',exact=True).click()
    page.wait_for_function("document.querySelector('.saved-badge').textContent.includes('保存済み')")
    page.locator('dialog .camera-controls').get_by_text('VIDEO TAPE',exact=True).click();page.wait_for_function("document.querySelectorAll('.tape-thumb').length===2")
    page.on('dialog',lambda d:d.accept())
    page.locator('.tape-item').first.get_by_text('削除',exact=True).click()
    page.wait_for_function("document.querySelectorAll('.tape-thumb').length===1")
    page.locator('#closePanel').click(); page.locator('#frontButton').click()
    page.locator('[data-id=action]').click();assert page.locator('#playView').is_visible();page.locator('#gameHome').click()
    assert page.locator('#chassis').is_visible()
    assert not errors,errors
    print('PASS: rear/front, fake rear camera, capture, camera stream shutdown, tape save/reload/export, image import, filter, delete, existing game.')
    browser.close()
server.shutdown()
