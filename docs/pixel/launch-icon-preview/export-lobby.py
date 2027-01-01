# /// script
# dependencies = ["pillow>=10,<14"]
# ///
"""Crop every web and native app icon from the approved lobby painting.

Nothing is redrawn or recoloured: each icon is a square crop of
docs/art/redesign/commute.png, resized. Run from the repository root.
"""

import argparse
from pathlib import Path
from PIL import Image, ImageDraw

p = argparse.ArgumentParser()
p.add_argument("--review", type=Path, help="also write a review sheet here")
a = p.parse_args()

LOBBY = Image.open("docs/art/redesign/commute.png").convert("RGB")
# (left, top, side) in lobby pixels.
MAIN = (496, 994, 171)  # 6x is 1026, trimmed to 1024
MASKABLE = (469, 991, 180)  # face and phone inside the 40% safe radius
ADAPTIVE = (442, 963, 236)  # face and phone inside Android's 33/108 radius
TAB = (516, 1032, 80)  # glasses and headphones only, so 16 px stays readable


def crop(box):
    x, y, side = box
    return LOBBY.crop((x, y, x + side, y + side))


def fit(box, n):
    im = crop(box)
    k = -(-n // im.width) + 1  # whole-number enlargement first keeps dots even
    return im.resize((im.width * k,) * 2, Image.Resampling.NEAREST).resize(
        (n, n), Image.Resampling.LANCZOS
    )


main = crop(MAIN).resize((1026, 1026), Image.Resampling.NEAREST).crop((1, 1, 1025, 1025))
web, native = Path("public"), Path("assets/app-icons")

# The iOS app icon and launch image are symlinks to this file.
main.save(native / "ios-app-icon-1024.png", optimize=True)
for path, n in (
    (native / "android-play-icon-512.png", 512),
    (web / "icon-512.png", 512),
    (web / "icon-192.png", 192),
    (web / "apple-touch-icon.png", 180),
):
    fit(MAIN, n).save(path, optimize=True)
fit(MASKABLE, 512).save(web / "icon-maskable-512.png", optimize=True)

adaptive = fit(ADAPTIVE, 432)
adaptive.save(native / "android-adaptive-background-432.png", optimize=True)
adaptive.convert("RGBA").save(native / "android-adaptive-foreground-432.png", optimize=True)
adaptive.save(native / "android-adaptive-composite-preview-432.png", optimize=True)

tabs = [fit(TAB, n) for n in (16, 32, 48)]
tabs[0].save(web / "favicon-16.png")
tabs[1].save(web / "favicon-32.png")
tabs[2].save(web / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)], append_images=tabs[:2])

if a.review:
    sheet = Image.new("RGB", (1400, 420), "#e4e5e9")
    d = ImageDraw.Draw(sheet)

    def paste(im, x, y, n, shape):
        m = Image.new("L", (n * 4, n * 4))
        md = ImageDraw.Draw(m)
        box = (0, 0, n * 4 - 1, n * 4 - 1)
        md.ellipse(box, fill=255) if shape == "circle" else md.rounded_rectangle(box, n * 0.9, fill=255)
        sheet.paste(im.resize((n, n), Image.Resampling.LANCZOS), (x, y), m.resize((n, n)))

    shown = adaptive.crop((72, 72, 360, 360))  # the 72dp a launcher can show
    mask = fit(MASKABLE, 512)
    for i, (im, shape) in enumerate(((main, "round"), (shown, "circle"), (shown, "round"), (mask.crop((51, 51, 461, 461)), "circle"))):
        paste(im, 20 + i * 270, 20, 250, shape)
        paste(im, 20 + i * 270, 290, 60, shape)
        paste(im, 100 + i * 270, 290, 40, shape)
    for i, im in enumerate(tabs):
        sheet.paste(im, (1110 + i * 60, 20))
        sheet.paste(im.resize((im.width * 5,) * 2, Image.Resampling.NEAREST).resize((90, 90)), (1110 + i * 96, 90))
    sheet.save(a.review)
