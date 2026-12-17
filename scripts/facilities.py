"""Reconcile campus footprints and pavement with the public Caltech Facilities GIS."""

import json
import shapely as s
from shapely.geometry import shape
from shapely.ops import transform
from shapely.geometry.polygon import orient
from common import fetch

server = "https://arcgis.facilities.caltech.edu/Server/rest/services/"


def features(key, layer, layer_id=0):
    if isinstance(layer, int):
        path = (
            f"Public_Campus_Canvas_Basemap/MapServer/{layer}/query?where=1%3D1"
            "&geometry=-118.1295,34.132,-118.121,34.142&geometryType=esriGeometryEnvelope"
            "&inSR=4326&outSR=4326&outFields=*&f=geojson"
        )
    else:
        path = f"Hosted/{layer}/FeatureServer/{layer_id}/query?where=1%3D1&outFields=*&outSR=4326&f=geojson"
    data = json.loads(fetch(key, server + path))
    for f in data["features"]:
        if f["geometry"]:
            geo = transform(
                lambda x, y: ((x + 118.1253) * 92240, (34.1377 - y) * 110935),
                shape(f["geometry"]),
            )
            yield f["properties"], geo


def polygons(g):
    for part in s.get_parts(g.buffer(0).simplify(0.16)):
        if part.area > 0.45:
            yield orient(part, -1)


def ring(r):
    return [[round(x, 2), round(z, 2)] for x, z in list(r.coords)[:-1]]


def refine(bs):
    base = [s.Polygon(b["p"], b["holes"]).buffer(0) for b in bs]
    idx = s.STRtree(base)
    remove = {i for i, b in enumerate(bs) if "Parking Structure 3" in b["name"]}
    campus = []
    names = {
        "036": "Ginsburg Center for Quantum Precision Measurement",
        "032": "Caltech Hall",
        "051": "Hameetman Center",
        "077": "Baxter Hall",
        "044": "Gates–Thomas Laboratory",
        "003": "Braun Athletic Center",
        "001": "Scott Brown Gym",
        "052": "Lee F. Browne Dining Hall",
        "096C": "Broad Café",
        "091": "Beckman Auditorium",
        "010": "Caltech IMSS",
        "015": "Building 15",
        "038": "W. K. Kellogg Radiation Laboratory",
        "043": "Sherman Fairchild Library",
        "098": "Rickenbaugh House",
        "121": "Prufrock House",
        "135": "Housing Shop",
        "139": "Bungalow Court",
        "390": "Student and Family Engagement",
    }
    estimates = {
        "014": 11.1,
        "035": 3.3,
        "038": 8.6,
        "043": 14.9,
        "083": 4.4,
        "019": 17.6,
        "080": 8.7,
        "036": 18,
        "051": 9,
        "003": 12,
        "001": 8,
        "096C": 4.8,
        "052": 7,
        "032": 39,
        "091": 17,
        "143": 12,
    }
    for props, g in features("Buildings", "Sara_Building_Info"):
        code = props["property"]
        # The numbered directory includes several parcels outside the Main
        # layer. Parking 126 is below North Field, not a solid on the field.
        if props["main"] != "Main" and code not in {
            "038",
            "121",
            "136",
            "139",
            "220",
            "221",
            "303",
            "304",
            "305",
            "306",
            "375",
            "376",
            "377",
            "383",
            "432",
            "433",
            "434",
        }:
            continue
        if code == "126":
            continue
        # GIS labels the two shop wings 136. Use the public directory number.
        if code == "136":
            code = "135"
        name = names.get(code, props["nameabbre"] or props["name"])
        for poly in polygons(g):
            overlaps = []
            for i in idx.query(poly):
                area = base[i].intersection(poly).area
                if area > 0.15 * min(poly.area, base[i].area):
                    remove.add(i)
                    overlaps.append((area, i))
            h, source = (12 if poly.area > 600 else 7), "estimate"
            if overlaps and max(overlaps)[0] > poly.area * 0.35:
                match = bs[max(overlaps)[1]]
                h, source = match["h"], match["source"]
            if code in estimates:
                h, source = estimates[code], "estimate"
            if code in {"010", "011", "015"} and poly.area > 100:
                h, source = {"010": 7, "011": 5.7, "015": 9}[code], "estimate"
            campus.append(
                dict(
                    p=ring(poly.exterior),
                    holes=list(map(ring, poly.interiors)),
                    name=name,
                    code=code,
                    h=h,
                    source=source,
                )
            )
    surfaces = []
    for i, key in [(10, "landscape_type"), (9, "pavement_type"), (8, "hydro_type")]:
        for props, g in features("cad" + str(i), i):
            for poly in polygons(g):
                surfaces.append(
                    [
                        props[key]
                        or (
                            "water" if i == 8 else "Path" if i == 9 else "Planting beds"
                        ),
                        ring(poly.exterior),
                        *map(ring, poly.interiors),
                    ]
                )
    dining = {
        p["name"]: [round(g.x, 1), round(g.y, 1)]
        for p, g in features("Dining", "Dining_Services")
    }
    bs[:] = campus + [b for i, b in enumerate(bs) if i not in remove]
    return dict(surfaces=surfaces, dining=dining)
