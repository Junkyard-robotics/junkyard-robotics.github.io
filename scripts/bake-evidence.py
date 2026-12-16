"""Compute the two evidence blocks of more.html#evidence from a full Junkyard-library build.

Usage, from this repository (after `uv run junkyard build` in the library checkout):

    uv run --project /path/to/Junkyard-library python scripts/bake-evidence.py /path/to/Junkyard-library

Writes public/data/evidence.json. The page shows what this file says, whatever it says.

Block 1, "How good are the 156 records?", counts over every published record:
  - pass all automatic motion checks: every gate of the record passed;
  - compared with a textbook formula: the record's `checks` list is not empty;
  - complete record: README text with all seven sections, every parameter with a range,
    and computed values;
  - reviewed by a person: `review_status` is `reviewed`.

Block 2, "How good is the search?", on the library's held-out questions
(benchmarks/need_to_mechanism_held_out.yaml): needs written from the mechanism names by an author
who did not see the search code, never used to tune the search. Questions whose `expect` list is
empty have no answer in the library. Three ways to rank, each scored by where the first expected
mechanism lands (first, top 3, top 10):
  - random choice: the exact expected score of a uniformly random ranking of all records,
    1 - C(N - m, k) / C(N, k) for m expected mechanisms among N, averaged over the questions;
  - keyword search: Okapi BM25 (k1 = 1.2, b = 0.75) over each record's name, English aliases,
    summary and README text, lowercased words of two letters or more, no stemming;
  - Junkyard search: the library's own `search_mechanisms`, scored by its own benchmark code
    (junkyard.benchmark.run_text), with limit 10.
Each score has a 95 % Wilson interval. The share of no-answer needs whose first Junkyard result is
marked `weak` is reported too, and the rate at which a first result labelled strong, partial or weak
was right.
"""

from __future__ import annotations

import datetime as dt
import json
import math
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

import yaml
from junkyard.api import Library
from junkyard.benchmark import run_text

OUT = Path(__file__).resolve().parent.parent / "public" / "data" / "evidence.json"
SECTIONS = ["What it does", "How it works", "Typical uses", "Choosing parameters", "Strengths", "Watch out for", "Alternatives"]
WORD = re.compile(r"[a-z0-9]{2,}")


def wilson(hits: int, n: int, z: float = 1.96) -> list[float]:
    if not n:
        return [None, None]
    p = hits / n
    centre = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [round(100 * (centre - half), 1), round(100 * (centre + half), 1)]


def scores(ranks: list[int | None]) -> dict:
    n = len(ranks)
    out = {}
    for k, name in [(1, "first"), (3, "top3"), (10, "top10")]:
        hits = sum(1 for r in ranks if r is not None and r <= k)
        out[name] = {"percent": round(100 * hits / n, 1), "interval_95": wilson(hits, n)}
    return out


class BM25:
    def __init__(self, docs: dict[str, str], k1: float = 1.2, b: float = 0.75) -> None:
        self.k1, self.b = k1, b
        self.tf = {i: Counter(WORD.findall(t.lower())) for i, t in docs.items()}
        self.len = {i: sum(c.values()) for i, c in self.tf.items()}
        self.avg = sum(self.len.values()) / len(self.len)
        df = Counter(w for c in self.tf.values() for w in c)
        n = len(docs)
        self.idf = {w: math.log(1 + (n - f + 0.5) / (f + 0.5)) for w, f in df.items()}

    def rank(self, query: str) -> list[str]:
        q = WORD.findall(query.lower())
        def score(i: str) -> float:
            c, ln = self.tf[i], self.len[i]
            return sum(self.idf.get(w, 0) * c[w] * (self.k1 + 1) / (c[w] + self.k1 * (1 - self.b + self.b * ln / self.avg)) for w in q if w in c)
        return sorted(self.tf, key=lambda i: (-score(i), i))


def main() -> None:
    lib_root = Path(sys.argv[1]).resolve()
    commit = subprocess.run(["git", "-C", str(lib_root), "rev-parse", "--short", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    library = Library(lib_root)
    docs = {i: library.get_mechanism(i) for i in sorted(library.documents)}
    n = len(docs)

    # ---- block 1 ----
    def complete(d: dict) -> bool:
        text_ok = all((d.get("readme") or {}).get(s) for s in SECTIONS)
        params_ok = all(p.get("range") and len(p["range"]) == 2 for p in d.get("params", []))
        return bool(text_ok and params_ok and d.get("computed"))
    quality = {
        "record_count": n,
        "all_checks_passed_count": sum(1 for d in docs.values() if d.get("gates") and all(g["passed"] for g in d["gates"])),
        "textbook_formula_count": sum(1 for d in docs.values() if d.get("checks")),
        "complete_count": sum(1 for d in docs.values() if complete(d)),
        "reviewed_count": sum(1 for d in docs.values() if d.get("review_status") == "reviewed"),
    }

    # ---- block 2 ----
    qfile = lib_root / "benchmarks" / "need_to_mechanism_held_out.yaml"
    questions = yaml.safe_load(qfile.read_text(encoding="utf-8"))["questions"]
    junk = run_text(library, qfile)
    asked = [r for r in junk["questions"] if "rank" in r]
    expect_of = {r["n"]: r["expect"] for r in asked}
    texts = {i: " ".join([d["canonical_name"], " ".join((d.get("aliases") or {}).get("en", [])), d.get("summary", ""), " ".join((d.get("readme") or {}).values())]) for i, d in docs.items()}
    bm25 = BM25(texts)
    kw_ranks = []
    for r in asked:
        order = bm25.rank(questions[r["n"] - 1]["need"])[:10]
        kw_ranks.append(next((k for k, i in enumerate(order, 1) if i in expect_of[r["n"]]), None))
    rnd = {}
    for k, name in [(1, "first"), (3, "top3"), (10, "top10")]:
        p = sum(1 - math.comb(n - len(expect_of[r["n"]]), k) / math.comb(n, k) for r in asked) / len(asked)
        rnd[name] = {"percent": round(100 * p, 1), "interval_95": None}
    s = junk["summary"]
    search = {
        "question_count": s["asked_count"],
        "no_answer_count": s["out_of_scope_count"],
        "skipped_count": s["skipped_count"],
        "random": rnd,
        "keyword": scores(kw_ranks),
        "junkyard": scores([r["rank"] for r in asked]),
        "no_answer_flagged_weak_percent": s["out_of_scope_flagged_percent"],
        "first_answer_by_match": s["first_answer_by_match"],
    }
    first_any = library.search_mechanisms("", limit=1)
    out = {
        "about": "Computed by scripts/bake-evidence.py from a full Junkyard-library build. Do not edit by hand.",
        "computed_on": dt.date.today().isoformat(),
        "library": {"version": first_any.get("library_version"), "commit": commit, "catalog_hash": first_any.get("catalog_hash")},
        "records": quality,
        "search": search,
    }
    OUT.write_text(json.dumps(out, indent=1) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
