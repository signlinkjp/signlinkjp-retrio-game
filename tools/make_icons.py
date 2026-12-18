"""RETRIO アプリアイコン／スプラッシュ生成。
入力: トモアキさん提供のアプリアイコン（1254x1254 JPEG）
  attachments/2026-12-19/560BCDA7-...jpg
出力:
  ios/App/App/Assets.xcassets/AppIcon.appiconset/  1024 マスター＋iPhone/iPad 一式（RGB・透過なし）
  ios/App/App/Assets.xcassets/Splash.imageset/      2732x2732（#100e11 背景＋アイコン中央）
  docs/app-icon/retrio-icon-1024.png               控え
  downloads/retro-x-preview/00-app-icon-1024.png    確認用
"""
from PIL import Image, ImageDraw
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WS = ROOT.parents[2]
SRC = WS / 'attachments/2026-12-19/560BCDA7-8C2D-4E11-A3A7-4C38832D98CE-3a83f5235e06442bb17fb5c947cd5529.jpg'

# 論理サイズ → ファイル名（monblo の実績ある一式に合わせる）
TARGETS = {
    'icon-20x20@1x.png': 20,
    'icon-20x20@2x.png': 40,
    'icon-20x20@3x.png': 60,
    'icon-29x29@1x.png': 29,
    'icon-29x29@2x.png': 58,
    'icon-29x29@3x.png': 87,
    'icon-40x40@2x.png': 80,
    'icon-40x40@3x.png': 120,
    'icon-60x60@3x.png': 180,
    'icon-76x76@1x.png': 76,
    'icon-76x76@2x.png': 152,
    'icon-83_5x83_5@2x.png': 167,
    'icon-1024x1024@1x.png': 1024,
}

def square_rgb(im):
    """正方形フィット: 非正方形なら短辺基準で中央を正方形に切り出し、RGB（透過なし）にする。"""
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGBA', im.size, (16, 14, 17, 255))
        bg.alpha_composite(im)
        im = bg
    im = im.convert('RGB')
    w, h = im.size
    if w != h:
        s = min(w, h)
        left = (w - s) // 2
        top = (h - s) // 2
        im = im.crop((left, top, left + s, top + s))
    return im

def main():
    src = Image.open(SRC)
    master = square_rgb(src)
    if master.size != (1024, 1024):
        master = master.resize((1024, 1024), Image.LANCZOS)
    icon_dir = ROOT / 'ios/App/App/Assets.xcassets/AppIcon.appiconset'
    for name, size in TARGETS.items():
        img = master if size == 1024 else master.resize((size, size), Image.LANCZOS)
        img.save(icon_dir / name, format='PNG', optimize=True)
    # Capacitor 生成時の既定ファイル名も同内容で残す
    master.save(icon_dir / 'AppIcon-512@2x.png', format='PNG', optimize=True)

    docs_dir = ROOT / 'docs/app-icon'
    docs_dir.mkdir(parents=True, exist_ok=True)
    master.save(docs_dir / 'retrio-icon-1024.png', format='PNG', optimize=True)
    prev_dir = WS / 'downloads/retro-x-preview'
    prev_dir.mkdir(parents=True, exist_ok=True)
    master.save(prev_dir / '00-app-icon-1024.png', format='PNG', optimize=True)

    # スプラッシュ 2732x2732（背景 #100e11＋中央にアイコン）
    splash = Image.new('RGB', (2732, 2732), '#100e11')
    s = 760
    ic = master.resize((s, s), Image.LANCZOS)
    splash.paste(ic, ((2732 - s) // 2, (2732 - s) // 2))
    spl_dir = ROOT / 'ios/App/App/Assets.xcassets/Splash.imageset'
    for n in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        splash.save(spl_dir / n, format='PNG', optimize=True)
    print('master', master.size, master.mode, 'files', len(TARGETS) + 1)

if __name__ == '__main__':
    main()
