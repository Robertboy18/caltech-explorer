"""Derive exposed lot outlines from Caltech's public permit parking layer."""
import json
from pathlib import Path

import shapely as s
from facilities import features, polygons, ring


def surface_lots():
    data = json.loads(Path("public/data/campus.json").read_text())
    exclude = [s.Polygon(o["p"], o["holes"]) for o in data["buildings"]]
    exclude += [
        s.Polygon(r, holes)
        for kind, r, *holes in data["surfaces"]
        if kind not in ["Driveway"]
    ]
    clear = s.union_all([g.buffer(0) for g in exclude])
    for fields, part in features("permit-parking", "Campus_Parking_Service_v2", 4):
        name = fields["name"].replace("Betchel", "Bechtel")
        if "Structure" in name or "Garage" in name:
            continue
        for g in polygons(part.difference(clear)):
            if g.area < 30:
                continue
            yield [name, ring(g.exterior), *[ring(h) for h in g.interiors]]


if __name__ == "__main__":
    Path("public/data/lots.json").write_text(
        json.dumps(list(surface_lots()), separators=(",", ":")) + "\n"
    )
