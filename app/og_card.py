from __future__ import annotations

import hashlib
import io
import math
import textwrap
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_SERIF_BOLD = [
    "/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
]
FONT_SERIF_ITALIC = [
    "/usr/share/fonts/truetype/liberation2/LiberationSerif-Italic.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSerifItalic.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf",
]
FONT_SANS_BOLD = [
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
]
FONT_SANS_REG = [
    "/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
]

PALETTE_RGB: dict[str, tuple[int, int, int]] = {
    "gold": (246, 204, 114),
    "rose": (250, 162, 192),
    "cyan": (132, 222, 255),
    "violet": (198, 170, 255),
    "emerald": (142, 238, 196),
}


def _load_font(candidates: list[str], size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for path in candidates:
        if Path(path).is_file():
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def _draw_four_point_star(
    draw: ImageDraw.ImageDraw, cx: float, cy: float, r_outer: float, r_inner: float, fill: tuple[int, ...]
) -> None:
    pts: list[tuple[float, float]] = []
    for i in range(8):
        angle = i * (math.pi / 4.0) - math.pi / 2.0
        r = r_outer if i % 2 == 0 else r_inner
        pts.append((cx + math.cos(angle) * r, cy + math.sin(angle) * r))
    draw.polygon(pts, fill=fill)


def render_og_card(star: dict[str, Any] | None = None, total_stars: int = 12) -> bytes:
    """Render a 1200x630 midnight-and-champagne OpenGraph card for WhatsApp, Telegram & X."""
    W, H = 1200, 630
    base = Image.new("RGBA", (W, H), (7, 10, 24, 255))
    draw = ImageDraw.Draw(base)

    palette_key = (star or {}).get("palette", "gold")
    accent = PALETTE_RGB.get(palette_key, PALETTE_RGB["gold"])
    gold = (243, 201, 105)

    # Rich vertical twilight sky gradient
    for y in range(H):
        t = y / H
        r = int(6 + (16 * (t ** 1.35)))
        g = int(9 + (21 * (t ** 1.25)))
        b = int(22 + (44 * (t ** 1.1)))
        draw.line([(0, y), (W, y)], fill=(r, g, b, 255))

    # Soft atmospheric radial glow behind right-side constellation
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow_layer)
    gdraw.ellipse([660, 40, 1180, 560], fill=(accent[0], accent[1], accent[2], 38))
    gdraw.ellipse([760, 140, 1090, 470], fill=(gold[0], gold[1], gold[2], 34))
    gdraw.ellipse([-120, 360, 460, 760], fill=(64, 92, 180, 32))
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=68))
    base = Image.alpha_composite(base, glow_layer)
    draw = ImageDraw.Draw(base)

    # Deterministic starfield + custom constellation on right side
    seed_src = (star or {}).get("slug", "nochevieja-2026-home")
    digest = hashlib.sha256(seed_src.encode("utf-8")).digest()

    for i in range(68):
        b1 = hashlib.sha256(f"{seed_src}:bg:{i}".encode("utf-8")).digest()
        sx = 38 + int((b1[0] / 255.0) * (W - 76))
        sy = 38 + int((b1[1] / 255.0) * (H - 76))
        sr = 1 + (b1[2] % 2)
        alpha = 55 + (b1[3] % 130)
        # Keep the editorial headline zone free of bright distracting dots
        if sx < 700 and 125 < sy < 445:
            alpha = min(alpha, 38)
            sr = 1
        draw.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(230, 236, 255, alpha))

    # Celestial astrolabe rings on right
    cx, cy = 964, 295
    draw.ellipse([cx - 194, cy - 194, cx + 194, cy + 194], outline=(gold[0], gold[1], gold[2], 44), width=1)
    draw.ellipse([cx - 138, cy - 138, cx + 138, cy + 138], outline=(accent[0], accent[1], accent[2], 64), width=1)

    # 6-node unique constellation inside the astrolabe
    nodes: list[tuple[int, int]] = []
    for idx in range(6):
        ang = (idx / 6.0) * math.tau + (digest[idx] / 255.0) * 0.55
        rad = 48 + (digest[idx + 6] / 255.0) * 118
        nx = int(cx + math.cos(ang) * rad)
        ny = int(cy + math.sin(ang) * rad)
        nodes.append((nx, ny))

    for i in range(len(nodes) - 1):
        draw.line([nodes[i], nodes[i + 1]], fill=(accent[0], accent[1], accent[2], 128), width=2)
    draw.line([nodes[-1], nodes[1]], fill=(gold[0], gold[1], gold[2], 80), width=1)

    for idx, (nx, ny) in enumerate(nodes):
        if idx == 0:
            draw.ellipse([nx - 16, ny - 16, nx + 16, ny + 16], fill=(accent[0], accent[1], accent[2], 55))
            _draw_four_point_star(draw, nx, ny, 15, 4.5, (255, 248, 228, 255))
        else:
            r = 4 if idx % 2 == 0 else 3
            draw.ellipse([nx - r - 3, ny - r - 3, nx + r + 3, ny + r + 3], fill=(accent[0], accent[1], accent[2], 70))
            draw.ellipse([nx - r, ny - r, nx + r, ny + r], fill=(255, 247, 230, 235))

    # Double editorial gold border frame
    draw.rectangle([26, 26, W - 26, H - 26], outline=(gold[0], gold[1], gold[2], 120), width=2)
    draw.rectangle([36, 36, W - 36, H - 36], outline=(255, 255, 255, 34), width=1)

    font_pill = _load_font(FONT_SANS_BOLD, 19)
    font_hero = _load_font(FONT_SERIF_BOLD, 62 if star else 54)
    font_sub = _load_font(FONT_SERIF_ITALIC, 30)
    font_cta = _load_font(FONT_SANS_BOLD, 21)
    font_domain = _load_font(FONT_SANS_REG, 20)

    if star:
        lang = star.get("lang", "es")
        num = int(star.get("number", 1))
        pill_text = (
            f"STAR #{num:04d}  ·  NEW YEAR'S EVE 2026"
            if lang == "en"
            else f"ESTRELLA #{num:04d}  ·  NOCHEVIEJA 2026"
        )
    else:
        pill_text = f"NOCHEVIEJA 2026  ·  {max(12, total_stars)} ESTRELLAS ENCENDIDAS"

    pill_w = int(draw.textlength(pill_text, font=font_pill)) + 44
    draw.rounded_rectangle(
        [72, 70, 72 + pill_w, 112],
        radius=21,
        fill=(22, 27, 52, 215),
        outline=(accent[0], accent[1], accent[2], 165),
        width=2,
    )
    draw.text((94, 80), pill_text, fill=(accent[0], accent[1], accent[2], 255), font=font_pill)

    if star:
        lang = star.get("lang", "es")
        rec = star.get("recipient", "ti")
        snd = star.get("sender", "Alguien")
        locked = bool(star.get("unlock_midnight"))

        hero_prefix = "For " if lang == "en" else "Para "
        hero_raw = f"{hero_prefix}{rec}"
        hero_lines = textwrap.wrap(hero_raw, width=18)[:2]

        y = 148
        for line in hero_lines:
            draw.text((72, y), line, fill=(250, 245, 232, 255), font=font_hero)
            y += 72

        if lang == "en":
            sub_raw = (
                f"{snd} lit a star for you in the last sky of 2026"
                + (" (sealed until 00:00)." if locked else ", with a personal wish and a 2027 augury.")
            )
            cta_txt = "Open your star & 2027 augury  →"
        else:
            sub_raw = (
                f"{snd} ha encendido una estrella para ti en la última noche de 2026"
                + (" (cápsula sellada hasta las 00:00)." if locked else ", con una dedicatoria y tu augurio de 2027.")
            )
            cta_txt = "Abrir tu estrella y tu augurio 2027  →"

        sub_lines = textwrap.wrap(sub_raw, width=40)[:3]
        y += 14
        for line in sub_lines:
            draw.text((72, y), line, fill=(212, 220, 245, 232), font=font_sub)
            y += 40
    else:
        hero_lines = [
            "Enciende una estrella",
            "para quien iluminó tu 2026",
        ]
        y = 152
        for line in hero_lines:
            draw.text((72, y), line, fill=(250, 245, 232, 255), font=font_hero)
            y += 66

        sub_lines = [
            "Dedica una cápsula de medianoche con su constelación,",
            "quema en chispas lo malo del año y toca las 12 campanadas.",
        ]
        y += 16
        for line in sub_lines:
            draw.text((72, y), line, fill=(212, 220, 245, 230), font=font_sub)
            y += 40
        cta_txt = "Dedicar una estrella gratis  →"

    # Bottom CTA pill + domain signature
    cta_w = int(draw.textlength(cta_txt, font=font_cta)) + 52
    draw.rounded_rectangle(
        [72, H - 122, 72 + cta_w, H - 70],
        radius=26,
        fill=(gold[0], gold[1], gold[2], 245),
    )
    draw.text((98, H - 109), cta_txt, fill=(11, 14, 28, 255), font=font_cta)

    domain_txt = "2026.deft.work  ·  2026 → 2027"
    dom_w = int(draw.textlength(domain_txt, font=font_domain))
    draw.text((W - 72 - dom_w, H - 106), domain_txt, fill=(224, 214, 190, 190), font=font_domain)

    out = io.BytesIO()
    base.convert("RGB").save(out, format="PNG", optimize=True)
    return out.getvalue()
