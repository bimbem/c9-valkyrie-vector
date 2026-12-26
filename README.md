# Valkyrie Vector (`c9-valkyrie-vector`)

> **Cloud9 × JetBrains: Sky's The Limit Hackathon 2026 — Category 1 (VALORANT / Game Changers) + Best AI-Powered Workflow Story**  
> **Live Edge App:** [`https://c9-valkyrie-vector.pinnaclefi-app.workers.dev`](https://c9-valkyrie-vector.pinnaclefi-app.workers.dev)  
> **Demo Video (`0:54`, 1080p):** [`https://youtu.be/LDJnUP1Rk-g`](https://youtu.be/LDJnUP1Rk-g)  
> **10-Slide Pitch Deck:** [`docs/Valkyrie-Vector-Pitch-Deck.pdf`](docs/Valkyrie-Vector-Pitch-Deck.pdf)  
> **AI Workflow Story:** [`AI_SHOWCASE.md`](AI_SHOWCASE.md) · **License:** [MIT](LICENSE)

**Valkyrie Vector** is a zero-dependency TypeScript **VALORANT & Game Changers Spatial Utility Clustering & Operator Sightline Profiler** built for Cloud9 coaching staff. It unifies *both* Category 1 official blueprints in one 2-pane spatial CAD studio running identically on **Node v24+** (`< 1s` boot) and **Cloudflare Workers** (`43.86 KiB` global edge).

---

## Key Capabilities

1. **Blueprint 1 — Utility Placement & Ability Analysis Engine**
   - Plots 3D launch-to-landing utility vectors `(originX, originY, originZ) → (targetX, targetY, targetZ)` across Smokes, Recon, Flashes, Mollies, and Traps on **Ascent**, **Lotus**, and **Haven**.
   - Computes a **25×25 Gaussian Kernel Density (KDE)** heatmap and groups recurring setups via deterministic Euclidean spatial clustering (`r <= 9.5u`).
   - Renders a **4-Bar Round-Tempo Histogram** (`Early 0–20s`, `Mid 20–55s`, `Late 55–100s`, `Post-Plant`) with automated tempo diagnosis and **RFC-4180 CSV Cluster Export** (`/api/export/clusters.csv`).
2. **Blueprint 2 — Operator Tendency & Anti-Op Denial Solver**
   - Tracks `Operator`, `Outlaw`, and `Marshal` buy rates across **Side × Economy Tier** (`FULL / HALF / FORCE / ECO`), Opening Duel Win Rate, and Re-Peek Aggression %.
   - Interactive **Opponent Next-Round Credits Slider (`1,500 – 7,500`)** predicts next-round sniper weapon & hold angle and prescribes a concrete **2-Utility Anti-Op Entry Denial Plan** (exact Smoke + Flash/Recon coordinates).
3. **JetBrains WebStorm + JetBrains Air + Junie Integration**
   - Includes [`.junie/AGENTS.md`](.junie/AGENTS.md), [`.junie/guidelines.md`](.junie/guidelines.md), [`.idea/runConfigurations/`](.idea/runConfigurations/), [`.idea/inspectionProfiles/Project_Default.xml`](.idea/inspectionProfiles/Project_Default.xml), and [`docs/jetbrains/valkyrie-api.http`](docs/jetbrains/valkyrie-api.http).

---

## Screenshots

| Ascent KDE Heatmap & Utility Aim Rays | Operator Sightlines & Anti-Op Solver |
| :---: | :---: |
| ![Ascent KDE & Rays](docs/screenshots/01-ascent-kde-utility-rays.png) | ![Operator Sightlines](docs/screenshots/02-operator-sightlines-anti-op.png) |

| Lotus Game Changers Clusters & Tempo | Coach Tactical Brief & CSV Export |
| :---: | :---: |
| ![Lotus GC Clusters](docs/screenshots/03-lotus-gc-clusters-tempo.png) | ![Coach Brief Modal](docs/screenshots/04-coach-brief-csv-export.png) |

---

## Quick Start (`< 1s` Boot, Zero Dependencies)

Requires **Node.js `v24+`**.

```bash
cp .env.example .env
npm start
# Server listening at http://127.0.0.1:4220
```

Run the automated test suite (`12` tests):

```bash
npm test
```
