"""Extract the numbered index from Caltech's 2026 map with Poppler's pdftotext."""

import re
import subprocess
from common import cache, fetch, save

url = "https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf"
fetch("2026-map.pdf", url)
page = subprocess.check_output(
    ["pdftotext", "-f", "2", "-l", "2", "-layout", cache / "2026-map.pdf", "-"],
    text=True,
)
entries = []
for line in page.splitlines():
    item = re.fullmatch(
        r"(\d+(?:[A-Z]|-120)?)\s+(.+?)\s+([A-E]\d(?:-[A-E]\d)?)",
        line[140:].strip(),
    )
    if item:
        n, name, grid = item.groups()
        entries.append(dict(number=n, name=name.replace("ӕ", "ae"), grid=grid))
if not entries or entries[0]["number"] != "1" or entries[-1]["number"] != "390":
    raise ValueError("Check the PDF layout before regenerating the directory.")
print(len(entries), "rows including Ramo Auditorium and the Catalina range")
save("directory", dict(url=url, entries=entries))
