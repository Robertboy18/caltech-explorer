from common import fetch, save
from PIL import Image
from io import BytesIO
import numpy as np
from scipy.ndimage import map_coordinates


def grid(zoom, n, step):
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


save("terrain", dict(near=grid(14, 100, 10), far=grid(10, 150, 200)))
