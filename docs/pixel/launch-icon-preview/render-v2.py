# /// script
# dependencies = ["pillow>=10,<14"]
# ///
"""원화 두 장을 동일 조건의 출시 아이콘 비교 시안으로 정규화한다."""

import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument("--improved", type=Path, required=True)
parser.add_argument("--rain", type=Path, required=True)
parser.add_argument("--rain-tab", type=Path, required=True)
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--font", default="/System/Library/Fonts/AppleSDGothicNeo.ttc")
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
R = Image.Resampling.LANCZOS


def square(path):
    image = Image.open(path).convert("RGB")
    side = min(image.size)
    x = (image.width - side) // 2
    y = (image.height - side) // 2
    return image.crop((x, y, x + side, y + side)).resize((1024, 1024), R)


old = Image.open("public/icon-512.png").convert("RGB")
improved = square(args.improved)
rain = square(args.rain)
rain_tab = square(args.rain_tab)
for label, icon in [("improved", improved), ("rain", rain)]:
    icon.save(args.out / f"{label}-icon-1024.png")
    for size in (16, 32):
        (rain_tab if label == "rain" else icon).resize((size, size), R).save(
            args.out / f"{label}-favicon-{size}.png"
        )
    # One file per candidate with the same iOS and Android masks at 60px.
    preview = Image.new("RGB", (180, 100), "#eeeae3")
    for i, shape in enumerate(("ios", "android")):
        mask = Image.new("L", (60, 60), 0)
        draw = ImageDraw.Draw(mask)
        if shape == "ios":
            draw.rounded_rectangle((0, 0, 59, 59), radius=13, fill=255)
        else:
            draw.ellipse((0, 0, 59, 59), fill=255)
        preview.paste(icon.resize((60, 60), R), (20 + i * 80, 20), mask)
    preview.save(args.out / f"{label}-mask-preview.png")

sheet = Image.new("RGB", (1080, 1120), "#f3f1ed")
d = ImageDraw.Draw(sheet)


def text(x, y, value, size=20, fill="#273246"):
    d.text((x, y), value, font=ImageFont.truetype(args.font, size), fill=fill)


text(45, 25, "출시 아이콘 비교", 34)
text(45, 75, "같은 크기에서 아이콘과 작은 표시를 비교합니다", 19, "#677080")
for idx, (x, title, icon) in enumerate(
    zip(
        (45, 395, 745),
        ("현행", "현행 개선안", "A · 비 오는 퇴근길"),
        (old, improved, rain),
    )
):
    text(x, 125, title, 24)
    sheet.paste(icon.resize((240, 240), R), (x, 168))
    text(x, 438, "브라우저 탭 · 실제 크기", 18)
    tab = (
        Image.open("public/favicon-32.png").convert("RGB")
        if idx == 0
        else rain_tab
        if idx == 2
        else icon
    )
    for j, bg in enumerate(("#ffffff", "#202737")):
        bx = x + j * 140
        d.rounded_rectangle((bx, 470, bx + 125, 539), radius=7, fill=bg)
        sheet.paste(tab.resize((16, 16), R), (bx + 20, 496))
        sheet.paste(tab.resize((32, 32), R), (bx + 67, 488))
    text(x, 555, "16 px     /     32 px", 16, "#677080")
    text(x, 610, "홈 화면 · 실제 크기", 18)
    for j, (shape, size) in enumerate((("ios", 60), ("android", 60), ("ios", 48))):
        source = (
            Image.open(
                "public/apple-touch-icon.png"
                if shape == "ios"
                else "public/icon-maskable-512.png"
            ).convert("RGB")
            if idx == 0
            else icon
        )
        mask = Image.new("L", (size, size), 0)
        md = ImageDraw.Draw(mask)
        if shape == "ios":
            md.rounded_rectangle(
                (0, 0, size - 1, size - 1), radius=round(size * 0.22), fill=255
            )
        else:
            md.ellipse((0, 0, size - 1, size - 1), fill=255)
        sheet.paste(source.resize((size, size), R), (x + j * 90, 650), mask)
        text(x + j * 90, 725, ("iOS 60", "Android 60", "iOS 48")[j], 14, "#677080")
    text(x, 790, "Android 안전 영역", 18)
    text(x, 820, "가운데 66 / 108", 16, "#677080")
    source = (
        Image.open("public/icon-maskable-512.png").convert("RGB") if idx == 0 else icon
    )
    sheet.paste(source.resize((150, 150), R), (x, 855))
    d.rectangle((x + 29, 884, x + 121, 976), outline="white", width=2)
text(
    45,
    1050,
    "A 탭은 소형 전용 그림 · 홈 화면은 마스크 모사 · 흰 선은 Android 안전 영역",
    16,
    "#677080",
)
sheet.save(args.out / "comparison-v2.png")
