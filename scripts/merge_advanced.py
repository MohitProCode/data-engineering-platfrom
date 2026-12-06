"""Merge advanced lessons + chapters into per-topic lesson files.

Reads the 12 advanced-lesson workflow results, validates pedagogy shape,
resolves each agent's 4-chapter map over old+new lessons, reorders lessons
into chapter order, and rewrites public/data/lessons/<slug>.json + manifest.
Run: python scripts/merge_advanced.py
"""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LESSON_DIR = ROOT / "public" / "data" / "lessons"
SESS = Path(r"C:\Users\Mohit\.local\share\muse\sessions\2026\12\06\01a24a4a-9178-74b2-beaa-f817e5a11ed4\tool-outputs\readable-text")

FILES = {
    "python": "16b072b9efb5258d29dc777eac075af923326d6f9995ad5fa2ed01e81b123d51.txt",
    "spark": "ec6e67c7f749a87329a0cb7039e5d072c4890adba88d8ea9bcafccb928c849c9.txt",
    "kafka": "a9d3a93e92691d029af13c0d6b3f4225d6f30935a3202db21b7e6dafc35f0f99.txt",
    "airflow": "f9b0e5f2e3ad8e8d1191c5c33ce91c59f6d7245c3ad9b9cf06370e2a35ee1f85.txt",
    "dbt": "3191b79f593937d88940b0e76d1a1f996a69631e13a40fe45abc1219e488cfc3.txt",
    "modeling": "f7a142dc78291135463829c8826245f9e9941851c8505b3f14fb692dce7eb2d1.txt",
    "lakehouse": "3ede845acf1021a4c0ed8a07b4446f8e6299e3564b1d55361068ec199087c50a.txt",
    "mongo": "5f33ad9e63ee97caa6554378212bec6c8a438310760dca0e56bf467bb076f9e7.txt",
    "hive": "acb7fa28186860dd5f4fec8c2f716a4674e4f8d7750db235f7306d2b15169df4.txt",
    "tableau": "6f50b39b5971da451f8b76dfaf81671a11138285f696622e1ba6bfd45df270bc.txt",
    "hdfs": "73b489f4133623bdbbb60c46a77e036a95d6cc0b3876b010b95a389cfab938cc.txt",
    "sql": "45d95bb688888b9aebd1c438a57d68fc43de43ca35ae74e31623ad8fddee1df9.txt",
}


def load_payload(fname):
    lines = (SESS / fname).read_text(encoding="utf-8").splitlines()
    return json.loads("".join(json.loads(ln) for ln in lines if ln.strip()))


def check_sql_playground(slug, lesson, warnings):
    pg = (lesson.get("try_it") or {}).get("playground")
    if not pg:
        warnings.append(f"sql/{slug}: try-it lacks playground")
        return
    try:
        con = sqlite3.connect(":memory:")
        con.executescript(pg["setup"])
    except Exception as e:  # noqa: BLE001
        warnings.append(f"sql/{slug}: playground setup failed: {e}")
        return
    sol = (lesson.get("try_it") or {}).get("solution", "")
    query = sol
    if "```" in sol:
        parts = sol.split("```")
        fenced = [parts[i] for i in range(1, len(parts), 2)]
        if fenced:
            query = fenced[-1].split("\n", 1)[-1] if "\n" in fenced[-1] else fenced[-1]
    try:
        rows = con.execute(query).fetchall()
        print(f"  [sql-check] {slug}: solution runs, {len(rows)} rows")
        if pg.get("expected_rows") is not None and len(rows) != pg["expected_rows"]:
            warnings.append(f"sql/{slug}: solution returns {len(rows)} rows, expected {pg['expected_rows']}")
    except Exception as e:  # noqa: BLE001
        warnings.append(f"sql/{slug}: solution query failed: {e}")


def validate_lesson(scope, lesson, errors, warnings):
    slug = lesson.get("slug", "?")
    for f in ("slug", "title", "level", "estimate", "body", "key_points", "try_it", "checkpoint"):
        if not lesson.get(f):
            errors.append(f"{scope}/{slug}: missing {f}")
    words = len(lesson.get("body", "").split())
    if words < 300 or words > 650:
        warnings.append(f"{scope}/{slug}: body {words} words (want 350-500)")
    if "```" not in lesson.get("body", ""):
        warnings.append(f"{scope}/{slug}: body has no fenced code")
    if "Common mistakes" not in lesson.get("body", ""):
        warnings.append(f"{scope}/{slug}: body lacks Common mistakes")
    ti = lesson.get("try_it") or {}
    if len(ti.get("hints", [])) < 2 or not ti.get("solution") or not ti.get("prompt"):
        errors.append(f"{scope}/{slug}: weak try-it")
    cp = lesson.get("checkpoint") or {}
    if len(cp.get("options", [])) != 4 or cp.get("answer") not in (0, 1, 2, 3) or not cp.get("why"):
        errors.append(f"{scope}/{slug}: bad checkpoint")
    if scope == "sql":
        check_sql_playground(slug, lesson, warnings)


def main():
    errors, warnings, manifest = [], [], []
    for scope, fname in FILES.items():
        track = json.loads((LESSON_DIR / f"{scope}.json").read_text(encoding="utf-8"))
        old = track["lessons"]
        if len(old) >= 16 and track.get("chapters"):
            manifest.append({"topic": track["topic"], "slug": scope,
                             "file": f"lessons/{scope}.json", "lessons": len(old)})
            print(f"[{scope}] already merged ({len(old)} lessons) — skipped")
            continue
        d = load_payload(fname)
        new = d.get("lessons", [])
        before = len(new)
        new = [les for les in new
               if les.get("slug") != "placeholder-will-be-removed"
               and les.get("title") != "placeholder"]
        if len(new) != before:
            warnings.append(f"{scope}: dropped {before - len(new)} placeholder lesson(s)")
        if len(new) != 8:
            errors.append(f"{scope}: got {len(new)} new lessons, want 8")
            continue
        for i, lesson in enumerate(new):
            ti = lesson.get("try_it") or {}
            if not ti.get("solution") and lesson.get("solution"):
                ti["solution"] = lesson.pop("solution")  # sibling-shape variance
                lesson["try_it"] = ti
            if not lesson.get("level"):
                lesson["level"] = 2 if i < 4 else 3  # advanced pack: easier half L2, rest L3
                warnings.append(f"{scope}/{lesson.get('slug')}: level defaulted to {lesson['level']}")
        for lesson in new:
            validate_lesson(scope, lesson, errors, warnings)
        if any(e.startswith(scope + "/") for e in errors):
            continue
        old_slugs = {les["slug"] for les in old}
        if any(les["slug"] in old_slugs for les in new):
            errors.append(f"{scope}: new slug collides with existing")
            continue
        title_to_slug = {les["title"]: les["slug"] for les in old}
        new_slugs = {les["slug"] for les in new}

        chapters, chapters_ok = [], True
        raw_chapters = d.get("chapters", [])
        if len(raw_chapters) != 4:
            warnings.append(f"{scope}: {len(raw_chapters)} chapters from agent, want 4 — fallback grouping")
            chapters_ok = False
        seen = set()
        if chapters_ok:
            for ch in raw_chapters:
                slugs = []
                for ident in ch.get("lessons", []):
                    if ident in title_to_slug:
                        slugs.append(title_to_slug[ident])
                    elif ident in new_slugs:
                        slugs.append(ident)
                    else:
                        warnings.append(f"{scope}: chapter ident not found: {ident!r}")
                        chapters_ok = False
                if len(slugs) != 4:
                    warnings.append(f"{scope}: chapter {ch.get('title')!r} has {len(slugs)} lessons")
                    chapters_ok = False
                chapters.append({"title": ch.get("title", ""), "goal": ch.get("goal", ""), "slugs": slugs})
                seen.update(slugs)
            if len(seen) != 16:
                warnings.append(f"{scope}: chapters cover {len(seen)}/16 lessons — fallback grouping")
                chapters_ok = False
        if not chapters_ok:
            ordered = [les["slug"] for les in old] + [les["slug"] for les in new]
            chapters = [{"title": f"Chapter {i + 1}", "goal": "",
                         "slugs": ordered[i * 4:(i + 1) * 4]} for i in range(4)]

        by_slug = {les["slug"]: les for les in old + new}
        ordered_lessons = []
        for ci, ch in enumerate(chapters):
            for s in ch["slugs"]:
                les = by_slug[s]
                les["chapter"] = ci
                ordered_lessons.append(les)
        track["lessons"] = ordered_lessons
        track["chapters"] = chapters
        sources = list(track.get("sources", []))
        for url in d.get("evidence", []):
            if url not in sources:
                sources.append(url)
        track["sources"] = sources
        (LESSON_DIR / f"{scope}.json").write_text(json.dumps(track, ensure_ascii=False, indent=2), encoding="utf-8")
        manifest.append({"topic": track["topic"], "slug": scope, "file": f"lessons/{scope}.json", "lessons": 16})
        print(f"[{scope}] {track['topic']}: 16 lessons, 4 chapters "
              f"({[c['title'][:28] for c in chapters]})")

    (LESSON_DIR / "manifest.json").write_text(
        json.dumps({"tracks": sorted(manifest, key=lambda t: t["topic"])}, ensure_ascii=False, indent=2),
        encoding="utf-8")
    print("errors:", errors if errors else "none")
    print("warnings:", warnings if warnings else "none")
    if errors:
        raise SystemExit("merge aborted")


if __name__ == "__main__":
    main()
