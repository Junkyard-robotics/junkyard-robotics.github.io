"""Bakes real library output for the site. Run inside a Junkyard-library checkout:

    cd /path/to/Junkyard-library && uv run python /path/to/site/scripts/bake-library-extras.py /path/to/site

Writes public/data/fourbar-sweep.json (the crank-rocker four-bar solved by the library's own
kinematics core at 16 crank lengths, for the "Change a parameter" slider) and
public/data/brick-jansen.json (the Jansen leg's source record, its published record and its gate
results, for "Inside a real brick"). Nothing here is computed by the site.
"""

import json
import math
import subprocess
import sys
from pathlib import Path

from junkyard.build.mechanism import build_variant
from junkyard.catalog import load_catalog

ROOT = Path.cwd()
SITE = Path(sys.argv[1])
OUT = SITE / "public" / "data"
rev = subprocess.run(["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, cwd=ROOT).stdout.strip()
catalog = load_catalog(ROOT)


def r(x, n=3):
    return round(float(x), n)


# ---- 1. four-bar sweep ----
FB = "linkage.four_bar_crank_rocker"
entry = catalog[FB]
rec = entry.record
defaults = rec.defaults()
crank = next(p for p in rec.params if p.name == "crank_mm")
lo, hi = crank.range
STEPS = 16
steps = []
for k in range(STEPS):
    value = lo + (hi - lo) * k / (STEPS - 1)
    v = build_variant(entry, f"crank_{k}", {"crank_mm": value}, True)
    res = v.result
    params = v.params
    inputs = res.solution.inputs[:, 0]
    rocker = res.series["rocker_angle_deg"]
    trace = res.traces["coupler_point"]
    b0 = res.system.point("B")  # the driver counts from the crank's drawn position
    a0 = math.atan2(b0[1], b0[0])
    frames = []
    for i in range(0, len(inputs), 2):  # every other solved frame keeps the file small
        th = a0 + math.radians(inputs[i])
        b = (params["crank_mm"] * math.cos(th), params["crank_mm"] * math.sin(th))
        ph = math.radians(rocker[i])
        c = (params["ground_mm"] + params["rocker_mm"] * math.cos(ph), params["rocker_mm"] * math.sin(ph))
        frames.append([r(b[0], 2), r(b[1], 2), r(c[0], 2), r(c[1], 2), r(trace[i][0], 2), r(trace[i][1], 2)])
    steps.append({
        "crank_mm": r(value, 2),
        "passed": v.passed,
        "gates": [{"gate": g.gate, "passed": g.passed} for g in v.gates],
        "rocker_min_deg": r(res.computed["outputs"]["rocker_angle_deg"]["min"], 2),
        "rocker_max_deg": r(res.computed["outputs"]["rocker_angle_deg"]["max"], 2),
        "coupler_curve": [[r(x, 2), r(y, 2)] for x, y in trace],
        "frames": frames,
    })
sweep = {
    "recorded_from": f"Junkyard-library at {rev}",
    "mechanism": FB,
    "canonical_name": rec.canonical_name,
    "call": "simulate_mechanism(id, params={crank_mm: …}, trajectory=true)",
    "params": {k: v for k, v in defaults.items()},
    "slider": {"name": "crank_mm", "unit": "mm", "range": [lo, hi], "description": crank.description},
    "frame_layout": ["Bx", "By", "Cx", "Cy", "Px", "Py"],
    "steps": steps,
}
(OUT / "fourbar-sweep.json").write_text(json.dumps(sweep, separators=(",", ":")))

# ---- 2. one real brick: the Jansen leg ----
JL = "linkage.jansen_leg"
src_dir = ROOT / "mechanisms" / "linkage" / "jansen_leg"
v = build_variant(catalog[JL], "default", {}, True)
brick = {
    "recorded_from": f"Junkyard-library at {rev}",
    "id": JL,
    "source_path": "mechanisms/linkage/jansen_leg/mechanism.yaml",
    "source_url": f"https://github.com/Junkyard-robotics/Junkyard-library/blob/main/mechanisms/linkage/jansen_leg/mechanism.yaml",
    "mechanism_yaml": (src_dir / "mechanism.yaml").read_text(),
    "gates": [g.to_dict() for g in v.gates],
    "gates_source": "https://github.com/Junkyard-robotics/Junkyard-library/blob/main/src/junkyard/kin/gates.py",
    "computed_outputs": {k: {kk: r(vv, 2) for kk, vv in o.items() if isinstance(vv, (int, float))} for k, o in v.result.computed["outputs"].items()},
}
(OUT / "brick-jansen.json").write_text(json.dumps(brick, indent=1))
print("ok", rev, len(steps), "steps;", sum(s["passed"] for s in steps), "pass all gates; jansen gates", [g.passed for g in v.gates])
