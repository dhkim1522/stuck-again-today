"""Rebuild the rounded smile from its unchanged source, using pixel accents."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
im = Image.open(HERE / "rounded-happy-base.png").convert("RGBA")
# Slight upward corners and a warmer, clearer lower smile; keep the face silhouette.
for x, y, color in [
    (122, 77, "#ad715c"), (123, 78, "#ad715c"),
    (124, 79, "#b77a62"), (125, 79, "#b77a62"),
    (126, 80, "#b77a62"), (127, 80, "#b77a62"),
    (128, 80, "#b77a62"), (129, 80, "#b77a62"),
    (130, 79, "#b77a62"), (131, 79, "#b77a62"),
    (132, 78, "#ad715c"), (133, 77, "#ad715c"),
    (114, 66, "#81564a"), (115, 67, "#81564a"),
    (139, 67, "#81564a"), (140, 66, "#81564a"),
]:
    im.putpixel((x, y), tuple(bytes.fromhex(color[1:])) + (im.getpixel((x, y))[3],))
im.save(ROOT / "src/assets/redesign/character-setup/face-rounded-happy.png")
