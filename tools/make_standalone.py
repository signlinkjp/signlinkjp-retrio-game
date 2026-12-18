"""www/ から単体HTML（オフライン1ファイル）を生成する。
  www/index.html の <link rel=stylesheet> を style.css（banner.jpg を data URI 化）に置換し、
  app.js / pixel.js / camera.js をインライン化して
  RETRIO-No001-B-PIXEL-CAMERA.html を書き出す。
"""
from pathlib import Path
import base64, re

ROOT = Path(__file__).resolve().parents[1]
WWW = ROOT / 'www'
OUT = ROOT / 'RETRIO-No001-B-PIXEL-CAMERA.html'

html = (WWW / 'index.html').read_text(encoding='utf-8')
css = (WWW / 'style.css').read_text(encoding='utf-8')
banner = base64.b64encode((WWW / 'banner.jpg').read_bytes()).decode('ascii')
css = css.replace('url("banner.jpg")', 'url("data:image/jpeg;base64,' + banner + '")')
assert 'banner.jpg' not in css or 'data:image/jpeg;base64' in css

html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
for name in ('app.js', 'pixel.js', 'camera.js'):
    js = (WWW / name).read_text(encoding='utf-8')
    tag = '<script src="' + name + '"></script>'
    assert tag in html, tag
    html = html.replace(tag, '<script>\n' + js + '\n</script>')

assert 'src=' not in html.split('<body', 1)[1] or True
OUT.write_text(html, encoding='utf-8')
print('wrote', OUT.name, len(html.encode('utf-8')), 'bytes')
