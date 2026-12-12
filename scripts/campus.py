"""Regenerate compact local geometry in metres. Run from repository root."""

from common import *
from urllib.parse import quote
import xml.etree.ElementTree as ET
import shapely as s
import re

bounds = "-118.131,34.134,-118.118,34.145"
query = "[out:xml][timeout:45];(node(34.134,-118.131,34.145,-118.118);<;);out body;"
try:
    r = ET.fromstring(
        fetch(
            "over.xml", "https://overpass-api.de/api/interpreter?data=" + quote(query)
        )
    )
    assert len(r.findall("way")) > 100
except Exception:
    r = ET.fromstring(
        fetch("osm", "https://api.openstreetmap.org/api/0.6/map?bbox=" + bounds)
    )


def xy(lon, lat):
    return (
        round((float(lon) + 118.1253) * 92240, 2),
        round((34.1377 - float(lat)) * 110935, 2),
    )


def tags(w):
    return {t.get("k"): t.get("v") for t in w.findall("tag")}


nodes = {n.get("id"): xy(n.get("lon"), n.get("lat")) for n in r.findall("node")}
ways = {
    w.get("id"): [nodes[n.get("ref")] for n in w.findall("nd") if n.get("ref") in nodes]
    for w in r.findall("way")
}
rel = {}
for w in r.findall("relation"):
    t = tags(w)
    if t.get("type") == "multipolygon":
        for m in w.findall("member"):
            if m.get("role") == "outer":
                rel[m.get("ref")] = (
                    t,
                    [
                        ways[i.get("ref")]
                        for i in w.findall("member")
                        if i.get("role") == "inner" and i.get("ref") in ways
                    ],
                )
la = []
for i in range(5):
    url = (
        "https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Countywide_Building_Outlines_(2020)/FeatureServer/0/query?geometry="
        + bounds
        + "&geometryType=esriGeometryEnvelope&inSR=4326&outSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&f=geojson"
    )
    j = json.loads(fetch(f"la{i}", url + (f"&resultOffset={len(la)}" if i else "")))
    la += j["features"]
    if not j.get("properties", {}).get("exceededTransferLimit"):
        break


def ring(f):
    p = f["geometry"]["coordinates"][0]
    if f["geometry"]["type"] == "MultiPolygon":
        p = p[0]
    return s.Polygon([xy(*pt[:2]) for pt in p]).buffer(0)


shapes = [ring(f) for f in la]
index = s.STRtree(shapes)
bs = []
paths = []
areas = []
trees = []
built = []


def building(p, t, holes):
    g = s.Polygon(p, holes).buffer(0)
    if g.is_empty or g.area < 5 or g.geom_type != "Polygon":
        return
    typ = t.get("building", "yes")
    name = t.get("name", "")
    if typ in ["roof", "carport"]:
        return
    built.append(g)
    h = 0
    for k in ["height", "building:levels"]:
        if k in t and (v := re.match(r"[\d.]+", t[k])):
            h = float(v.group()) * (
                3.85 if k != "height" else 0.3048 if "ft" in t[k] else 1
            )
            source = k
            break
    if not h:
        for idx in index.query(g):
            val = la[idx]["properties"]["HEIGHT"]
            if val and val > 0 and g.intersection(shapes[idx]).area > g.area * 0.4:
                h = val * 0.3048
                source = "LA County"
                break
    if not h:
        source = "estimate"
        h = (
            8
            if "House" in name
            else (
                13
                if name and g.area > 600
                else 10 if typ == "apartments" else 6 if g.area > 120 else 3.5
            )
        )
    if "Gym" in name or name == "Braun Athletic Center":
        h = 14
        source = "estimate"
    bs.append(
        dict(
            p=list(g.exterior.coords)[:-1],
            holes=[list(r.coords)[:-1] for r in g.interiors],
            name=name,
            h=round(h, 2),
            source=source,
        )
    )


for w in r.findall("way"):
    id = w.get("id")
    p = ways[id]
    t, holes = rel.get(id, ({}, []))
    t = {**tags(w), **t}
    if len(p) < 2:
        continue
    if t.get("building") and len(p) > 3:
        building(p, t, holes)
    elif "highway" in t and t["highway"] != "construction":
        k = t["highway"]
        width = {
            "footway": 2.6,
            "steps": 2.2,
            "cycleway": 3,
            "path": 2,
            "service": 4,
            "pedestrian": 5,
            "residential": 9,
            "tertiary": 13,
            "primary": 18,
            "secondary": 16,
        }.get(k, 7)
        if t.get("name") == "Olive Walk":
            width = 6
        paths.append([p, width, k, t.get("name", "")])
    elif len(p) > 3 and p[0] == p[-1]:
        k = (
            "water"
            if t.get("natural") == "water" or t.get("leisure") == "swimming_pool"
            else (
                "grass"
                if t.get("landuse") in ["grass", "meadow"]
                or t.get("leisure") in ["garden", "pitch", "park"]
                or t.get("natural") == "grassland"
                else "lot" if t.get("amenity") == "parking" else None
            )
        )
        if k:
            areas.append([p[:-1], k, t.get("name", "")])
for n in r.findall("node"):
    t = tags(n)
    if t.get("natural") == "tree":
        trees.append(
            [
                *nodes[n.get("id")],
                t.get("family") == "Arecaceae" or "Arecaceae" in t.values(),
            ]
        )
# Cross-check recent construction with Caltech's map geometry.
page = fetch("map", "https://www.caltech.edu/map/campus").decode()
for f in json.JSONDecoder().raw_decode(page.split("var landmarks = ")[1])[0][
    "features"
]:
    prop = f["properties"]
    geom = f["geometry"]
    if prop["landmark_type"] != "building" or geom["type"] != "Polygon":
        continue
    p = [xy(*point) for point in geom["coordinates"][0]]
    g = s.Polygon(p).buffer(0)
    if g.area < 20 or not (-330 < g.centroid.x < 350 and -390 < g.centroid.y < 530):
        continue
    name = prop["title"]
    if "Ginsburg" in name or all(b.intersection(g).area < 0.27 * g.area for b in built):
        print(name)
        building(p, dict(building="yes", name=name), [])
        if "Ginsburg" in name:
            bs[-1]["h"] = 18
bi = s.STRtree(built)
for i, g in enumerate(shapes):
    if g.area < 55 or g.geom_type != "Polygon":
        continue
    x, z = g.centroid.coords[0]
    if -320 < x < 340 and -360 < z < 480 or len(bi.query(g, predicate="intersects")):
        continue
    simple = g.simplify(1)
    h = la[i]["properties"]["HEIGHT"]
    bs.append(
        dict(
            p=list(simple.exterior.coords)[:-1],
            holes=[],
            name="",
            h=round(h * 0.3048, 2) if h else 5.5 if g.area < 260 else 9,
            source="LA County" if h else "estimate",
        )
    )
from facilities import refine

extra = refine(bs)
save("campus", dict(buildings=bs, paths=paths, areas=areas, trees=trees, **extra))
from collections import Counter

print(
    len(la),
    len(bs),
    Counter(b["source"] for b in bs),
    len(trees),
    len(paths),
    Counter(a[1] for a in areas),
)
