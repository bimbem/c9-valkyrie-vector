# Best AI-Powered Workflow Story — Building Valkyrie Vector with JetBrains WebStorm, Air & Junie

> **Hackathon:** Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 (`Category 1 VAL/GC` + `Best AI-Powered Workflow Story` Bonus)  
> **IDE & AI Tooling:** JetBrains WebStorm (`2026.3.2`) + JetBrains Air (`262.834.70` & `air-plugin`) + JetBrains Junie CLI (`26.12.2 / 4327.12`) + WebStorm HTTP Client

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
- **The Prompt That Worked:** Specifying exact mathematical invariants in [`.junie/AGENTS.md`](.junie/AGENTS.md) (`[0..100, 0..100]` map coordinates, greedy Euclidean clustering `r <= 9.5u`, economy tiers `Full >= 3900 / Half 2400..3899 / Force 1500..2399 / Eco < 1500`, and Node v24 type-stripping rules) before splitting `src/spatial-clusters.ts` and `src/operator-profiler.ts` across parallel **JetBrains Air** tracks.
- **The Bug an Agent Caught:** `Test 9` in `test/valkyrie.test.ts` (`RFC-4180 CSV export sanitizes formula prefixes and returns valid CSV`) and `Test 5` (`Empty tempo histogram returns 0% across all buckets`) caught two silent edge cases before deploy: unescaped `=cmd|` / `+SUM(` strings in team/player CSV exports and `NaN` division when a team had zero utility events in a round bucket.
- **The Change We Rejected & Why:** We rejected adding `npm` charting/heatmap packages (e.g. `d3` or `chart.js`) in favor of a zero-dependency 25×25 Gaussian KDE grid (`Test 6: KDE density grid normalizes to [0, 1] with peak 1`) rendered directly on HTML5 Canvas — keeping the entire Cloudflare Worker bundle at `43.86 KiB` with `< 1s` clean-clone judge boot (`node src/dev-server.ts`).
