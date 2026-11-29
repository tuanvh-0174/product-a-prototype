"""Create the LAB-5 GitHub Project (v2), its custom fields, add every epic/story/task issue and fill field values.

Idempotent: reuses the project recorded in lab5/backlog/github-project.json, skips fields that already exist,
and re-adding an item returns the existing one. Field values are (re)written from the CSVs each run.

Usage: python3 -I lab5/scripts/setup-github-project-board.py <repo-root>
"""
import csv
import json
import pathlib
import subprocess
import sys
import time

OWNER, NAME = "tuanvh-0174", "product-a-prototype"
TITLE = "Product A — Backlog LAB-5"
STATUS = [("Backlog", "GRAY"), ("Todo", "BLUE"), ("In progress", "YELLOW"), ("In review", "PURPLE"),
          ("Done", "GREEN"), ("Blocked", "RED")]
SELECTS = {
    "Cấp": ["Epic", "Story", "Task"],
    "Epic": [f"E-{i:02d}" for i in range(12)],
    "Phase": ["Thiết kế", "Phát triển", "Kiểm thử"],
    "Người làm": ["Bình (BE)", "Cường (BE)", "Dung (FE)", "Hà (QA)"],
    "Ràng buộc": ["Tiền thưởng", "Tư cách", "Phiên bản quy định", "Khoá ngày"],
    "Ưu tiên": ["must", "should"],
}
NUMBERS = ["Story Points", "Giờ ước lượng", "Giờ thực tế"]
SPRINTS = [("S3", "2026-12-07", 14), ("S4", "2026-12-21", 21), ("S5", "2027-01-18", 14), ("S6", "2027-02-01", 14),
           ("S7", "2027-02-15", 14), ("S8", "2027-03-01", 14), ("S9", "2027-03-15", 14), ("S10", "2027-03-29", 14),
           ("S11", "2027-04-12", 14)]
PHASE = {"basic-design": "Thiết kế", "development": "Phát triển", "testing": "Kiểm thử"}
OWNER_OPT = {"Bình": "Bình (BE)", "Cường": "Cường (BE)", "Dung": "Dung (FE)", "Hà": "Hà (QA)"}
CONSTRAINT = {"constraint:incentive": "Tiền thưởng", "constraint:eligibility": "Tư cách",
              "constraint:rule-version": "Phiên bản quy định", "constraint:day-lock": "Khoá ngày"}


def gh(*args, retries=4):
    for attempt in range(retries):
        p = subprocess.run(["gh", *args], capture_output=True, text=True)
        if p.returncode == 0:
            time.sleep(0.7)
            return p.stdout.strip()
        print(f"gh failed ({attempt + 1}): {p.stderr.strip()[:300]}", flush=True)
        time.sleep(20 * (attempt + 1))
    raise RuntimeError("gh failed: " + " ".join(args[:3]))


def gql(query, **vars_):
    args = ["api", "graphql", "-f", f"query={query}"]
    for k, v in vars_.items():
        args += ["-F" if isinstance(v, int) else "-f", f"{k}={v}"]
    return json.loads(gh(*args))["data"]


def read_csv(path):
    return list(csv.DictReader(open(path, encoding="utf-8")))


def ensure_project(root):
    state_path = root / "lab5/backlog/github-project.json"
    if state_path.exists():
        return json.loads(state_path.read_text())
    out = json.loads(gh("project", "create", "--owner", OWNER, "--title", TITLE, "--format", "json"))
    gh("project", "link", str(out["number"]), "--owner", OWNER, "--repo", f"{OWNER}/{NAME}")
    state = {"number": out["number"], "id": out["id"], "url": out["url"]}
    state_path.write_text(json.dumps(state, indent=2) + "\n")
    print("created project", state["url"], flush=True)
    return state


def fields(pid):
    q = """query($p:ID!){node(id:$p){... on ProjectV2{fields(first:50){nodes{
      ... on ProjectV2FieldCommon{id name dataType}
      ... on ProjectV2SingleSelectField{options{id name}}
      ... on ProjectV2IterationField{configuration{iterations{id title}}}}}}}}"""
    out = {}
    for f in gql(q, p=pid)["node"]["fields"]["nodes"]:
        opts = {o["name"]: o["id"] for o in f.get("options", [])}
        opts.update({i["title"]: i["id"] for i in (f.get("configuration") or {}).get("iterations", [])})
        out[f["name"]] = {"id": f["id"], "type": f["dataType"], "opts": opts}
    return out


def ensure_fields(pid):
    have = fields(pid)
    status = have["Status"]
    if set(status["opts"]) != {s for s, _ in STATUS}:
        opts = ",".join(f'{{name:"{n}",color:{c},description:""}}' for n, c in STATUS)
        gql(f'mutation{{updateProjectV2Field(input:{{fieldId:"{status["id"]}",singleSelectOptions:[{opts}]}}){{clientMutationId}}}}')
    for name in NUMBERS:
        if name not in have:
            gql(f'mutation{{createProjectV2Field(input:{{projectId:"{pid}",dataType:NUMBER,name:"{name}"}}){{clientMutationId}}}}')
    for name, options in SELECTS.items():
        if name not in have:
            opts = ",".join(f'{{name:"{o}",color:GRAY,description:""}}' for o in options)
            gql(f'mutation{{createProjectV2Field(input:{{projectId:"{pid}",dataType:SINGLE_SELECT,name:"{name}",'
                f'singleSelectOptions:[{opts}]}}){{clientMutationId}}}}')
    if "Sprint" not in have:
        its = ",".join(f'{{title:"{t}",startDate:"{d}",duration:{n}}}' for t, d, n in SPRINTS)
        gql(f'mutation{{createProjectV2Field(input:{{projectId:"{pid}",dataType:ITERATION,name:"Sprint",'
            f'iterationConfiguration:{{startDate:"{SPRINTS[0][1]}",duration:14,iterations:[{its}]}}}}){{clientMutationId}}}}')
    return fields(pid)


def issue_nodes():
    q = """query($o:String!,$n:String!,$c:String){repository(owner:$o,name:$n){issues(first:100,after:$c,states:OPEN){
      pageInfo{hasNextPage endCursor} nodes{id url labels(first:20){nodes{name}}}}}}"""
    out, cursor = {}, None
    while True:
        page = gql(q, o=OWNER, n=NAME, **({"c": cursor} if cursor else {}))["repository"]["issues"]
        out.update({n["url"]: {"id": n["id"], "labels": {l["name"] for l in n["labels"]["nodes"]}} for n in page["nodes"]})
        if not page["pageInfo"]["hasNextPage"]:
            return out
        cursor = page["pageInfo"]["endCursor"]


def batched(mutations, size=25):
    for i in range(0, len(mutations), size):
        gql("mutation{" + " ".join(f"m{j}: {m}" for j, m in enumerate(mutations[i:i + size])) + "}")
        print(f"  {min(i + size, len(mutations))}/{len(mutations)}", flush=True)


def set_value(pid, item, field, value):
    v = {"NUMBER": f"number:{value}", "ITERATION": f'iterationId:"{value}"'}.get(field["type"], f'singleSelectOptionId:"{value}"')
    return (f'updateProjectV2ItemFieldValue(input:{{projectId:"{pid}",itemId:"{item}",fieldId:"{field["id"]}",'
            f'value:{{{v}}}}}){{clientMutationId}}')


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    proj = ensure_project(root)
    pid = proj["id"]
    f = ensure_fields(pid)
    nodes = issue_nodes()
    tasks = read_csv(root / "lab5/backlog/task-breakdown-draft.csv")
    task_url = {m["tid"]: m["url"] for m in read_csv(root / "lab5/backlog/issue-map.csv")}
    es_url = {m["wbs"]: m["url"] for m in read_csv(root / "lab5/backlog/epic-story-issue-map.csv")}

    # (url, {field name: option name or number})
    rows = []
    story_prio = {}
    for wbs, url in sorted(es_url.items()):
        prio = "must" if "must" in nodes[url]["labels"] else "should"
        story_prio[wbs] = prio
        rows.append((url, {"Cấp": "Story" if len(wbs) > 4 else "Epic", "Epic": wbs[:4], "Ưu tiên": prio}))
    for t in tasks:
        vals = {"Cấp": "Task", "Epic": t["wbs"][:4], "Phase": PHASE[t["phase"]], "Người làm": OWNER_OPT[t["owner"]],
                "Ưu tiên": story_prio[t["wbs"]], "Story Points": int(t["sp"]), "Giờ ước lượng": int(t["hours"])}
        if t["constraint"]:
            vals["Ràng buộc"] = CONSTRAINT[t["constraint"]]
        rows.append((task_url[t["tid"]], vals))

    print(f"adding {len(rows)} items", flush=True)
    item_of = {}
    for i in range(0, len(rows), 25):
        chunk = rows[i:i + 25]
        m = " ".join(f'a{j}: addProjectV2ItemById(input:{{projectId:"{pid}",contentId:"{nodes[u]["id"]}"}}){{item{{id}}}}'
                     for j, (u, _) in enumerate(chunk))
        res = gql("mutation{" + m + "}")
        for j, (u, _) in enumerate(chunk):
            item_of[u] = res[f"a{j}"]["item"]["id"]
        print(f"  {i + len(chunk)}/{len(rows)}", flush=True)

    muts = []
    for url, vals in rows:
        if "Status" not in vals:
            vals["Status"] = "Backlog"
        for name, val in vals.items():
            fld = f[name]
            muts.append(set_value(pid, item_of[url], fld, val if fld["type"] == "NUMBER" else fld["opts"][val]))
    print(f"setting {len(muts)} field values", flush=True)
    batched(muts)
    print("done", proj["url"], flush=True)


if __name__ == "__main__":
    main()
