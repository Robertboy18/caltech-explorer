# /// script
# requires-python = ">=3.10"
# dependencies = ["laspy[lazrs]>=2.5,<3", "numpy>=1.26,<3", "shapely>=2,<3"]
# ///
"""Build the 4 m background classification from public USGS LA B23 lidar.

Run uv run scripts/pasadena.py at the repo root. The 2-bit PNG is a numerical
texture. It contains no aerial imagery. Streets, vegetation and roof classes
are visual estimates and must never determine routes, addresses or collision.
"""

import io
import json
import struct
import zlib
from pathlib import Path

import laspy
import numpy as np
from pasadena_skyline import encode, fit_sites
import roof_survey as roof

WIDTH = 1024


def cells():
    return np.zeros(WIDTH * WIDTH, dtype=np.float64)


def points(keys):
    for key in keys:
        cloud = laspy.read(io.BytesIO(roof.fetch(f"ept-data/{key}.laz")))
        x = np.degrees((np.asarray(cloud.x) - roof.X0) / roof.R) * 92240
        north = np.arctan(np.sinh(np.asarray(cloud.y) / roof.R))
        z = (34.1377 - np.degrees(north)) * 110935
        ok = (
            (x >= -2304) & (x < 1792) & (z >= -2048) & (z < 2048)
            & ~np.asarray(cloud.withheld, dtype=bool)
        )
        col = ((x[ok] + 2304) / 4).astype(np.int32)
        row = ((z[ok] + 2048) / 4).astype(np.int32)
        yield row * WIDTH + col, cloud.points[ok], np.asarray(cloud.z)[ok]


def neighbors(a):
    """3 x 3 sum, avoiding wraparound at the four edges."""
    rows = a.copy()
    rows[1:] += a[:-1]
    rows[:-1] += a[1:]
    result = rows.copy()
    result[:, 1:] += rows[:, :-1]
    result[:, :-1] += rows[:, 1:]
    return result


def ground(keys):
    count, total = cells(), cells()
    for indices, pts, y in points(keys):
        valid = np.asarray(pts.classification) == 2
        np.add.at(count, indices[valid], 1)
        np.add.at(total, indices[valid], y[valid])
    h = (total / np.maximum(1, count)).reshape(WIDTH, WIDTH)
    known = count.reshape(h.shape) > 0
    # Fill roof shadows from surrounding classified ground returns.
    for _ in range(32):
        if known.all():
            break
        support = neighbors(known.astype(float))
        grow = (~known) & (support > 0)
        h[grow] = neighbors(h)[grow] / support[grow]
        known |= grow
    if not known.all():
        raise ValueError("Ground survey has a large gap")
    return h.ravel()


def classify(keys):
    grade = ground(keys)
    n, intensity, split = cells(), cells(), cells()
    tall, height, square = cells(), cells(), cells()
    for indices, pts, y in points(keys):
        first = np.asarray(pts.return_number) <= 1
        k = indices[first]
        np.add.at(n, k, 1)
        np.add.at(intensity, k, pts.intensity[first])
        np.add.at(split, k, np.asarray(pts.number_of_returns)[first] > 1)
        above = first & (y > grade[indices] + 2.9)
        m = indices[above]
        np.add.at(tall, m, 1)
        np.add.at(height, m, y[above])
        np.add.at(square, m, y[above] ** 2)
    returns = np.maximum(1, n)
    fraction = split / returns
    intensity /= returns
    count = np.maximum(1, tall)
    mean = height / count
    spread = np.sqrt(np.maximum(0, square / count - mean**2))
    # Multiple echoes and rough surfaces suggest canopy. Intensity thresholds
    # are specific to this survey and give only a rough low-vegetation mask.
    high = (tall / returns > .46) & (tall >= 3)
    tree = (fraction > .45) | ((fraction > .22) & (spread > 1.35))
    green = (intensity > 45800) | (fraction > .33)
    labels = np.where(high, np.where(tree, 2, 3), np.where(green, 1, 0))
    labels = labels.reshape(WIDTH, WIDTH)
    counts = np.stack([neighbors((labels == k).astype("u1")) for k in range(4)])
    match = np.take_along_axis(counts, labels[None], axis=0)[0]
    majority = counts.max(axis=0)
    isolated = ((match <= 2) & (majority >= 4)) | (majority >= 7)
    cover = np.where(isolated, counts.argmax(axis=0), labels).astype("u1")
    return cover, (mean - grade).reshape(WIDTH, WIDTH)


def texture(labels):
    def chunk(key, raw):
        crc = zlib.crc32(key + raw)
        return struct.pack(">I", len(raw)) + key + raw + struct.pack(">I", crc)

    palette = bytes([255, 0, 0, 0, 0, 0, 0, 255, 0, 0, 0, 255])
    pixels = labels.reshape(WIDTH, -1, 4) @ np.array([64, 16, 4, 1], dtype="u1")
    image = b"".join(b"\x00" + row.tobytes() for row in pixels)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">2I5B", WIDTH, WIDTH, 2, 3, 0, 0, 0))
        + chunk(b"PLTE", palette)
        + chunk(b"IDAT", zlib.compress(image, 9))
        + chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    # Web Mercator bounds enclose the local square with a small safety margin.
    tiles = sorted(set(roof.region_tiles(-2786, 2169, -2492, 2492, 80, 400, 10)))
    cover, heights = classify(tiles)
    campus = json.loads(Path("public/data/campus.json").read_text())
    sites = fit_sites(cover, heights, campus["buildings"])
    output = Path("src/world")
    (output / "pasadena.png").write_bytes(texture(cover))
    (output / "skyline.bin").write_bytes(encode(sites))
    print(f"{len(tiles)} tiles, {len(sites)} sites")
