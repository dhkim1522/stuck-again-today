#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow>=10,<14"]
# ///
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[3]
out = Path(__file__).resolve().parent
source = Image.open(root / 'public/og-rain.png').convert('RGB')
assert source.size == (1200, 630)
image = source.crop((0, 0, 1200, 586)).resize((1024, 500), Image.Resampling.LANCZOS)
image.save(out / 'google-play-feature-graphic.png', optimize=True)
review = Image.new('RGB', (1100, 790), '#e4e5e9')
review.paste(image, (38, 20))
review.paste(image.resize((512, 250), Image.Resampling.LANCZOS), (38, 540))
review.paste(image.crop((128, 0, 896, 500)).resize((384, 250), Image.Resampling.LANCZOS), (630, 540))
review.save(out / 'feature-graphic-review.png')
