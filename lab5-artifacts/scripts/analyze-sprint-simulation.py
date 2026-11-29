"""Turn lab5/sprint/s3-simulation-events.csv into sprint metrics, a burndown SVG and a facts sheet.

Outputs (all regenerated, do not edit by hand):
  lab5/sprint/s3-burndown.svg       — remaining SWP per day vs ideal line
  lab5/sprint/s3-sprint-facts.md    — committed/done/carry-over, hours, blockers, per-person load
  lab5/sprint/s3-final-state.csv    — final status + actual hours per task (input for the GitHub sync)

Usage: python3 -I lab5/scripts/analyze-sprint-simulation.py <repo-root>
"""
import csv
import datetime
import pathlib
import sys

START = datetime.date(2026, 12, 7)
DAYS = 10
CAPACITY = {"Bình": 60, "Cường": 60, "Dung": 60, "Hà": 48}


def workday(n):
    """Day n (1..10) of the sprint, skipping weekends; day 0 = planning (sprint start)."""
    d, left = START, n - 1
    while left > 0:
        d += datetime.timedelta(days=1)
        if d.weekday() < 5:
            left -= 1
    return d


def burndown_svg(remaining, committed):
    w, h, pad = 640, 320, 48
    x = lambda i: pad + i * (w - 2 * pad) / DAYS
    y = lambda v: h - pad - v * (h - 2 * pad) / committed
    actual = " ".join(f"{x(i):.1f},{y(v):.1f}" for i, v in enumerate(remaining))
    grid = "".join(f'<line x1="{pad}" x2="{w - pad}" y1="{y(v):.1f}" y2="{y(v):.1f}" stroke="#ddd"/>'
                   f'<text x="{pad - 6}" y="{y(v) + 4:.1f}" font-size="11" text-anchor="end">{v}</text>'
                   for v in range(0, committed + 1, 10))
    ticks = "".join(f'<text x="{x(i):.1f}" y="{h - pad + 16}" font-size="11" text-anchor="middle">'
                    f'{"KH" if i == 0 else workday(i).strftime("%d/%m")}</text>' for i in range(DAYS + 1))
    dots = "".join(f'<circle cx="{x(i):.1f}" cy="{y(v):.1f}" r="3" fill="#d1495b"/>' for i, v in enumerate(remaining))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" font-family="sans-serif">
<rect width="100%" height="100%" fill="#fff"/>
<text x="{pad}" y="24" font-size="14" font-weight="bold">Burndown sprint S3 (07–18/12/2026) — SWP còn lại</text>
{grid}{ticks}
<line x1="{x(0)}" y1="{y(committed)}" x2="{x(DAYS)}" y2="{y(0)}" stroke="#8a8a8a" stroke-dasharray="6 4"/>
<polyline points="{actual}" fill="none" stroke="#d1495b" stroke-width="2.5"/>{dots}
<text x="{w - pad}" y="44" font-size="11" text-anchor="end" fill="#8a8a8a">- - - lý tưởng</text>
<text x="{w - pad}" y="60" font-size="11" text-anchor="end" fill="#d1495b">—— thực tế</text>
</svg>
'''


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    tasks = {r["tid"]: r for r in csv.DictReader(open(root / "lab5/backlog/task-breakdown-draft.csv", encoding="utf-8"))}
    events = list(csv.DictReader(open(root / "lab5/sprint/s3-simulation-events.csv", encoding="utf-8")))
    committed_ids = [e["tid"] for e in events if e["day"] == "0"]
    committed = sum(int(tasks[t]["swp"]) for t in committed_ids)
    final, done_day = {}, {}
    for e in events:
        final[e["tid"]] = e
        if e["status"] == "Done":
            done_day[e["tid"]] = int(e["day"])
    remaining = [committed - sum(int(tasks[t]["swp"]) for t, d in done_day.items() if d <= i) for i in range(DAYS + 1)]
    (root / "lab5/sprint/s3-burndown.svg").write_text(burndown_svg(remaining, committed), encoding="utf-8")

    with open(root / "lab5/sprint/s3-final-state.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["tid", "status", "actual_hours", "done_day"])
        for t in committed_ids:
            w.writerow([t, final[t]["status"], final[t]["actual_hours_cum"], done_day.get(t, "")])

    done = [t for t in committed_ids if t in done_day]
    carry = [t for t in committed_ids if t not in done_day]
    est_done = sum(int(tasks[t]["hours"]) for t in done)
    act_done = sum(int(final[t]["actual_hours_cum"]) for t in done)
    sp = lambda ids: sum(int(tasks[i]["swp"]) for i in ids)
    out = ["# Sprint S3 — số liệu (sinh tự động)", "",
           "> Từ `s3-simulation-events.csv` bằng `lab5/scripts/analyze-sprint-simulation.py`. **Dữ liệu giả lập.**", "",
           "| Chỉ số | Giá trị |", "|---|---|",
           f"| Cam kết | {len(committed_ids)} task · {committed} SWP · {sum(int(tasks[t]['hours']) for t in committed_ids)}h ước lượng |",
           f"| Hoàn thành | {len(done)} task · {sp(done)} SWP ({sp(done) * 100 // committed}%) |",
           f"| Chuyển sprint sau | {len(carry)} task · {sp(carry)} SWP |",
           f"| Giờ task đã xong | ước {est_done}h → thực tế {act_done}h (×{act_done / est_done:.2f}) |",
           f"| Giờ đã dùng toàn sprint | {sum(int(final[t]['actual_hours_cum']) for t in committed_ids)}h |", "",
           "## SWP còn lại theo ngày", "", "| Ngày | " + " | ".join(
               "KH" if i == 0 else workday(i).strftime("%d/%m") for i in range(DAYS + 1)) + " |",
           "|---" * (DAYS + 2) + "|", "| Thực tế | " + " | ".join(map(str, remaining)) + " |",
           "| Lý tưởng | " + " | ".join(f"{committed * (1 - i / DAYS):.0f}" for i in range(DAYS + 1)) + " |", "",
           "## Trạng thái cuối sprint", "", "| Task | Người | SWP | Ước | Thực tế | Trạng thái | Ràng buộc | Ghi chú cuối |",
           "|---|---|---|---|---|---|---|---|"]
    for t in committed_ids:
        r, e = tasks[t], final[t]
        note = next((x["note"] for x in reversed(events) if x["tid"] == t and x["note"]), "")
        out.append(f"| {t} {r['title'][:60]} | {r['owner']} | {r['swp']} | {r['hours']} | {e['actual_hours_cum']} | "
                   f"{e['status']} | {r['constraint'].replace('constraint:', '')} | {note} |")
    out += ["", "## Tải theo người", "", "| Người | Giờ cam kết | Giờ đã dùng | Năng lực | Mức dùng |", "|---|---|---|---|---|"]
    for p, cap in CAPACITY.items():
        ids = [t for t in committed_ids if tasks[t]["owner"] == p]
        used = sum(int(final[t]["actual_hours_cum"]) for t in ids)
        out.append(f"| {p} | {sum(int(tasks[t]['hours']) for t in ids)} | {used} | {cap} | {used * 100 // cap}% |")
    blocked = [e for e in events if e["status"] == "Blocked"]
    out += ["", "## Sự kiện chặn", "", *[f"- Ngày {e['day']} ({workday(int(e['day'])):%d/%m}) {e['tid']}: {e['note']}"
                                         for e in blocked]]
    (root / "lab5/sprint/s3-sprint-facts.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"committed {committed} SWP, done {sp(done)} SWP, carry {sp(carry)} SWP, remaining by day {remaining}")
    print(f"hours done tasks: est {est_done} actual {act_done}")


if __name__ == "__main__":
    main()
