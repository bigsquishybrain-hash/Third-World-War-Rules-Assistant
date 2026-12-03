#!/usr/bin/env python3
"""Build data/rules.js (rulebook + playbook text) from the Compass Games PDFs.
Usage: python3 tools/build_rules.py ThirdWorldWar_Rules_FINAL.pdf TWW_Playbook_FINAL.4.pdf
Headings are found by font: Impact 19.8 = section, Impact 13.2 = rule, bold number = case.
Rulebook sections are 1-27 (pages 3-41) plus GC (Game Clarifications); playbook sections are 101-204 (flag b:"pb").
Needs pdfplumber."""
import sys, re, json, os
import pdfplumber
TOP = {1:"Game Components",2:"Sequence of Play",3:"Zones of Control",4:"Stacking",5:"Movement",6:"Ground Combat",7:"Regrouping",8:"Isolation",9:"The Air War",
 10:"Grounding",11:"Supply",12:"Air Transport and Airborne Assaults",13:"Naval Transport and Amphibious Assaults",14:"Weather",15:"Special Rules",16:"Neutrals",
 17:"Critical Losses",18:"Surrender",19:"New Units",20:"The Diplomacy Game [PG, CG]",21:"Scenarios, Victory Conditions, and Victory Points",22:"Theaters of Operation (optional)",
 23:"Nuclear Warfare (optional)",24:"Chemical Warfare Abilities (optional)",25:"Romanian Operations [SF, CG] (optional)",26:"Winter Conditions [AF, CG] (optional)",27:"Tactical Advantage (optional)"}
def key(n): return [int(x) for x in n.split(".")]
def parse(path, first, last, book):
    pdf = pdfplumber.open(path)
    NUM = re.compile(r"^(\d{1,3}(?:\.\d{1,2}){0,4})\.?$")
    secs, seen = [], set()
    st = {"cur": None}
    def ok_next(n):
        if n in seen: return False
        if not secs: return True
        a, b = key(secs[-1]["n"]), key(n)
        return b > a and b[0] - a[0] <= (100 if book else 1)
    def flush():
        c = st["cur"]
        if c is not None and c["buf"].strip(): c["paras"].append(c["buf"].strip())
        if c is not None: c["buf"] = ""
    def start(n, t, p):
        flush(); c = {"n": n, "t": t.strip().rstrip("."), "p": p, "paras": [], "buf": ""}; secs.append(c); seen.add(n); st["cur"] = c
    def add(txt, newpara):
        c = st["cur"]
        if c is None: return
        if newpara and c["buf"].strip() != "•": flush()
        b = c["buf"]
        if b.endswith("-") and not b.endswith(" -") and txt[:1].islower(): c["buf"] = b[:-1] + txt
        else: c["buf"] = (b + " " + txt).strip()
    for pi, page in enumerate(pdf.pages):
        pno = pi + 1
        if pno < first or pno > last: continue
        H = page.height
        words = page.extract_words(extra_attrs=["fontname", "size"])
        words = [w for w in words if 30 < w["top"] < H - 25 and not (w["fontname"].endswith("Impact") and round(w["size"], 1) in (14.0, 15.4, 16.0))
                 and not w["fontname"].endswith("BookAntiqua")]
        mid = page.width / 2
        for colw in ([w for w in words if w["x0"] < mid - 4], [w for w in words if w["x0"] >= mid - 4]):
            lines = []
            for w in sorted(colw, key=lambda w: (round(w["top"]), w["x0"])):
                if lines and abs(lines[-1][0] - w["top"]) < 3: lines[-1][1].append(w)
                else: lines.append([w["top"], [w]])
            pt, px = None, None
            for top, ws in lines:
                ws.sort(key=lambda w: w["x0"])
                f0 = ws[0]["fontname"].split("+")[-1]; sz = round(ws[0]["size"], 1)
                text = " ".join(w["text"] for w in ws).replace("﻿", "").replace("­", "")
                gap = (top - pt) if pt is not None else 99
                newpara = gap > 15 or ws[0]["text"] == "•" or f0.endswith("BoldItalic") or (px is not None and ws[0]["x0"] - px > 8)
                pt, px = top, ws[0]["x0"]
                cur = st["cur"]
                if f0 == "Impact" and sz >= 19:
                    if book:
                        m = re.match(r"^(\d{3}(?:\.\d{1,2})?)\s+(.*)$", text)
                        if m and ok_next(m.group(1)): start(m.group(1), m.group(2).title(), pno); continue
                        if cur is not None and not cur["paras"] and not cur["buf"]: cur["t"] += " " + text.title(); continue
                    else:
                        m = re.match(r"^(\d{1,2})\.\s+(.*)$", text)
                        if m and ok_next(m.group(1)) and int(m.group(1)) in TOP: start(m.group(1), TOP[int(m.group(1))], pno); continue
                        if cur is not None and not cur["paras"] and not cur["buf"] and "." not in cur["n"]: continue
                if f0 == "Impact" and 12.5 < sz < 14:
                    m = re.match(r"^(\d{1,3}(?:\.\d{1,2}){1,2})\s+(.*)$", text)
                    if m and ok_next(m.group(1)): start(m.group(1), m.group(2).title() if book else m.group(2), pno); continue
                if f0.endswith("Bold") and NUM.match(ws[0]["text"]):
                    n = NUM.match(ws[0]["text"]).group(1)
                    if "." in n and ok_next(n):
                        tw = []; i = 1
                        while i < len(ws) and ws[i]["fontname"].split("+")[-1].endswith("Bold"): tw.append(ws[i]["text"]); i += 1
                        start(n, " ".join(tw), pno)
                        rest = " ".join(w["text"] for w in ws[i:])
                        if rest: add(rest, True)
                        continue
                if not book and text.strip() == "Game Clarifications": start("GC", "Game Clarifications", pno); continue
                add(text, newpara)
    flush()
    out = []
    for s in secs:
        t = re.sub(r"\s+", " ", s["t"]).replace("Cost s", "Costs")
        if not t and s["paras"]:
            f = re.split(r"(?<=[.;:])\s", s["paras"][0])[0]
            t = f if len(f) <= 70 else f[:66].rsplit(" ", 1)[0] + "…"
            t = t.rstrip(".:;")
        o = {"n": s["n"], "t": t, "p": s["p"], "x": s["paras"]}
        if book: o["b"] = "pb"
        out.append(o)
    return out
rules = parse(sys.argv[1], 3, 41, False)
pb = parse(sys.argv[2], 3, 84, True) if len(sys.argv) > 2 else []
# Game Clarifications -> errata list keyed by rule
ERR = []
gc = [s for s in rules if s["n"] == "GC"]
if gc:
    txt = " ".join(gc[0]["x"])
    for m in re.finditer(r"\[(clarification|addition|correction|errata)\s+([\d.]+)\]\s*(.*?)(?=\[(?:clarification|addition|correction|errata)\s|$)", txt):
        ERR.append({"n": m.group(2).rstrip("."), "k": m.group(1), "x": m.group(3).strip(), "p": gc[0]["p"]})
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
open(os.path.join(ROOT, "data", "rules.js"), "w").write("window.TW_RULES=" + json.dumps(rules + pb, ensure_ascii=False, separators=(",", ":")) + ";\nwindow.TW_ERR=" + json.dumps(ERR, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(rules), "rule sections,", len(pb), "playbook sections,", len(ERR), "clarifications;", sum(len(" ".join(o["x"])) for o in rules + pb) // 1024, "KB text")
