# -*- coding: utf-8 -*-
"""生成 Microsoft Store 海报、主视觉、方形图、徽标和 7 张带标题的商店截图。

用法（需要 Pillow）：
    python scripts/make-store-art.py [--version 0.1.3]
输出到 artifacts/marketing/covers/<version>/。产品画面只使用 store-screenshots
目录里的真实截图；scripts/assets/ 下的背景是 AI 生成的抽象光带，不含文字、
界面或任何游戏官方美术。
"""
import argparse
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

VERSION = '0.1.3'

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def out_dir():
    return os.path.join(ROOT, 'artifacts', 'marketing', 'covers', VERSION)


def shots_dir():
    return os.path.join(ROOT, 'src-tauri', 'target', 'release', VERSION, 'store-screenshots')


def shot(name):
    return os.path.join(shots_dir(), name)


ICON = os.path.join(ROOT, 'src-tauri', 'icons', '1024x1024.png')
BG_WIDE = os.path.join(ROOT, 'scripts', 'assets', 'store-bg.png')
BG_TALL = os.path.join(ROOT, 'scripts', 'assets', 'store-bg-tall.png')

_FONTS = r'C:\Windows\Fonts'
FONT_BOLD = next((os.path.join(_FONTS, f) for f in ('HarmonyOS_Sans_SC_Bold.ttf', 'msyhbd.ttc')
                  if os.path.exists(os.path.join(_FONTS, f))), 'msyhbd.ttc')
FONT_REG = next((os.path.join(_FONTS, f) for f in ('HarmonyOS_Sans_SC_Regular.ttf', 'msyh.ttc')
                 if os.path.exists(os.path.join(_FONTS, f))), 'msyh.ttc')

WHITE = (255, 255, 255)
CYAN = (64, 224, 220)
CORAL = (255, 92, 92)
MUTED = (200, 214, 230)

# The quick-preset capture is a dialog on a dark backdrop; crop to the dialog.
QUICK_PRESET_CROP = (310, 0, 1064, 768)


def font(path, size):
    return ImageFont.truetype(path, size)


def background(w, h):
    """Cover-crop the AI backdrop that matches the aspect ratio best."""
    src = BG_TALL if h > w and os.path.exists(BG_TALL) else BG_WIDE
    if not os.path.exists(src):
        return Image.new('RGBA', (w, h), (6, 10, 22, 255))
    bg = Image.open(src).convert('RGB')
    scale = max(w / bg.width, h / bg.height)
    bg = bg.resize((round(bg.width * scale), round(bg.height * scale)), Image.LANCZOS)
    left, top = (bg.width - w) // 2, (bg.height - h) // 2
    return bg.crop((left, top, left + w, top + h)).convert('RGBA')


def shade(img, side='left', reach=0.62, strength=200):
    """Darken one side so headline text keeps contrast over the light ribbons."""
    w, h = img.size
    grad = Image.new('L', (256, 1))
    for x in range(256):
        grad.putpixel((x, 0), round(strength * max(0.0, 1 - x / (255 * reach)) ** 1.4))
    if side == 'top':
        grad = grad.rotate(-90, expand=True).resize((w, h))
    else:
        grad = grad.resize((w, h))
    img.alpha_composite(Image.composite(Image.new('RGBA', (w, h), (4, 8, 18, 255)),
                                        Image.new('RGBA', (w, h), (0, 0, 0, 0)), grad))


def rounded_mask(size, radius):
    scale = 3
    m = Image.new('L', (size[0] * scale, size[1] * scale), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), radius=radius * scale, fill=255)
    return m.resize(size, Image.LANCZOS)


def load_shot(name, crop=None):
    im = Image.open(shot(name)).convert('RGBA')
    return im.crop(crop) if crop else im


def place_window(canvas, im, width, xy, radius=22, glow=CYAN):
    """Paste a real capture as a floating window with a coloured glow and hairline."""
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    x, y = xy
    box = (x, y, x + im.width, y + im.height)
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((box[0] - 30, box[1] - 10, box[2] + 30, box[3] + 40), radius=radius + 30,
                        fill=glow + (70,))
    canvas.alpha_composite(layer.filter(ImageFilter.GaussianBlur(70)))
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((box[0] + 6, box[1] + 26, box[2] + 6, box[3] + 34),
                                             radius=radius, fill=(0, 0, 0, 170))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(30)))
    canvas.paste(im, (x, y), rounded_mask(im.size, radius))
    line = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(line).rounded_rectangle(box, radius=radius, outline=(255, 255, 255, 60), width=2)
    canvas.alpha_composite(line)
    return box


def pill(canvas, xy, text, f, accent=CYAN, filled=False):
    """Translucent capsule label, composited so the fill blends with the backdrop."""
    x, y = xy
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(text, font=f)
    ph, px = round(f.size * 1.9), round(f.size * 0.95)
    tint, edge = (accent + (46,), accent + (200,)) if filled else ((255, 255, 255, 24), (255, 255, 255, 90))
    d.rounded_rectangle((x, y, x + tw + px * 2, y + ph), radius=ph // 2, fill=tint, outline=edge, width=2)
    canvas.alpha_composite(layer)
    ImageDraw.Draw(canvas).text((x + px, y + ph / 2), text, font=f,
                                fill=(accent if filled else WHITE) + (255,), anchor='lm')
    return x + tw + px * 2


def gradient_text(canvas, xy, text, f, top=WHITE, bottom=(170, 236, 232)):
    """Bold headline with a subtle vertical white→cyan gradient fill."""
    d = ImageDraw.Draw(canvas)
    l, t, r, b = d.textbbox(xy, text, font=f)
    mask = Image.new('L', canvas.size, 0)
    ImageDraw.Draw(mask).text(xy, text, font=f, fill=255)
    fill = Image.new('RGBA', (1, max(1, b - t)))
    for i in range(fill.height):
        k = i / max(1, fill.height - 1)
        fill.putpixel((0, i), tuple(round(top[c] + (bottom[c] - top[c]) * k) for c in range(3)) + (255,))
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    layer.paste(fill.resize((r - l, b - t)), (l, t))
    canvas.paste(layer, (0, 0), mask)
    return b


def brand(canvas, xy, size):
    d = ImageDraw.Draw(canvas)
    icon = Image.open(ICON).convert('RGBA').resize((size, size), Image.LANCZOS)
    canvas.alpha_composite(icon, xy)
    d.text((xy[0] + size + size * 0.28, xy[1] + size * 0.5), '萌新工具箱', font=font(FONT_BOLD, round(size * 0.46)),
           fill=WHITE + (255,), anchor='ls')
    d.text((xy[0] + size + size * 0.29, xy[1] + size * 0.58), 'MXTOOLS', font=font(FONT_REG, round(size * 0.24)),
           fill=MUTED + (220,), anchor='lt')


# In-game capture (firing range) already shipped as the app's FOV help image.
# Used only as a lightly blurred, dimmed backdrop; never official key art.
GAME_BG = os.path.join(ROOT, 'src', 'assets', 'images', 'apex', 'fov_120.jpg')


def soft_background(w, h):
    """Blurred in-game scene with a dark top band for the headline."""
    src = GAME_BG if os.path.exists(GAME_BG) else (BG_TALL if h > w else BG_WIDE)
    if not os.path.exists(src):
        return Image.new('RGBA', (w, h), (6, 10, 22, 255))
    bg = Image.open(src).convert('RGB')
    scale = max(w / bg.width, h / bg.height)
    bg = bg.resize((round(bg.width * scale), round(bg.height * scale)), Image.LANCZOS)
    left, top = (bg.width - w) // 2, (bg.height - h) // 2
    img = bg.crop((left, top, left + w, top + h)).filter(ImageFilter.GaussianBlur(max(w, h) // 360)).convert('RGBA')
    img.alpha_composite(Image.new('RGBA', (w, h), (6, 10, 20, 70)))
    shade(img, 'top', 0.45, 190)
    return img


def centered(d, y, text, f, fill):
    d.text(((d.im.size[0] - d.textlength(text, font=f)) / 2, y), text, font=f, fill=fill)


def bleed_window(canvas, im, width, top, radius=24):
    """Large real capture centred horizontally, running off the bottom edge.

    Store thumbnails are small; a big, partially cropped window keeps the UI
    legible, which a small floating window on a busy background does not.
    """
    w, h = canvas.size
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im = im.crop((0, 0, width, min(im.height, h - top + radius)))
    x = (w - width) // 2
    box = (x, top, x + im.width, top + im.height)
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((box[0], box[1] + 20, box[2], box[3] + 60), radius=radius,
                                             fill=(0, 0, 0, 200))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(40)))
    canvas.paste(im, (x, top), rounded_mask(im.size, radius))
    line = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(line).rounded_rectangle((box[0], box[1], box[2] - 1, box[3] + radius), radius=radius,
                                           outline=(255, 255, 255, 50), width=2)
    canvas.alpha_composite(line)


def make_showcase(path, name, title, subtitle, crop=None, w=1920, h=1080):
    img = soft_background(w, h)
    d = ImageDraw.Draw(img)
    centered(d, 64, title, font(FONT_BOLD, 80), WHITE + (255,))
    centered(d, 172, subtitle, font(FONT_REG, 38), MUTED + (235,))
    im = load_shot(name, crop)
    bleed_window(img, im, 1000 if crop else 1640, 270)
    img.convert('RGB').save(path, 'PNG', optimize=True)


def make_hero(path, w=1920, h=1080):
    img = soft_background(w, h)
    d = ImageDraw.Draw(img)
    icon = Image.open(ICON).convert('RGBA').resize((96, 96), Image.LANCZOS)
    f_title = font(FONT_BOLD, 84)
    title = '萌新工具箱'
    tw = d.textlength(title, font=f_title)
    x0 = round((w - (96 + 28 + tw)) / 2)
    img.alpha_composite(icon, (x0, 56))
    d.text((x0 + 124, 104), title, font=f_title, fill=WHITE + (255,), anchor='lm')
    centered(d, 176, 'Apex / PUBG 游戏配置工具 · 免费、无广告', font(FONT_REG, 40), MUTED + (235,))
    bleed_window(img, load_shot('01-apex-launch.png'), 1560, 280)
    img.convert('RGB').save(path, 'PNG', optimize=True)


def make_poster(path, w=1440, h=2160):
    """2:3 poster; title stays in the upper two-thirds per the Store rule."""
    img = soft_background(w, h)
    d = ImageDraw.Draw(img)
    icon_size = 300
    icon = Image.open(ICON).convert('RGBA').resize((icon_size, icon_size), Image.LANCZOS)
    img.alpha_composite(icon, ((w - icon_size) // 2, 200))
    centered(d, 560, '萌新工具箱', font(FONT_BOLD, 150), WHITE + (255,))
    centered(d, 770, 'Apex / PUBG 游戏配置工具', font(FONT_REG, 60), MUTED + (240,))
    centered(d, 860, '免费 · 无广告', font(FONT_REG, 60), MUTED + (240,))
    bleed_window(img, load_shot('06-quick-preset.png', QUICK_PRESET_CROP), 1100, 1060, radius=28)
    img.convert('RGB').save(path, 'PNG', optimize=True)


def make_box(path, size=2160):
    img = soft_background(size, size)
    d = ImageDraw.Draw(img)
    icon_size = 900
    icon = Image.open(ICON).convert('RGBA').resize((icon_size, icon_size), Image.LANCZOS)
    img.alpha_composite(icon, ((size - icon_size) // 2, 380))
    centered(d, 1380, '萌新工具箱', font(FONT_BOLD, 220), WHITE + (255,))
    centered(d, 1680, 'Apex / PUBG 游戏配置工具', font(FONT_REG, 90), MUTED + (240,))
    img.convert('RGB').save(path, 'PNG', optimize=True)


def make_square_logo(path, size):
    """1:1 Store listing logo: the app icon on transparent, with safe padding."""
    pad = int(size * 0.12)
    icon = Image.open(ICON).convert('RGBA').resize((size - pad * 2, size - pad * 2), Image.LANCZOS)
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    img.alpha_composite(icon, (pad, pad))
    img.save(path, 'PNG', optimize=True)


# Store screenshots in listing order: one plain-language claim per capture.
SHOWCASE = [
    ('06-quick-preset.png', '竞技配置，一键套用', '画面、设置、键位按块勾选，写入前先预览', QUICK_PRESET_CROP),
    ('01-apex-launch.png', '启动项勾一下就行', 'FOV、帧率上限、跳过开场动画，不用再背参数', None),
    ('02-apex-video.png', '画面设置，每项都有说明', '分辨率、垂直同步、纹理预算，改什么一目了然', None),
    ('03-apex-settings.png', '游戏设置直接搜', '按游戏菜单分类，名称和说明都能搜到', None),
    ('04-apex-voice.png', '想改什么，搜一下就有', '配音语言、开场动画等选项一搜即得', None),
    ('05-pubg.png', 'PUBG 也能用', '刷新率、分辨率、DirectX 版本一处设置', None),
    ('07-windows-repair.png', '顺手修好 Windows', '微软商店打不开、断网、空白图标等常见问题', None),
]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='生成 Microsoft Store 图片素材')
    parser.add_argument('--version', default=VERSION, help='应用版本，决定截图与输出目录')
    globals()['VERSION'] = parser.parse_args().version
    if not os.path.isdir(shots_dir()):
        raise SystemExit(f'找不到截图目录：{shots_dir()}')
    os.makedirs(out_dir(), exist_ok=True)
    prefix = f'mxtools-{VERSION}-store-'
    jobs = [
        (make_poster, prefix + 'poster-1440x2160.png'),
        (make_hero, prefix + 'hero-1920x1080.png'),
        (make_box, prefix + 'boxart-2160x2160.png'),
        (lambda p: make_square_logo(p, 1080), prefix + 'logo-1080x1080.png'),
        (lambda p: make_square_logo(p, 300), prefix + 'logo-300x300.png'),
    ] + [
        (lambda p, a=item: make_showcase(p, *a),
         f'{prefix}screenshot-{index:02d}-1920x1080.png')
        for index, item in enumerate(SHOWCASE, 1)
    ]
    for fn, name in jobs:
        p = os.path.join(out_dir(), name)
        fn(p)
        print(name, Image.open(p).size, os.path.getsize(p) // 1024, 'KB')
