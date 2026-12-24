#!/usr/bin/env python3
"""Build the visual-review test set: photo and render questions with known answers.

    python3 -E -P scripts/visual/make_eval.py

Reads  .cache/visual/reference/ (real photos) and .cache/visual/renders/ (simulator views).
Writes .cache/visual/eval/: items.jsonl, images/ and meta.json. The output is rebuilt from
scratch and is the same on every run (fixed seed). Needs Pillow and NumPy.

items.jsonl lines are {id, type, images[], question, choices[], answer}, the format that
scripts/visual/review.py reads. meta.json holds chance levels and where each item came
from; it contains the answers, so it must never be given to the model under test.

All coordinates below are pixels in the source image and were picked by eye.
"""
import colorsys
import json
import random
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

SEED = 20261222
ROOT = Path(__file__).resolve().parents[2] / ".cache" / "visual"
REFERENCE, RENDERS, OUT = ROOT / "reference", ROOT / "renders", ROOT / "eval"
DIFF_THRESHOLD = 6  # a pixel counts as changed when any channel moves more than this

QUESTIONS = {
    "photo-photo": (
        "Image 1 and image 2 are real photographs taken on one university campus. Is the main "
        "building in image 1 the same building as the main building in image 2? The viewpoint, "
        "season, lighting and camera can differ."),
    "photo-render": (
        "Image 1 is a real photograph of a campus building. Image 2 is a view from a simplified "
        "3D simulator of the same campus. Is the main building in image 2 the same building as "
        "the main building in image 1? The viewpoint, colours and detail can differ."),
    "render-change": (
        "Image 1 is a view from a 3D campus simulator. Image 2 is the same view, either "
        "unchanged or with exactly one kind of change. What changed in image 2 compared with "
        "image 1?"),
    "arcade": (
        "Does the main building in this photograph have an arcade at ground level, meaning a "
        "row of open arches that you can walk behind?"),
    "roof": "Which description best matches the roof or roofline of the main building in "
            "this photograph?",
    "storeys": "How many storeys above ground does the main building in this photograph have?",
    "wall": "What is the main exterior wall finish of the main building in this photograph?",
}
YES_NO = ["yes", "no"]
CHANGES = ["none", "wall colour changed", "windows removed", "object added",
           "roof colour changed"]
FEATURE_CHOICES = {
    "arcade": YES_NO,
    "roof": ["pitched roof covered in red clay tiles",
             "flat roof with a wide projecting slab around the top",
             "shallow white cone-shaped roof",
             "flat roofline with no overhang"],
    "storeys": ["1 or 2", "3 or 4", "5 or more"],
    "wall": ["glass curtain wall", "reddish cladding panels",
             "cream or white stucco or plaster", "pale stone panels with visible joints"],
}
SHUFFLED_CHOICES = ("roof", "wall")  # unordered lists: vary where the right one sits

# Carved or painted building names would let a model read the answer. Each quad is
# (top left, top right, bottom right, bottom left) and is filled from the wall beside it.
LETTERING = {
    "031-bnf-parsons-gates-entrance.jpg": [[(449, 403), (549, 384), (553, 397), (452, 420)]],
    "031-walktour-parsons-gates.jpg": [[(261, 716), (426, 719), (426, 732), (261, 730)]],
    "031-commons-parsons-gates-2017a.jpg": [[(1006, 704), (1121, 694), (1122, 708), (1007, 716)]],
    "031-commons-parsons-gates-2017b.jpg": [[(325, 608), (392, 608), (392, 619), (325, 619)]],
    "027-commons-kerckhoff-2006.jpg": [[(419, 544), (528, 546), (528, 594), (419, 592)]],
    "016-booklet2016-annenberg.jpg": [[(225, 246), (353, 267), (351, 281), (224, 262)]],
    "099-housing-avery-west-entrance.jpg": [[(230, 220), (420, 247), (419, 266), (230, 244)]],
    "031-street-east.png": [[(486, 491), (652, 495), (652, 506), (486, 502)]],
}

# Lettering on a curve has no clean wall to its sides, so it is blended in from all round.
CURVED_LETTERING = {
    "043-commons-fairchild-2017.jpg": [(650, 505), (675, 501), (704, 503), (732, 517),
                                       (758, 535), (748, 550), (722, 537), (704, 541),
                                       (650, 542)],
}

LETTERED = {*LETTERING, *CURVED_LETTERING}

# Same building (yes) from another source, year or distance; look-alike buildings (no).
PHOTO_PAIRS = [
    ("031-commons-parsons-gates-2017b.jpg", "031-bnf-parsons-gates-entrance.jpg", "yes"),
    ("017-commons-cahill-2009.jpg", "017-commons-cahill-2017.jpg", "yes"),
    ("093-walktour-moore.jpg", "093-commons-moore-2013.jpg", "yes"),
    ("077-commons-baxter-1975.jpg", "077-commons-baxter-2013.jpg", "yes"),
    ("091-booklet2016-auditorium-roof.jpg", "091-commons-beckman-auditorium-b.jpg", "yes"),
    ("027-commons-kerckhoff-2017.jpg", "027-filming-kerckhoff-exterior.jpg", "yes"),
    ("099-filming-avery-arcade-a.jpg", "093-filming-moore-arcade.jpg", "no"),
    ("027-filming-kerckhoff-arcade-b.jpg", "099-filming-avery-arcade-b.jpg", "no"),
    ("006-commons-spalding-2017.jpg", "077-commons-baxter-2013.jpg", "no"),
    ("031-commons-parsons-gates-2017a.jpg", "027-commons-kerckhoff-2006.jpg", "no"),
    ("043-commons-fairchild-2017.jpg", "040-commons-dabney-hall-2017a.jpg", "no"),
    ("061-walktour-athenaeum.jpg", "099-commons-avery-2010.jpg", "no"),
]

# Every render appears once with its own building and once with a look-alike, so the
# simulator view on its own carries no information about the answer.
PHOTO_RENDERS = [
    ("027-street-west.png", "027-commons-kerckhoff-2012.jpg",
     "031-commons-parsons-gates-2017a.jpg"),
    ("093-street-north.png", "093-booklet2016-moore-arcade.jpg",
     "099-housing-avery-west-entrance.jpg"),
    ("045-street-west.png", "045-walktour-guggenheim.jpg", "040-commons-dabney-hall-2017a.jpg"),
    ("031-street-east.png", "031-walktour-parsons-gates.jpg", "027-commons-kerckhoff-2006.jpg"),
    ("077-street-west.png", "077-booklet2016-baxter.jpg", "006-commons-spalding-2017.jpg"),
    ("016-street-south.png", "016-booklet2016-annenberg.jpg", "096-booklet2016-broad.jpg"),
]

FEATURES = [
    ("arcade", "074-commons-beckman-institute-2017.jpg", "yes"),
    ("arcade", "027-commons-kerckhoff-2017.jpg", "yes"),
    ("arcade", "043-commons-fairchild-2019.jpg", "no"),
    ("arcade", "045-commons-guggenheim-2017.jpg", "no"),
    ("roof", "099-commons-avery-2010.jpg", "pitched roof covered in red clay tiles"),
    ("roof", "077-commons-baxter-2013.jpg", "flat roof with a wide projecting slab around the top"),
    ("roof", "091-walktour-beckman-auditorium.jpg", "shallow white cone-shaped roof"),
    ("roof", "096-commons-broad-2011.jpg", "flat roofline with no overhang"),
    ("storeys", "057-commons-fleming-courtyard-2008.jpg", "1 or 2"),
    ("storeys", "040-commons-dabney-hall-2017b.jpg", "3 or 4"),
    ("storeys", "032-walktour-caltech-hall.jpg", "5 or more"),
    ("wall", "016-walktour-annenberg.jpg", "glass curtain wall"),
    ("wall", "017-walktour-cahill.jpg", "reddish cladding panels"),
    ("wall", "061-walktour-athenaeum.jpg", "cream or white stucco or plaster"),
    ("wall", "096-walktour-broad.jpg", "pale stone panels with visible joints"),
]


# Image basics ----------------------------------------------------------------

def load_rgb(path):
    """A fresh RGB copy with the camera rotation applied and all metadata dropped."""
    with Image.open(path) as source:
        upright = ImageOps.exif_transpose(source).convert("RGB")
    return Image.fromarray(np.array(upright))


def polygon_mask(size, polygons):
    mask = Image.new("L", size, 0)
    draw = ImageDraw.Draw(mask)
    for polygon in polygons:
        draw.polygon([tuple(point) for point in polygon], fill=255)
    return np.array(mask) > 0


def hsv_planes(rgb):
    """Hue in degrees, saturation and value in 0..1."""
    hsv = np.array(Image.fromarray(rgb).convert("HSV"), dtype=np.float32)
    return hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255


def in_range(rgb, hue=(0, 360), sat=(0.0, 1.0), val=(0.0, 1.0)):
    h, s, v = hsv_planes(rgb)
    low, high = hue
    hue_ok = (h >= low) & (h <= high) if low <= high else (h >= low) | (h <= high)
    return hue_ok & (s >= sat[0]) & (s <= sat[1]) & (v >= val[0]) & (v <= val[1])


def lab(rgb):
    srgb = rgb.astype(np.float64) / 255
    linear = np.where(srgb > 0.04045, ((srgb + 0.055) / 1.055) ** 2.4, srgb / 12.92)
    matrix = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722],
                       [0.0193, 0.1192, 0.9505]])
    xyz = linear @ matrix.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]),
                     200 * (f[..., 1] - f[..., 2])], axis=-1)


def change_stats(before, after):
    """How big the change is: share of pixels, bounding box and mean colour distance."""
    a, b = np.array(before), np.array(after)
    changed = np.abs(a.astype(int) - b.astype(int)).max(axis=-1) > DIFF_THRESHOLD
    if not changed.any():
        return {"area_percent": 0.0, "bbox": None, "mean_delta_e": 0.0}
    ys, xs = np.nonzero(changed)
    delta = np.linalg.norm(lab(a[changed]) - lab(b[changed]), axis=-1)
    return {"area_percent": round(100 * float(changed.mean()), 3),
            "bbox": [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1],
            "mean_delta_e": round(float(delta.mean()), 1)}


# Filling a quad from the wall beside it (windows and lettering) ---------------

def square_to_quad(quad):
    """3x3 perspective matrix taking the unit square onto the quad."""
    rows, values = [], []
    for (u, v), (x, y) in zip([(0, 0), (1, 0), (1, 1), (0, 1)], quad):
        rows.append([u, v, 1, 0, 0, 0, -u * x, -v * x])
        rows.append([0, 0, 0, u, v, 1, -u * y, -v * y])
        values.extend([x, y])
    solved = np.linalg.solve(np.array(rows, float), np.array(values, float))
    return np.append(solved, 1).reshape(3, 3)


def project(matrix, u, v):
    points = matrix @ np.stack([u, v, np.ones_like(u)])
    return points[0] / points[2], points[1] / points[2]


def side_profile(pixels, matrix, v_steps, offsets):
    """Median wall colour just outside one side of the quad, one row per step down it."""
    height, width = pixels.shape[:2]
    samples, inside = [], []
    for offset in offsets:
        x, y = project(matrix, np.full_like(v_steps, offset), v_steps)
        xi, yi = np.rint(x).astype(int), np.rint(y).astype(int)
        inside.append((xi >= 0) & (xi < width) & (yi >= 0) & (yi < height))
        samples.append(pixels[yi.clip(0, height - 1), xi.clip(0, width - 1)])
    if not np.all(inside, axis=0).any():
        return None
    profile = np.median(np.stack(samples).astype(float), axis=0)
    padded = np.pad(profile, ((3, 3), (0, 0)), mode="edge")
    return np.median(np.stack([padded[k:k + len(profile)] for k in range(7)]), axis=0)


def wall_grain(pixels, matrix, u, v, width_px):
    """Fine texture borrowed, tile by tile, from the strip of wall beside each pixel."""
    soft = np.array(Image.fromarray(pixels).filter(ImageFilter.GaussianBlur(2)), float)
    detail = pixels.astype(float) - soft
    height, width = pixels.shape[:2]
    offset = (3 + (u * width_px) % 9) / width_px
    x, y = project(matrix, -offset, v)
    off_image = (x < 0) | (x >= width)
    x_other, y_other = project(matrix, 1 + offset, v)
    x, y = np.where(off_image, x_other, x), np.where(off_image, y_other, y)
    grain = detail[np.rint(y).astype(int).clip(0, height - 1),
                   np.rint(x).astype(int).clip(0, width - 1)]
    return grain.clip(-9, 9)


def fill_quad(image, quad, gap_px=(3, 5, 7)):
    """A new image with the quad repainted by blending the wall left and right of it."""
    pixels = np.array(image)
    matrix = square_to_quad(quad)
    width_px = max(1.0, abs(quad[1][0] - quad[0][0]))
    steps = np.linspace(0, 1, 2 * int(max(abs(quad[3][1] - quad[0][1]), 8)))
    left = side_profile(pixels, matrix, steps, [-g / width_px for g in gap_px])
    right = side_profile(pixels, matrix, steps, [1 + g / width_px for g in gap_px])
    if left is None and right is None:
        raise ValueError(f"no wall beside {quad}")
    left, right = right if left is None else left, left if right is None else right
    ys, xs = np.nonzero(polygon_mask(image.size, [quad]))
    u, v = project(np.linalg.inv(matrix), xs.astype(float), ys.astype(float))
    u, v = u.clip(0, 1), v.clip(0, 1)
    row = np.rint(v * (len(steps) - 1)).astype(int)
    colour = left[row] * (1 - u[:, None]) + right[row] * u[:, None]
    result = pixels.copy()
    result[ys, xs] = np.clip(colour + wall_grain(pixels, matrix, u, v, width_px),
                             0, 255).astype(np.uint8)
    return Image.fromarray(result)


def fill_quads(image, quads, **kwargs):
    for quad in quads:
        image = fill_quad(image, quad, **kwargs)
    return image


def smooth_fill(image, polygon, rounds=1500):
    """A new image with the polygon filled by diffusing the colours around its edge."""
    pixels = np.array(image).astype(float)
    mask = polygon_mask(image.size, [polygon])
    ys, xs = np.nonzero(mask)
    box = (slice(ys.min() - 1, ys.max() + 2), slice(xs.min() - 1, xs.max() + 2))
    patch, hole = pixels[box].copy(), mask[box]
    patch[hole] = patch[~hole].mean(axis=0)
    for _ in range(rounds):
        around = (np.roll(patch, 1, 0) + np.roll(patch, -1, 0)
                  + np.roll(patch, 1, 1) + np.roll(patch, -1, 1)) / 4
        patch[hole] = around[hole]
    result = pixels.copy()
    result[box] = patch
    return Image.fromarray(np.clip(result, 0, 255).astype(np.uint8))


# The edits -------------------------------------------------------------------

def recolour(image, polygons, select, shift):
    """Recolour the selected surface and keep its shading. shift maps mean RGB to new RGB."""
    pixels = np.array(image)
    mask = polygon_mask(image.size, polygons) & in_range(pixels, **select)
    if not mask.any():
        raise ValueError("recolour selected no pixels")
    chosen = pixels[mask].astype(float)
    mean = chosen.mean(axis=0)
    shading = chosen.mean(axis=1, keepdims=True) / mean.mean()
    result = pixels.copy()
    result[mask] = np.clip(np.array(shift(mean), float) * shading, 0, 255).astype(np.uint8)
    soft = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    return Image.composite(Image.fromarray(result), image, soft)


def cutout(source, parts, drop=None, keep=()):
    """Full-size RGBA of the source, opaque inside the parts minus pixels matched by drop."""
    pixels = np.array(source)
    mask = polygon_mask(source.size, parts)
    if drop:
        unwanted = np.zeros_like(mask)
        for selector in drop:
            unwanted |= in_range(pixels, **selector)
        mask &= ~unwanted | polygon_mask(source.size, keep)
    alpha = Image.fromarray((mask * 255).astype(np.uint8))
    rgba = source.convert("RGBA")
    rgba.putalpha(alpha)
    return rgba


def trimmed(sprite):
    return sprite.crop(sprite.getbbox())


def place(image, sprite, foot, scale, shadow=True):
    """Stand the sprite with its bottom centre at foot, over a soft ground shadow."""
    size = (max(1, round(sprite.width * scale)), max(1, round(sprite.height * scale)))
    resized = sprite.resize(size, Image.LANCZOS)
    left, top = round(foot[0] - size[0] / 2), round(foot[1] - size[1])
    canvas = image.convert("RGBA")
    if shadow:
        layer = Image.new("RGBA", image.size, (0, 0, 0, 0))
        half, depth = size[0] * 0.55, max(3, size[1] * 0.07)
        ImageDraw.Draw(layer).ellipse(
            [foot[0] - half, foot[1] - depth, foot[0] + half, foot[1] + depth],
            fill=(10, 8, 6, 110))
        canvas = Image.alpha_composite(canvas, layer.filter(ImageFilter.GaussianBlur(depth / 2)))
    canvas.alpha_composite(resized, (left, top))
    return canvas.convert("RGB")


def zoomed(origin, factor, points):
    """Points read off an enlarged crop, mapped back to source pixels."""
    return [(origin[0] + x / factor, origin[1] + y / factor) for x, y in points]


def cart_sprite():
    """The orange facilities cart in the Annenberg view, rebuilt where a bush hid a wheel."""
    source = load_rgb(RENDERS / "016-street-south.png")
    z = lambda points: zoomed((100, 400), 5, points)
    parts = [
        [(332, 186), (1046, 200), (1040, 224), (1000, 234), (662, 218), (334, 212)],
        [(662, 212), (1000, 224), (992, 244), (662, 240)],
        [(320, 205), (343, 205), (343, 405), (320, 405)],
        [(408, 214), (428, 214), (428, 388), (408, 388)],
        [(668, 235), (702, 235), (698, 472), (668, 472)],
        [(744, 238), (763, 238), (757, 346), (744, 346)],
        [(696, 334), (752, 324), (756, 350), (698, 362)],
        [(696, 358), (770, 356), (770, 418), (862, 418), (862, 472), (696, 472)],
        [(916, 238), (946, 236), (1008, 402), (976, 412)],
        [(964, 238), (986, 238), (1048, 402), (1030, 406)],
        [(938, 420), (1000, 406), (1058, 398), (1076, 522), (1030, 566), (996, 566),
         (996, 470), (938, 442)],
        [(914, 396), (962, 368), (978, 386), (926, 420)],
        [(300, 398), (342, 382), (672, 384), (672, 472), (300, 472)],
        [(276, 468), (862, 450), (882, 492), (1000, 496), (1002, 548), (862, 548),
         (840, 512), (760, 520), (720, 570), (276, 570)],
    ]
    decal = [(585, 486), (668, 486), (668, 524), (585, 524)]
    bushes = [{"hue": (45, 170), "sat": (0.2, 1.0)}, {"sat": (0.0, 0.25), "val": (0.55, 1.0)}]
    sprite = cutout(source, [z(part) for part in parts], drop=bushes, keep=[z(decal)])
    wheel = Image.new("L", source.size, 0)
    ImageDraw.Draw(wheel).ellipse(z([(425, 514), (545, 634)]), fill=255)
    tyre = source.convert("RGBA")
    tyre.putalpha(wheel)
    tyre = trimmed(tyre)
    for centre in z([(485, 574), (925, 574)]):
        sprite.alpha_composite(tyre, (round(centre[0] - tyre.width / 2),
                                      round(centre[1] - tyre.height / 2)))
    return trimmed(sprite)


def person_sprite():
    source = load_rgb(RENDERS / "032-street-west.png")
    outline = [(100, 215), (130, 208), (165, 225), (176, 252), (178, 282), (164, 312),
               (162, 326), (172, 338), (216, 350), (233, 366), (237, 420), (241, 500),
               (238, 545), (225, 548), (214, 508), (224, 620), (228, 700), (231, 788),
               (240, 820), (237, 836), (213, 838), (188, 822), (184, 804), (172, 794),
               (150, 798), (129, 788), (127, 762), (132, 740), (121, 640), (110, 540),
               (103, 510), (98, 555), (81, 555), (72, 520), (68, 446), (57, 420),
               (56, 362), (70, 352), (100, 344), (118, 332), (101, 302), (93, 275),
               (96, 245)]
    return trimmed(cutout(source, [zoomed((780, 540), 4, outline)]))


def bins_sprite():
    source = load_rgb(RENDERS / "077-street-west.png")
    return trimmed(cutout(source, [[(532, 460), (564, 460), (564, 480), (532, 480)]]))


def window_quads():
    """Window outlines, including sill and shadow, read off enlarged crops."""
    moore = lambda q: zoomed((0, 180), 2.5, q)
    fleming = lambda q: zoomed((380, 140), 3, q)
    avery = lambda q: zoomed((260, 310), 4, q)
    moore_top_two_rows = [
        [(-4, 46), (154, 68), (147, 256), (-4, 234)],
        [(286, 106), (426, 126), (422, 270), (278, 252)],
        [(550, 54), (694, 76), (690, 226), (541, 207)],
        [(816, 81), (942, 102), (940, 281), (811, 263)],
        [(1046, 124), (1160, 143), (1159, 308), (1042, 295)],
        [(1248, 176), (1349, 193), (1349, 319), (1248, 307)],
        [(1428, 207), (1504, 221), (1504, 337), (1426, 326)],
        [(-4, 304), (136, 318), (130, 468), (-4, 458)],
        [(270, 331), (412, 344), (406, 488), (260, 478)],
        [(537, 297), (680, 311), (676, 464), (532, 453)],
        [(806, 327), (933, 339), (930, 483), (804, 473)],
        [(1042, 353), (1152, 364), (1152, 502), (1039, 493)],
        [(1248, 375), (1347, 386), (1347, 517), (1246, 507)],
    ]
    fleming_three = [
        [(68, 36), (250, 102), (262, 490), (58, 444)],
        [(406, 194), (542, 246), (554, 552), (398, 526)],
        [(641, 302), (750, 344), (761, 600), (635, 576)],
    ]
    return {
        "moore": [moore(q) for q in moore_top_two_rows],
        "fleming": [fleming(q) for q in fleming_three],
        "avery": [avery([(441, 354), (612, 364), (614, 550), (434, 546)])],
    }


def shifted(red, green, blue):
    return lambda mean: mean + np.array([red, green, blue])


def toward(red, green, blue):
    return lambda mean: (red, green, blue)


def wall_edits():
    wall_045 = [[(345, 343), (1200, 38), (1200, 552), (880, 523), (700, 515), (500, 495),
                 (345, 487)]]
    wall_040 = [[(242, 303), (1200, 144), (1200, 520), (1000, 525), (620, 521), (242, 508)]]
    wall_061 = [[(343, 232), (545, 245), (960, 275), (1015, 300), (1015, 440), (343, 440)]]
    grey = {"sat": (0.0, 0.045), "val": (0.40, 0.63)}
    beige = {"hue": (22, 48), "sat": (0.07, 0.34), "val": (0.3, 0.92)}
    white = {"hue": (20, 80), "sat": (0.0, 0.13), "val": (0.36, 0.7)}
    kind = "wall colour changed"
    return [
        ("045-street-north.png", kind, "obvious", "grey wall to terracotta",
         lambda im: recolour(im, wall_045, grey, toward(170, 94, 72))),
        ("040-street-west.png", kind, "medium", "beige wall to sage green",
         lambda im: recolour(im, wall_040, beige, toward(143, 165, 140))),
        ("061-street-east.png", kind, "subtle", "white wall to warm cream",
         lambda im: recolour(im, wall_061, white, shifted(13, 5, -15))),
    ]


def window_edits():
    windows = window_quads()
    kind = "windows removed"
    return [
        ("093-street-south.png", kind, "obvious", "13 upper windows",
         lambda im: fill_quads(im, windows["moore"])),
        ("057-street-west.png", kind, "medium", "3 upper windows",
         lambda im: fill_quads(im, windows["fleming"])),
        ("099-street-east.png", kind, "subtle", "1 ground-floor window",
         lambda im: fill_quads(im, windows["avery"])),
    ]


def object_edits():
    kind = "object added"
    return [
        ("077-street-west.png", kind, "obvious", "orange cart on the lawn",
         lambda im: place(im, cart_sprite(), (850, 650), 1.8)),
        ("057-street-north.png", kind, "medium", "standing person on the plaza",
         lambda im: place(im, person_sprite(), (690, 605), 0.85)),
        ("096-street-south.png", kind, "subtle", "three bins against the wall",
         lambda im: place(im, bins_sprite(), (625, 489), 1.0, shadow=False)),
    ]


def roof_edits():
    roof_099 = [[(330, 383), (345, 350), (455, 300), (590, 262), (722, 300), (718, 318),
                 (888, 378), (888, 420), (662, 578), (606, 600), (574, 560), (470, 447),
                 (420, 405)]]
    roof_061 = [[(408, 378), (640, 288), (765, 312), (852, 355), (840, 372), (800, 420),
                 (865, 495), (842, 545), (790, 530), (738, 498), (640, 522), (556, 490),
                 (478, 447), (470, 418), (420, 400)]]
    roof_043 = [[(424, 323), (702, 250), (753, 290), (752, 297), (462, 382)]]
    red_tile = {"hue": (0, 30), "sat": (0.45, 1.0), "val": (0.2, 1.0)}
    kind = "roof colour changed"
    return [
        ("099-oblique-se.png", kind, "obvious", "red tile to blue-grey",
         lambda im: recolour(im, roof_099, red_tile, toward(88, 108, 142))),
        ("061-oblique-sw.png", kind, "medium", "red tile to olive green",
         lambda im: recolour(im, roof_061, red_tile, toward(122, 128, 86))),
        ("043-oblique-e.png", kind, "subtle", "red tile to brown",
         lambda im: recolour(im, roof_043, red_tile, shifted(-30, 6, 8))),
    ]


def edit_specs():
    """(render, change, subtlety, description, function making image 2 from image 1)."""
    unchanged = [(render, "none", "none", "identical pair", lambda image: image)
                 for render in ("017-street-north.png", "091-street-south.png",
                                "074-oblique-se.png")]
    return [*wall_edits(), *window_edits(), *object_edits(), *roof_edits(), *unchanged]


# Items -----------------------------------------------------------------------

def source_image(name):
    """A photo or render with any building-name lettering painted out."""
    folder = RENDERS if name.endswith(".png") else REFERENCE
    image = fill_quads(load_rgb(folder / name), LETTERING.get(name, []), gap_px=(2, 4, 6))
    return smooth_fill(image, CURVED_LETTERING[name]) if name in CURVED_LETTERING else image


def item(kind, images, question, choices, answer, **meta):
    """images are (PIL image, file suffix) pairs; meta goes to meta.json only."""
    return {"type": kind, "images": images, "question": question, "choices": list(choices),
            "answer": answer, "meta": meta}


def photo_photo_items(rng):
    built = []
    for first, second, answer in PHOTO_PAIRS:
        names = rng.sample([first, second], 2)
        images = [(source_image(n), ".jpg") for n in names]
        built.append(item("photo-photo", images, QUESTIONS["photo-photo"], YES_NO, answer,
                          sources=names,
                          lettering_removed=[n for n in names if n in LETTERED]))
    return built


def photo_render_items():
    built = []
    for render, same_photo, other_photo in PHOTO_RENDERS:
        for photo, answer in ((same_photo, "yes"), (other_photo, "no")):
            images = [(source_image(photo), ".jpg"), (source_image(render), ".png")]
            built.append(item("photo-render", images, QUESTIONS["photo-render"], YES_NO, answer,
                              sources=[photo, render],
                              lettering_removed=[n for n in (photo, render) if n in LETTERED]))
    return built


def render_change_items():
    built = []
    for render, change, level, detail, apply in edit_specs():
        before = load_rgb(RENDERS / render)
        after = apply(before.copy())
        stats = change_stats(before, after)
        if (stats["area_percent"] == 0.0) != (change == "none"):
            raise ValueError(f"{render}: '{change}' changed {stats['area_percent']}% of pixels")
        built.append(item("render-change", [(before, ".png"), (after, ".png")],
                          QUESTIONS["render-change"], CHANGES, change,
                          sources=[render], subtlety=level, detail=detail, **stats))
    return built


def photo_feature_items(rng):
    built = []
    for feature, photo, answer in FEATURES:
        choices = FEATURE_CHOICES[feature]
        if feature in SHUFFLED_CHOICES:
            choices = rng.sample(choices, len(choices))
        images = [(load_rgb(REFERENCE / photo), ".jpg")]
        built.append(item("photo-feature", images, QUESTIONS[feature], choices, answer,
                          sources=[photo], feature=feature))
    return built


# Output ----------------------------------------------------------------------

def neutral_name(rng, suffix, used):
    while True:
        name = f"{rng.getrandbits(40):010x}{suffix}"
        if name not in used:
            used.add(name)
            return name


def save(image, path):
    if path.suffix == ".jpg":
        image.save(path, quality=92, subsampling=0)
    else:
        image.save(path)


def clear_images(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for old in folder.iterdir():
        if old.suffix in (".jpg", ".png"):
            old.unlink()


def write_items(built, rng):
    """Shuffle, name and save everything. Returns the public lines and the private notes."""
    clear_images(OUT / "images")
    used, lines, notes = set(), [], []
    for number, entry in enumerate(rng.sample(built, len(built)), 1):
        names = []
        for image, suffix in entry["images"]:
            name = neutral_name(rng, suffix, used)
            save(image, OUT / "images" / name)
            names.append(f"images/{name}")
        line = {"id": f"q{number:03d}", "type": entry["type"], "images": names,
                "question": entry["question"], "choices": entry["choices"],
                "answer": entry["answer"]}
        lines.append(line)
        notes.append({"id": line["id"], "type": entry["type"], "answer": entry["answer"],
                      "chance": 1 / len(entry["choices"]), **entry["meta"]})
    return lines, notes


def summarise(notes):
    summary = {}
    for kind in sorted({note["type"] for note in notes}):
        group = [note for note in notes if note["type"] == kind]
        summary[kind] = {"n": len(group),
                         "chance": round(sum(n["chance"] for n in group) / len(group), 4),
                         "answers": dict(sorted(Counter(n["answer"] for n in group).items()))}
    return summary


def main():
    missing = [str(folder) for folder in (REFERENCE, RENDERS) if not folder.is_dir()]
    if missing:
        print(f"missing input folders: {', '.join(missing)}", file=sys.stderr)
        return 2
    rng = random.Random(SEED)
    built = [*photo_photo_items(rng), *photo_render_items(),
             *render_change_items(), *photo_feature_items(rng)]
    lines, notes = write_items(built, rng)
    (OUT / "items.jsonl").write_text("".join(json.dumps(line) + "\n" for line in lines),
                                     encoding="utf-8")
    summary = summarise(notes)
    (OUT / "meta.json").write_text(
        json.dumps({"seed": SEED, "byType": summary, "items": notes}, indent=1) + "\n",
        encoding="utf-8")
    print(json.dumps({"items": len(lines), "byType": summary}, indent=1))
    return 0


if __name__ == "__main__":
    sys.exit(main())
