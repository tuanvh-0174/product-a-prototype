"""Consistency rule for hours: keep direct per-issue hour estimates, re-estimate outliers from reviewed SWP.

Rule (estimate.md §3): ratio = hours / SWP. A task whose ratio lies outside [0.5×, 2×] of the backlog median is
re-estimated as round(SWP × median), capped at the 16h task ceiling. The original value is kept in `hours_initial`.
The median is computed once from the direct estimates (before any change) and stored in lab5/backlog/hours-rule.json
so re-runs are stable. Also writes the new "Giờ ước lượng" value onto Project #5 for every changed task.

Usage: python3 -I lab5/scripts/reconcile-estimated-hours-with-swp.py <repo-root>
"""
import csv
import json
import pathlib
import statistics
import subprocess
import sys
import time

OWNER = "tuanvh-0174"
CEILING = 16


def gh(*args, retries=4):
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(0.7)
            return p.stdout.strip()
        time.sleep(20 * (attempt + 1))
    raise RuntimeError("gh failed: " + " ".join(args[:3]))


def main():
    root = pathlib.Path(sys.argv[1])
    path = root / "lab5/backlog/task-breakdown-draft.csv"
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    for r in rows:
        r.setdefault("hours_initial", "")
        if not r["hours_initial"]:
            r["hours_initial"] = r["hours"]
    rule_path = root / "lab5/backlog/hours-rule.json"
    if rule_path.exists():
        median = json.loads(rule_path.read_text())["median_hours_per_swp"]
    else:
        median = round(statistics.median(int(r["hours_initial"]) / int(r["swp"]) for r in rows), 2)
        rule_path.write_text(json.dumps({"median_hours_per_swp": median, "band": [0.5, 2.0], "ceiling_hours": CEILING},
                                        indent=2) + "\n")
    changed = []
    for r in rows:
        ratio = int(r["hours_initial"]) / int(r["swp"])
        if ratio < 0.5 * median or ratio > 2 * median:
            new = min(round(int(r["swp"]) * median), CEILING)
            if str(new) != r["hours"]:
                changed.append((r["tid"], r["hours"], new))
            r["hours"] = str(new)
        else:
            r["hours"] = r["hours_initial"]
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f"median {median} h/SWP; changed {len(changed)} tasks: {changed}")

    if not changed:
        return
    proj = json.loads((root / "lab5/backlog/github-project.json").read_text())
    url = {m["tid"]: m["url"] for m in csv.DictReader(open(root / "lab5/backlog/issue-map.csv", encoding="utf-8"))}
    q = 'query($p:ID!){node(id:$p){... on ProjectV2{fields(first:50){nodes{... on ProjectV2FieldCommon{id name}}}}}}'
    fid = next(f["id"] for f in json.loads(gh("api", "graphql", "-f", f"query={q}", "-f", f"p={proj['id']}"))
               ["data"]["node"]["fields"]["nodes"] if f.get("name") == "Giờ ước lượng")
    items = json.loads(gh("project", "item-list", str(proj["number"]), "--owner", OWNER, "--limit", "400", "--format", "json"))
    item_of = {i["content"]["url"]: i["id"] for i in items["items"] if i.get("content", {}).get("url")}
    muts = [f'updateProjectV2ItemFieldValue(input:{{projectId:"{proj["id"]}",itemId:"{item_of[url[t]]}",'
            f'fieldId:"{fid}",value:{{number:{h}}}}}){{clientMutationId}}' for t, _, h in changed]
    for i in range(0, len(muts), 10):
        gh("api", "graphql", "-f", "query=mutation{" + " ".join(f"m{j}: {m}" for j, m in enumerate(muts[i:i + 10])) + "}")
    print(f"Project: updated Giờ ước lượng for {len(muts)} items")


if __name__ == "__main__":
    main()
