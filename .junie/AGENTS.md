# Valkyrie Vector (`c9-valkyrie-vector`) — Junie & JetBrains Air Guidelines

## Runtime & TypeScript Rules (Zero-Dependency Node v24 + Cloudflare Workers)
- Never add npm runtime or build dependencies (`npm start` and `npm test` must boot in `< 1s`).
- Never use TypeScript `enum`, `namespace`, or constructor parameter properties (`constructor(public x: number)`).
- Always use `import type { ... } from './types.ts'` for type-only imports and explicit `.ts` file extensions on relative imports.

## Domain Invariants
1. **Map Coordinate Space:** All `(x, y)` coordinates across `Ascent`, `Lotus`, and `Haven` are normalized to `[0, 100] × [0, 100]`.
2. **Spatial Utility Clustering (`src/spatial-clusters.ts`):**
   - Greedy deterministic Euclidean clustering with radius `r <= 9.5` map units within matching `(side, category)`.
   - Round-Tempo Histogram buckets (`EARLY`, `MID`, `LATE`, `POST_PLANT`) must sum to `100%` (or `0%` when empty).
   - RFC-4180 CSV export (`/api/export/clusters.csv`) must neutralize formula injection prefixes (`=`, `+`, `-`, `@`).
3. **Operator & Economy Profiler (`src/operator-profiler.ts`):**
   - Economy tiers: `FULL >= 3900`, `HALF 2400..3899`, `FORCE 1500..2399`, `ECO < 1500`.
   - Next-round sniper prediction must reflect credit thresholds (`>= 4700` full Operator, `3900..4699` glass-cannon force, `>= 2400` Outlaw).
4. **GRID Security:** `GRID_API_KEY` is optional and strictly server-only (`x-api-key` header in `src/grid-val-client.ts`). Never expose keys in `public/`.
