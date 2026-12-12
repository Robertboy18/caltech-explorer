from common import *
import re


def degrees(a):
    h, m, s = map(float, re.findall(r"[\d.]+", a))
    return (-1 if a[0] == "-" else 1) * (h + m / 60 + s / 3600)


d = json.loads(
    fetch(
        "stars",
        "https://raw.githubusercontent.com/brettonw/YaleBrightStarCatalog/master/bsc5.json",
    )
)
stars = [
    [round(degrees(s["RA"]) * 15, 5), round(degrees(s["Dec"]), 5), float(s["Vmag"])]
    for s in d
    if s.get("RA") and float(s.get("Vmag", 99)) <= 6
]
save("stars", stars)
print(len(stars))
