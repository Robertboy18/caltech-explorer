"""Offline boundary checks. Run python scripts/test_pasadena.py with survey dependencies."""

import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

import pasadena
import roof_survey


class PasadenaSurvey(unittest.TestCase):
    def test_block_uses_the_best_unobstructed_canopy(self):
        from pasadena_skyline import canopies

        mask = np.zeros((1024, 1024), dtype=bool)
        mask[481:484, 784:787] = True
        mask[486:489, 792:795] = True
        height = mask.astype(float) * 10
        height[482, 785] = 20
        clear = np.ones_like(mask)
        clear[482, 784] = False
        sites = list(canopies(mask, height, np.full(mask.shape, 300), clear))
        self.assertEqual([record[:2] for record in sites], [(793, 487)])

    def test_small_roof_and_tree_fit_once_and_respect_exclusions(self):
        from pasadena_skyline import fit_sites

        cover = np.zeros((1024, 1024), dtype="u1")
        height = np.zeros_like(cover, dtype=float)
        cover[128:137, 180:192] = 3
        height[128:137, 180:192] = 24.5
        cover[474:479, 782:787] = 2
        height[474:479, 782:787] = 12.0
        # A third roof lies in the detailed office district.
        cover[392:400, 398:406] = 3
        height[392:400, 398:406] = 37.5
        sites = fit_sites(cover, height, [])
        roofs = [s for s in sites if s[2]]
        self.assertEqual(len(roofs), 1)
        self.assertEqual(roofs[0][4], 49)
        self.assertEqual(len(sites), 2)
        self.assertEqual(sites[-1][4], 24)

    def test_gap_closes_on_the_last_pass(self):
        """Each pass fills a one-cell ring, including the far diagonal."""
        pts = [(np.array([0]), SimpleNamespace(classification=[2]), np.array([17.5]))]
        with patch.object(pasadena, "points", return_value=pts):
            with patch.object(pasadena, "WIDTH", 33):
                self.assertTrue(np.allclose(pasadena.ground([]), 17.5))
            with patch.object(pasadena, "WIDTH", 34):
                with self.assertRaises(ValueError):
                    pasadena.ground([])

    def test_deeper_subtrees_need_no_fetch(self):
        cache = {
            "ept.json": b'{"bounds":[0,0,0,100,100,100]}',
            "ept-hierarchy/0-0-0-0.json": b'{"0-0-0-0":4, "1-0-0-0":3, "2-0-0-0":-1}',
        }
        with patch.multiple(roof_survey, X0=0, Y0=0, fetch=cache.__getitem__):
            names = list(roof_survey.region_tiles(-100, 100, -100, 100, 0, 100, 1))
        self.assertEqual(names, ["0-0-0-0", "1-0-0-0"])


if __name__ == "__main__":
    unittest.main()
