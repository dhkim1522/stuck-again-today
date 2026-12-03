"""Pack the 5 mood poses into the portrait body, upper and lower sheets.

Run with Python 3, Pillow, NumPy, and opencv-python-headless.
"""

import argparse
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

WARDROBE = Path(__file__).resolve().parents[4] / "src/assets/wardrobe"
SOURCE = WARDROBE / "portraits"
DEST = WARDROBE / "layers/portrait"
MOODS = ["very-happy", "happy", "calm", "sad", "very-sad"]
UPPERS = ["puffer", "suit", "cardigan"]
BOTTOMS = ["jeans", "slacks", "chinos"]
W, H = 328, 512
NO_ACCESSORY_X = 328

# fmt: off
# From the left cheek to the outer hair/neck edge. Neck shading and collar
# remain with the upper garment.
FACE = [
    [
        (124, 83), (137, 89), (147, 99), (155, 106), (167, 113), (177, 114), (187, 109),
        (195, 101), (201, 93), (205, 89), (213, 84), (221, 70),
    ],
    [(118,85),(134,88),(140,98),(152,105),(162,109),(170,108),(180,104),(188,96),(193,91),(200,86),(209,75)],
    [
        (105, 88), (124, 90), (134, 101), (144, 112), (151, 117), (160, 121), (169, 119),
        (178, 115), (185, 108), (190, 99), (194, 94), (193, 89), (194, 84), (206, 76),
    ],
    [
        (105, 90), (120, 96), (130, 100), (144, 113), (150, 120), (157, 127), (165, 128),
        (175, 124), (184, 119), (193, 110), (194, 102), (195, 96), (194, 90), (194, 84),
        (206, 75),
    ],
    [
        (67, 132), (87, 136), (89, 160), (94, 173), (100, 176), (108, 170), (112, 151),
        (121, 151), (128, 158), (138, 164), (147, 167), (157, 165), (167, 160), (176, 151),
        (179, 142), (181, 134), (181, 120), (182, 106), (181, 98), (180, 91), (177, 83),
        (177, 76), (187, 67),
    ],
]

# The three no-accessory source cells were drawn separately. The offsets
# keep the jacket's collar in contact with the common head.
REGISTRATION = [
    [(0,0),(0,0),(0,0)],
    [(0,0),(0,0),(0,0)],
    [(0,0),(0,0),(0,0)],
    [(0,0),(0,0),(0,0)],
    [(0,0),(2,7),(0,13)],
]

# Trace around the original hems and the hands resting in front of the pants.
# A break in the line creates the same break in the garment. X/Y are local
# to the source cell, before the small pose registration above.
HEM = [
    [
      [
          (0, 302), (130, 302), (136, 263), (148, 263), (158, 265), (160, 255), (179, 255),
          (182, 267), (206, 265), (219, 261), (222, 265), (218, 281), (216, 293), (217, 301),
          (222, 305), (232, 306), (246, 296), (328, 296),
      ],
      [
          (0, 275), (126, 275), (135, 280), (145, 282), (150, 278), (155, 264), (162, 247),
          (173, 251), (187, 251), (192, 250), (199, 267), (207, 282), (218, 284), (226, 281),
          (225, 287), (221, 295), (220, 307), (225, 313), (236, 313), (250, 305), (328, 305),
      ],
      [
          (0, 280), (130, 280), (137, 279), (159, 280), (161, 260), (178, 261), (181, 281),
          (205, 280), (218, 276), (223, 281), (218, 293), (216, 306), (219, 312), (229, 314),
          (245, 307), (328, 305),
      ],
    ],
    [
      [
          (0, 316), (128, 318), (137, 314), (135, 298), (134, 286), (133, 273), (144, 276),
          (157, 277), (158, 266), (171, 267), (174, 278), (191, 276), (212, 271), (215, 280),
          (211, 292), (212, 305), (217, 318), (234, 320), (328, 311),
      ],
      [
          (0, 324), (133, 330), (139, 326), (136, 307), (135, 295), (136, 288), (143, 295),
          (151, 295), (158, 288), (165, 256), (172, 259), (184, 260), (198, 257), (201, 280),
          (210, 297), (221, 297), (217, 309), (217, 322), (227, 332), (243, 326), (328, 320),
      ],
      [
          (0, 324), (133, 329), (139, 325), (138, 312), (135, 296), (152, 292), (164, 291),
          (165, 275), (184, 276), (184, 296), (207, 294), (218, 292), (217, 306), (216, 316),
          (220, 329), (237, 331), (328, 321),
      ],
    ],
    [
      [
          (0, 315), (133, 316), (143, 314), (139, 306), (140, 293), (138, 277), (151, 271),
          (159, 271), (160, 261), (172, 263), (175, 272), (196, 272), (215, 269), (219, 273),
          (216, 285), (215, 299), (218, 313), (232, 317), (254, 304), (328, 302),
      ],
      [
          (0, 325), (140, 325), (148, 322), (145, 307), (142, 293), (142, 285), (149, 292),
          (156, 289), (162, 272), (165, 253), (171, 254), (183, 256), (195, 254), (202, 279),
          (207, 292), (221, 294), (218, 305), (218, 320), (229, 330), (247, 326), (328, 312),
      ],
      [
          (0, 324), (137, 329), (145, 326), (144, 312), (140, 294), (153, 294), (166, 292),
          (169, 275), (189, 277), (190, 293), (212, 293), (222, 290), (224, 296), (221, 309),
          (222, 320), (230, 331), (246, 328), (328, 313),
      ],
    ],
    [
      [
          (0, 328), (138, 318), (144, 316), (143, 308), (142, 293), (142, 276), (151, 271),
          (165, 273), (165, 263), (178, 265), (182, 275), (198, 275), (218, 271), (223, 281),
          (218, 294), (219, 308), (222, 318), (238, 322), (253, 303), (328, 298),
      ],
      [
          (0, 328), (141, 328), (150, 326), (149, 314), (142, 299), (142, 287), (150, 294),
          (157, 293), (163, 271), (167, 252), (174, 255), (182, 255), (194, 252), (201, 278),
          (206, 293), (221, 295), (218, 306), (218, 321), (229, 330), (249, 323), (328, 307),
      ],
      [
          (0, 330), (139, 329), (147, 327), (146, 315), (144, 295), (157, 295), (169, 293),
          (172, 275), (185, 276), (189, 295), (204, 296), (223, 292), (223, 301), (221, 315),
          (225, 329), (240, 332), (251, 323), (328, 306),
      ],
    ],
    [
      [
          (0, 232), (128, 232), (132, 244), (135, 273), (145, 289), (154, 291), (158, 285),
          (161, 259), (176, 268), (182, 287), (189, 293), (206, 291), (217, 288), (218, 303),
          (216, 322), (218, 337), (226, 343), (245, 340), (250, 324), (249, 299), (253, 287),
          (266, 280), (280, 277), (328, 273),
      ],
      [
          (0, 225), (133, 225), (136, 246), (132, 280), (135, 295), (140, 302), (148, 295),
          (152, 280), (159, 258), (169, 257), (181, 256), (196, 255), (205, 278), (214, 295),
          (222, 301), (220, 310), (220, 319), (229, 331), (240, 335), (253, 330), (262, 318),
          (263, 293), (275, 274), (289, 265), (328, 266),
      ],
      [
          (0, 223), (131, 223), (137, 238), (136, 269), (140, 282), (151, 291), (159, 290),
          (164, 277), (169, 257), (185, 266), (191, 283), (196, 294), (204, 295), (216, 292),
          (221, 300), (220, 321), (225, 335), (236, 340), (252, 336), (259, 322), (261, 296),
          (264, 281), (279, 276), (328, 271),
      ],
    ],
]

# Pants visible along the hips under the cuffs. The original upper sheet
# shadows and sleeves cover the uppermost rows, so extend the same fabric
# beneath them. The lower legs and shoes keep each reference's silhouette.
HIPS = [
    [(235,140,221),(260,136,224),(290,136,227),(320,138,228),(343,142,229)],
    [(251,140,216),(270,136,219),(300,137,221),(321,138,223),(342,138,222)],
    [(246,142,216),(268,140,218),(290,141,219),(323,143,225),(344,145,226)],
    [(246,145,220),(270,144,225),(297,143,229),(323,145,232),(345,145,232)],
    [(249,151,260),(270,145,271),(295,141,265),(318,137,258),(348,137,247),(366,141,245)],
]
# fmt: on


def polygon(points):
    mask = Image.new("L", (W, H))
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.asarray(mask)


def extract(src):
    # Transparent compression noise and neighbouring cells never form part
    # of the continuous original silhouette.
    px = np.array(src)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(
        (px[:, :, 3] >= 30).astype("uint8"), connectivity=8
    )
    largest = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    silhouette = cv2.dilate(
        (labels == largest).astype("uint8"), np.ones((3, 3), np.uint8)
    )
    px[:, :, 3] *= silhouette
    return px


def cut(src, mask):
    px = src.copy()
    px[:, :, 3] = (src[:, :, 3].astype("uint16") * mask // 255).astype("uint8")
    return px


def translate(src, ox, oy):
    return cv2.warpAffine(
        src, np.float32([[1, 0, ox], [0, 1, oy]]), (W, H), flags=cv2.INTER_NEAREST
    )


def bbox_points(row):
    points = np.flatnonzero(row[:, 3] >= 90)
    if not points.size:
        raise ValueError("Empty sample row")
    return points[[0, -1]]


def pants(src, garment, idx, style):
    rows, lefts, rights = np.array(HIPS[idx]).T
    hand_end = [315, 330, 331, 331, 346][idx]
    if style == "slacks":
        # Match the common waist above the hands and leave the original
        # shape of the legs and dress shoes below.
        off_x, off_y = REGISTRATION[idx][1]
        src = translate(src, off_x, off_y)
        garment = translate(garment, off_x, off_y)
        raw_l, raw_r = bbox_points(src[hand_end])
        common_l = np.interp(hand_end, rows, lefts)
        common_r = np.interp(hand_end, rows, rights)
        x, y = np.meshgrid(np.arange(W), np.arange(H))
        x_map = (x - common_l) / (common_r - common_l) * (raw_r - raw_l) + raw_l
        blend = np.clip((hand_end + 24 - y) / 55, 0, 1)
        map_x = np.float32(x + (x_map - x) * blend)
        map_y = np.float32(y)
        src = cv2.remap(src, map_x, map_y, cv2.INTER_NEAREST)
        garment = cv2.remap(garment, map_x, map_y, cv2.INTER_NEAREST)
    actual_l, actual_r = bbox_points(src[hand_end])
    shape_heights = np.concatenate([rows[rows < hand_end - 12], [hand_end]])
    left_edge = np.concatenate([lefts[rows < hand_end - 12], [actual_l]])
    right_edge = np.concatenate([rights[rows < hand_end - 12], [actual_r]])
    outline = src[:, :, 3].copy()
    outline[:hand_end] = 0
    for y in range(rows[0], hand_end):
        left = round(np.interp(y, shape_heights, left_edge))
        right = round(np.interp(y, shape_heights, right_edge))
        outline[y, left : right + 1] = 255

    # The source only contains fabric where a jacket or hand did not cover
    # it. Extend nearby fabric into the covered region while preserving the
    # folds in the visible legs.
    blocked = cv2.dilate(
        (garment[:, :, 3] > 85).astype("uint8"), np.ones((5, 5), np.uint8)
    )
    known = (blocked == 0) & (outline > 0) & (src[:, :, 3] > 30)
    # This region borders the cuffs and shirt. Warm mixed-edge pixels
    # belong to the coat or skin rather than the blue and charcoal fabrics.
    red = src[:, :, 0].astype("int16")
    blue = src[:, :, 2].astype("int16")
    warmth_limit = 12 if style == "slacks" else 3
    known[:hand_end] &= (red <= blue + warmth_limit)[:hand_end]

    # Original folds remain intact. Choose interior cloth when restoring
    # occluded fabric so the dark outer seam does not stretch up the waist.
    interior = cv2.erode(known.astype("uint8"), np.ones((5, 5), np.uint8)) > 0
    interior &= src[:, :, :3].max(axis=2) > 44
    _, labels = cv2.distanceTransformWithLabels(
        (~interior).astype("uint8"), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    nearest = np.zeros((labels.max() + 1, 3), np.uint8)
    nearest[labels[interior]] = src[interior, :3]
    filled = nearest[labels]
    softened = cv2.GaussianBlur(filled, (0, 0), 2.15)
    pants_px = src.copy()
    pants_px[~known, :3] = softened[~known]
    pants_px[:, :, 3] = outline
    edge = cv2.erode(outline, np.ones((3, 3), np.uint8)) == 0
    excess = edge & ~known & (np.arange(H)[:, None] < hand_end)
    pants_px[excess, :3] = (pants_px[excess, :3] * 0.65).astype("uint8")
    if style == "chinos":
        colors = pants_px[:, :, :3].astype("float32")
        shade = colors @ np.array([0.30, 0.59, 0.11], np.float32)
        tint = np.stack(
            [shade * 1.42 + 14, shade * 1.18 + 9, shade * 0.87 + 7], axis=-1
        )
        sole_start, sole_end = (460, 464) if idx < 4 else (457, 468)
        sole_weight = np.clip(
            (np.arange(H)[:, None] - sole_start) / (sole_end - sole_start), 0, 1
        )
        red, _, blue = np.moveaxis(colors, -1, 0)
        shoe = np.clip((red - blue + 2) / 20, 0, 1)
        mix = np.maximum(
            sole_weight,
            shoe * np.clip((np.arange(H)[:, None] - sole_start + 10) / 10, 0, 1),
        )
        pants_px[:, :, :3] = np.clip(
            tint * (1 - mix[:, :, None]) + colors * mix[:, :, None], 0, 255
        ).astype("uint8")
    return pants_px


def save(name, data):
    path = DEST / f"{name}.webp"
    sheet = Image.fromarray(np.concatenate(data, axis=0))
    sheet.save(path, quality=92, alpha_quality=100, method=6)
    with Image.open(path) as packed:
        if packed.getchannel("A").tobytes() != sheet.getchannel("A").tobytes():
            raise ValueError(f"WebP changed the alpha plane of {path.name}")


def pack():
    sheets = {
        key: []
        for key in [
            "body",
            *[f"outfit-{k}" for k in UPPERS],
            *[f"bottom-{k}" for k in BOTTOMS],
        ]
    }
    for idx, mood in enumerate(MOODS):
        image = Image.open(SOURCE / f"{mood}.webp").convert("RGBA")
        cells = [
            extract(
                image.crop((NO_ACCESSORY_X, i * H, NO_ACCESSORY_X + W, (i + 1) * H))
            )
            for i in range(3)
        ]
        face = cut(
            cells[0],
            polygon([(0, 0), (W - 1, 0), *reversed(FACE[idx]), (0, FACE[idx][0][1])]),
        )
        sheets["body"].append(face)
        native = []
        # The very-sad tracing follows the hand in front of the face.
        # Let the garment meet the cuff slightly closer to that seam.
        overlap = 3 if mood == "very-sad" else 5
        for i, top in enumerate(UPPERS):
            dx, dy = REGISTRATION[idx][i]
            allowed_below = polygon(
                [
                    (0, 0),
                    (W - 1, 0),
                    (W - 1, HEM[idx][i][-1][1]),
                    *reversed(HEM[idx][i]),
                ]
            )
            above_line = [(x - dx, y - dy - overlap) for x, y in FACE[idx]]
            allowed_above = polygon(
                [
                    (0, H - 1),
                    (W - 1, H - 1),
                    (W - 1, above_line[-1][1]),
                    *reversed(above_line),
                    (0, above_line[0][1]),
                ]
            )
            mask = np.minimum(allowed_above, allowed_below)
            if top != "suit":
                # Snug the traced hem to the color boundary in the original
                # anti-aliased edge. The jacket and its skin tones are warm.
                cloth = cells[i][:, :, :3].astype("int16")
                red, green, blue = np.moveaxis(cloth, -1, 0)
                denim = (blue > red + 5) & (blue > green + 4)
                near_hem = cv2.erode(allowed_below, np.ones((15, 15), np.uint8)) == 0
                mask[denim & near_hem & (np.arange(H)[:, None] > 225)] = 0
            src = extract(cut(cells[i], mask))
            native.append(src)
            sheets[f"outfit-{top}"].append(translate(src, dx, dy))
        for bottom in BOTTOMS:
            i = int(bottom == "slacks")
            sheets[f"bottom-{bottom}"].append(pants(cells[i], native[i], idx, bottom))
    for name, data in sheets.items():
        save(name, data)
    return sheets


def preview(layers, directory):
    directory.mkdir(parents=True, exist_ok=True)
    for density in [1, 2]:
        width = 164 * density
        height = 256 * density
        output = Image.new("RGB", (width * 9, height * 5), "#34445c")
        for mood in range(5):
            for top in range(3):
                for lower in range(3):
                    im = Image.new("RGBA", (W, H), "#34445c")
                    names = [
                        f"bottom-{BOTTOMS[lower]}",
                        f"outfit-{UPPERS[top]}",
                        "body",
                    ]
                    for name in names:
                        im.alpha_composite(
                            layers[name].crop((0, mood * H, W, (mood + 1) * H))
                        )
                    scaled = im.resize((width, height), Image.Resampling.LANCZOS)
                    output.paste(scaled, ((top * 3 + lower) * width, mood * height))
        output.save(directory / f"combinations-{density}.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-dir", type=Path)
    args = parser.parse_args()
    DEST.mkdir(parents=True, exist_ok=True)
    sheets = pack()
    if args.preview_dir:
        preview(
            {
                name: Image.open(DEST / f"{name}.webp").convert("RGBA")
                for name in sheets
            },
            args.preview_dir,
        )
