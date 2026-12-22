# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "rasterio"]
# ///
"""Sample the 2025 USGS Annual NLCD impervious surface fractions near Caltech.

Run with uv run scripts/valley.py from the repository root. Derived numerical
cover values, CONUS collection 1.2, DOI 10.5066/P14D8CJB. Units are percent.
"""

from hashlib import sha256
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

import numpy as np
from rasterio.io import MemoryFile
from rasterio.transform import from_bounds
from rasterio.warp import Resampling, reproject

SIZE = 256
HALF = 7680
LAYER = "Fractional-Impervious-Surface-Native_conus_year_data"
BBOX = (
    -118.1253 - HALF / 92240,
    34.1377 - HALF / 110935,
    -118.1253 + HALF / 92240,
    34.1377 + HALF / 110935,
)


def sample(data: bytes) -> bytes:
    # GeoServer returns a padded geographic envelope after reprojecting the
    # native Albers tile. Treating it as our requested crop shifts the city.
    cover = np.full((SIZE, SIZE), np.nan, dtype=np.float32)
    with MemoryFile(data) as source, source.open() as layer:
        if layer.count != 1 or layer.crs is None:
            raise ValueError("Expected a georeferenced single-band NLCD grid")
        reproject(
            layer.read(1),
            cover,
            src_transform=layer.transform,
            src_crs=layer.crs,
            src_nodata=layer.nodata,
            dst_transform=from_bounds(*BBOX, SIZE, SIZE),
            dst_crs="EPSG:4326",
            dst_nodata=np.nan,
            resampling=Resampling.average,
        )
    y, x = np.ogrid[:SIZE, :SIZE]
    radius = np.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2)
    used = radius < SIZE / 2
    values = cover[used]
    if not np.all((values >= 0) & (values <= 100)):
        raise ValueError("Missing or invalid land cover in the rendered region")
    # The shader fades out before the edge of this circle. Two north-first
    # samples per byte, west in the low nibble. No raw imagery is included.
    cover[~used] = 0
    q = np.rint(cover * 0.15).astype(np.uint8)
    return (q[:, 0::2] | (q[:, 1::2] << 4)).tobytes()


def main() -> None:
    bounds = ",".join(f"{x:.8f}" for x in BBOX)
    url = (
        f"https://www.mrlc.gov/geoserver/mrlc_{LAYER}/wcs?"
        f"service=WCS&version=1.0.0&request=GetCoverage&coverage=mrlc_{LAYER}:{LAYER}"
        f"&CRS=EPSG:4326&bbox={bounds}&width=512&height=512&format=GeoTIFF"
        "&TIME=2025-01-01T00:00:00.000Z"
    )
    cache = Path(".cache/nlcd-impervious-2025.tif")
    if cache.is_file():
        data = cache.read_bytes()
    else:
        # The first WCS request may take several minutes to build a mosaic.
        req = Request(url, headers={"User-Agent": "CaltechExplorer/1.0"})
        for attempt in range(2):
            try:
                with urlopen(req, timeout=400) as response:
                    data = response.read()
                break
            except (TimeoutError, URLError):
                if attempt:
                    raise
    # WCS can return an XML error with a successful HTTP status. Only
    # cache after checking the CRS, transforming and validating the data.
    result = sample(data)
    if not cache.is_file():
        cache.parent.mkdir(exist_ok=True)
        cache.write_bytes(data)
    target = Path("src/valley.bin")
    target.write_bytes(result)
    for path, content in [(cache, data), (target, result)]:
        print(sha256(content).hexdigest(), path)


if __name__ == "__main__":
    main()
