"""Derive the 青龙 · 六爻 (玄鸟占卜桌 青龙 theme) prototype art from the
user-supplied 867x1815 reference.

The reference is kept at docs/青龙六爻-参考图.png.  Like the 青龙灵圃 cutout
this is a local prototype asset: it only rearranges art already present in the
reference so the page can be run and reviewed at phone size.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "青龙六爻-参考图.png"
OUT = ROOT / "图片" / "玄鸟"


def cloud_plate(img: Image.Image) -> Image.Image:
    """A text-free 867x1815 cloud-and-mountain plate.

    The reference's lower half carries the title, card, button and hint text,
    so it cannot be used as a background as-is.  Its bottom strip (below the
    hint) is clean 山水云海 art; mirror-tile that strip up from the bottom of
    the hero so the page has a continuous illustration from top to bottom.
    Flips keep every tile edge pixel-identical (no seams), and alternating
    both axes avoids one repeated mirror pattern.
    """
    w, h = img.size
    plate = img.copy()
    band = img.crop((0, 1658, w, h))  # below the hint text: clean cloud sea
    tiles = [
        band,
        band.transpose(Image.Transpose.FLIP_TOP_BOTTOM),
        band.transpose(Image.Transpose.FLIP_LEFT_RIGHT),
        band.transpose(Image.Transpose.ROTATE_180),
    ]
    y, i = 846, 0
    while y < h:
        plate.paste(tiles[i % len(tiles)], (0, y))
        y += band.height
        i += 1
    return plate


def main() -> None:
    img = Image.open(REF).convert("RGB")
    assert img.size == (867, 1815), img.size

    # 1. Hero: below the (wrong) reference top bar, stopping just above the
    #    name plaque.  The ring, dragon, three coins and the 八卦台 all stay in.
    hero = img.crop((0, 104, 867, 846))
    hero.save(OUT / "qinglong_liuyao_hero.webp", "WEBP", quality=90, method=6)
    print("qinglong_liuyao_hero.webp", hero.size, (OUT / "qinglong_liuyao_hero.webp").stat().st_size)

    # 2. Full-page background plate: same 867x1815 canvas as the reference,
    #    complete landscape from top to bottom (no cut below the name plaque).
    bg = cloud_plate(img)
    bg.save(OUT / "qinglong_liuyao_bg.webp", "WEBP", quality=84, method=6)
    print("qinglong_liuyao_bg.webp", bg.size, (OUT / "qinglong_liuyao_bg.webp").stat().st_size)


if __name__ == "__main__":
    main()
