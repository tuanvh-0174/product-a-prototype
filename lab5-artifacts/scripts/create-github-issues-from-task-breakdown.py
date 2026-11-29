"""Create (or update) GitHub Issues from lab5/backlog/task-breakdown-draft.csv and sync task-list.md rows.

Idempotent: tasks already in lab5/backlog/issue-map.csv are skipped, unless --update is given,
in which case their title/body/labels are rewritten from the CSV.

Usage:
  python3 -I lab5/scripts/create-github-issues-from-task-breakdown.py <repo-root> [--wbs E-07-S05 ...] [--update] [--dry-run]
"""
import argparse
import csv
import datetime
import pathlib
import subprocess
import time

REPO = "tuanvh-0174/product-a-prototype"
ASSIGNEE = "tuanvh-0174"
PHASE_VI = {"basic-design": "Thiết kế cơ bản", "development": "Phát triển", "testing": "Kiểm thử tích hợp (IT)"}
LABEL_COLORS = {
    "basic-design": "1d76db", "development": "5319e7", "testing": "d93f0b",
    "design": "c5def5", "be": "bfd4f2", "fe": "d4c5f9", "infra": "fef2c0", "test": "f9d0c4",
    "constraint:incentive": "b60205", "constraint:eligibility": "e99695",
    "constraint:rule-version": "fbca04", "constraint:day-lock": "0e8a16",
}
ACCEPTANCE = {
    "design": ["Viết đặc tả theo biểu mẫu chuẩn công ty (BM-2-901-50〜53), đặt đúng thư mục trong `lab4/specs`",
               "Phản ánh đủ các quy tắc (BR) và chức năng (F) ở mục Căn cứ; điểm chưa chốt ghi mã QA ở mục Giả định",
               "Được một người khác người viết review và duyệt"],
    "be": ["Migration / RPC làm đúng đặc tả xử lý và quy tắc ở mục Căn cứ",
           "Các gap G-xx ở mục Căn cứ đã được xử lý",
           "Có test RPC (luồng đúng, luồng lỗi, từ chối quyền); CI xanh",
           "PR được một người khác người làm review và duyệt"],
    "fe": ["Làm đúng field, validation, trạng thái, phân quyền hiển thị trong screen spec",
           "Có test E2E cho kịch bản chính; CI xanh",
           "PR được một người khác người làm review và duyệt"],
    "infra": ["Dựng lại được môi trường theo tài liệu hướng dẫn", "Không có secret nào trong repo",
              "Được một người khác người làm review và duyệt"],
    "test": ["Viết ca IT phủ đủ tiêu chí chấp nhận của story và chạy hết",
             "Ghi kết quả (đạt / không đạt, bằng chứng)", "Lỗi phát hiện được tạo thành issue"],
}
CONSTRAINT_AC = "[Ràng buộc đặc thù] Người review tự chạy các ca biên ghi trong đặc tả và xác nhận kết quả"
CONSTRAINT_AC_DESIGN = "[Ràng buộc đặc thù] Ca biên được ghi trong đặc tả kèm giá trị đầu vào và kết quả mong đợi (làm căn cứ viết test)"


def gh(*args, retries=4):
    """Run gh; on failure (e.g. secondary rate limit) back off and retry."""
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(1.5)  # pace content creation to stay under GitHub's secondary rate limit
            return p.stdout.strip()
        print(f"gh failed (attempt {attempt + 1}): {p.stderr.strip()[:200]}", flush=True)
        time.sleep(30 * (attempt + 1))
    raise RuntimeError("gh failed after retries: " + " ".join(args[:3]))


def story_names(root):
    path = root / "lab5/backlog/story-names-vi.csv"
    return {r["wbs"]: r["name_vi"] for r in csv.DictReader(open(path, encoding="utf-8"))}


def story_acceptance(root):
    path = root / "lab5/backlog/story-acceptance-criteria-vi.csv"
    return list(csv.DictReader(open(path, encoding="utf-8"))) if path.exists() else []


def body(r, story, stories_dir, story_acs):
    story_files = list(stories_dir.glob(f"story-{r['wbs']}-*.md"))
    story_link = f"`project/01_management/stories/{story_files[0].name}`" if story_files else "(chưa có tài liệu story chi tiết)"
    extra = CONSTRAINT_AC_DESIGN if r["layer"] == "design" else CONSTRAINT_AC
    ac = ACCEPTANCE[r["layer"]] + ([extra] if r["constraint"] else [])
    refs = "\n".join(f"- {x.strip()}" for x in r["refs"].split(";") if x.strip()) or "- function-list.md"
    lines = [
        "## Tóm tắt", r["title"], "",
        "## Liên kết WBS", f"- Mã task: {r['tid']}", f"- WBS: {r['wbs']} — {story}",
        f"- Story chi tiết: {story_link}", f"- Phase: {PHASE_VI[r['phase']]}", "",
        "## Ước lượng", f"- SWP (đã review bằng tkm:sun-estimate): {r['swp']}",
        f"- Giờ ước lượng: {r['hours']}" + (f" (ước lại theo quy tắc nhất quán giờ/SWP; ban đầu {r['hours_initial']}h)"
                                           if r.get("hours_initial") and r["hours_initial"] != r["hours"] else ""),
        f"- Người làm (giả lập): {r['owner']}", "",
        "## Phạm vi", f"Chỉ phần ghi ở tên task, thuộc story {r['wbs']}.", "",
        "## Tiêu chí chấp nhận", *[f"- [ ] {x}" for x in ac], "",
    ]
    own = [a for a in story_acs if a["wbs"] == r["wbs"] and (r["layer"] == "test" or r["tid"] in a["tids"].split(";"))]
    if own:
        scope = "toàn bộ tiêu chí của story" if r["layer"] == "test" else "các tiêu chí của story mà task này phải đáp ứng"
        lines += [f"## Tiêu chí của story ({scope})", *[f"- [ ] {a['ac']}: {a['text_vi']}" for a in own], ""]
    lines += [
        "## Căn cứ", refs, "- schedule.md (WBS), function-list.md", "- lab4/specs (bộ thiết kế chi tiết)",
    ]
    if r["assumption"]:
        lines += ["", "## Giả định / điểm chưa chốt", f"- {r['assumption']} — đang chờ trả lời; có thể phải ước lượng lại"]
    terms = [t.strip() for t in r["terms_ja"].split(";") if t.strip()]
    for a in own:
        terms += [t.strip() for t in a["terms_ja"].split(";") if t.strip() and t.strip() not in terms]
    if terms:
        lines += ["", "## Thuật ngữ (đối chiếu tài liệu khách)", *[f"- {t}" for t in terms]]
    return "\n".join(lines) + "\n"


def write_map(path, done):
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(["tid", "url"])
        w.writerows(sorted(done.items()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("root")
    ap.add_argument("--wbs", nargs="*")
    ap.add_argument("--update", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    root = pathlib.Path(a.root)
    rows = list(csv.DictReader(open(root / "lab5/backlog/task-breakdown-draft.csv", encoding="utf-8")))
    if a.wbs:
        rows = [r for r in rows if r["wbs"] in a.wbs]
    mgmt = root / "lab5/project/01_management"
    names = story_names(root)
    story_acs = story_acceptance(root)
    map_path = root / "lab5/backlog/issue-map.csv"
    done = {m["tid"]: m["url"] for m in csv.DictReader(open(map_path, encoding="utf-8"))} if map_path.exists() else {}

    if not a.dry_run:
        for name, color in LABEL_COLORS.items():
            subprocess.run(["gh", "label", "create", name, "--repo", REPO, "--color", color, "--force"],
                           capture_output=True, text=True)

    touched = []
    for r in rows:
        labels = [r["phase"], r["layer"]] + ([r["constraint"]] if r["constraint"] else [])
        text = body(r, names.get(r["wbs"], ""), mgmt / "stories", story_acs)
        if a.dry_run:
            print(f"--- {r['tid']} [{', '.join(labels)}] {r['title']}\n{text}")
            continue
        if r["tid"] in done:
            if not a.update:
                print("skip (exists)", r["tid"], done[r["tid"]])
                continue
            gh("issue", "edit", done[r["tid"]], "--title", r["title"], "--body", text, "--add-label", ",".join(labels))
            print("updated", r["tid"], done[r["tid"]])
        else:
            # A create whose response was lost may still have succeeded server-side: look it up first.
            found = gh("issue", "list", "--repo", REPO, "--state", "all", "--search", f'"{r["tid"]}" in:body',
                       "--json", "url,title", "-q", f'.[] | select(.title == "{r["title"]}") | .url').split("\n")[0]
            done[r["tid"]] = found or gh("issue", "create", "--repo", REPO, "--title", r["title"], "--body", text,
                                "--label", ",".join(labels), "--assignee", ASSIGNEE)
            write_map(map_path, done)
            print("created", r["tid"], done[r["tid"]], flush=True)
        touched.append((r, done[r["tid"]]))

    if touched:
        sync_task_list(mgmt / "task-list.md", touched)


def sync_task_list(path, touched):
    """Insert or rewrite one task-list.md row per touched task (keeps existing status/dates)."""
    lines = path.read_text(encoding="utf-8").split("\n")
    today = datetime.date.today().isoformat()
    end = lines.index("## 2. Status Definitions") - 1
    while lines[end].strip() == "":
        end -= 1
    for r, url in touched:
        comment = f"SWP {r['swp']} / {r['hours']}h; nhãn: {r['phase']}" + (f", {r['constraint']}" if r["constraint"] else "")
        idx = next((i for i, l in enumerate(lines) if l.startswith(f"| {r['tid']} |")), None)
        if idx is None:
            lines.insert(end + 1, f"| {r['tid']} | {url} | {r['title']} | {r['wbs']} | {r['owner']} (giả lập) | "
                                  f"Not started | | | {today} | {comment} |")
            end += 1
        else:
            cells = [c.strip() for c in lines[idx].split("|")[1:-1]]
            sprint_note = cells[9].split("SP ", 1)[0] if cells[9].startswith("Sprint:") else ""
            sprint_note = sprint_note.replace("SW", "") if sprint_note.endswith("SW") else sprint_note
            cells[2], cells[4], cells[8], cells[9] = r["title"], f"{r['owner']} (giả lập)", today, sprint_note + comment
            lines[idx] = "| " + " | ".join(cells) + " |"
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"task-list.md: synced {len(touched)} rows")


if __name__ == "__main__":
    main()
