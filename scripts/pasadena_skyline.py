"""Fit distant, non-playable silhouettes to the public 4 m lidar classification.

Called from pasadena.py. No cadastral claim is made for an individual block.
Sources inside the detailed model take precedence over coarse estimates.
"""

import math
import struct

import numpy as np


def background(footprints):
    clear = np.ones((1024, 1024), dtype=bool)

    def exclude(x, z, right, bottom):
        x0, x1 = math.floor(x / 4) + 576, math.ceil(right / 4) + 576
        z0, z1 = math.floor(z / 4) + 512, math.ceil(bottom / 4) + 512
        clear[max(0, z0):max(0, z1), max(0, x0):max(0, x1)] = False

    for item in footprints:
        points = np.array(item["p"])
        x, z = points.min(axis=0)
        u, v = points.max(axis=0)
        exclude(x-9, z-9, u+9, v+9)
    exclude(-510, -588, 510, 574)
    exclude(-808, -556, -486, 224)  # South Lake
    exclude(-1740, -1170, -1628, -1036)  # civic block
    return clear


def roofs(mask, height, clear):
    # A summed area table lets the largest near-flat sections claim cells
    # first. Keep the original input order when scores tie.
    sums = np.pad(mask.cumsum(0, dtype="i4").cumsum(1, dtype="i4"), ((1, 0), (1, 0)))
    sizes = [(16, 12), (15, 8), (10, 10), (10, 7), (6, 12), (7, 7),
             (9, 5), (5, 6), (4, 4), (3, 5), (4, 3)]
    for sx, sz in sizes:
        for w, d in dict.fromkeys([(sx, sz), (sz, sx)]):
            area = sums[d:, w:] + sums[:-d, :-w] - sums[:-d, w:] - sums[d:, :-w]
            j, i = np.where(area >= .83 * w * d)
            for k in np.argsort(-area[j, i], kind="stable"):
                x, z = i[k], j[k]
                crop = np.s_[z:z+d, x:x+w]
                if not clear[crop].all():
                    continue
                low, mid, high = np.percentile(height[crop][mask[crop]], [10, 50, 90])
                if high - low > max(4, mid * .36) or mid > 78:
                    continue
                clear[crop] = False
                yield (int(x), int(z), w, d, round(float(mid)*2))


def canopies(mask, height, distance, clear):
    count = np.zeros_like(mask, dtype="u1")
    for j in range(3):
        for i in range(3):
            count[1:-1, 1:-1] += mask[j:j+1022, i:i+1022]
    score = np.minimum(height, 20) + .67 * count
    safe = clear.copy()
    for j in range(5):
        for i in range(5):
            safe[2:-2, 2:-2] &= clear[j:j+1020, i:i+1020]
    # Choose a representative cluster, thinning with distance from the
    # playable area. A two-cell margin keeps the crown clear of nearby roofs.
    for low, high, step in [(38, 230, 9), (230, 630, 17), (630, 1170, 25)]:
        selected = (distance > low) & (distance <= high) & (count >= 5) & mask & safe
        layer = np.where(selected, score, 0)
        width = 1024 // step
        local = layer[:width*step, :width*step].reshape(width, step, width, step)
        local = local.transpose(0, 2, 1, 3).reshape(width, width, -1)
        j, i = np.where(local.max(axis=2) > 0)
        best = local[j, i].argmax(axis=1)
        for x, z in zip(i * step + best % step, j * step + best // step):
            if not clear[z-2:z+3, x-2:x+3].all():
                continue
            radius = round(min(height[z, x] * .59, 2.5 + count[z, x] * .45) * 2)
            clear[z, x] = False
            yield (int(x), int(z), 0, radius, round(float(height[z, x])*2))


def fit_sites(labels, height, footprints):
    clear = background(footprints)
    j, i = np.ogrid[:1024, :1024]
    distance = np.maximum(abs(i-576) - 125, abs(j-512) - 141) * 4
    minimum = np.clip(5 + (distance - 140) * .009, 5, 17)
    mask = (labels == 3) & (height > minimum)
    sites = list(roofs(mask, height, clear))
    trees = (labels == 2) & clear & (height >= 5.6) & (height <= 27)
    sites.extend(canopies(trees, height, distance, clear))
    return sites


def encode(sites):
    # Unsigned cell x/z, width/depth in cells and height in half metres.
    # Width zero denotes a tree, with radius in half metres instead of depth.
    return b"".join(struct.pack("<HHBBB", *site) for site in sites)
