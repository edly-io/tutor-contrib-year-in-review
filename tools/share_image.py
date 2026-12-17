"""
Draw the default social preview image of shared reviews (1200x630 PNG, original artwork).

    pip install Pillow  # 10.1+ (scalable built-in font)
    python tools/share_image.py  # writes year_in_review/static/year_in_review/share.png

Used as `og:image` / `twitter:image` of /year-in-review/shared/<id>/ when the theme has no
`hero_image_url`. It names no year, so it serves every year. Deterministic: same output each run.
"""

from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

WIDTH, HEIGHT = 1200, 630
OUT = Path(__file__).resolve().parent.parent / "year_in_review" / "static" / "year_in_review" / "share.png"

INK = (10, 48, 85)  # Open edX primary
DEEP = (20, 22, 48)
ACCENT = (157, 0, 84)  # Open edX brand
GOLD = (240, 204, 0)
WHITE = (255, 255, 255)
CONFETTI = [(240, 204, 0), (255, 255, 255), (230, 90, 150), (120, 200, 255), (130, 220, 170)]


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b, strict=True))


def background() -> Image.Image:
    image = Image.new("RGB", (WIDTH, HEIGHT))
    draw = ImageDraw.Draw(image)
    for y in range(HEIGHT):  # vertical gradient
        draw.line([(0, y), (WIDTH, y)], fill=mix(INK, DEEP, y / HEIGHT))
    glow = Image.new("RGB", (WIDTH, HEIGHT), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((720, -260, 1500, 520), fill=mix(ACCENT, DEEP, 0.15))
    gd.ellipse((-300, 380, 420, 980), fill=mix(INK, (60, 140, 220), 0.5))
    glow = glow.filter(ImageFilter.GaussianBlur(140))
    return Image.blend(image, Image.composite(glow, image, glow.convert("L")), 0.6)


def bars(draw: ImageDraw.ImageDraw) -> None:
    """A small month-by-month bar chart, bottom right: the year at a glance."""
    heights = [70, 110, 90, 150, 130, 190, 170, 120, 210, 180, 240, 200]
    left, base, width, gap = 700, 560, 26, 12
    for index, height in enumerate(heights):
        x = left + index * (width + gap)
        color = GOLD if index == 10 else mix(WHITE, INK, 0.35)
        draw.rounded_rectangle((x, base - height, x + width, base), radius=8, fill=color)


def confetti(draw: ImageDraw.ImageDraw) -> None:
    rng = random.Random(2026)
    for _ in range(70):
        x, y = rng.uniform(640, WIDTH - 20), rng.uniform(20, 300)
        size, color = rng.uniform(5, 13), rng.choice(CONFETTI)
        if rng.random() < 0.5:
            draw.ellipse((x, y, x + size, y + size), fill=color)
        else:
            angle = rng.uniform(0, 3.14)
            dx, dy = size * 1.4, size * 0.5
            draw.polygon(
                [(x, y), (x + dx, y + dy * angle / 3), (x + dx - dy, y + dy * 2), (x - dy, y + dy)], fill=color
            )


def text(draw: ImageDraw.ImageDraw) -> None:
    def font(size):
        return ImageFont.load_default(size=size)

    draw.rounded_rectangle((80, 120, 290, 166), radius=23, fill=GOLD)
    draw.text((185, 143), "SHARED", font=font(26), fill=DEEP, anchor="mm", stroke_width=1, stroke_fill=DEEP)
    draw.text((78, 200), "Year in", font=font(110), fill=WHITE, stroke_width=3, stroke_fill=WHITE)
    draw.text((78, 320), "Review", font=font(110), fill=WHITE, stroke_width=3, stroke_fill=WHITE)
    draw.rectangle((82, 462, 202, 470), fill=GOLD)
    draw.text((80, 500), "A year of learning, at a glance.", font=font(34), fill=mix(WHITE, INK, 0.2))


def main() -> None:
    image = background()
    draw = ImageDraw.Draw(image)
    bars(draw)
    confetti(draw)
    text(draw)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUT, optimize=True)
    print(f"wrote {OUT.relative_to(Path.cwd()) if OUT.is_relative_to(Path.cwd()) else OUT}")


if __name__ == "__main__":
    main()
