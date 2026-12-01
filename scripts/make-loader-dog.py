"""Draw the loading screen's dog: the footer's ASCII retriever (src/components/decor/art/dog.ts)
as a one-bit, ordered-dithered picture, the way the Classic's screen draws a photograph.

Writes two alpha masks to public/images/: loader-dog.png (ink where the dog is dark, for the
light theme) and loader-dog-dark.png (ink where the dog is light, for the dark theme, where the
ink is the pale colour and the dog would otherwise read as a negative).

    python3 scripts/make-loader-dog.py        (needs Pillow)
"""
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
RAMP = " .,:;irsXA253hMHGS#9B&@"
CW, CH = 5, 7  # pixels per ASCII cell: the cells are taller than wide
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]

src = (ROOT / "src/components/decor/art/dog.ts").read_text()
rows = re.search(r"export const DOG = `(.*?)`", src, re.S).group(1).split("\n")
cols = max(len(r) for r in rows)
tone = [[max(0, RAMP.find(ch)) / (len(RAMP) - 1) for ch in r.ljust(cols)] for r in rows]
W, H = cols * CW, len(rows) * CH


def at(x, y):
    """Bilinear between cell centres, so the dither is a picture and not a grid of blocks."""
    fx = min(max(x / CW - 0.5, 0), cols - 1)
    fy = min(max(y / CH - 0.5, 0), len(rows) - 1)
    x0, y0 = int(fx), int(fy)
    x1, y1 = min(cols - 1, x0 + 1), min(len(rows) - 1, y0 + 1)
    tx, ty = fx - x0, fy - y0
    return (
        tone[y0][x0] * (1 - tx) * (1 - ty)
        + tone[y0][x1] * tx * (1 - ty)
        + tone[y1][x0] * (1 - tx) * ty
        + tone[y1][x1] * tx * ty
    )


def draw(dark):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    px = img.load()
    for y in range(H):
        for x in range(W):
            t = at(x, y)
            if t < 0.03:
                continue  # outside the dog
            # light theme: dense glyph, more ink. dark theme: the tones flip, with a floor so
            # the shaded side of the head never drops out into the page.
            v = max(0.2, 1.08 - t) if dark else min(1, 0.18 + t * 0.95)
            if v > (BAYER[y % 4][x % 4] + 0.5) / 16:
                px[x, y] = (0, 0, 0, 255)
    return img


draw(False).save(ROOT / "public/images/loader-dog.png", optimize=True)
draw(True).save(ROOT / "public/images/loader-dog-dark.png", optimize=True)
print(W, H)
