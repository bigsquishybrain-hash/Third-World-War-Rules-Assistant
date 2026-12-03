#!/usr/bin/env python3
"""Cut the player-aid charts out of the scans and render page scans of the books.
Usage: python3 tools/build_images.py SRC_DIR
SRC_DIR holds rules.pdf, playbook.pdf, tec.pdf, sop.pdf, org.pdf, scan6.pdf, scan13.pdf (renamed copies of the Compass PDFs).
Crop boxes in tools/charts.json are at 100 dpi. Needs poppler-utils and Pillow."""
import json, os, subprocess, sys, tempfile
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, ".."); SRC = sys.argv[1]
tmp = tempfile.mkdtemp()
for f in ("tec", "sop", "org", "scan6", "scan13"):
    subprocess.run(["pdftoppm", "-r", "200", "-png", os.path.join(SRC, f + ".pdf"), os.path.join(tmp, f)], check=True)
def page(prefix, n):
    for f in os.listdir(tmp):
        if f.startswith(prefix + "-") and int(f.rsplit("-", 1)[1].split(".")[0]) == n: return os.path.join(tmp, f)
os.makedirs(os.path.join(APP, "charts"), exist_ok=True); os.makedirs(os.path.join(APP, "pages"), exist_ok=True)
out = []
for c in json.load(open(os.path.join(HERE, "charts.json"))):
    im = Image.open(page(c["f"], c["p"])).convert("RGB")
    im = im.crop(tuple(min(v * 2, (im.width, im.height)[i % 2]) for i, v in enumerate(c["b"])))
    if im.width > 1800: im = im.resize((1800, round(im.height * 1800 / im.width)), Image.LANCZOS)
    im.save(os.path.join(APP, "charts", c["id"] + ".webp"), quality=80)
    out.append({"id": c["id"], "t": c["t"], "r": c["r"], "w": im.width, "h": im.height})
open(os.path.join(APP, "data", "charts.js"), "w").write("window.TW_CHARTS=" + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "charts")
for key, f, dpi, w in (("rules", "rules.pdf", 130, 1100), ("pb", "playbook.pdf", 120, 1100)):
    d = tempfile.mkdtemp()
    subprocess.run(["pdftoppm", "-r", str(dpi), "-png", os.path.join(SRC, f), os.path.join(d, key)], check=True)
    n = 0
    for g in sorted(os.listdir(d)):
        i = int(g.rsplit("-", 1)[1].split(".")[0]); im = Image.open(os.path.join(d, g)).convert("RGB")
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(APP, "pages", "%s-%02d.webp" % (key, i)), quality=68); n += 1
    print(key, n, "pages", im.size)
