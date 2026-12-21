"""Derive 白虎 · 灵棋 (玄鸟占卜桌 白虎) prototype art from the 867x1815 reference.

The reference is kept at docs/白虎灵棋-参考图.png.  Like the 朱雀 · 摇签
cutout this only rearranges art already present in the reference.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "白虎灵棋-参考图.png"
OUT = ROOT / "图片" / "白虎灵棋"


def pendant_mask(hero: Image.Image) -> np.ndarray:
    """Mask the reference's top-left hanging ornament (the user says it is a
    mock-up error and must not appear on the real page).

    A silhouette mask is used rather than a rectangle so the pavilion roof
    behind the tassel is not blown away by the inpaint.
    """
    mask = Image.new("L", hero.size, 0)
    draw = ImageDraw.Draw(mask)
    # top cord
    draw.rectangle((60, 0, 92, 52), fill=255)
    # jade pendant disc
    draw.ellipse((31, 38, 116, 126), fill=255)
    # chain under the disc
    draw.rectangle((60, 116, 90, 160), fill=255)
    # tassel (widening strand silhouette)
    draw.polygon(
        [
            (60, 140), (94, 150), (98, 176), (96, 200), (90, 222),
            (80, 240), (68, 252), (46, 252), (28, 244), (18, 226),
            (22, 200), (38, 178), (50, 160),
        ],
        fill=255,
    )
    return np.asarray(mask) > 0


def inpaint_pendant(hero: Image.Image) -> Image.Image:
    """Laplace relaxation removes the pendant and blends it into the cloud."""
    arr = np.asarray(hero).astype(np.float32)
    mask = pendant_mask(hero)
    sub = arr.copy()
    sub[mask] = sub[~mask].mean(axis=0)
    for _ in range(4000):
        avg = (np.roll(sub, 1, 0) + np.roll(sub, -1, 0) + np.roll(sub, 1, 1) + np.roll(sub, -1, 1)) / 4.0
        sub[mask] = avg[mask]
    return Image.fromarray(sub.astype(np.uint8))


def cloud_plate(img: Image.Image, hero: Image.Image) -> Image.Image:
    """Full 867x1815 page plate: hero on top, mirrored clean cloud band below.

    The reference's middle carries the title / card / button / hint text, so
    those can't be used as background.  Its bottom strip (below the hint) is
    clean 山水云海 art; mirror-tile it up from the hero bottom to the page end.
    """
    w, h = img.size
    plate = img.copy()
    plate.paste(hero, (0, 104))
    band = img.crop((0, 1708, w, h))
    tiles = [
        band,
        band.transpose(Image.Transpose.FLIP_TOP_BOTTOM),
        band.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        band.transpose(Image.Transpose.ROTATE_180),
    ]
    y, i = 858, 0
    while y < h:
        plate.paste(tiles[i % len(tiles)], (0, y))
        y += band.height
        i += 1
    return plate


def main() -> None:
    img = Image.open(REF).convert("RGB")
    assert img.size == (867, 1815), img.size
    OUT.mkdir(parents=True, exist_ok=True)

    hero = inpaint_pendant(img.crop((0, 104, 867, 858)))
    hero.save(OUT / "lingqi-hero.webp", "WEBP", quality=90, method=6)
    print("lingqi-hero.webp", hero.size, (OUT / "lingqi-hero.webp").stat().st_size)

    bg = cloud_plate(img, hero)
    bg.save(OUT / "lingqi-bg.webp", "WEBP", quality=84, method=6)
    print("lingqi-bg.webp", bg.size, (OUT / "lingqi-bg.webp").stat().st_size)


if __name__ == "__main__":
    main()
