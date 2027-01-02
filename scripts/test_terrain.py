"""Exercise the Rio Hondo elevation correction against a local synthetic DEM."""

import unittest

import numpy as np
from rasterio.io import MemoryFile
from rasterio.transform import from_origin

from terrain import river_plain


class RiverTests(unittest.TestCase):
    def sample(self, far, *, west=398000, nodata=False):
        values = np.full((2300, 1970), 53, dtype="float32")
        if nodata:
            values[-400:, -400:] = -9999
        with (
            MemoryFile() as f,
            f.open(
                driver="GTiff",
                height=2300,
                width=1970,
                count=1,
                crs="EPSG:26911",
                transform=from_origin(west, 3763350, 1, 1),
                dtype=values.dtype,
                nodata=-9999,
            ) as source,
        ):
            source.write(values, 1)
            river_plain(far, source)

    def setUp(self):
        self.far = dict(n=150, step=200, h=[0.0] * (301**2))

    def test_only_the_ten_by_ten_patch_changes(self):
        self.sample(self.far)
        expected = np.zeros((301, 301))
        expected[224:234, 160:170] = 53
        np.testing.assert_array_equal(self.far["h"], expected.ravel())

    def test_a_truncated_tile_cannot_shift_elevations(self):
        # The southwest sample starts at 398066.7. Clipping even one
        # metre of padding invalidates the requested affine transform.
        with self.assertRaisesRegex(ValueError, "bounds"):
            self.sample(self.far, west=398057)
        self.assertFalse(any(self.far["h"]))

    def test_a_missing_sample_cannot_partially_patch_the_grid(self):
        with self.assertRaisesRegex(ValueError, "Incomplete"):
            self.sample(self.far, nodata=True)
        self.assertFalse(any(self.far["h"]))


if __name__ == "__main__":
    unittest.main()
