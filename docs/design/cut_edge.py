"""Cut the grain edge on a painting and save the two web sizes.

    pip install pillow numpy
    python3 docs/design/cut_edge.py painting.png frontend/public/illustrations/name

Wide paintings give name-960.webp and name-480.webp.
Square paintings give name-640.webp and name-320.webp.
"""
import sys

import numpy as np
from PIL import Image

source, target = sys.argv[1:3]
image = np.asarray(Image.open(source).convert("RGB"))
height, width = image.shape[:2]
rng = np.random.default_rng(4)


def speckle(size):
    cells = rng.random((height // size + 1, width // size + 1))
    return np.kron(cells, np.ones((size, size)))[:height, :width]


def wobble(position, phase):
    return 18 * np.sin(position / 97 + phase) + 12 * np.sin(position / 41 + 2 * phase)


y, x = np.mgrid[0:height, 0:width]
# 0 at the edge of the canvas, 1 where the painting is solid. The bottom fades most.
distance = np.minimum.reduce(
    [
        (height - 1 - y + wobble(x, 1)) / (height * 0.17),
        (x + wobble(y, 2)) / (width * 0.055),
        (width - 1 - x + wobble(y, 3)) / (width * 0.055),
        (y + wobble(x, 4) + 22) / (height * 0.05),
    ]
).clip(0, 1)
grain = 0.55 * speckle(3) + 0.45 * speckle(2)
keep = (distance >= 1) | (distance**1.1 > grain * 0.9 + 0.05)

cut = Image.fromarray(np.dstack([image, (keep * 255).astype("uint8")]))
for size in (640, 320) if width == height else (960, 480):
    resized = cut.resize((size, round(size * height / width)), Image.LANCZOS)
    resized.save(f"{target}-{size}.webp", quality=68, alpha_quality=55, method=6)
