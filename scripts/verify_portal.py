import hashlib
import json
import re
from pathlib import Path

root = Path("bigdata_lab_content.json")
served = Path("public/data/bigdata_lab_content.json")
a = root.read_bytes()
b = served.read_bytes()
print("copies:", "identical" if hashlib.sha256(a).hexdigest() == hashlib.sha256(b).hexdigest() else "DIFFERENT")

d = json.loads(a.decode("utf-8"))
print("experiments:", len(d["experiments"]), "| guides:", len(d["topics_overview"]),
      "| roadmaps:", len(d["roadmaps"]), "| sample_labs:", len(d["sample_labs"]))

node_ids = []
lab_ids = {lab["id"] for lab in d["sample_labs"]}
errors = []
for r in d["roadmaps"]:
    assert len(r["levels"]) == 3, r["topic"]
    expected = 4 if r["topic"] in ("MongoDB", "Apache Hive", "Tableau", "HDFS") else 3
    for lv in r["levels"]:
        assert len(lv["nodes"]) == expected, (r["topic"], lv["level"])
        for n in lv["nodes"]:
            node_ids.append(n["id"])
            for f in ("title", "kind", "difficulty", "estimate", "summary", "key_points", "example"):
                if not n.get(f):
                    errors.append(f"node {n['id']} missing {f}")
            if not n["example"].get("code"):
                errors.append(f"node {n['id']} empty example")
            if n.get("lab") and n["lab"] not in lab_ids:
                errors.append(f"node {n['id']} dangling lab {n['lab']}")
print("nodes:", len(node_ids), "| unique:", len(set(node_ids)) == len(node_ids))
for lab in d["sample_labs"]:
    assert len(lab["tasks"]) == 5, lab["id"]
    for t in lab["tasks"]:
        if not t.get("solution") or not t.get("expected_output"):
            errors.append(f"{lab['id']} task {t['n']} missing solution/expected")
print("lab tasks:", sum(len(lab["tasks"]) for lab in d["sample_labs"]))
for g in d.get("skill_guides", []):
    if not g.get("demand", {}).get("share"):
        errors.append(f"guide {g.get('topic')}: missing demand share")
    if len(g.get("sections", [])) < 4 or len(g.get("interview", [])) < 4 or len(g.get("resources", [])) < 3:
        errors.append(f"guide {g.get('topic')}: thin content")
print("skill_guides:", len(d.get("skill_guides", [])))

import sqlite3
ldir = Path("public/data/lessons")
manifest = json.loads((ldir / "manifest.json").read_text(encoding="utf-8"))
print("lesson tracks:", len(manifest["tracks"]))
total_lessons = 0
for t in manifest["tracks"]:
    lf = json.loads((ldir / (t["slug"] + ".json")).read_text(encoding="utf-8"))
    assert len(lf["lessons"]) == 16, t["slug"]
    assert len(lf.get("chapters", [])) == 4, t["slug"]
    covered = [s for ch in lf["chapters"] for s in ch["slugs"]]
    assert sorted(covered) == sorted(les["slug"] for les in lf["lessons"]), t["slug"]
    total_lessons += len(lf["lessons"])
    for les in lf["lessons"]:
        pg = (les.get("try_it") or {}).get("playground")
        if pg:
            con = sqlite3.connect(":memory:")
            con.executescript(pg["setup"])
            rows = con.execute((les["try_it"] or {}).get("solution", "")).fetchall()
            assert len(rows) == pg["expected_rows"], (t["slug"], les["slug"])
print("lessons:", total_lessons, "| all SQL playgrounds re-executed OK")
print("errors:", errors if errors else "none")

jsx = Path("public/app.jsx").read_text(encoding="utf-8")
print("jsx functions:", len(re.findall(r"function \w+", jsx)))
print("responsive:", {bp: jsx.count(bp + ":") for bp in ("sm", "md", "lg", "xl")})
print("views:", sorted(set(re.findall(r"view: '(home|roadmap|labs|lab|archive|skill|lessons|lesson)'", jsx))))
print("skill view wired:", "SkillView" in jsx and "skillTopic" in jsx)
print("lessons wired:", all(k in jsx for k in ("LessonDetail", "LessonsList", "SqlPlayground", "TOPIC_SLUG", "lessonTopic")))
print("backticks balanced:", jsx.count("`") % 2 == 0)
stale = [name for name in ("GuidesView", "LabsView(", "function Sidebar", "function Detail(", "bg-muted/40") if name in jsx]
print("stale refs:", stale if stale else "none")
