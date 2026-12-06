"""Pre-deploy check: every absolute URL the app requests must exist in public/.

Simulates Vercel serving `public/` as the web root (per vercel.json).
Run: python scripts/check_deploy.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"


def main():
    cfg = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    assert cfg.get("outputDirectory") == "public", "vercel.json must serve public/"
    print("vercel.json OK:", cfg)

    refs = set()
    for name in ("index.html", "app.jsx"):
        text = (PUBLIC / name).read_text(encoding="utf-8")
        refs.update(re.findall(r"""["'](/[a-zA-Z0-9_./-]+)["']""", text))
    missing = sorted(r for r in refs if not (PUBLIC / r.lstrip("/")).exists())
    print(f"absolute refs: {len(refs)} | missing: {missing if missing else 'none'}")
    assert not missing, missing

    slugs = ["sql", "python", "spark", "kafka", "airflow", "dbt", "modeling",
             "lakehouse", "mongo", "hive", "tableau", "hdfs"]
    assert all((PUBLIC / "data" / "lessons" / f"{s}.json").exists() for s in slugs)
    assert (PUBLIC / "data" / "bigdata_lab_content.json").exists()
    assert (PUBLIC / "data" / "lessons" / "manifest.json").exists()
    print("data files: 12 lesson tracks + index + manifest present")
    print("deploy check passed")


if __name__ == "__main__":
    main()
