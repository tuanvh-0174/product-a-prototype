"""Push the simulated sprint S3 onto GitHub: Sprint/Status/actual-hours fields, event comments, close Done issues.

Inputs: lab5/sprint/s3-final-state.csv (from analyze-sprint-simulation.py), s3-simulation-events.csv,
lab5/backlog/issue-map.csv, lab5/backlog/github-project.json.
Idempotent: posted comments / closed issues are recorded in lab5/sprint/s3-github-sync-state.json.

Usage: python3 -I lab5/scripts/apply-sprint-simulation-to-github.py <repo-root>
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


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    proj = json.loads((root / "lab5/backlog/github-project.json").read_text())
    url = {m["tid"]: m["url"] for m in csv.DictReader(open(root / "lab5/backlog/issue-map.csv", encoding="utf-8"))}
    final = list(csv.DictReader(open(root / "lab5/sprint/s3-final-state.csv", encoding="utf-8")))
    events = [e for e in csv.DictReader(open(root / "lab5/sprint/s3-simulation-events.csv", encoding="utf-8"))
              if e["note"] and e["day"] != "0"]
    state_path = root / "lab5/sprint/s3-github-sync-state.json"
    state = json.loads(state_path.read_text()) if state_path.exists() else {"comments": [], "closed": []}

    q = """query($p:ID!){node(id:$p){... on ProjectV2{
      fields(first:50){nodes{... on ProjectV2FieldCommon{id name}
        ... on ProjectV2SingleSelectField{options{id name}}
        ... on ProjectV2IterationField{configuration{iterations{id title}}}}}}}}"""
    flds = json.loads(gh("api", "graphql", "-f", f"query={q}", "-f", f"p={proj['id']}"))["data"]["node"]["fields"]["nodes"]
    f = {x["name"]: x for x in flds if "name" in x}
    status_opt = {o["name"]: o["id"] for o in f["Status"]["options"]}
    s3 = next(i["id"] for i in f["Sprint"]["configuration"]["iterations"] if i["title"] == "S3")
    items = json.loads(gh("project", "item-list", str(proj["number"]), "--owner", OWNER, "--limit", "400", "--format", "json"))
    item_of = {i["content"]["url"]: i["id"] for i in items["items"] if i.get("content", {}).get("url")}

    def upd(item, field, value):
        return (f'updateProjectV2ItemFieldValue(input:{{projectId:"{proj["id"]}",itemId:"{item}",'
                f'fieldId:"{f[field]["id"]}",value:{{{value}}}}}){{clientMutationId}}')

    muts = []
    for r in final:
        item = item_of[url[r["tid"]]]
        muts.append(upd(item, "Sprint", f'iterationId:"{s3}"'))
        muts.append(upd(item, "Status", f'singleSelectOptionId:"{status_opt[r["status"]]}"'))
        if int(r["actual_hours"]):
            muts.append(upd(item, "Giờ thực tế", f"number:{r['actual_hours']}"))
    for i in range(0, len(muts), 25):
        m = " ".join(f"m{j}: {x}" for j, x in enumerate(muts[i:i + 25]))
        gh("api", "graphql", "-f", f"query=mutation{{{m}}}")
    print(f"fields set: {len(muts)}", flush=True)

    for e in events:
        key = f"{e['day']}|{e['tid']}|{e['status']}"
        if key in state["comments"]:
            continue
        body = (f"**[Sprint giả lập S3 · ngày {e['day']} ({workday(int(e['day'])):%d/%m/%Y})]** "
                f"Trạng thái → **{e['status']}** · giờ thực tế luỹ kế {e['actual_hours_cum']}h\n\n{e['note']}")
        gh("issue", "comment", url[e["tid"]], "--body", body)
        state["comments"].append(key)
        state_path.write_text(json.dumps(state, indent=1, ensure_ascii=False) + "\n")
    print(f"comments: {len(state['comments'])}", flush=True)

    for r in final:
        if r["status"] == "Done" and r["tid"] not in state["closed"]:
            gh("issue", "close", url[r["tid"]], "--reason", "completed", "--comment",
               f"Hoàn thành trong sprint giả lập S3 (ngày {r['done_day']}, {workday(int(r['done_day'])):%d/%m/%Y}). "
               f"Giờ thực tế {r['actual_hours']}h.")
            state["closed"].append(r["tid"])
            state_path.write_text(json.dumps(state, indent=1, ensure_ascii=False) + "\n")
    print(f"closed: {len(state['closed'])}", flush=True)


if __name__ == "__main__":
    main()
