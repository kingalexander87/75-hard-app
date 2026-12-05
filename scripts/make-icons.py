"""Draw the home-screen icons. Re-run after a brand color change."""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "public" / "icons"
FONT = Path("/usr/share/fonts/truetype/macos/Inter-Bold.ttf")
TEAL = (12, 110, 98, 255)
CREAM = (244, 255, 252, 255)
SUN = (231, 161, 90, 255)


def draw(size: int, maskable: bool) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    if maskable:
        draw.rectangle((0, 0, size, size), fill=TEAL)
        pad = int(size * 0.18)
    else:
        radius = int(size * 0.22)
        draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=TEAL)
        pad = int(size * 0.08)
    sun = int(size * (0.075 if maskable else 0.09))
    sun_x = size - pad - sun
    sun_y = pad + sun
    draw.ellipse((sun_x - sun, sun_y - sun, sun_x + sun, sun_y + sun), fill=SUN)
    font = ImageFont.truetype(str(FONT), int(size * (0.34 if maskable else 0.38)))
    text = "75"
    box = draw.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    x = (size - tw) / 2 - box[0]
    y = (size - th) / 2 - box[1] + size * 0.02
    draw.text((x, y), text, font=font, fill=CREAM)
    return image


def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    draw(192, False).save(ROOT / "icon-192.png")
    draw(512, False).save(ROOT / "icon-512.png")
    draw(512, True).save(ROOT / "icon-512-maskable.png")
    draw(180, False).save(ROOT / "apple-touch-icon.png")


if __name__ == "__main__":
    main()
