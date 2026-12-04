"""Make a personal link for each name in names.txt (one per line).

Usage:
    python make_links.py https://your-site.com/index.html
    python make_links.py https://your-site.com/index.html --from "Oliver"

Optional: put "Name" or "Name, Sender" on each line of names.txt.
"""
import argparse
from pathlib import Path
from urllib.parse import urlencode

p = argparse.ArgumentParser()
p.add_argument("base", nargs="?", default="http://localhost:8000/index.html")
p.add_argument("--from", dest="sender", default="")
p.add_argument("--names", default=Path(__file__).with_name("names.txt"))
a = p.parse_args()

for line in Path(a.names).read_text(encoding="utf-8").splitlines():
    if not line.strip():
        continue
    name, _, sender = (s.strip() for s in line.partition(","))
    q = {"to": name}
    if sender or a.sender:
        q["from"] = sender or a.sender
    print(f"{name}: {a.base}?{urlencode(q)}")
