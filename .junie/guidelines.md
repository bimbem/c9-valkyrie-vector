# Junie Project Guidelines — Valkyrie Vector

- Follow `.junie/AGENTS.md` for all spatial math, CSV safety, and Node v24 TypeScript rules.
- Keep `src/spatial-clusters.ts` and `src/operator-profiler.ts` pure, deterministic, and `< 20ms` per `/api/analyze` request.
- Test all endpoints in `docs/jetbrains/valkyrie-api.http` and verify `npm test` passes 100%.
