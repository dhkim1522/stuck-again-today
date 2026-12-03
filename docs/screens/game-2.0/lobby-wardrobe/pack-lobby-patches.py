from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter

# A single crop in the lobby's native coordinate space.
BOX = (490, 894, 711, 1334)
REFLECTION_BOX = (567, 1373, 657, 1557)
REFLECTION_OUTLINE = [
    (621, 1379), (639, 1378), (646, 1393), (650, 1441),
    (632, 1447), (638, 1470), (641, 1516), (639, 1540),
    (644, 1557), (593, 1557), (596, 1532), (583, 1503),
    (577, 1455), (588, 1423), (606, 1420), (611, 1396),
]
COAT = [
    (602, 948), (631, 949), (657, 976), (661, 1010), (659, 1084),
    (663, 1141), (625, 1154), (606, 1150), (593, 1141), (570, 1136),
    (570, 1096), (566, 1078), (550, 1063), (546, 1047), (544, 1033),
    (553, 1024), (564, 1030), (576, 1026), (571, 1004), (577, 986),
    (589, 974),
]
DENIM = [
    (584, 1121), (663, 1117), (667, 1168), (672, 1320), (650, 1327),
    (621, 1322), (597, 1309), (601, 1256), (626, 1244), (630, 1221),
    (626, 1203), (616, 1176), (613, 1163), (604, 1159), (586, 1166),
]
HEADSET = [
    (550, 905), (573, 900), (597, 908), (613, 926), (615, 955),
    (608, 968), (591, 968), (579, 963), (571, 950), (567, 936),
    (555, 927), (541, 928), (541, 917),
]
SCARF = [
    (607, 954), (627, 962), (652, 982), (644, 1003), (625, 1000),
    (604, 1050), (601, 1085), (606, 1124), (566, 1123), (567, 1084),
    (572, 1052), (577, 1030), (563, 1015), (566, 995), (583, 981),
]
# Retain the original carrier's two hands and the upper detail of the satchel.
HELD_PHONE = [
    (510, 1005), (529, 1003), (555, 1018), (566, 1030), (561, 1042),
    (548, 1047), (532, 1040), (521, 1026), (512, 1023),
]
HELD_BAG = [
    (588, 1139), (605, 1144), (612, 1158), (604, 1174), (619, 1199),
    (628, 1225), (621, 1246), (572, 1245), (569, 1227), (590, 1179),
]
SATCHEL = [
    (652, 1021), (665, 1013), (699, 1024), (708, 1044), (707, 1116),
    (649, 1116), (648, 1098), (653, 1058),
]


def shape(points, blur, box=BOX):
    left, top, right, bottom = box
    alpha = Image.new("L", (right - left, bottom - top))
    ImageDraw.Draw(alpha).polygon(
        [(x - left, y - top) for x, y in points],
        fill=255,
    )
    return alpha.filter(ImageFilter.GaussianBlur(blur))


def prepare(source, base):
    outfit, accessory = source.stem.split("-")
    art = Image.open(source).convert("RGB")
    art = art.resize(base.size, Image.Resampling.LANCZOS).crop(BOX)

    alpha = Image.new("L", art.size)
    if outfit != "puffer" or accessory == "scarf":
        alpha = ImageChops.lighter(shape(COAT, 4), alpha)
    if outfit != "puffer":
        alpha = ImageChops.lighter(shape(DENIM, 3), alpha)
    if accessory != "headset":
        alpha = ImageChops.lighter(shape(HEADSET, 3), alpha)
    if accessory == "scarf":
        alpha = ImageChops.lighter(shape(SCARF, 3), alpha)
    for points in (HELD_PHONE, HELD_BAG, SATCHEL):
        alpha = ImageChops.subtract(alpha, shape(points, 3))

    art.putalpha(alpha)
    return art


def color_reflection(base, outfit):
    floor = base.crop(REFLECTION_BOX)
    mask = shape(REFLECTION_OUTLINE, 6, REFLECTION_BOX)
    reflected = Image.new("RGBA", floor.size)
    reflection_pixels = []
    for (red, green, blue), opacity in zip(floor.get_flattened_data(), mask.get_flattened_data()):
        # The pavement is already blue. Isolate the coat's warm spill and let the
        # brightest gold from the street lamp continue to show through.
        warm = max(0, min(1, (red - max(green, blue) - 7) / 27))
        lamp = max(0, min(1, (red - 124) / 45))
        brightness = round(0.21 * red + 0.72 * green + 0.07 * blue)
        if outfit == "suit":
            color = (brightness - 7, brightness - 4, brightness + 9)
        else:
            color = (brightness - 2, brightness + 4, brightness - 5)
        alpha = round(opacity * warm * (1 - lamp))
        reflection_pixels.append((*color, alpha))
    reflected.putdata(reflection_pixels)
    return reflected


def main():
    folder = Path(__file__).resolve().parent
    root = folder.parents[3]
    base = Image.open(root / "src/assets/lobby/rain.webp").convert("RGB")
    assert base.size == (852, 1557)
    output = folder.parents[3] / "src/assets/wardrobe/lobby"
    output.mkdir(exist_ok=True)

    for source in sorted((folder / "street").glob("*.png")):
        art = prepare(source, base)
        art.save(output / f"{source.stem}.webp", lossless=True, method=6)


    for outfit in ("suit", "cardigan"):
        reflected = color_reflection(base, outfit)
        reflected.save(output / f"reflection-{outfit}.webp", lossless=True, method=6)


if __name__ == "__main__":
    main()
