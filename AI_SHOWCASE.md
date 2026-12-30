# Best AI-Powered Workflow Story — Building Valkyrie Vector with JetBrains WebStorm, Air & Junie

> **Hackathon:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`Category 1 VAL/GC` + `Best AI-Powered Workflow Story` Bonus)  
> **IDE & AI Tooling:** JetBrains WebStorm (`2026.3.2`) + JetBrains Air (`262.834.70` & `air-plugin`) + JetBrains Junie CLI (`26.12.2 / 4327.12`) + WebStorm HTTP Client  
> **60s AI Workflow Video (X):** https://x.com/ibamieh_jo/status/2138116263184318808

---

## 1. The Spatial Coaching Challenge (Category 1 VAL/GC)
VALORANT and Game Changers coaching staff spend hours scrubbing VODs to answer two tactical questions:
1. **Where does the opponent repeatedly throw smokes, recons, flashes, and mollies—and at what round tempo?**
2. **When does their AWPer buy an Operator, Outlaw, or Marshal, and what 2-piece utility combo denies their opening sightline?**

We built **Valkyrie Vector** as a zero-dependency TypeScript application running identically on **Node v24+** (`< 1s` local boot) and **Cloudflare Workers** (`43.86 KiB` global edge).

---

## 2. Context Engineering & JetBrains Air Orchestration
- **Persistent Context (`.junie/AGENTS.md` & `.junie/guidelines.md`):** Locked `[0..100, 0..100]` map coordinate invariants, greedy Euclidean clustering (`r <= 9.5u`), economy tier thresholds (`Full >= 3900 / Half 2400..3899 / Force 1500..2399 / Eco < 1500`), RFC-4180 CSV formula-injection sanitization, and Node v24 type-stripping rules.
- **JetBrains Air Parallel Tracks:** Using WebStorm `2026.3.2`'s bundled `air-plugin` alongside standalone **JetBrains Air (`262.834.70`)**, we orchestrated 3 independent tracks:
  - **Track A:** Spatial clustering, 25×25 Gaussian KDE, Round-Tempo histogram, and CSV exporter (`src/spatial-clusters.ts`).
  - **Track B:** Operator Tendency & Credit-Driven Anti-Op Denial Solver (`src/operator-profiler.ts`).
  - **Track C:** 2-Pane Spatial CAD Blueprint Studio UI (`public/`).
- **Verification Loop:** Tracked `.idea/runConfigurations/` + `docs/jetbrains/valkyrie-api.http` + `12/12` automated tests (`node --test test/valkyrie.test.ts`).

---

## 3. Spotlight Moments: Prompts, Caught Bugs & Rejected Changes
- **The Prompt That Worked:** Specifying exact mathematical invariants in [`.junie/AGENTS.md`](.junie/AGENTS.md) before splitting `src/spatial-clusters.ts` and `src/operator-profiler.ts` across parallel **JetBrains Air** tracks:
  ```markdown
  # Excerpt from .junie/AGENTS.md (persistent repo contract)
  1. Map Coordinate Space: All (x, y) across Ascent, Lotus, Haven normalized to [0, 100] x [0, 100].
  2. Spatial Utility Clustering: Greedy Euclidean clustering with r <= 9.5u within (side, category).
     Round-Tempo buckets (EARLY, MID, LATE, POST_PLANT) sum to 100% (or 0% when empty).
     RFC-4180 CSV export must neutralize formula injection prefixes (=, +, -, @).
  3. Economy Tiers: FULL >= 3900, HALF 2400..3899, FORCE 1500..2399, ECO < 1500.
  ```
- **The Bug an Agent Caught:** `Test 9` and `Test 5` in `test/valkyrie.test.ts` caught two silent edge cases before deploy: unescaped `=cmd|` / `+SUM(` strings in team/player CSV exports and `NaN` division when a team had zero utility events in a round bucket:
  ```text
  ✔ 3. Spatial clustering groups recurring utility within r <= 9.5u (5.27ms)
  ✔ 5. Empty tempo histogram returns 0% across all buckets (0.15ms)
  ✔ 6. KDE density grid normalizes to [0, 1] with peak 1 (1.72ms)
  ✔ 9. RFC-4180 CSV export sanitizes formula prefixes and returns valid CSV (2.49ms)
  ℹ tests 12 | pass 12 | fail 0 | duration_ms 226.74
  ```
- **The Change We Rejected & Why:** We rejected adding `npm` charting/heatmap packages (e.g. `d3` or `chart.js`) in favor of a zero-dependency 25×25 Gaussian KDE grid (`Test 6`) rendered directly on HTML5 Canvas — keeping the entire Cloudflare Worker bundle at `43.86 KiB` with `< 1s` clean-clone judge boot (`node src/dev-server.ts`).

---

## 4. Visual Build & Verification Walkthrough

| Ascent 25×25 KDE & 3D Aim Rays | Credit-Driven Operator Sightlines |
| :---: | :---: |
| ![Ascent 25x25 KDE Heatmap & 3D Aim Rays](docs/screenshots/01-ascent-kde-utility-rays.png) | ![Credit-Driven Operator Sightlines & Anti-Op Denial](docs/screenshots/02-operator-sightlines-anti-op.png) |
| **Track A + C (`src/spatial-clusters.ts`):** Zero-dependency 25×25 Gaussian KDE density heatmap and launch-to-landing aim-ray canvas. | **Track B (`src/operator-profiler.ts`):** Opponent credit slider predicts Operator/Outlaw/Marshal buys and prescribes 2-utility denial coordinates. |

| Lotus GC Clusters & Tempo Histogram | RFC-4180 CSV Export & Coach Brief |
| :---: | :---: |
| ![Lotus Game Changers Utility Clusters & Round-Tempo Histogram](docs/screenshots/03-lotus-gc-clusters-tempo.png) | ![RFC-4180 CSV Cluster Export & Coach Brief](docs/screenshots/04-coach-brief-csv-export.png) |
| **Track A:** Greedy `r <= 9.5u` setup clusters paired with `EARLY / MID / LATE / POST_PLANT` tempo distribution. | **Track A + WebStorm HTTP Client:** Formula-safe `/api/export/clusters.csv` and Markdown Coach Brief verified against `docs/jetbrains/valkyrie-api.http`. |
