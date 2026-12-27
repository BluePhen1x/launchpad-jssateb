"""Refresh the 2023 company report, preserving its published totals."""

import json
import re
import subprocess
from pathlib import Path
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

page = "https://jssateb.ac.in/placement"
headers = {"User-Agent": "Mozilla/5.0 Launchpad/1.0 (college assignment)"}
html = requests.get(page, timeout=20, headers=headers)
html.raise_for_status()
link = next(
    a["href"]
    for a in BeautifulSoup(html.content, "html.parser").select("a[href]")
    if "2023 Placement Statistics Company Wise" in a.get_text(" ", strip=True)
)
pdf = requests.get(urljoin(page, link), timeout=30, headers=headers)
pdf.raise_for_status()
text = subprocess.check_output(
    ["pdftotext", "-layout", "-", "-"], input=pdf.content
).decode()
rows = []
for line in text.splitlines():
    fields = line.rsplit(None, 10)
    if len(fields) != 11 or not all(n.isdigit() for n in fields[1:10]):
        continue
    name = re.sub(r"^\s*(?:\d+\s+)?(?:\d+/\d+/\d+\s+)?", "", fields[0]).strip()
    rows.append([name, *map(int, fields[1:10]), float(fields[-1])])
totals = list(map(int, re.search(r"Total\s+((?:\d+\s+){8}\d+)", text)[1].split()))
if len(rows) != 71 or totals[-1] != 642 or not rows[-1][0].startswith("m2Nnxt"):
    raise ValueError(f"Review report format: {len(rows)} rows, totals {totals}")
data = {
    "source": pdf.url,
    "branches": ["CSE", "ISE", "ECE", "E&I", "ME", "IEM", "CVL", "PG"],
    "totals": totals,
    "rows": rows,
}
Path(__file__).with_name("public").joinpath("report.json").write_text(
    json.dumps(data, ensure_ascii=False)
)
