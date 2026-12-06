"""Merge workflow-authored lessons into per-topic files (sharded lazy data).

Reads the 12 children result files, validates the lesson pedagogy shape,
and writes public/data/lessons/<slug>.json + manifest.json.
Scopes with a wrong lesson count are skipped with a warning (gap-fill later).
Run: python scripts/merge_lessons.py
"""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSON_DIR = ROOT / "public" / "data" / "lessons"
SESS = Path(r"C:\Users\Mohit\.local\share\muse\sessions\2026\12\06\01a24a4a-9178-74b2-beaa-f817e5a11ed4\tool-outputs\readable-text")
INDEX = SESS / "50383e9a9328726c43331b6bb4475e5b5630a4a7eb20311271252891151994e2.txt"
TABLEAU_GAP = SESS / "bc4140c2c26f145f826c0af4b5cd848b5fb953005913edf427514b618bb4ff40.txt"

FILES = {
    "spark": "05a9e33a813517a217edd21f7d42629243a0f293df89aacbfcc2e48c383e4bb3.txt",
    "airflow": "c817f617afcfb08ab0c2ca596fee62fe68a6bd9596e8487e91ebbc0599d0a264.txt",
    "hdfs": "8acde7025a472ff5e59cf4aed414699d74ff3720cfac5915d4c52b175ce3eeae.txt",
    "dbt": "84446bcacb96da7968d94952bd48bab8ded05c2bef96e242be75ad3a3b8c3b8d.txt",
    "sql": "3d88494042dd668e115d34a78eceefe713ee4abfd78927b9b0f4212de03a7d14.txt",
    "modeling": "b1793976ffb39c3c0a2ca475bde4ed3ab234b92a32410c1369c8922f92c8408f.txt",
    "kafka": "90e77a632bfef18978dc465ef8550f4d2fe9adbc4a7081a9190203bd3fc1b67c.txt",
    "mongo": "8f4f51e1870ae73657a78720255c7b9002e4dd96918f74fd977b8cdea3906650.txt",
    "lakehouse": "5ff80f63d7cf5c453efe5aa610f3f38ff1a04d389602116b14dd3c160b51b871.txt",
    "hive": "f15829cbfa51c44bdf3c38fd97144fc90fee148aa989157621455437447e33a6.txt",
    "python": "c0839530843da6412a3a9a6f41fac38accb6aa3267b6632adbb9e312f35e113d.txt",
}

TOPICS = {
    "sql": "SQL for Data Engineering", "python": "Python for Data Pipelines",
    "spark": "Apache Spark and PySpark", "kafka": "Kafka and Streaming",
    "airflow": "Orchestration with Apache Airflow", "dbt": "dbt and Analytics Engineering",
    "modeling": "Data Modeling and Warehousing", "lakehouse": "Lakehouse and Cloud Storage",
    "mongo": "MongoDB", "hive": "Apache Hive", "tableau": "Tableau", "hdfs": "HDFS",
}


def load_file(scope, fname):
    lines = (SESS / fname).read_text(encoding="utf-8").splitlines()
    return json.loads("".join(json.loads(ln) for ln in lines if ln.strip()))


def load_tableau_inline():
    prefix = "Source: resolved result 10; field: data; JSON value: "
    for ln in INDEX.read_text(encoding="utf-8").splitlines():
        if ln.startswith(prefix):
            return json.loads(ln[len(prefix):])
    raise SystemExit("tableau inline data not found")


def check_sql_playground(scope, slug, lesson, warnings):
    pg = (lesson.get("try_it") or {}).get("playground")
    if scope != "sql":
        return
    if not pg:
        warnings.append(f"{slug}: try-it lacks playground")
        return
    try:
        con = sqlite3.connect(":memory:")
        con.executescript(pg["setup"])
    except Exception as e:  # noqa: BLE001
        warnings.append(f"{slug}: playground setup failed: {e}")
        return
    sol = (lesson.get("try_it") or {}).get("solution", "")
    query = sol
    if "```" in sol:  # prefer last fenced block when solutions use fences
        parts = sol.split("```")
        fenced = [parts[i] for i in range(1, len(parts), 2)]
        if fenced:
            query = fenced[-1].split("\n", 1)[-1] if "\n" in fenced[-1] else fenced[-1]
    try:
        rows = con.execute(query).fetchall()
        print(f"  [sql-check] {slug}: solution runs, {len(rows)} rows")
        if pg.get("expected_rows") is not None and len(rows) != pg["expected_rows"]:
            warnings.append(f"{slug}: solution returns {len(rows)} rows, expected {pg['expected_rows']}")
    except Exception as e:  # noqa: BLE001
        warnings.append(f"{slug}: solution query failed: {e}")


def validate_lesson(scope, lesson, errors, warnings):
    slug = lesson.get("slug", "?")
    for f in ("slug", "title", "level", "estimate", "body", "key_points", "try_it", "checkpoint"):
        if not lesson.get(f):
            errors.append(f"{scope}/{slug}: missing {f}")
    body = lesson.get("body", "")
    words = len(body.split())
    if words < 300 or words > 650:
        warnings.append(f"{scope}/{slug}: body {words} words (want 350-500)")
    if "```" not in body:
        warnings.append(f"{scope}/{slug}: body has no fenced code")
    if "Common mistakes" not in body:
        warnings.append(f"{scope}/{slug}: body lacks Common mistakes")
    ti = lesson.get("try_it") or {}
    if len(ti.get("hints", [])) < 2 or not ti.get("solution") or not ti.get("prompt"):
        errors.append(f"{scope}/{slug}: weak try-it")
    cp = lesson.get("checkpoint") or {}
    if len(cp.get("options", [])) != 4 or cp.get("answer") not in (0, 1, 2, 3) or not cp.get("why"):
        errors.append(f"{scope}/{slug}: bad checkpoint")
    check_sql_playground(scope, slug, lesson, warnings)


def main():
    LESSON_DIR.mkdir(parents=True, exist_ok=True)
    errors, warnings, manifest = [], [], []
    payloads = {scope: load_file(scope, fname) for scope, fname in FILES.items()}
    payloads["tableau"] = load_tableau_inline()

    if TABLEAU_GAP.exists():
        gap_lines = TABLEAU_GAP.read_text(encoding="utf-8").splitlines()
        gap = json.loads("".join(json.loads(ln) for ln in gap_lines if ln.strip()))
        first = payloads["tableau"]
        payloads["tableau"] = {
            "complete": gap.get("complete", False) and first.get("complete", False),
            "evidence": list(first.get("evidence", [])) + list(gap.get("evidence", [])),
            "lessons": list(first.get("lessons", [])) + list(gap.get("lessons", [])),
        }
        print(f"[tableau] gap-fill: 1 + {len(gap.get('lessons', []))} lessons")

    for scope in list(FILES) + ["tableau"]:
        d = payloads[scope]
        lessons = d.get("lessons", [])
        if len(lessons) != 8:
            warnings.append(f"{scope}: SKIPPED for gap-fill ({len(lessons)} lessons, want 8)")
            continue
        for lesson in lessons:
            validate_lesson(scope, lesson, errors, warnings)
        if any(e.startswith(scope + "/") for e in errors):
            continue
        topic = TOPICS[scope]
        out = {"topic": topic, "slug": scope,
               "sources": list(d.get("evidence", [])),
               "lessons": lessons}
        (LESSON_DIR / f"{scope}.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
        manifest.append({"topic": topic, "slug": scope, "file": f"lessons/{scope}.json",
                         "lessons": len(lessons)})
        print(f"[{scope}] {topic}: 8 lessons merged")

    (LESSON_DIR / "manifest.json").write_text(
        json.dumps({"tracks": sorted(manifest, key=lambda t: t["topic"])}, ensure_ascii=False, indent=2),
        encoding="utf-8")
    print("errors:", errors if errors else "none")
    print("warnings:", warnings if warnings else "none")
    if errors:
        raise SystemExit("merge aborted")


if __name__ == "__main__":
    main()
