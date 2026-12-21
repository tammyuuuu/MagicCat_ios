"""Derive 玄武 · 小六壬 (玄鸟占卜桌 玄武) prototype art from the 866x1816 reference.

The reference is kept at docs/玄武小六壬-参考图.png.  Like the 白虎 · 灵棋
and 朱雀 · 摇签 cutouts this only rearranges art already present in the reference.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "玄武小六壬-参考图.png"
OUT = ROOT / "图片" / "玄武小六壬"


def pendant_mask(hero: Image.Image) -> np.ndarray:
    """Mask the reference's top-left hanging ornament (the user says it is a
    mock-up error and must not appear on the real page)."""
    mask = Image.new("L", hero.size, 0)
    draw = ImageDraw.Draw(mask)
    # top cord
    draw.rectangle((60, 0, 96, 46), fill=255)
    # jade pendant disc
    draw.ellipse((28, 26, 132, 122), fill=255)
    # chain under the disc
    draw.rectangle((60, 104, 100, 156), fill=255)
    # tassel (widening strand silhouette)
    draw.polygon(
        [
            (70, 130), (100, 136), (104, 154), (99, 170), (102, 186),
            (94, 200), (74, 212), (52, 216), (34, 208), (22, 192),
            (18, 176), (30, 162), (50, 150),
        ],
        fill=255,
    )
    return np.asarray(mask) > 0


def inpaint_pendant(hero: Image.Image) -> Image.Image:
    """Laplace relaxation removes the pendant and blends it into the night mist."""
    arr = np.asarray(hero).astype(np.float32)
    mask = pendant_mask(hero)
    sub = arr.copy()
    sub[mask] = sub[~mask].mean(axis=0)
    for _ in range(4000):
        avg = (np.roll(sub, 1, 0) + np.roll(sub, -1, 0) + np.roll(sub, 1, 1) + np.roll(sub, -1, 1)) / 4.0
        sub[mask] = avg[mask]
    return Image.fromarray(sub.astype(np.uint8))


def cloud_plate(img: Image.Image, hero: Image.Image) -> Image.Image:
    """Full 866x1816 page plate: hero on top, mirrored clean water band below."""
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
    assert img.size == (866, 1816), img.size
    OUT.mkdir(parents=True, exist_ok=True)

    hero = inpaint_pendant(img.crop((0, 104, 866, 858)))
    hero.save(OUT / "xiaoliuren-hero.webp", "WEBP", quality=90, method=6)
    print("xiaoliuren-hero.webp", hero.size, (OUT / "xiaoliuren-hero.webp").stat().st_size)

    bg = cloud_plate(img, hero)
    bg.save(OUT / "xiaoliuren-bg.webp", "WEBP", quality=84, method=6)
    print("xiaoliuren-bg.webp", bg.size, (OUT / "xiaoliuren-bg.webp").stat().st_size)


if __name__ == "__main__":
    main()
