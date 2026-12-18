from pathlib import Path
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading, functools, math, struct, wave, io, time, json
ROOT=Path(__file__).resolve().parents[1]/'www'
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':844,'height':390},device_scale_factor=2,has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://127.0.0.1:'+str(server.server_port),wait_until='networkidle')
 assert page.locator('.side-screen').count()==2 and page.locator('.main-screen').count()==1
 assert page.locator('.dpad button').count()==4 and page.locator('.action').count()==4
 page.screenshot(path='/tmp/retro-home.png')
 page.locator('[data-tool=palette]').click()
 assert page.locator('.palette-choice').count()==12 and page.locator('.theme-choice').count()==3
 for i in range(12):
  page.locator('.palette-choice').nth(i).click()
  assert page.locator('.palette-choice').nth(i).get_attribute('aria-pressed')=='true'
 page.locator('.palette-choice').nth(2).click()
 page.locator('.theme-choice').nth(1).click()
 page.locator('#closePanel').click()
 page.screenshot(path='/tmp/retro-green.png')
 page.reload(); assert page.locator('#stage').get_attribute('data-theme')=='green'
 page.locator('[data-tool=palette]').click(); page.locator('.palette-choice').nth(0).click();page.locator('.theme-choice').nth(0).click();page.locator('#closePanel').click()
 page.locator('[data-key=y]').click()
 assert page.locator('.game-tile[data-id=action] .fav-dot').count()==1
 page.locator('[data-id=collection]').click(); assert page.locator('#panel').evaluate('(el)=>el.open');page.locator('#closePanel').click()
 for g in ['action','shooter','puzzle','rpg','race']:
  page.locator('[data-id='+g+']').click();assert page.locator('#playView').is_visible() and not page.locator('#homeView').is_visible()
  page.wait_for_timeout(200)
  page.keyboard.down('ArrowRight');page.wait_for_timeout(250);page.keyboard.up('ArrowRight')
  page.keyboard.down('a');page.wait_for_timeout(250);page.keyboard.up('a')
  if g=='rpg':
   page.wait_for_timeout(300);page.keyboard.press('y');page.wait_for_timeout(120);page.keyboard.press('x');page.keyboard.down('b');page.wait_for_timeout(150);page.keyboard.up('b')
  if g=='race':
   page.keyboard.down('a');page.keyboard.down('ArrowLeft');page.wait_for_timeout(400);page.keyboard.down('b');page.wait_for_timeout(200);page.keyboard.up('b');page.keyboard.up('ArrowLeft');page.keyboard.up('a')
  page.screenshot(path='/tmp/retro-'+g+'.png')
  page.locator('#gamePause').click();assert page.locator('#gamePause').inner_text()=='▶'
  page.locator('#gamePause').click();assert page.locator('#gamePause').inner_text()=='Ⅱ'
  if g in ('action','rpg','race'):
   with page.expect_download() as d:page.locator('#gamePhoto').click()
   assert d.value.suggested_filename.endswith('.png') and d.value.suggested_filename.startswith('retrio-'+g+'-')
  page.locator('#gameHome').click();assert page.locator('#homeView').is_visible()
 # favorites for the two new games (index 0 action -> right x2 = rpg, right x2 = race)
 page.locator('#homeButton').click()
 page.locator('[data-key=right]').click();page.locator('[data-key=right]').click();page.locator('[data-key=y]').click()
 assert page.locator('.game-tile[data-id=rpg] .fav-dot').count()==1
 page.locator('[data-key=right]').click();page.locator('[data-key=right]').click();page.locator('[data-key=y]').click()
 assert page.locator('.game-tile[data-id=race] .fav-dot').count()==1
 # Actual audio bytes import, persistence, playback.
 b=io.BytesIO()
 with wave.open(b,'wb') as w:
  w.setnchannels(1);w.setsampwidth(2);w.setframerate(8000)
  w.writeframes(b''.join(struct.pack('<h',int(math.sin(i*math.pi*2*440/8000)*1000)) for i in range(8000)))
 page.locator('#audioFiles').set_input_files({'name':'test.wav','mimeType':'audio/wav','buffer':b.getvalue()})
 page.wait_for_function("document.querySelector('#musicCount').textContent==='01'")
 page.locator('#playTrack').click();page.wait_for_function("!document.querySelector('#audio').paused")
 page.locator('#pauseTrack').click();assert page.locator('#audio').evaluate('(el)=>el.paused')
 page.reload();page.wait_for_function("document.querySelector('#musicCount').textContent==='01'")
 page.locator('[data-tool=data]').click()
 with page.expect_download() as d:page.get_by_text('設定を書き出す',exact=True).click()
 assert d.value.suggested_filename=='retrio-backup.json'
 page.locator('#backupFile').set_input_files({'name':'backup.json','mimeType':'application/json','buffer':json.dumps({'format':'RETRIO-1','settings':{'palette':4,'theme':'amber','favorites':['puzzle'],'scores':{'puzzle':123}}}).encode()})
 page.wait_for_function("document.querySelector('#stage').dataset.theme==='amber'")
 page.locator('#closePanel').click();assert page.locator('.game-tile[data-id=puzzle] .fav-dot').count()==1
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path='/tmp/retro-portrait.png')
 assert not errors,errors
 print('PASS: 3-screen shell, 12 palettes, 3 theme options, reload persistence, favorites, 5 playable games (incl. PIXEL QUEST & NEON DRIFT), pause/resume, PNG capture, audio import/play/pause/persistence, settings backup/restore; console page errors: 0')
 browser.close()
server.shutdown()
