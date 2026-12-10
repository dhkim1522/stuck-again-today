# /// script
# dependencies = ["pillow>=10,<14"]
# ///
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import argparse

parser = argparse.ArgumentParser()
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--font", default="/System/Library/Fonts/AppleSDGothicNeo.ttc")
args = parser.parse_args()
O = args.out
O.mkdir(parents=True, exist_ok=True)
N = Image.Resampling.NEAREST


def make():
    im = Image.new("RGB", (64, 64), "#182547")
    d = ImageDraw.Draw(im)
    # night, distant street, warm convenience store
    d.rectangle((0, 39, 63, 63), fill="#243456")
    for x, y in [(3, 10), (11, 4), (54, 8), (59, 27), (5, 51), (52, 43)]:
        d.line((x + 2, y, x, y + 6), fill="#657da5", width=1)
    # reflection and street
    for x, y, w in [(8, 51, 12), (11, 55, 9), (6, 60, 14), (28, 59, 9)]:
        d.line((x, y, x + w, y), fill="#b77d65", width=1)
    # umbrella silhouette in center safe area
    d.polygon(
        [
            (17, 29),
            (19, 25),
            (23, 22),
            (27, 20),
            (34, 19),
            (40, 20),
            (45, 23),
            (48, 27),
            (49, 30),
            (43, 28),
            (38, 29),
            (33, 27),
            (27, 29),
            (22, 27),
        ],
        fill="#0d1935",
    )
    d.line(
        [
            (18, 28),
            (20, 25),
            (24, 22),
            (29, 20),
            (35, 20),
            (41, 22),
            (45, 25),
            (47, 28),
        ],
        fill="#8291b2",
        width=1,
    )
    d.line((34, 27, 34, 43), fill="#b4a097", width=1)
    # person: red headphones, bowed head, warm coat
    d.polygon(
        [(31, 30), (35, 29), (39, 31), (40, 36), (38, 40), (33, 39), (30, 35)],
        fill="#121b32",
    )
    d.polygon(
        [(31, 32), (35, 31), (38, 33), (37, 37), (34, 38), (31, 36)], fill="#d8ab91"
    )
    d.line((31, 35, 34, 36), fill="#202238", width=1)
    d.rectangle((37, 31, 39, 35), fill="#bd5b50")
    d.line((36, 30, 38, 31), fill="#df8370")
    d.polygon(
        [(36, 38), (40, 37), (43, 40), (44, 49), (41, 53), (33, 53), (33, 43)],
        fill="#aa623f",
    )
    d.polygon(
        [(37, 39), (40, 39), (42, 42), (42, 50), (38, 51), (35, 48), (35, 42)],
        fill="#d98b53",
    )
    d.line((39, 40, 40, 49), fill="#f4b16b")
    d.polygon(
        [(33, 42), (31, 42), (29, 39), (27, 39), (28, 42), (32, 46), (35, 45)],
        fill="#d99567",
    )
    d.rectangle((27, 37, 30, 40), fill="#111d37")
    d.rectangle((27, 37, 29, 38), fill="#a6dbed")
    d.rectangle((35, 53, 38, 58), fill="#121d36")
    d.rectangle((40, 53, 42, 58), fill="#121d36")
    d.rectangle((34, 58, 38, 59), fill="#c1b7a8")
    d.rectangle((40, 58, 43, 59), fill="#c1b7a8")
    return im


# A: enlarged character and umbrella. Build the foreground from the same grid,
# without the window layer, then scale it as one connected silhouette.
base = make()
A = Image.new("RGB", (64, 64), "#182547")
ad = ImageDraw.Draw(A)
ad.rectangle((0, 48, 63, 63), fill="#243456")
for x, y in [(5, 8), (52, 5), (57, 31), (5, 47)]:
    ad.line((x + 2, y, x, y + 6), fill="#657da5")
# crop deliberately excludes the earlier window; nearest-neighbour keeps pixel edges
fg = base.crop((15, 19, 50, 60)).resize((49, 57), N)
A.paste(fg, (8, 6))
# B: graphic phone/market motif under a canopy, with warm light and rain.
B = Image.new("RGB", (64, 64), "#182547")
d = ImageDraw.Draw(B)
for x, y in [(5, 8), (54, 9), (7, 43), (56, 42)]:
    d.line((x + 2, y, x, y + 6), fill="#657da5")
d.rectangle((0, 51, 63, 63), fill="#243456")
d.rectangle((4, 33, 10, 46), fill="#b6755e")
d.rectangle((5, 34, 9, 43), fill="#f6c383")
d.polygon(
    [
        (10, 27),
        (13, 22),
        (18, 18),
        (24, 15),
        (32, 14),
        (40, 15),
        (46, 18),
        (51, 22),
        (54, 27),
        (48, 26),
        (43, 27),
        (37, 25),
        (32, 27),
        (26, 25),
        (20, 27),
        (15, 25),
    ],
    fill="#0d1935",
)
d.line(
    [
        (11, 26),
        (14, 22),
        (19, 18),
        (25, 16),
        (32, 15),
        (40, 16),
        (46, 19),
        (51, 23),
        (53, 26),
    ],
    fill="#8998b6",
)
d.line((32, 26, 32, 31), fill="#d7b9a4")
d.polygon([(18, 27), (45, 27), (45, 56), (18, 56)], fill="#0c1731")
d.rectangle((20, 29, 43, 53), fill="#ead7b7")
d.rectangle((22, 31, 41, 50), fill="#24395d")
d.line(
    [(24, 34), (27, 36), (29, 35), (32, 40), (34, 39), (37, 44), (39, 45)],
    fill="#64c5ed",
    width=2,
)
d.rectangle((30, 51, 32, 52), fill="#75869d")
# Warm coat-coloured corner identifies the world without another figure.
d.rectangle((44, 42, 46, 51), fill="#c57951")
# A dedicated 16px grid preserves canopy / coat / phone at tab scale.
A16 = Image.new("RGB", (16, 16), "#182547")
q = ImageDraw.Draw(A16)
q.polygon(
    [
        (2, 7),
        (3, 5),
        (5, 4),
        (8, 3),
        (11, 4),
        (13, 5),
        (14, 7),
        (11, 6),
        (9, 7),
        (7, 6),
        (5, 7),
        (3, 6),
    ],
    fill="#090f25",
)
q.line([(3, 5), (5, 4), (8, 3), (11, 4), (13, 5)], fill="#99a7c0")
q.rectangle((8, 7, 9, 8), fill="#d5a48c")
q.rectangle((9, 7, 10, 8), fill="#bd5b50")
q.rectangle((8, 9, 11, 13), fill="#d98b53")
q.rectangle((7, 10, 7, 11), fill="#d98b53")
q.rectangle((5, 9, 6, 10), fill="#8cd4ee")
q.rectangle((8, 14, 11, 14), fill="#b8ad9f")
A16.save(O / "launch-icon-A-favicon-16-preview.png")
for name, im in [("A", A), ("B", B)]:
    im.resize((1024, 1024), N).save(O / f"launch-icon-{name}.png")
old = Image.open("public/icon-512.png").convert("RGB")
images = [old, A.resize((512, 512), N), B.resize((512, 512), N)]
W, H = 1080, 1040
sheet = Image.new("RGB", (W, H), "#f3f1ed")
d = ImageDraw.Draw(sheet)
font = args.font


def f(n):
    return ImageFont.truetype(font, n)


def txt(x, y, s, size=22, color="#273246"):
    d.text((x, y), s, font=f(size), fill=color)


txt(50, 30, "출시 아이콘 비교", 34)
txt(50, 78, "현행과 두 시안을 같은 크기와 잘림 조건으로 비교", 19, "#677080")
cols = [45, 395, 745]
names = ["현행", "A · 비 오는 퇴근길", "B · 폰과 하락 차트"]
for idx, (x, name, im) in enumerate(zip(cols, names, images)):
    txt(x, 127, name, 24)
    sheet.paste(im.resize((240, 240), N), (x, 170))
    txt(x, 457, "브라우저 탭  ·  실제 크기", 18)
    for j, bg in enumerate(["#ffffff", "#202737"]):
        bx = x + j * 140
        d.rounded_rectangle((bx, 488, bx + 125, 557), radius=7, fill=bg)
        tab = Image.open("public/favicon-32.png").convert("RGB") if idx == 0 else im
        tab16 = A16 if idx == 1 else tab.resize((16, 16), N)
        sheet.paste(tab16, (bx + 20, 514))
        sheet.paste(tab.resize((32, 32), N), (bx + 67, 506))
    txt(x, 577, "16 px     /     32 px", 16, "#677080")
    txt(x, 630, "홈 화면  ·  약 60 px", 18)
    for j, shape in enumerate(["ios", "android"]):
        size = 60
        source = (
            Image.open(
                "public/apple-touch-icon.png"
                if shape == "ios"
                else "public/icon-maskable-512.png"
            ).convert("RGB")
            if idx == 0
            else im
        )
        ico = source.resize((size, size), N)
        mask = Image.new("L", (size, size), 0)
        md = ImageDraw.Draw(mask)
        if shape == "ios":
            md.rounded_rectangle((0, 0, 59, 59), radius=13, fill=255)
        else:
            md.ellipse((0, 0, 59, 59), fill=255)
        sheet.paste(ico, (x + j * 130, 674), mask)
        txt(x + j * 130, 751, "iOS" if j == 0 else "Android", 16, "#677080")
    txt(x, 814, "Android 안전 영역", 18)
    txt(x, 845, "가운데 66 / 108", 16, "#677080")
    # safe-region visualization, faint outline over same icon
    source = (
        Image.open("public/icon-maskable-512.png").convert("RGB") if idx == 0 else im
    )
    ico = source.resize((120, 120), N)
    sheet.paste(ico, (x, 880))
    d.rectangle((x + 23, 903, x + 96, 976), outline="#ffffff", width=2)
txt(50, 1010, "A의 16px은 별도 도트 시안 · 흰 선은 Android 안전 영역", 15, "#677080")
sheet.save(O / "launch-icon-comparison.png")
