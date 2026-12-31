"""Offline boundary checks. Run python scripts/test_pasadena.py with survey dependencies."""

import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

import pasadena
import roof_survey


class PasadenaSurvey(unittest.TestCase):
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
