"""Erzeugt die PNG-App-Icons in public/ passend zu public/favicon.svg (braucht Pillow: pip install pillow)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "public"
CANVAS = 2048  # hochauflösend zeichnen, dann verkleinern (Kantenglättung)
BACKGROUND = (0x0F, 0x17, 0x2A)
SEGMENTS = [(42, "#818cf8"), (24, "#34d399"), (18, "#fb923c"), (16, "#f472b6")]  # Anteil, Farbe
RING_RADIUS = 128 / 512  # relativ zur Kantenlänge, wie im SVG
RING_WIDTH = 56 / 512
GAP_DEGREES = 7


def hex_to_rgb(value):
    return tuple(int(value[i : i + 2], 16) for i in (1, 3, 5))


def draw_ring(scale=1.0):
    """Ring aus Segmenten mit runden Enden, die sich nicht überlappen"""
    image = Image.new("RGB", (CANVAS, CANVAS), BACKGROUND)
    draw = ImageDraw.Draw(image)
    center = CANVAS / 2
    radius = RING_RADIUS * CANVAS * scale
    width = RING_WIDTH * CANVAS * scale
    cap_degrees = math.degrees(width / radius)  # runde Enden ragen je width/2 über das Bogenende hinaus
    total = sum(share for share, _ in SEGMENTS)
    start = -90.0
    for share, color in SEGMENTS:
        sweep = 360 * share / total
        arc_start = start + (GAP_DEGREES + cap_degrees) / 2
        arc_end = start + sweep - (GAP_DEGREES + cap_degrees) / 2
        rgb = hex_to_rgb(color)
        outer = radius + width / 2
        draw.arc([center - outer, center - outer, center + outer, center + outer], arc_start, arc_end, fill=rgb, width=round(width))
        for angle in (arc_start, arc_end):
            x = center + radius * math.cos(math.radians(angle))
            y = center + radius * math.sin(math.radians(angle))
            draw.ellipse([x - width / 2, y - width / 2, x + width / 2, y + width / 2], fill=rgb)
        start += sweep
    return image


def with_rounded_corners(image, radius_ratio=116 / 512):
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, *image.size], radius=round(image.size[0] * radius_ratio), fill=255)
    rounded = Image.new("RGBA", image.size, (0, 0, 0, 0))
    rounded.paste(image, mask=mask)
    return rounded


def save(image, name, size):
    image.resize((size, size), Image.LANCZOS).save(OUTPUT_DIR / name)


icon = draw_ring()
save(icon, "apple-touch-icon.png", 180)  # iOS rundet die Ecken selbst
save(with_rounded_corners(icon), "icon-192.png", 192)
save(with_rounded_corners(icon), "icon-512.png", 512)
save(draw_ring(scale=0.8), "icon-512-maskable.png", 512)  # Android schneidet bis zu 20 % ab
print("Icons erzeugt in", OUTPUT_DIR)
