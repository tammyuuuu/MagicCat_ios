"""Derive the 青龙灵圃 prototype art from the user-supplied 866x1816 reference.

The reference is kept at docs/青龙灵圃-参考图.png.  This is a local prototype
cutout, not a final ImageGen asset: it only rearranges the art already shown
in the reference so the page can be run and reviewed at phone size.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "青龙灵圃-参考图.png"
OUT = ROOT / "图片" / "灵圃"


def crop_cover(img: Image.Image, box: tuple[int, int, int, int], size: tuple[int, int]) -> Image.Image:
    return img.crop(box).resize(size, Image.Resampling.LANCZOS)


def icon(img: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """Crop the artwork above the card title and centre it on a 320 square."""
    part = img.crop(box)
    scale = min(300 / part.width, 280 / part.height)
    part = part.resize((round(part.width * scale), round(part.height * scale)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (320, 320), part.getpixel((0, 0)))
    canvas.paste(part, ((320 - part.width) // 2, (320 - part.height) // 2))
    # The crop starts just inside the reference's gold card frame; clip any
    # lingering corner of that frame with a soft rounded alpha edge.
    mask = Image.new("L", (320, 320), 0)
    ImageDraw.Draw(mask).rounded_rectangle((2, 2, 317, 317), radius=18, fill=255)
    canvas = canvas.convert("RGBA")
    canvas.putalpha(mask)
    return canvas


def main() -> None:
    img = Image.open(REF).convert("RGB")
    assert img.size == (866, 1816), img.size
    OUT.mkdir(parents=True, exist_ok=True)

    # 1. Soft paper-and-colour ground.  Blur the whole sheet so the original
    # words are illegible; the page renders all real copy itself.
    bg = img.resize((470, 986), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(26))
    bg = bg.resize((940, 1410), Image.Resampling.LANCZOS)
    bg.save(OUT / "lingpu-bg.webp", "WEBP", quality=82, method=6)

    # 2. The 月洞 hero: the complete ring + 青木灵根, stopping above the name plate.
    hero = crop_cover(img, (0, 120, 866, 896), (940, 842))
    hero.save(OUT / "lingpu-hero.webp", "WEBP", quality=90, method=6)

    # 3-5. The three door medallions, inside their thin gold frames.
    for name, box in [
        ("garden", (50, 1378, 271, 1544)),
        ("dew", (331, 1378, 551, 1544)),
        ("codex", (611, 1378, 828, 1544)),
    ]:
        icon(img, box).save(OUT / f"{name}.webp", "WEBP", quality=88, method=6)

    for f in sorted(OUT.glob("*.webp")):
        print(f.name, f.stat().st_size)


if __name__ == "__main__":
    main()
