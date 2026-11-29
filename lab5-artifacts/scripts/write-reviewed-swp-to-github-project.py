"""Write the reviewed SWP (from the sun-estimate HTML report payload) onto GitHub Project #5.

- Renames the number field "Story Points" to "SWP" (once) so the board has one point field holding reviewed SWP.
- Tasks get finalSWP; Story/Epic issues get their derived rollup (sum of children) from the same payload.
- Also writes `swp` into lab5/backlog/task-breakdown-draft.csv so docs and the board share one source.
Idempotent: values are absolute; the rename is skipped when "SWP" already exists.

Usage: python3 -I lab5/scripts/write-reviewed-swp-to-github-project.py <repo-root> <sun-estimate-report.html>
"""
import csv
import json
import pathlib
import re
import subprocess
import sys
import time

OWNER = "tuanvh-0174"


def gh(*args, retries=4):
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(0.7)
            return p.stdout.strip()
        print(f"gh failed ({attempt + 1}): {p.stderr.strip()[:200]}", flush=True)
        time.sleep(20 * (attempt + 1))
    raise RuntimeError("gh failed: " + " ".join(args[:3]))


def main():
    root, report = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    html = report.read_text(encoding="utf-8")
    payload = json.loads(re.search(r'<script id="report-data" type="application/json">(.*?)</script>', html, re.S).group(1))
    assert payload["run"]["calibrationStatus"] in ("accepted", "calibrated"), "report not reviewed"
    swp = {r["url"]: r["finalSWP"] for r in payload["issues"]}
    swp.update({r["url"]: r["finalSWP"] for r in payload["parents"] if r["finalSWP"] is not None})

    proj = json.loads((root / "lab5/backlog/github-project.json").read_text())
    q = 'query($p:ID!){node(id:$p){... on ProjectV2{fields(first:50){nodes{... on ProjectV2FieldCommon{id name}}}}}}'
    fields = {f["name"]: f["id"] for f in json.loads(gh("api", "graphql", "-f", f"query={q}", "-f", f"p={proj['id']}"))
              ["data"]["node"]["fields"]["nodes"] if "name" in f}
    if "SWP" not in fields:
        gh("api", "graphql", "-f", f'query=mutation{{updateProjectV2Field(input:{{fieldId:"{fields["Story Points"]}",'
                                   f'name:"SWP"}}){{clientMutationId}}}}')
        fields["SWP"] = fields.pop("Story Points")
        print("renamed field Story Points -> SWP", flush=True)

    items = json.loads(gh("project", "item-list", str(proj["number"]), "--owner", OWNER, "--limit", "400", "--format", "json"))
    item_of = {i["content"]["url"]: i["id"] for i in items["items"] if i.get("content", {}).get("url")}
    missing = [u for u in swp if u not in item_of]
    assert not missing, f"not on board: {missing[:3]}"
    muts = [f'updateProjectV2ItemFieldValue(input:{{projectId:"{proj["id"]}",itemId:"{item_of[u]}",'
            f'fieldId:"{fields["SWP"]}",value:{{number:{v}}}}}){{clientMutationId}}' for u, v in swp.items()]
    for i in range(0, len(muts), 10):
        gh("api", "graphql", "-f", "query=mutation{" + " ".join(f"m{j}: {m}" for j, m in enumerate(muts[i:i + 10])) + "}")
    print(f"SWP written: {len(muts)} items", flush=True)

    url_of = {m["tid"]: m["url"] for m in csv.DictReader(open(root / "lab5/backlog/issue-map.csv", encoding="utf-8"))}
    path = root / "lab5/backlog/task-breakdown-draft.csv"
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    for r in rows:
        r["swp"] = swp[url_of[r["tid"]]]
    with open(path, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    print(f"csv: swp column for {len(rows)} tasks, total {sum(int(r['swp']) for r in rows)}", flush=True)


if __name__ == "__main__":
    main()
