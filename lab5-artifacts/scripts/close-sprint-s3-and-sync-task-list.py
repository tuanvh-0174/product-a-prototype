"""Close simulated sprint S3 on Project #5 and sync task-list.md (status / start / end dates) with the sprint log.

- Unfinished S3 tasks STAY in Sprint S3 with their real status (evidence for reviewers); a comment states
  they will be handled in S4.
- The 6 M-03 design tasks that were never planned are put in Sprint S4 (Todo).

Idempotent: field writes are absolute; the closing comment is created once and edited in place on re-runs.

Usage: python3 -I lab5/scripts/close-sprint-s3-and-sync-task-list.py <repo-root>
"""
import csv
import datetime
import json
import pathlib
import subprocess
import sys
import time

OWNER = "tuanvh-0174"
START = datetime.date(2026, 12, 7)
M03_UNSCHEDULED = ["T-068", "T-079", "T-083", "T-092", "T-099", "T-100"]  # see sprint-s3-report-verification.md V-4
STATUS_TO_LIST = {"Todo": "Not started", "In progress": "In progress", "In review": "In review",
                  "Blocked": "On hold", "Done": "Done"}


def gh(*args, retries=4):
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(0.8)
            return p.stdout.strip()
        print(f"gh failed ({attempt + 1}): {p.stderr.strip()[:200]}", flush=True)
        time.sleep(20 * (attempt + 1))
    raise RuntimeError("gh failed: " + " ".join(args[:3]))


def workday(n):
    d, left = START, max(n - 1, 0)
    while left:
        d += datetime.timedelta(days=1)
        left -= d.weekday() < 5
    return d


def read_csv(path):
    return list(csv.DictReader(open(path, encoding="utf-8")))


def carry_over(root, final, url):
    proj = json.loads((root / "lab5/backlog/github-project.json").read_text())
    q = """query($p:ID!){node(id:$p){... on ProjectV2{fields(first:50){nodes{
      ... on ProjectV2FieldCommon{id name}
      ... on ProjectV2SingleSelectField{options{id name}}
      ... on ProjectV2IterationField{configuration{iterations{id title}}}}}}}}"""
    nodes = json.loads(gh("api", "graphql", "-f", f"query={q}", "-f", f"p={proj['id']}"))["data"]["node"]["fields"]["nodes"]
    f = {x["name"]: x for x in nodes if "name" in x}
    s4 = next(i["id"] for i in f["Sprint"]["configuration"]["iterations"] if i["title"] == "S4")
    todo = next(o["id"] for o in f["Status"]["options"] if o["name"] == "Todo")
    items = json.loads(gh("project", "item-list", str(proj["number"]), "--owner", OWNER, "--limit", "400", "--format", "json"))
    item_of = {i["content"]["url"]: i["id"] for i in items["items"] if i.get("content", {}).get("url")}

    s3 = next(i["id"] for i in f["Sprint"]["configuration"]["iterations"] if i["title"] == "S3")
    carried = [r["tid"] for r in final if r["status"] != "Done"]
    muts = []
    for tid in carried + M03_UNSCHEDULED:
        base = f'projectId:"{proj["id"]}",itemId:"{item_of[url[tid]]}"'
        sprint = s4 if tid in M03_UNSCHEDULED else s3
        muts.append(f'updateProjectV2ItemFieldValue(input:{{{base},fieldId:"{f["Sprint"]["id"]}",'
                    f'value:{{iterationId:"{sprint}"}}}}){{clientMutationId}}')
        if tid in M03_UNSCHEDULED:
            muts.append(f'updateProjectV2ItemFieldValue(input:{{{base},fieldId:"{f["Status"]["id"]}",'
                        f'value:{{singleSelectOptionId:"{todo}"}}}}){{clientMutationId}}')
    gh("api", "graphql", "-f", "query=mutation{" + " ".join(f"m{j}: {m}" for j, m in enumerate(muts)) + "}")
    print(f"kept in S3: {len(carried)} unfinished; put in S4: {len(M03_UNSCHEDULED)} M-03 tasks", flush=True)

    prefix = "**[Đóng sprint giả lập S3 · 18/12/2026]**"
    repo = url[carried[0]].split("/issues/")[0].replace("https://github.com/", "")
    for tid in carried + M03_UNSCHEDULED:
        why = ("Chưa xong trong S3 — **giữ ở Sprint S3 trên board** với trạng thái thật để làm bằng chứng tiến độ; "
               "phần còn lại được lập kế hoạch xử lý ở S4 (xem báo cáo sprint S3)." if tid in carried else
               "Thiết kế thuộc phạm vi duyệt M-03 nhưng chưa từng được lập lịch (lỗi lập kế hoạch S3) — "
               "đưa vào S4, ưu tiên cao, nộp khách trước 08/01/2027.")
        body = f"{prefix} {why}"
        num = url[tid].rsplit("/", 1)[1]
        existing = json.loads(gh("api", f"repos/{repo}/issues/{num}/comments",
                                 "-q", f'[.[] | select(.body | startswith("{prefix}")) | {{id, body}}]'))
        if not existing:
            gh("issue", "comment", url[tid], "--body", body)
        elif existing[0]["body"] != body:
            gh("api", "-X", "PATCH", f"repos/{repo}/issues/comments/{existing[0]['id']}", "-f", f"body={body}")
    return carried


def sync_task_list(root, final):
    events = read_csv(root / "lab5/sprint/s3-simulation-events.csv")
    started = {}
    for e in events:
        if e["status"] != "Todo" and e["tid"] not in started:
            started[e["tid"]] = workday(int(e["day"])).isoformat()
    path = root / "lab5/project/01_management/task-list.md"
    lines = path.read_text(encoding="utf-8").split("\n")
    by_tid = {r["tid"]: r for r in final}
    changed = 0
    for i, line in enumerate(lines):
        cells = [c.strip() for c in line.split("|")[1:-1]] if line.startswith("| T-") else None
        if not cells or cells[0] not in by_tid:
            continue
        r = by_tid[cells[0]]
        cells[5] = STATUS_TO_LIST[r["status"]]
        cells[6] = started.get(r["tid"], "")
        cells[7] = workday(int(r["done_day"])).isoformat() if r["done_day"] else ""
        cells[8] = "2026-12-18"
        sprint = "S3" if r["status"] == "Done" else "S3 (chưa xong, xử lý tiếp ở S4)"
        rest = cells[9][cells[9].index("SWP "):] if "SWP " in cells[9] else cells[9]
        cells[9] = f"Sprint: {sprint}; giờ thực tế {r['actual_hours']}h; " + rest
        lines[i] = "| " + " | ".join(cells) + " |"
        changed += 1
    text = "\n".join(lines).rstrip("\n")
    note = "| 2026-12-18 | pm-create-tasks skill (LAB-5, sprint giả lập) |"
    if note not in text:
        text += (f"\n{note} Đóng sprint S3: cập nhật trạng thái / ngày bắt đầu / ngày kết thúc của 27 task theo "
                 "nhật ký sprint (16 Done; 11 task chưa xong giữ ở S3 làm bằng chứng, xử lý tiếp ở S4); thêm T-068, T-079, T-083, T-092, T-099, T-100 vào S4 (M-03) |")
    path.write_text(text + "\n", encoding="utf-8")
    print(f"task-list.md: updated {changed} rows", flush=True)


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    final = read_csv(root / "lab5/sprint/s3-final-state.csv")
    url = {m["tid"]: m["url"] for m in read_csv(root / "lab5/backlog/issue-map.csv")}
    carry_over(root, final, url)
    sync_task_list(root, final)


if __name__ == "__main__":
    main()
