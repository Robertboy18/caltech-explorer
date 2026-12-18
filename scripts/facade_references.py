# /// script
# requires-python = ">=3.10"
# dependencies = ["Pillow>=10,<14", "numpy>=1.26,<3", "opencv-python-headless>=4.8,<6"]
# ///
"""Prepare a local contact sheet for architectural review. No photos in dist/.

Run `uv run scripts/facade_references.py` from the repository root. Remove
.cache/reference/gis.json to refresh the directory and any changed photo URLs.
"""

import io
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

CACHE = Path(".cache/reference")
GIS = (
    "https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/"
    "Sara_Building_Info/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=geojson"
)


def fetch(url: str) -> bytes:
    return subprocess.check_output(
        ["curl", "-fsSL", "--max-time", "18", "--proto", "=https", "--", url]
    )


def photo(url: str, path: Path | None) -> tuple[bytes, Image.Image | None, float]:
    try:
        data = path.read_bytes() if path else fetch(url)
        with Image.open(io.BytesIO(data)) as source:
            image = source.convert("RGB")
        image.thumbnail((194, 122))
        # Thumbnail edge density is a triage hint, not a measure of accuracy.
        edges = cv2.Canny(np.asarray(image), 90, 180)
        return data, image, np.count_nonzero(edges) / edges.size
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        print(url, error)
        return b"", None, 0.0


def references() -> dict[str, dict]:
    path = CACHE / "gis.json"
    if not path.is_file():
        path.write_bytes(fetch(GIS))
    features = json.loads(path.read_text())["features"]
    campus = json.loads(Path("public/data/campus.json").read_text())["buildings"]
    codes = {b["code"] for b in campus if b.get("code")}
    # Catalina numbers are assigned at runtime in src/housing.js.
    codes.update(str(i) for i in range(100, 121))
    refs = {}
    for feature in features:
        prop = feature["properties"]
        code = prop["property"]
        if code in codes and prop["imageurl"]:
            refs[code] = prop
    return refs


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True, parents=True)
    index = CACHE / "index.json"
    previous = json.loads(index.read_text()) if index.is_file() else {}
    refs = references()
    groups: dict[str, list[str]] = {}
    cached: dict[str, Path] = {}
    for code, prop in sorted(refs.items()):
        url = prop["imageurl"]
        groups.setdefault(url, []).append(code)
        old = previous.get(code, {})
        path = CACHE / f"{code}.jpg"
        if old.get("imageurl") == url and old.get("cached", True) and path.is_file():
            cached[code] = path

    # Fetch shared URLs once and keep the per-code files used by local reports.
    paths = (
        next((cached[c] for c in codes if c in cached), None)
        for codes in groups.values()
    )
    sheets: dict[int, Image.Image] = {}
    with ThreadPoolExecutor(5) as pool:
        photos = pool.map(photo, groups, paths)
        for i, (codes, (data, image, density)) in enumerate(
            zip(groups.values(), photos, strict=True)
        ):
            for code in codes:
                if image and code not in cached:
                    (CACHE / f"{code}.jpg").write_bytes(data)
                refs[code]["edge_density"] = round(density, 3)
                refs[code]["cached"] = image is not None
            if i % 30 == 0:
                sheets[i // 30] = Image.new("RGB", (1000, 900), "white")
            sheet = sheets[i // 30]
            x, y = i % 5 * 200, i % 30 // 5 * 150
            if image:
                sheet.paste(image, (x, y))
            label = (
                "/".join(codes)
                if len(codes) <= 2
                else f"{codes[0]} + {len(codes) - 1} others"
            )
            name = refs[codes[0]]["nameabbre"] or ""
            ImageDraw.Draw(sheet).text(
                (x, y + 124), f"{label} {name}"[:30], fill="black"
            )
    for i, sheet in sheets.items():
        sheet.save(CACHE / f"campus-{i}.jpg", quality=90)
    index.write_text(json.dumps(refs, indent=2))
    print(
        len(refs),
        "codes,",
        len(groups),
        "distinct photo URLs,",
        sum(p["cached"] for p in refs.values()),
        "codes cached",
    )
