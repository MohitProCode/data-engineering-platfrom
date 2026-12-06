# Learning Portal (roadmaps + sample labs) Implementation Plan

> **For agentic workers:** implement task-by-task in order; check each box as its test passes.

**Goal:** Turn the lab archive into a guided learning portal with leveled roadmaps, SVG diagrams, and from-scratch sample labs.

**Architecture:** JSON data extended by a build script (no hand-edits to data); single-file React 18 + Redux + Tailwind frontend via CDN, served by the project's own `server.js`; progress in Redux persisted to localStorage.

**Tech Stack:** React 18 UMD, Redux 4, Tailwind Play CDN, Babel standalone, Node static server.

**Spec:** user request 2026-12-06 — roadmap.sh-inspired (not identical) UI, flowcharts/diagrams, deeper tutorials with examples, sample labs from scratch, responsive UI.

## Global Constraints

- Data source stays JSON-files-only: `public/app.jsx` fetches `/data/bigdata_lab_content.json`, no API.
- No build step: `npm start` (node server.js) must keep working.
- All 13 existing experiments and `topics_overview[]` fields preserved byte-identical in meaning.
- New UI text in English; responsive at 375px, 768px, 1024px, 1440px.

## File map

- Create `scripts/build_learning_portal.py` — writes `roadmaps[4]` + `sample_labs[4]` into both JSON copies.
- Create `docs/superpowers/plans/2026-12-06-learning-portal.md` — this plan.
- Rewrite `public/app.jsx` — Home, Roadmap detail, Sample lab detail, Archive views + SVG diagrams.
- Modify `public/design-tokens.css` — roadmap track tokens only.
- Modify `README.md` — new views + data shape.

## Tasks

### Task 1: Roadmap data (MongoDB, Hive)

**Files:** Create `scripts/build_learning_portal.py` (part 1).
**Produces:** `ROADMAPS` list entries with `{topic, tagline, icon, levels[{level, title, goal, nodes[4]}]}`, node = `{id, title, kind, difficulty, estimate, summary, key_points[3], example{title, code}, lab?}`.

- [x] **Step 1:** Write MongoDB (12 nodes) + Hive (12 nodes) entries.
- [x] **Step 2:** Self-check ids unique, every node has example code.

### Task 2: Roadmap data (Tableau, HDFS)

**Files:** Modify `scripts/build_learning_portal.py`.
**Consumes:** `node()` helper from Task 1.

- [x] **Step 1:** Append Tableau (12 nodes) + HDFS (12 nodes) entries.
- [x] **Step 2:** Run `python -c` import check for syntax.

### Task 3: Sample labs from scratch

**Files:** Modify `scripts/build_learning_portal.py` (add `SAMPLE_LABS` + `main()`).
**Produces:** 4 labs `{id, topic, title, difficulty, estimate, scenario, objectives[], setup[], dataset?, tasks[{n, title, instructions, starter?, solution, expected_output}]}`; `main()` merges into both JSON copies.

- [x] **Step 1:** Write labs `lab-mongo-orders`, `lab-hive-retail`, `lab-tableau-story`, `lab-hdfs-files` (5 tasks each).
- [x] **Step 2:** Run script; verify counts: `experiments=13 topics=4 roadmaps=4 sample_labs=4`.

### Task 4: Roadmap UI (Home + Roadmap detail + diagrams)

**Files:** Rewrite `public/app.jsx` (part 1: store, Header, Home, EcosystemDiagram, RoadmapDetail, FlowDiagram).
**Consumes:** `roadmaps[]` shape from Tasks 1-2.

- [x] **Step 1:** Implement views + `TOGGLE_ITEM` progress reducer (keys `rm:<topic>`, `lab:<id>`).
- [x] **Step 2:** Full read-through of new JSX for syntax/nesting errors.
- [x] **Step 3:** Serve-simulation check: `/`, `/app.jsx` return 200 with right MIME.

### Task 5: Sample-lab UI + Archive + tokens + docs

**Files:** Modify `public/app.jsx` (part 2), `public/design-tokens.css`, `README.md`.
**Consumes:** `sample_labs[]` shape from Task 3, store from Task 4.

- [x] **Step 1:** Implement LabDetail (starter/solution toggle, expected output) + Archive view.
- [x] **Step 2:** Add `--color-track` token; use for roadmap connector.
- [x] **Step 3:** Update README (views, data shape, run instructions).
- [x] **Step 4:** Final verification: JSON identical copies, all refs resolve, responsive classes present (`sm:`, `lg:`).

## Review Focus

- Empty-search + topic filter combined shows the empty-state, not a blank page.
- localStorage full/blocked: progress toggle must not crash the app (try/catch already in subscriber).
- Long code lines in tasks must wrap, not overflow 375px screens (`whitespace-pre-wrap` + `break-word`).
- Roadmap node "lab" links resolve to an existing `sample_labs[].id`.
- CDN offline: page shows loading state, not a blank root (root fallback text kept).
