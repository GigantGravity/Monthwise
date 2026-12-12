"""Erzeugt die PNG-App-Icons in public/ (braucht Pillow: pip install pillow)."""
import math
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public"
S = 1024  # intern hochauflösend zeichnen, dann verkleinern


def gradient():
    img = Image.new("RGB", (S, S))
    a, b = (0x63, 0x66, 0xF1), (0x8B, 0x5C, 0xF6)
    px = img.load()
    for y in range(S):
        for x in range(S):
            t = (x + y) / (2 * S)
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
    return img


def arc(draw, start_deg, length_deg, color, r=256, w=112):
    c = S / 2
    box = [c - r, c - r, c + r, c + r]
    draw.arc(box, start_deg, start_deg + length_deg, fill=color, width=w)
    # runde Enden
    for deg in (start_deg, start_deg + length_deg):
        rad = math.radians(deg)
        x, y = c + (r - w / 2) * math.cos(rad), c + (r - w / 2) * math.sin(rad)
        draw.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=color)


def icon(scale=1.0):
    img = gradient().convert("RGBA")
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    r, w = int(256 * scale), int(112 * scale)
    c = S / 2
    d.ellipse([c - r, c - r, c + r, c + r], outline=(255, 255, 255, 64), width=w)
    arc(d, -90, 188, (255, 255, 255, 255), r, w)
    arc(d, 130, 67, (253, 230, 138, 255), r, w)
    return Image.alpha_composite(img, layer)


def rounded(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, *img.size], radius=radius, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, mask=mask)
    return out


full = icon()
full.convert("RGB").resize((180, 180), Image.LANCZOS).save(OUT / "apple-touch-icon.png")
rounded(full, 232).resize((192, 192), Image.LANCZOS).save(OUT / "icon-192.png")
rounded(full, 232).resize((512, 512), Image.LANCZOS).save(OUT / "icon-512.png")
icon(0.78).convert("RGB").resize((512, 512), Image.LANCZOS).save(OUT / "icon-512-maskable.png")
print("Icons erzeugt in", OUT)
