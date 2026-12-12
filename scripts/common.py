from pathlib import Path
from urllib.request import urlopen, Request
import json

cache = Path(".cache")
cache.mkdir(exist_ok=True)


def fetch(name, url):
    path = cache / name
    if not path.exists():
        data = urlopen(
            Request(
                url,
                headers={
                    "User-Agent": "Mozilla/5.0 CaltechCampusSimulator/1.0 (https://github.com/Robertboy18/caltech-simulator)"
                },
            ),
            timeout=80,
        ).read()
        if not data:
            raise ValueError("No data: " + url)
        path.write_bytes(data)
    return path.read_bytes()


def save(name, d):
    Path("public/data/" + name + ".json").write_text(
        json.dumps(d, separators=(",", ":"), ensure_ascii=False)
    )
