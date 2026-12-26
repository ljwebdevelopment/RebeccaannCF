"""Cut the logo and signature out of their near-white backgrounds.

Reads brand/originals (never written to) and writes transparent working copies.
Only the background is removed: the artwork itself is not redrawn or recoloured.

    pip install pillow numpy scipy && python3 scripts/prepare-brand.py
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT, PUB = ROOT / "brand/originals", ROOT / "src/assets", ROOT / "public"
PAPER = (251, 248, 246)


def smooth(x, lo, hi):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def cut_logo() -> Image.Image:
    a = np.asarray(Image.open(SRC / "logo.webp").convert("RGB")).astype(float)
    bg = np.median(a[:60, :60].reshape(-1, 3), axis=0)
    drop = np.clip(bg - a, 0, None).max(axis=2)            # distance from the background
    chroma = a.max(axis=2) - a.min(axis=2)
    light = a.mean(axis=2) > 150
    # The soft grey drop shadow is neutral, the artwork never is.
    ink = np.where(light, drop * smooth(chroma, 14, 44), drop)
    # Coverage is measured against the strongest ink close by, so edges stay
    # smooth while the inside of every stroke is fully opaque.
    peak = np.maximum(nd.maximum_filter(ink, size=5), 80)
    # Gold is legitimately pale (highlights, the thin rim inside the heart), so it
    # is measured on its own scale. Gold loses far less red than blue; burgundy
    # loses both.
    d = np.clip(bg - a, 0, None)
    gold = 1 - smooth(d[..., 0] / np.maximum(d[..., 2], 1), 0.50, 0.62)
    peak = peak * (1 - gold) + np.minimum(peak, 78) * gold
    alpha = np.clip((ink / peak - 0.10) / 0.72, 0, 1)
    # Specular highlights inside a stroke are part of the artwork, not background.
    holes, n = nd.label(alpha < 0.96, structure=np.ones((3, 3)))
    size = nd.sum_labels(np.ones_like(alpha), holes, np.arange(n + 1))
    alpha[(holes > 0) & (size[holes] < 14)] = 1
    # Edge pixels borrow the colour of the solid stroke beside them: no pale halo.
    solid = nd.binary_erosion(alpha > 0.5) & (alpha > 0.96)
    solid |= (alpha > 0.96) & ~nd.binary_dilation(solid, iterations=2)  # hairlines
    idx = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    rgb = np.where(solid[..., None], a, a[idx[0], idx[1]])
    # ...but where a pixel is already darker than that, it is real artwork.
    rgb = np.minimum(rgb, np.where(solid[..., None], a, np.maximum(a, rgb * 0.85)))
    # Drop isolated specks.
    lab, n = nd.label(alpha > 0.08)
    size = nd.sum_labels(np.ones_like(alpha), lab, np.arange(n + 1))
    alpha[(lab > 0) & (size[lab] < 30)] = 0
    alpha[lab == 0] = 0
    return Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype("uint8"), "RGBA")


def cut_signature() -> Image.Image:
    a = np.asarray(Image.open(SRC / "signature.jpg").convert("L")).astype(float)
    ink = np.median(a[a < 80])
    alpha = np.clip((250 - a - 14) / (250 - ink - 24), 0, 1)
    rgb = np.full((*a.shape, 3), ink)
    im = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype("uint8"), "RGBA")
    return trim(im, 6)


def trim(im: Image.Image, pad: int) -> Image.Image:
    l, t, r, b = im.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    return im.crop((max(l - pad, 0), max(t - pad, 0), min(r + pad, im.width), min(b + pad, im.height)))


def square(im: Image.Image, size: int, pad: float, bg=None) -> Image.Image:
    inner = round(size * (1 - 2 * pad))
    k = inner / max(im.size)
    art = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    out = Image.new("RGBA", (size, size), (*bg, 255) if bg else (0, 0, 0, 0))
    out.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return out


logo = cut_logo()
trim(logo, 4).save(OUT / "logo-full.png", optimize=True)

# Emblem: heart and coat only. Its two lowest points share a few rows with the
# tops of the "b" and "A" below, so those are masked by position.
px = np.array(logo)
yy, xx = np.mgrid[: px.shape[0], : px.shape[1]]
px[(yy > 772) | ((yy > 745) & ((xx < 560) | (xx > 720)))] = 0
emblem = trim(Image.fromarray(px, "RGBA"), 2)
emblem.save(OUT / "emblem.png", optimize=True)

cut_signature().save(OUT / "signature.png", optimize=True)

square(emblem, 96, 0.0).save(PUB / "favicon.png", optimize=True)
square(emblem, 48, 0.0).save(PUB / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
square(emblem, 180, 0.12, PAPER).convert("RGB").save(PUB / "apple-touch-icon.png", optimize=True)
