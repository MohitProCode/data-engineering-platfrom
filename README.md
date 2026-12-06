# Big Data Learning Portal

Learning platform for **data engineers**: leveled roadmaps, study guides with
interview prep, from-scratch labs, SVG flowcharts, and the original college lab archive.
Data comes from local **JSON files only — no API**.
Frontend is **React 18 + Redux + Tailwind CSS** (via CDN, no build step),
with a dark-first OLED theme (green + sky accents, light mode one click away).

## Run it

```powershell
npm start
```

Then open **http://localhost:3000** in a browser.
(Another port: `$env:PORT = '4000'; npm start`.)
Internet access is needed for the React/Redux/Tailwind/Font CDNs.

## Deploy on Vercel

The app is fully static (`public/` + CDN libraries), so Vercel serves it
with zero build. `vercel.json` already points the output at `public/`.

1. Push this repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo.
3. Keep the defaults (no framework, no build command, output `public/`) → **Deploy**.

Local `npm start` (server.js) still works for development; it is not used
by the Vercel deployment.

## Views

| View | What it does |
|---|---|
| Roadmaps (home) | 12 topic roadmaps with progress bars, top-skills demand ranking, ecosystem flowchart, lab shortcuts |
| Lessons | 192 in-depth lessons (16 per topic in 4 chapters): markdown teaching, try-it with progressive hints, checkpoint quiz, completion tracking |
| SQL playground | Every SQL lesson runs live SQLite in the browser: edit, run, compare row counts with expected output |
| Roadmap detail | Leveled skills per topic; each skill has summary, key points, runnable example, est. time, done-checkbox; per-topic workflow diagram; study-guide and lab links |
| Skill study guide | 8 industry tracks (SQL, Python, Spark, Kafka, Airflow, dbt, modeling, lakehouse): demand stats, 5 study sections with read-tracking, 5 interview Q&As, verified sources |
| Sample labs | 12 from-scratch labs: scenario, objectives, setup, dataset, 5 tasks each with starter code, hidden solution and expected output |
| Lab archive | The 13 original practicals with guided steps, extracted code, sources |

Suggested learning order: SQL → Python → HDFS → Hive → Spark → Kafka → Airflow → dbt → modeling → lakehouse → MongoDB → Tableau.
All progress (roadmap skills, study sections, interview prep, lab tasks, archive steps) persists in localStorage.

## Top skills (2026 job-posting analyses)

SQL (~73%), Python (~74%), Spark (~36%), Airflow (~29%), Kafka (~21%),
dbt (~25%), data modeling (~53% tech), lakehouse/cloud (AWS ~45%, Snowflake/Databricks ~30%).
Each has a skill guide + roadmap + lab in this portal.

## Project structure

```text
Big-Data-Lab/
├── bigdata_lab_content.json   # source data (experiments + guides + roadmaps + labs)
├── package.json               # manifest, `npm start` runs server.js
├── server.js                  # project's own static server (serves public/)
├── scripts/
│   ├── enrich_lab_data.py     # adds topics_overview/tutorial_steps
│   ├── build_learning_portal.py  # adds roadmaps[]/sample_labs[] (college topics)
│   ├── merge_skill_tracks.py  # merges researched industry tracks (8 more of each + skill_guides[])
│   └── verify_portal.py       # validates data + UI consistency markers
├── design-system/
│   └── big-data-lab-portal/MASTER.md  # persisted UI design system
├── docs/superpowers/plans/    # implementation plan for this portal
├── public/
│   ├── index.html             # React root + CDN scripts + Tailwind config
│   ├── app.jsx                # React + Redux app (all views + SVG diagrams)
│   ├── design-tokens.css      # three-layer design tokens, dark mode
│   └── data/
│       ├── bigdata_lab_content.json  # index: roadmaps, labs, guides, archive
│       └── lessons/                  # sharded per-topic lessons, lazy-loaded
│           ├── manifest.json         # 12 tracks
│           └── <slug>.json           # 16 lessons in 4 chapters (markdown + try-it + quiz)
└── README.md
```

## How data works

- `public/app.jsx` fetches `/data/bigdata_lab_content.json` with `fetch()` — no API calls.
- `experiments[]`: the 13 original practicals + `concepts[]`, `tutorial_steps[]`, `references[]`.
- `topics_overview[]`: one 8-step guide per topic.
- `roadmaps[]`: `{topic, tagline, icon, levels[{level, title, goal, nodes[4]}]}`;
  node = `{id, title, kind, difficulty, estimate, summary, key_points[3], example{title, code}, lab?}`.
- `sample_labs[]`: `{id, topic, title, difficulty, estimate, scenario, objectives[], setup[], dataset?, tasks[]}`;
  task = `{n, title, instructions, starter?, solution, expected_output}`.
- `lessons/<slug>.json`: `{topic, slug, sources[], chapters[4], lessons[16]}`;
  chapter = `{title, goal, slugs[4]}`; lessons carry their `chapter` index.
  lesson = `{slug, title, level, estimate, body (markdown), key_points[], try_it{prompt, hints[], solution, playground?}, checkpoint{q, options[4], answer, why}}`.
  SQL lessons carry `playground{setup, starter, expected_rows}` executed live via sql.js (SQLite in the browser);
  every SQL solution is machine-verified against its setup at merge time.
- Redux holds data + UI + progress (`rm:<topic>`, `lab:<id>`, `sg:<topic>`, `int:<topic>`, `lesson:<slug>`, archive step ids).

## Regenerating data

```powershell
python scripts/enrich_lab_data.py
python scripts/build_learning_portal.py
python scripts/merge_skill_tracks.py  # needs the workflow session files on disk
python scripts/verify_portal.py
```

Both scripts rewrite the root JSON and the served copy identically.
