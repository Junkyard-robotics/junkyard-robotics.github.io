#!/usr/bin/env python3
"""Bake what the website shows of Scavenger from Scavenger's own build output.

    python3 scripts/bake-scavenger.py <path to a Scavenger checkout with dist/ built> [site root]

Writes public/data/scavenger.json and copies the models and thumbnails it names into
public/data/scavenger/. Nothing is typed by hand: the four step visuals use the records, the
renders and one real `scavenger find-for-role` answer; the #today figures are counted from
dist/ here and the page only ever reads them from the JSON.
"""
import json
import shutil
import subprocess
import sys
from pathlib import Path

SCAV = Path(sys.argv[1]).resolve()
SITE = Path(sys.argv[2] if len(sys.argv) > 2 else Path(__file__).resolve().parents[1])
DIST = SCAV / "dist"
OUT = SITE / "public" / "data"
FILES = OUT / "scavenger"

STEP1 = "obj.wheel.inline_84mm"          # the object shown in steps 1, 2 and 4
STEP3 = ("something that rolls", {"payload_kg_min": 5})  # the request of step 3, as the CLI takes it
STEP4_PATHS = [                          # one record: sourced values, then one unknown
    "archetype_params.outer_diameter_mm", "archetype_params.width_mm", "mass_g",
    "ports.seat_left.od_mm", "ports.axle.axle_d_mm", "ports.axle.hub_width_mm",
]

def load(p): return json.loads((DIST / p).read_text())
def git(*a): return subprocess.check_output(["git", "-C", str(SCAV), *a], text=True).strip()

if shutil.os.path.exists(FILES): shutil.rmtree(FILES)
FILES.mkdir(parents=True)
copied = set()
def copy(rel):
    if rel not in copied:
        (FILES / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(DIST / rel, FILES / rel)
        copied.add(rel)
    return f"/data/scavenger/{rel}"

catalog = load("catalog.json")
report = load("build-report.json")
records = {o["id"]: load(f"api/v1/objects/{o['id']}.json") for o in catalog["objects"]}
transplants = load("transplants.json")["transplants"]
o = records[STEP1]
domain = lambda u: u.split("/")[2].removeprefix("www.") if u else None

# ---- step 1: a product link, then the object's own model with its mounting points
src = o["price"]["source"]["url"] if o.get("price") and o["price"].get("source") else o["values"][0]["source"]["url"]
step1 = {
    "id": o["id"], "name": o["name"], "link": src,
    "model": copy(o["views"]["model"]), "thumb": copy(o["views"]["thumbnail"]),
    "caption": o["views"]["caption"],
    "ports": [{"name": p["name"], **p["gizmo"], "open": p.get("frame_basis") != "sourced"} for p in o["ports"] if p.get("gizmo")],
}

# ---- step 2: the transplant of the same object
t = next(x for x in transplants if x["object"] == STEP1)
port = next(p for p in o["ports"] if p["name"] == t["port"])
step2 = {
    "title": t["title"], "story": t["story"], "caption": t["caption"],
    "object": step1["model"], "adapter": copy(t["adapter_model"]), "robot": copy(t["context_model"]),
    "toward": port["gizmo"]["z"], "leave": [n["node"] for n in o["views"]["nodes"] if not n["reused"]],
}

# ---- step 3: the real answer of find-for-role
cmd = ["uv", "run", "--quiet", "scavenger", "find-for-role", STEP3[0], "--json"]
for k, v in STEP3[1].items(): cmd += ["--where", f"{k}={v}"]
ans = json.loads(subprocess.check_output(cmd, cwd=SCAV, text=True))
def card(r, matched):
    rec = records[r["id"]]
    return {"id": r["id"], "name": r["name"], "role": r["role"], "price_band": r["price_band"],
            "allowed_use": r["allowed_use"], "unknowns": r["unknowns"], "missing": r.get("missing", []),
            "checks": r["checks"], "matched": matched, "thumb": copy(rec["views"]["thumbnail"]) if rec.get("views") else None}
step3 = {
    "asked": "something that rolls and carries 5 kg",
    "call": {"tool": "find_for_role", "role": STEP3[0], "where": STEP3[1]},
    "interpretation": ans["interpretation"], "order": ans["order"],
    "results": [card(r, True) for r in ans["results"]],
    "not_evaluated": [card(r, False) for r in ans.get("not_evaluated", [])][:4],
}

# ---- step 4: one record, value by value, with its basis and source
values = {v["path"]: v for v in o["values"]}
step4 = {"id": o["id"], "name": o["name"], "values": [
    {"path": p, "value": values[p]["value"], "unit": values[p]["unit"], "basis": values[p]["basis"],
     "source": domain((values[p]["source"] or {}).get("url"))} for p in STEP4_PATHS]}
assert any(v["value"] is None for v in step4["values"]), "step 4 must show one unknown value"

# ---- #today figures, counted from the build output
adapted = {a["object"] for a in report["adapters"] if a["status"] == "ok"}
def complete(r):
    return (r["geometry"]["status"] == "built" and len(r["ports"]) > 0
            and any(c.get("status") == "pass" for c in r["roles"]) and r["id"] in adapted)
today = {
    "objects": catalog["counts"]["objects"],
    "complete": sum(complete(r) for r in records.values()),
    "reviewed": sum(r["review_status"] != "draft" for r in records.values()),
    "how": {
        "objects": "catalog.json counts.objects",
        "complete": "records with geometry.status built, at least one port, a role that passes, and an adapter with status ok in build-report.json",
        "reviewed": "records whose review_status is not draft",
    },
}

data = {
    "source": {"repository": catalog["repository"], "commit": git("rev-parse", "--short", "HEAD"),
               "version": catalog["scavenger_version"], "catalog_hash": catalog["catalog_hash"],
               "disclaimer": catalog["disclaimer"]},
    "step1": step1, "step2": step2, "step3": step3, "step4": step4, "today": today,
}
(OUT / "scavenger.json").write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
size = sum(f.stat().st_size for f in FILES.rglob("*") if f.is_file())
print(f"wrote scavenger.json and {len(copied)} files ({size // 1024} KB) from Scavenger {data['source']['commit']}, "
      f"catalog {catalog['catalog_hash'][:19]}; today = {today['objects']} objects, {today['complete']} complete, {today['reviewed']} reviewed")
