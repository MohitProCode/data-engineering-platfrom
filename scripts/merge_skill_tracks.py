"""Merge workflow-researched skill tracks into the portal JSON.

Reads the 8 children result files from the workflow session dir, validates
each track (sections, nodes, lab, interview, resources), then appends to
roadmaps[] / sample_labs[] and adds skill_guides[] in both JSON copies.
Run: python scripts/merge_skill_tracks.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "bigdata_lab_content.json"
DST = ROOT / "public" / "data" / "bigdata_lab_content.json"
SESS = Path(r"C:\Users\Mohit\.local\share\muse\sessions\2026\12\06\01a24a4a-9178-74b2-beaa-f817e5a11ed4\tool-outputs\readable-text")

FILES = {
    "dbt": "329f17b77dcc2cd3145337f48f3d0e2afe080581463b9b475f62e80348eadefb.txt",
    "spark": "62471bc014ed286dbc266889fb3532c710cab41e0dc5a1ace9a3b0fe23aa1937.txt",
    "python": "15e2bffb86bac9a18c0cad75ad9c8c344170a97ef3a9dcd150f0e8287d55f364.txt",
    "kafka": "6c2dd1f88b2d307ff39a427fc8861dabeeb96c24ae124bbcc0bf3c3e6c70f347.txt",
    "sql": "1de5f0c39d3df829a82f835696530c31a813f94fa46314bf9e87a38499307fc2.txt",
    "lakehouse": "a3b415c32d49ffcb9aef4be8efce659cedd92646aca86506891a2bc23fd6ce42.txt",
    "airflow": "9be74238f7ec780771b07a1aca6e9d74f70b69601018e90803c0e32d259e8c26.txt",
    "modeling": "a47562dffe31aac31d29d61d768578d385dc7bd823d576de44602827583473d6.txt",
}

ICONS = {"sql": "sql", "python": "code", "spark": "bolt", "kafka": "stream",
         "airflow": "flow", "dbt": "branch", "modeling": "cubes", "lakehouse": "cloud"}

LEVELS = {1: ("Foundations", "Core vocabulary and first hands-on steps."),
          2: ("Core skills", "Everyday work you will do on the job."),
          3: ("Production", "Operate reliably at scale.")}


def load_track(scope, fname):
    lines = (SESS / fname).read_text(encoding="utf-8").splitlines()
    raw = "".join(json.loads(ln) for ln in lines if ln.strip())
    return json.loads(raw)


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    used_node_ids = {n["id"] for r in data["roadmaps"] for lv in r["levels"] for n in lv["nodes"]}
    used_lab_ids = {lab["id"] for lab in data["sample_labs"]}
    used_topics = {r["topic"] for r in data["roadmaps"]}
    errors, warnings = [], []

    for scope, fname in FILES.items():
        d = load_track(scope, fname)
        if d.get("complete") is not True:
            warnings.append(f"{scope}: complete != true")
        t = d.get("track") or {}
        for f in ("topic", "tagline", "demand", "sections", "nodes", "lab", "interview", "resources"):
            if not t.get(f):
                errors.append(f"{scope}: missing track.{f}")
        if errors and scope in errors[-1]:
            continue
        topic = t["topic"]
        if topic in used_topics:
            errors.append(f"{scope}: duplicate topic {topic!r}")
            continue

        # validate nodes
        nodes = t["nodes"]
        if len(nodes) != 9:
            warnings.append(f"{scope}: {len(nodes)} nodes (expected 9)")
        clean_nodes = []
        for n in nodes:
            nid = str(n.get("id", "")).strip() or f"{scope}-x"
            if nid in used_node_ids:
                nid = f"{scope}-{nid}"
            used_node_ids.add(nid)
            kind = n.get("kind") if n.get("kind") in ("concept", "tool", "practice") else "concept"
            ex = n.get("example") or {}
            if not ex.get("code"):
                errors.append(f"{scope}/{nid}: empty example code")
            clean_nodes.append({
                "id": nid, "level": int(n.get("level", 2)),
                "title": n.get("title", nid), "kind": kind,
                "difficulty": n.get("difficulty", "Intermediate"),
                "estimate": n.get("estimate", "30 min"),
                "summary": n.get("summary", ""),
                "key_points": list(n.get("key_points", []))[:5],
                "example": {"title": ex.get("title", "Example"), "code": ex.get("code", "")},
            })

        # validate lab
        lab = t["lab"]
        lab_id = str(lab.get("id", "")).strip() or f"lab-{scope}"
        if lab_id in used_lab_ids:
            lab_id = f"{lab_id}-{scope}"
        used_lab_ids.add(lab_id)
        tasks = lab.get("tasks", [])
        if len(tasks) != 5:
            warnings.append(f"{scope}: {len(tasks)} lab tasks (expected 5)")
        for task in tasks:
            if not task.get("solution") or not task.get("expected_output"):
                errors.append(f"{scope}/{lab_id} task {task.get('n')}: missing solution/expected")

        # validate sections + interview + resources
        if len(t["sections"]) < 4:
            warnings.append(f"{scope}: only {len(t['sections'])} sections")
        if len(t["interview"]) < 4:
            warnings.append(f"{scope}: only {len(t['interview'])} interview Qs")
        for r in t["resources"]:
            if not str(r.get("url", "")).startswith("http"):
                errors.append(f"{scope}: bad resource url {r.get('url')!r}")

        demand = t["demand"] if isinstance(t["demand"], dict) else {"share": str(t["demand"]), "note": ""}
        print(f"[{scope}] {topic} | sections={len(t['sections'])} nodes={len(clean_nodes)} "
              f"tasks={len(tasks)} interview={len(t['interview'])} resources={len(t['resources'])} "
              f"demand={demand.get('share')}")

        levels = []
        for lv in (1, 2, 3):
            title, goal = LEVELS[lv]
            lv_nodes = [{k: v for k, v in n.items() if k != "level"} for n in clean_nodes if n["level"] == lv]
            levels.append({"level": lv, "title": title, "goal": goal, "nodes": lv_nodes})
        data["roadmaps"].append({"topic": topic, "tagline": t["tagline"],
                                 "icon": ICONS[scope], "levels": levels})
        data["sample_labs"].append({
            "id": lab_id, "topic": topic, "title": lab.get("title", lab_id),
            "difficulty": lab.get("difficulty", "Beginner"), "estimate": lab.get("estimate", "60 min"),
            "scenario": lab.get("scenario", ""), "objectives": list(lab.get("objectives", [])),
            "setup": list(lab.get("setup", [])), "dataset": lab.get("dataset"),
            "tasks": [{"n": task.get("n"), "title": task.get("title"), "instructions": task.get("instructions"),
                       "starter": task.get("starter"), "solution": task.get("solution"),
                       "expected_output": task.get("expected_output")} for task in tasks],
        })
        data.setdefault("skill_guides", []).append({
            "topic": topic, "tagline": t["tagline"], "icon": ICONS[scope],
            "demand": {"share": str(demand.get("share", "")), "note": str(demand.get("note", ""))},
            "sections": [{"heading": s.get("heading"), "body": s.get("body"),
                          "key_points": list(s.get("key_points", []))[:5],
                          "example": {"title": (s.get("example") or {}).get("title", "Example"),
                                      "code": (s.get("example") or {}).get("code", "")}}
                         for s in t["sections"]],
            "interview": [{"q": q.get("q"), "a": q.get("a")} for q in t["interview"]],
            "resources": [{"title": r.get("title"), "url": r.get("url")} for r in t["resources"]],
        })
        used_topics.add(topic)

    print("errors:", errors if errors else "none")
    print("warnings:", warnings if warnings else "none")
    if errors:
        raise SystemExit("merge aborted")
    note = "Industry skill tracks added: 8 skill_guides[] + roadmaps + labs (see scripts/merge_skill_tracks.py)."
    if note not in data["notes"]:
        data["notes"].append(note)
    out = json.dumps(data, ensure_ascii=False, indent=2)
    SRC.write_text(out, encoding="utf-8")
    DST.write_text(out, encoding="utf-8")
    print(f"roadmaps={len(data['roadmaps'])} sample_labs={len(data['sample_labs'])} "
          f"skill_guides={len(data['skill_guides'])}")
    print(f"wrote {SRC} and {DST}")


if __name__ == "__main__":
    main()
