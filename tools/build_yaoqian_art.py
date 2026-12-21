"""Derive 朱雀 · 摇签 (玄鸟占卜桌 朱雀) prototype art from the 867x1815 reference.

The reference is kept at docs/朱雀摇签-参考图.png.  Like the 青龙 · 六爻
cutout this only rearranges art already present in the reference.
"""
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "朱雀摇签-参考图.png"
OUT = ROOT / "图片" / "朱雀摇签"


def inpaint_pendant(hero: Image.Image) -> Image.Image:
    """Remove the reference's top-left hanging ornament (the user says it is a
    mock-up error and must not appear on the real page)."""
    arr = np.asarray(hero).astype(np.float32)
    # Original pendant bounds in reference pixels, offset by the hero crop top
    # (104).  The box is a little larger than the ornament so no edge is left.
    x0, y0, x1, y1 = 20, 2, 150, 300
    sub = arr[y0:y1, x0:x1].copy()
    mask = np.zeros(sub.shape[:2], bool)
    mask[8:-8, 8:-8] = True
    sub[mask] = sub[~mask].mean(axis=0)
    for _ in range(4000):  # Laplace relaxation: blend into the cloud field
        avg = (np.roll(sub, 1, 0) + np.roll(sub, -1, 0) + np.roll(sub, 1, 1) + np.roll(sub, -1, 1)) / 4.0
        sub[mask] = avg[mask]
    arr[y0:y1, x0:x1] = sub
    return Image.fromarray(arr.astype(np.uint8))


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
    hero.save(OUT / "yaoqian-hero.webp", "WEBP", quality=90, method=6)
    print("yaoqian-hero.webp", hero.size, (OUT / "yaoqian-hero.webp").stat().st_size)

    bg = cloud_plate(img, hero)
    bg.save(OUT / "yaoqian-bg.webp", "WEBP", quality=84, method=6)
    print("yaoqian-bg.webp", bg.size, (OUT / "yaoqian-bg.webp").stat().st_size)


if __name__ == "__main__":
    main()
