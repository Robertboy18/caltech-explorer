"""Band-limited, instrument-corrected three-axis clips centered on peak acceleration."""

from common import *
from io import BytesIO
from obspy import read, read_inventory
from obspy.geodetics import gps2dist_azimuth
from scipy.signal import resample_poly
import numpy as np

root = "https://service.scedc.caltech.edu/fdsnws/"
inv = read_inventory(
    BytesIO(
        fetch("pas", root + "station/1/query?net=CI&sta=PAS&level=response&cha=HL*")
    )
)
events = [
    ("hm", "Hector Mine", "ci9108652", "1999-10-16T09:46:00", "09:50:00"),
    ("pk", "Parkfield", "nc30228270", "2004-09-28T17:15:00", "17:20:00"),
    ("yc", "Yucaipa", "ci14155260", "2005-06-16T20:53:00", "20:57:00"),
]
meta = []
for k, title, id, date, end in events:
    j = json.loads(
        fetch(
            id,
            "https://earthquake.usgs.gov/earthquakes/feed/v1.0/detail/"
            + id
            + ".geojson",
        )
    )
    lon, lat, _ = j["geometry"]["coordinates"]
    dist = gps2dist_azimuth(lat, lon, 34.14844, -118.17117)[0] / 1000
    stream = read(
        BytesIO(
            fetch(
                k,
                root
                + "dataselect/1/query?net=CI&sta=PAS&cha=HL*&start="
                + date
                + "&end="
                + date[:11]
                + end,
            )
        )
    ).sort()
    assert len(stream) == 3 and not stream.get_gaps()

    def corrected(unit):
        traces = (
            stream.copy()
            .detrend("linear")
            .remove_response(
                inventory=inv,
                pre_filt=(0.08, 0.16, 18, 22),
                output=unit,
                water_level=None,
            )
        )
        return resample_poly(np.stack([t.data for t in traces], axis=1), 5, 8, axis=0)

    a = corrected("ACC")
    u = corrected("DISP")
    peak = int(np.argmax(np.linalg.norm(a, axis=1)))
    start = max(0, peak - 350)
    span = slice(start, start + 2000)
    data = np.column_stack((u[span], a[span]))
    save(k, data.round(8).tolist())
    meta.append(
        dict(
            id=k,
            title=title,
            event=id,
            date=date[:10],
            start=str(stream[0].stats.starttime + start / 50),
            mag=round(j["properties"]["mag"], 1),
            km=round(dist),
            pga=round(np.linalg.norm(a[peak]), 5),
            rate=50,
            maxD=float(np.abs(u[span]).max()),
        )
    )
    print(meta[-1])
save("events", meta)
