"""Render lab5/backlog/task-breakdown-draft.csv into a Markdown review page grouped by Epic/Story.

Usage: python3 -I lab5/scripts/render-task-breakdown-review.py <repo-root>
"""
import collections
import csv
import pathlib
import re
import sys

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
rows = list(csv.DictReader(open(root / "lab5/backlog/task-breakdown-draft.csv", encoding="utf-8")))
schedule = (root / "lab5/project/01_management/schedule.md").read_text(encoding="utf-8")
names = dict(re.findall(r"^\| (E-\d\d(?:-S\d\d)?) \| (?:Epic|Story) \| ([^|]+?) \|", schedule, re.M))

PHASE = {"basic-design": "基本設計", "development": "開発", "testing": "テスト"}


def totals(items):
    return len(items), sum(int(r["sp"]) for r in items), sum(int(r["hours"]) for r in items)


out = ["# LAB-5 · Bước 3 — Bản nháp tách task (chờ duyệt)", "",
       "> Sinh từ `task-breakdown-draft.csv` bằng `lab5/scripts/render-task-breakdown-review.py`. Không sửa tay.", ""]
n, sp, h = totals(rows)
out += [f"**Tổng:** {n} task · {sp} SP · {h} giờ", "", "| Epic | Task | SP | Giờ |", "|---|---|---|---|"]
by_epic = collections.defaultdict(list)
for r in rows:
    by_epic[r["wbs"][:4]].append(r)
for e in sorted(by_epic):
    out.append(f"| {e} {names.get(e, '')} | " + " | ".join(map(str, totals(by_epic[e]))) + " |")

out += ["", "## Hạng mục chịu ràng buộc nghiệp vụ đặc thù", "", "| Nhãn | Task | SP | Giờ |", "|---|---|---|---|"]
by_c = collections.defaultdict(list)
for r in rows:
    if r["constraint"]:
        by_c[r["constraint"]].append(r)
for c in sorted(by_c):
    out.append(f"| `{c}` | " + " | ".join(map(str, totals(by_c[c]))) + " |")

by_story = collections.defaultdict(list)
for r in rows:
    by_story[r["wbs"]].append(r)
for e in sorted(by_epic):
    out += ["", f"## {e} {names.get(e, '')}"]
    for s in sorted({r["wbs"] for r in by_epic[e]}):
        n, sp, h = totals(by_story[s])
        out += ["", f"### {s} {names.get(s, '')} — {n} task · {sp} SP · {h}h", "",
                "| Phase | Task | SP | Giờ | Owner | Nhãn | Căn cứ | Giả định |", "|---|---|---|---|---|---|---|---|"]
        for r in by_story[s]:
            out.append(f"| {PHASE[r['phase']]} | {r['title']} | {r['sp']} | {r['hours']} | {r['owner']} | "
                       f"{r['constraint']} | {r['refs']} | {r['assumption']} |")

(root / "lab5/backlog/task-breakdown-review.md").write_text("\n".join(out) + "\n", encoding="utf-8")
print("wrote lab5/backlog/task-breakdown-review.md")
