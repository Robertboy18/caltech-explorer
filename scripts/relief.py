"""USGS 3DEP LA B23, one-metre ground heights. Clip once, store centimetres above 230 m."""

import rasterio
import numpy as np
from pyproj import Transformer
from rasterio.windows import Window
from scipy.ndimage import map_coordinates, median_filter
from common import cache
from urllib.request import urlretrieve

url = "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_LosAngeles_B23/TIFF/USGS_1M_11_x39y378_CA_LosAngeles_B23.tif"
path = cache / "m378.tif"
if not path.exists():
    urlretrieve(url, path)
with rasterio.open(path) as src:
    project = Transformer.from_crs(4326, src.crs, always_xy=True)
    x, z = np.meshgrid(np.arange(-500, 501), np.arange(-600, 601))
    east, north = project.transform(-118.1253 + x / 92240, 34.1377 - z / 110935)
    col, row = (~src.transform) * (east, north)
    ix, iy = int(col.min()) - 3, int(row.min()) - 3
    image = src.read(
        1, window=Window(ix, iy, int(col.max()) - ix + 4, int(row.max()) - iy + 4)
    )
    grid = map_coordinates(image, [row - iy - 0.5, col - ix - 0.5], order=1)
    assert grid.min() > 180 and grid.max() < 280
    grid = np.where(
        abs(grid - median_filter(grid, 3)) > 0.6, median_filter(grid, 3), grid
    )
    print(grid.min(), grid.max(), grid[600, 500])
    np.rint((grid - 230) * 100).astype("<i2").tofile("public/data/relief.bin")
