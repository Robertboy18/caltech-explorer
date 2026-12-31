from common import cache, fetch, save
from io import BytesIO
import numpy as np


def grid(zoom, n, step):
    from PIL import Image
    from scipy.ndimage import map_coordinates

    a = np.arange(-n, n + 1) * step
    px = ((a / 92240 - 118.1253) + 180) / 360 * 2**zoom
    py = (
        (1 - np.arcsinh(np.tan(np.radians(34.1377 - a / 110935))) / np.pi) / 2 * 2**zoom
    )

    def tile(x, y):
        data = fetch(
            f"{zoom}-{x}-{y}.png",
            f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png",
        )
        return (
            np.array(Image.open(BytesIO(data)), dtype=float)[:, :, :3]
            @ [256, 1, 1 / 256]
            - 32768
        )

    h = np.vstack(
        [
            np.hstack([tile(x, y) for x in range(int(px.min()), int(px.max()) + 1)])
            for y in range(int(py.min()), int(py.max()) + 1)
        ]
    )
    val = map_coordinates(
        h,
        np.meshgrid(
            (py - int(py.min())) * 256 - 0.5,
            (px - int(px.min())) * 256 - 0.5,
            indexing="ij",
        ),
        order=1,
        mode="nearest",
    )
    print(zoom, val.min(), val.max(), val[n, n])
    return dict(step=step, n=n, h=val.round(2).ravel().tolist())


river_source = (
    "https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/"
    "CA_LosAngeles_B23/TIFF/USGS_1M_11_x39y377_CA_LosAngeles_B23.tif"
)


def river_plain(far, source):
    """Repair only the broken tile samples on the Rio Hondo plain.

    The low zoom tiles include neighbouring heights of 373 and -148 m
    where the USGS one-metre survey gives about 48 m. Keep the 200 m
    spacing and replace a single bounded patch outside the playable grid.
    """
    from rasterio.transform import rowcol
    from rasterio.warp import transform
    from rasterio.windows import from_bounds

    n, step = far["n"], far["step"]
    if step != 200 or n < 83 or len(far["h"]) != (2 * n + 1) ** 2:
        raise ValueError("Expected the regional 200 m grid")
    x, z = np.meshgrid(np.arange(2000, 3801, step), np.arange(14800, 16601, step))
    east, north = transform(
        "EPSG:4326",
        source.crs,
        x.ravel() / 92240 - 118.1253,
        34.1377 - z.ravel() / 110935,
    )
    area = (
        from_bounds(
            min(east) - 10,
            min(north) - 10,
            max(east) + 10,
            max(north) + 10,
            source.transform,
        )
        .round_offsets()
        .round_lengths()
    )
    if (
        area.col_off < 0
        or area.row_off < 0
        or area.col_off + area.width > source.width
        or area.row_off + area.height > source.height
    ):
        raise ValueError("Requested window exceeds the source tile bounds")
    data = source.read(1, window=area, masked=True)
    rows, cols = rowcol(source.window_transform(area), east, north)
    values = []
    for row, col in zip(rows, cols):
        sample = data[row - 5 : row + 6, col - 5 : col + 6]
        if sample.count() != 121 or not np.all((sample > 40) & (sample < 70)):
            raise ValueError("Incomplete or unexpected Rio Hondo elevation patch")
        values.append(round(float(np.median(sample.data)), 2))
    for i, height in zip(
        (n + z.ravel() // step) * (2 * n + 1) + n + x.ravel() // step, values
    ):
        far["h"][i] = height


if __name__ == "__main__":
    import rasterio

    terrain = dict(near=grid(14, 100, 10), far=grid(10, 150, 200))
    tile = cache / "m377.tif"
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
        with rasterio.open(
            tile if tile.exists() else "/vsicurl/" + river_source
        ) as src:
            river_plain(terrain["far"], src)
    save("terrain", terrain)
