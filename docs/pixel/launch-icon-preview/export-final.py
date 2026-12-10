# /// script
# dependencies = ["pillow>=10,<14"]
# ///
"""Export approved rain artwork for web and native app icons."""

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageFont

p = argparse.ArgumentParser()
p.add_argument("--out", type=Path, required=True)
p.add_argument("--native", type=Path, required=True)
p.add_argument("--font", default="/System/Library/Fonts/AppleSDGothicNeo.ttc")
a = p.parse_args()
web = a.out / "web"
web.mkdir(parents=True, exist_ok=True)
a.native.mkdir(parents=True, exist_ok=True)
R = Image.Resampling.LANCZOS
src = Path("docs/pixel/launch-icon-preview/originals")
hero = Image.open(src / "rain.png").convert("RGB")
tab = Image.open(src / "rain-tab.png").convert("RGB")


def resize(im, n):
    return im.resize((n, n), R)


def layers(n, scale):
    # The softly extended scene fills the edge; the original central scene is
    # reduced as one unit and softly blended, retaining the approved artwork.
    bg = (
        ImageEnhance.Brightness(
            resize(hero, n).filter(ImageFilter.GaussianBlur(n * 0.055))
        )
        .enhance(0.57)
        .convert("RGBA")
    )
    side = round(n * scale)
    fg = resize(hero, side).convert("RGBA")
    alpha = Image.new("L", (side, side), 0)
    d = ImageDraw.Draw(alpha)
    inset = round(side * 0.055)
    d.rectangle((inset, inset, side - inset - 1, side - inset - 1), fill=255)
    alpha = alpha.filter(ImageFilter.GaussianBlur(side * 0.035))
    fg.putalpha(alpha)
    layer = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    offset = (n - side) // 2
    layer.alpha_composite(fg, (offset, offset))
    return bg, layer


for n in (16, 32):
    resize(tab, n).save(web / f"favicon-{n}.png")
resize(tab, 48).save(web / "favicon-48.png")
resize(tab, 48).save(
    web / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)]
)
for n, name in (
    (180, "apple-touch-icon.png"),
    (192, "icon-192.png"),
    (512, "icon-512.png"),
):
    resize(hero, n).save(web / name)
bg, fg = layers(512, 0.82)
maskable = Image.alpha_composite(bg, fg).convert("RGB")
maskable.save(web / "icon-maskable-512.png")
resize(hero, 1024).save(a.native / "ios-app-icon-1024.png")
resize(hero, 512).save(a.native / "android-play-icon-512.png")
bg, fg = layers(432, 0.76)
bg.convert("RGB").save(a.native / "android-adaptive-background-432.png")
fg.save(a.native / "android-adaptive-foreground-432.png")
adaptive = Image.alpha_composite(bg, fg).convert("RGB")
adaptive.save(a.native / "android-adaptive-composite-preview-432.png")

board = Image.new("RGB", (1080, 820), "#f3f1ed")
d = ImageDraw.Draw(board)


def text(x, y, s, size=20):
    d.text((x, y), s, fill="#273246", font=ImageFont.truetype(a.font, size))


text(40, 28, "승인된 A안 · 출시 규격 확인", 32)
text(40, 76, "마스크와 48 / 60 px은 시뮬레이션이며 실제 기기 검수가 필요합니다.", 17)
for x, name, img, safe in [
    (45, "일반 아이콘", resize(hero, 512), None),
    (390, "PWA maskable", maskable, 0.40),
    (735, "Android adaptive", adaptive, 33 / 108),
]:
    text(x, 135, name, 22)
    board.paste(resize(img, 240), (x, 175))
    if safe:
        r = 120 * safe * 2
        d.ellipse(
            (x + 120 - r, 295 - r, x + 120 + r, 295 + r), outline="white", width=2
        )
    for j, n in enumerate((48, 60)):
        mask = Image.new("L", (n, n), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, n - 1, n - 1), fill=255)
        board.paste(resize(img, n), (x + j * 105, 475), mask)
        text(x + j * 105, 548, f"{n} px", 15)
text(45, 635, "PWA 흰 원: 중앙 반지름 40% · Android 흰 원: 중앙 반지름 33/108", 17)
text(45, 670, "탭은 소형 전용 원화 · 일반 아이콘은 승인된 대표 원화", 17)
board.save(a.out / "final-icon-review.png")
