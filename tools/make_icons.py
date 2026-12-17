#!/usr/bin/env python3
"""يولّد أيقونات التطبيق (PWA + أندرويد) وشاشات البداية.

يتطلب Pillow:  pip install pillow
يُنفَّذ من جذر المشروع:  python3 tools/make_icons.py
إذا كان مجلد android موجوداً، يُحدَّث منه أيضاً أيقونات التطبيق وشاشات البداية.
"""
import glob
import os
import re

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WWW_ICONS = os.path.join(ROOT, 'www', 'icons')
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')

os.makedirs(WWW_ICONS, exist_ok=True)


def make_master():
    """أيقونة 512x512: ذراع تحكم بيضاء على خلفية متدرجة."""
    S = 512
    img = Image.new('RGB', (S, S), '#0b1020')
    px = img.load()
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S)
            r = int(49 + (10 - 49) * t)
            g = int(46 + (90 - 46) * t)
            b = int(129 + (72 - 129) * t)
            px[x, y] = (r, g, b)

    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((240, -160, 720, 320), fill=(99, 102, 241, 90))
    gd.ellipse((-170, 250, 330, 750), fill=(20, 184, 166, 75))
    glow = glow.filter(ImageFilter.GaussianBlur(55))
    img = Image.alpha_composite(img.convert('RGBA'), glow)

    d = ImageDraw.Draw(img)
    white = (248, 250, 252, 255)
    # جسم ذراع التحكم
    d.rounded_rectangle((118, 168, 394, 304), radius=68, fill=white)
    d.ellipse((100, 246, 204, 350), fill=white)
    d.ellipse((308, 246, 412, 350), fill=white)
    # أزرار الاتجاهات
    navy = (30, 27, 75, 255)
    d.rounded_rectangle((184, 204, 208, 268), radius=5, fill=navy)
    d.rounded_rectangle((166, 222, 226, 246), radius=5, fill=navy)
    # الأزرار الملونة
    cx, cy, rr, dist = 322, 236, 17, 36
    for dx, dy, col in [(0, -dist, '#f59e0b'), (dist, 0, '#ef4444'), (0, dist, '#22c55e'), (-dist, 0, '#38bdf8')]:
        d.ellipse((cx + dx - rr, cy + dy - rr, cx + dx + rr, cy + dy + rr), fill=col)
    # زرّان صغيران في الوسط
    gray = (100, 116, 139, 255)
    d.ellipse((242, 238, 252, 248), fill=gray)
    d.ellipse((266, 238, 276, 248), fill=gray)
    return img


master = make_master()


def resized(im, size):
    return im.resize((size, size), Image.LANCZOS)


def rounded_mask(size, radius):
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


# ===== أيقونات PWA =====
def save_pwa(name, size):
    resized(master, size).save(os.path.join(WWW_ICONS, name), optimize=True)
    print('www/icons/' + name, size)


save_pwa('icon-512.png', 512)
save_pwa('icon-192.png', 192)
save_pwa('icon-maskable-512.png', 512)
save_pwa('apple-touch-icon.png', 180)
save_pwa('favicon-32.png', 32)


# ===== أندرويد: الأيقونات وشاشات البداية =====
def patch_android():
    if not os.path.isdir(RES):
        print('android: المجلد غير موجود — تم تخطي أيقونات أندرويد')
        return

    # 1) أيقونات التطبيق (عادية + دائرية + طبقة أمامية للأيقونة التكيفية)
    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for d, k in dens.items():
        folder = os.path.join(RES, 'mipmap-' + d)
        if not os.path.isdir(folder):
            continue
        resized(master, int(48 * k)).save(os.path.join(folder, 'ic_launcher.png'))

        rnd = resized(master, int(48 * k))
        mask = Image.new('L', rnd.size, 0)
        ImageDraw.Draw(mask).ellipse((0, 0, rnd.size[0] - 1, rnd.size[1] - 1), fill=255)
        rnd.putalpha(mask)
        rnd.save(os.path.join(folder, 'ic_launcher_round.png'))

        resized(master, int(108 * k)).save(os.path.join(folder, 'ic_launcher_foreground.png'))
    print('android: mipmap icons ok')

    # 2) لون خلفية الأيقونة التكيفية
    bg_xml = os.path.join(RES, 'values', 'ic_launcher_background.xml')
    if os.path.exists(bg_xml):
        with open(bg_xml, 'r', encoding='utf-8') as f:
            s = f.read()
        s = re.sub(r'(<color name="ic_launcher_background">)[^<]*(</color>)', r'\g<1>#312E81\g<2>', s)
        with open(bg_xml, 'w', encoding='utf-8') as f:
            f.write(s)

    # 3) شاشات البداية
    def make_splash(w, h):
        img = Image.new('RGB', (w, h), '#0b1020')
        px = img.load()
        for y in range(h):
            for x in range(w):
                t = (x / max(1, w) + y / max(1, h)) / 2
                px[x, y] = (int(30 + (11 - 30) * t), int(32 + (16 - 32) * t), int(70 + (32 - 70) * t))
        glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(glow).ellipse((w * 0.55, -h * 0.35, w * 1.4, h * 0.55), fill=(99, 102, 241, 80))
        glow = glow.filter(ImageFilter.GaussianBlur(max(20, min(w, h) // 8)))
        img = Image.alpha_composite(img.convert('RGBA'), glow)

        side = int(min(w, h) * 0.32)
        icon = resized(master, side)
        icon.putalpha(rounded_mask(side, int(side * 0.24)))
        img.alpha_composite(icon, ((w - side) // 2, (h - side) // 2))

        d = ImageDraw.Draw(img)
        bar_w = int(side * 0.9)
        bar_y = (h + side) // 2 + int(side * 0.12)
        d.rounded_rectangle(
            ((w - bar_w) // 2, bar_y, (w + bar_w) // 2, bar_y + max(6, side // 16)),
            radius=max(3, side // 32),
            fill=(199, 210, 254, 200),
        )
        return img.convert('RGB')

    count = 0
    for path in glob.glob(os.path.join(RES, 'drawable*', 'splash.png')):
        with Image.open(path) as im:
            w, h = im.size
        make_splash(w, h).save(path)
        count += 1
    print('android: splash screens ok (%d)' % count)


patch_android()
print('done')
