"""Derive the 朱雀灵境 prototype art from the user-supplied 866x1816 reference.

The reference is kept at docs/朱雀灵境-参考图.png.  This is a local prototype
cutout, not a final ImageGen asset: it only rearranges the art already shown
in the reference so the page can be run and reviewed at phone size.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
REF = ROOT / "docs" / "朱雀灵境-参考图.png"
OUT = ROOT / "图片" / "朱雀"


def icon(img: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    """Crop the artwork above the card title and centre it on a 320 square."""
    part = img.crop(box)
    scale = min(300 / part.width, 280 / part.height)
    part = part.resize((round(part.width * scale), round(part.height * scale)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (320, 320), part.getpixel((0, 0)))
    canvas.paste(part, ((320 - part.width) // 2, (320 - part.height) // 2))
    # Clip any lingering corner of the reference card frame with a soft alpha edge.
    mask = Image.new("L", (320, 320), 0)
    ImageDraw.Draw(mask).rounded_rectangle((2, 2, 317, 317), radius=18, fill=255)
    canvas = canvas.convert("RGBA")
    canvas.putalpha(mask)
    return canvas


def main() -> None:
    img = Image.open(REF).convert("RGB")
    assert img.size == (866, 1816), img.size
    OUT.mkdir(parents=True, exist_ok=True)

    # 1. Soft blossom-paper ground. Blur the sheet so the original copy is illegible;
    # the page renders all real words itself.
    bg = img.resize((470, 986), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(26))
    bg = bg.resize((940, 1410), Image.Resampling.LANCZOS)
    bg.save(OUT / "zhuque-bg.webp", "WEBP", quality=82, method=6)

    # 2. The 月洞 hero: the complete ring + 朱雀展翼, stopping above the name plate.
    hero = img.crop((0, 122, 866, 925)).resize((940, 872), Image.Resampling.LANCZOS)
    hero.save(OUT / "zhuque-hero.webp", "WEBP", quality=90, method=6)

    # 3-5. The three door medallions, inside their thin gold frames.
    for name, box in [
        ("talisman", (48, 1378, 272, 1548)),
        ("fire-altar", (328, 1378, 552, 1548)),
        ("zhuque-book", (608, 1378, 830, 1548)),
    ]:
        icon(img, box).save(OUT / f"{name}.webp", "WEBP", quality=88, method=6)

    for f in sorted(OUT.glob("*.webp")):
        print(f.name, f.stat().st_size)


if __name__ == "__main__":
    main()
