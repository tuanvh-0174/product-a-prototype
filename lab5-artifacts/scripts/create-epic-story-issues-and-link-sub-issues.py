"""Create Epic/Story issues from schedule.md and link the hierarchy as GitHub sub-issues.

Epic issue  ─┬─ Story issue ─┬─ Task issue (from issue-map.csv)
             │               └─ ...
Idempotent: epic/story issues are recorded in lab5/backlog/epic-story-issue-map.csv; existing
parent links are read from GitHub and skipped.

Usage: python3 -I lab5/scripts/create-epic-story-issues-and-link-sub-issues.py <repo-root>
"""
import csv
import json
import pathlib
import re
import subprocess
import sys
import time

OWNER, NAME = "tuanvh-0174", "product-a-prototype"
REPO = f"{OWNER}/{NAME}"
EPIC_VI = {
    "E-00": "Nền chung", "E-01": "Xác thực, tài khoản, danh mục nền", "E-02": "Quản lý người tham gia",
    "E-03": "Quản lý lô", "E-04": "Giao dịch (thoả thuận, đấu giá)", "E-05": "Đối soát, khoá ngày, điều chỉnh",
    "E-06": "Giao hàng", "E-07": "Quy định và tiền thưởng trả đủ đúng hạn", "E-08": "Thông báo",
    "E-09": "Báo cáo và xuất dữ liệu", "E-10": "Kiểm toán và bằng chứng",
    "E-11": "Ghi tạm khi mất mạng, chuyển đổi dữ liệu",
}


def gh(*args, retries=4):
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(1.0)
            return p.stdout.strip()
        print(f"gh failed ({attempt + 1}): {p.stderr.strip()[:200]}", flush=True)
        time.sleep(30 * (attempt + 1))
    raise RuntimeError("gh failed: " + " ".join(args[:3]))


def read_csv(path):
    return list(csv.DictReader(open(path, encoding="utf-8"))) if path.exists() else []


def schedule_rows(root):
    text = (root / "lab5/project/01_management/schedule.md").read_text(encoding="utf-8")
    pat = r"^\|\s*(E-\d\d(?:-S\d\d)?)\s*\|\s*(Epic|Story)\s*\|[^|]+\|([^|]*)\|\s*([\d-]+)\s*\|\s*([\d-]+)\s*\|[^|]*\|([^|]*)\|"
    return [dict(zip(("wbs", "kind", "fids", "start", "end", "deps"), (m[0], m[1], *map(str.strip, m[2:]))))
            for m in re.findall(pat, text, re.M)]


def priorities(root):
    text = (root / "lab5/project/02_requirements/function-list.md").read_text(encoding="utf-8")
    return {m[0]: m[1].strip() for m in re.findall(r"^\| (F-\d{3}) \|(?:[^|]*\|){3}\s*([^|]+?)\s*\|", text, re.M)}


def body(row, names, tasks, prio):
    if row["kind"] == "Epic":
        return "\n".join([f"## Epic {row['wbs']} — {EPIC_VI[row['wbs']]}", "",
                          f"- Thời gian (kế hoạch): {row['start']} → {row['end']}",
                          "- Các story con: xem mục **Sub-issues** bên dưới", "",
                          "Nguồn: `lab5/project/01_management/schedule.md` §3"]) + "\n"
    own = [t for t in tasks if t["wbs"] == row["wbs"]]
    sp, h = sum(int(t["sp"]) for t in own), sum(int(t["hours"]) for t in own)
    return "\n".join([
        f"## Story {row['wbs']} — {names[row['wbs']]}", "",
        f"- Chức năng: {row['fids'] or '— (nền chung)'} · Ưu tiên: {prio}",
        f"- Thời gian (kế hoạch, theo sprint): {row['start']} → {row['end']}",
        f"- Phụ thuộc: {row['deps'] or 'không'}",
        f"- Tổng ước lượng: {len(own)} task · {sp} SP · {h} giờ", "",
        "Story xong khi **mọi task con** (mục Sub-issues) đã đóng.", "",
        "Nguồn: `lab5/project/01_management/schedule.md` §3"]) + "\n"


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    rows = schedule_rows(root)
    names = {r["wbs"]: r["name_vi"] for r in read_csv(root / "lab5/backlog/story-names-vi.csv")}
    tasks = read_csv(root / "lab5/backlog/task-breakdown-draft.csv")
    task_url = {m["tid"]: m["url"] for m in read_csv(root / "lab5/backlog/issue-map.csv")}
    prio = priorities(root)
    map_path = root / "lab5/backlog/epic-story-issue-map.csv"
    es_url = {m["wbs"]: m["url"] for m in read_csv(map_path)}

    for label, color in (("epic", "3e4b9e"), ("story", "0052cc"), ("must", "d73a4a"), ("should", "a2eeef")):
        subprocess.run(["gh", "label", "create", label, "--repo", REPO, "--color", color, "--force"], capture_output=True)

    for r in rows:
        if r["wbs"] in es_url:
            continue
        if r["kind"] == "Epic":
            title, label = f"[Epic] {r['wbs']} {EPIC_VI[r['wbs']]}", "epic"
            p = "must"
        else:
            title, label = f"[Story] {r['wbs']} {names[r['wbs']]}", "story"
            fids = re.findall(r"F-\d{3}", r["fids"])
            p = "must" if not fids or any(prio.get(f) == "must" for f in fids) else "should"
        es_url[r["wbs"]] = gh("issue", "create", "--repo", REPO, "--title", title, "--label", f"{label},{p}",
                              "--assignee", OWNER, "--body", body(r, names, tasks, p))
        with open(map_path, "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f)
            w.writerow(["wbs", "url"])
            w.writerows(sorted(es_url.items()))
        print("created", r["wbs"], es_url[r["wbs"]], flush=True)

    link_hierarchy(es_url, task_url, tasks)


def node_ids_and_parents():
    q = """query($o:String!,$n:String!,$c:String){repository(owner:$o,name:$n){issues(first:100,after:$c){
      pageInfo{hasNextPage endCursor} nodes{id url parent{url}}}}}"""
    ids, parent, cursor = {}, {}, None
    while True:
        args = ["api", "graphql", "-f", f"query={q}", "-f", f"o={OWNER}", "-f", f"n={NAME}"]
        if cursor:
            args += ["-f", f"c={cursor}"]
        page = json.loads(gh(*args))["data"]["repository"]["issues"]
        for n in page["nodes"]:
            ids[n["url"]] = n["id"]
            parent[n["url"]] = (n["parent"] or {}).get("url")
        if not page["pageInfo"]["hasNextPage"]:
            return ids, parent
        cursor = page["pageInfo"]["endCursor"]


def link_hierarchy(es_url, task_url, tasks):
    ids, parent = node_ids_and_parents()
    pairs = [(es_url[w[:4]], es_url[w]) for w in es_url if len(w) > 4]
    pairs += [(es_url[t["wbs"]], task_url[t["tid"]]) for t in tasks if t["tid"] in task_url]
    todo = [(p, c) for p, c in pairs if parent.get(c) != p]
    print(f"sub-issue links: {len(pairs)} total, {len(todo)} to add", flush=True)
    for i in range(0, len(todo), 20):  # batch 20 mutations per GraphQL request via aliases
        chunk = todo[i:i + 20]
        m = " ".join(f'a{j}: addSubIssue(input:{{issueId:"{ids[p]}", subIssueId:"{ids[c]}"}}){{clientMutationId}}'
                     for j, (p, c) in enumerate(chunk))
        gh("api", "graphql", "-f", f"query=mutation{{{m}}}")
        print(f"linked {i + len(chunk)}/{len(todo)}", flush=True)


if __name__ == "__main__":
    main()
