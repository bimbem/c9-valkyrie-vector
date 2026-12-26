import { MAP_GEOMETRIES, VAL_TEAMS } from './data/valorant-telemetry.ts';
import { ingestGridValSeries } from './grid-val-client.ts';
import { buildSniperProfile } from './operator-profiler.ts';
import {
  clusterUtilityEvents,
  computeKdeGrid,
  computeTempoHistogram,
  exportClustersCsv,
} from './spatial-clusters.ts';
import type { AnalyzeRequest, AnalyzeResponse, ValMapId } from './types.ts';

export interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  APP_NAME?: string;
  GRID_API_KEY?: string;
  GRID_SERIES_STATE_URL?: string;
  RATE_LIMIT_PER_MIN?: string;
}

const MAX_BODY_BYTES = 262_144;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function resetRateLimitBuckets(): void {
  buckets.clear();
}

function checkRateLimit(ip: string, limit: number): boolean {
  const now = Date.now();
  const cur = buckets.get(ip);
  if (!cur || now >= cur.resetAt) {
    if (buckets.size > 1000) buckets.clear();
    buckets.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  cur.count += 1;
  return cur.count <= limit;
}

async function readJsonBody<T>(request: Request): Promise<T> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE');
  if (!text.trim()) return {} as T;
  return JSON.parse(text) as T;
}

export function runValkyrieAnalysis(req: AnalyzeRequest): AnalyzeResponse {
  const t0 = performance.now();
  const team = VAL_TEAMS.find((t) => t.id === req.teamId) || VAL_TEAMS[0];
  const mapId: ValMapId = req.mapId && MAP_GEOMETRIES[req.mapId] ? req.mapId : 'ascent';
  const map = MAP_GEOMETRIES[mapId];
  const side = req.side || 'ALL';
  const category = req.category || 'ALL';
  const tempo = req.tempo || 'ALL';
  const opponentCredits = Math.max(0, Math.min(9000, Number(req.opponentCredits ?? 5200)));

  const utilityEvents = team.utilityEvents.filter((e) => {
    if (e.mapId !== mapId) return false;
    if (side !== 'ALL' && e.side !== side) return false;
    if (category !== 'ALL' && e.category !== category) return false;
    if (tempo !== 'ALL' && e.tempo !== tempo) return false;
    return true;
  });

  const sniperEvents = team.sniperEvents.filter((e) => {
    if (e.mapId !== mapId) return false;
    if (side !== 'ALL' && e.side !== side) return false;
    return true;
  });

  const clusters = clusterUtilityEvents(utilityEvents);
  const tempoHistogram = computeTempoHistogram(utilityEvents);
  const kdeGrid = computeKdeGrid(utilityEvents, 25, 8.0);
  const sniperProfile = buildSniperProfile(sniperEvents, map, team.primaryAwper, opponentCredits);

  const coachBriefMarkdown = [
    `# Cloud9 Tactical Brief — vs ${team.name} (${team.tag}) on ${map.name}`,
    '',
    `- **Circuit:** ${team.circuit} | **Primary AWPer:** ${team.primaryAwper}`,
    `- **Filter:** Side=${side} | Category=${category} | Opp Credits=${opponentCredits}`,
    `- **Next-Round Sniper Threat:** **${sniperProfile.predictedNextRoundOpPct}%** (${sniperProfile.predictedNextWeapon}) on **${sniperProfile.predictedHoldZone}**`,
    `- **Opening Duel Win Rate:** ${sniperProfile.openingDuelWinRatePct}% | **Re-Peek Rate:** ${sniperProfile.rePeekRatePct}%`,
    '',
    '## Anti-Operator Entry Denial Plan',
    `- **Smoke Target:** ${sniperProfile.denialPlan.smokeZone} (${sniperProfile.denialPlan.smokeX}, ${sniperProfile.denialPlan.smokeY})`,
    `- **Flash / Recon Target:** ${sniperProfile.denialPlan.flashOrReconZone} (${sniperProfile.denialPlan.flashX}, ${sniperProfile.denialPlan.flashY})`,
    `- **Call:** ${sniperProfile.denialPlan.summary}`,
    '',
    '## Top Recurring Utility Set-Plays',
    ...clusters.slice(0, 4).map(
      (c) =>
        `- **${c.clusterId} (${c.callsignZone} · ${c.category} · ${c.side}):** ${c.sampleCount}x (${c.roundWinRatePct}% WR, ${c.dominantTempo}) — ${c.coachNote}`,
    ),
    '',
    `## Tempo Diagnosis`,
    `- ${tempoHistogram.coachDiagnosis}`,
  ].join('\n');

  const evalLatencyMs = Number((performance.now() - t0).toFixed(2));

  return {
    ok: true,
    teamId: team.id,
    teamName: team.name,
    teamTag: team.tag,
    circuit: team.circuit,
    map,
    side,
    category,
    tempo,
    opponentCredits,
    utilityEvents,
    clusters,
    tempoHistogram,
    kdeGrid,
    sniperEvents,
    sniperProfile,
    coachBriefMarkdown,
    evalLatencyMs,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const ip = request.headers.get('cf-connecting-ip') || '127.0.0.1';
    const limit = Math.max(1, Number(env.RATE_LIMIT_PER_MIN || '60'));
    if (!checkRateLimit(ip, limit)) {
      return Response.json({ ok: false, error: 'RATE_LIMITED' }, { status: 429 });
    }

    if (request.method === 'GET' && url.pathname === '/api/health') {
      return Response.json({
        ok: true,
        app: env.APP_NAME || 'Cloud9 Valkyrie Vector',
        gridMode: env.GRID_API_KEY?.trim() ? 'live_key_configured' : 'snapshot_telemetry',
        mapsLoaded: Object.keys(MAP_GEOMETRIES).length,
        teamsLoaded: VAL_TEAMS.length,
        timestamp: new Date().toISOString(),
      });
    }

    if (request.method === 'GET' && url.pathname === '/api/bootstrap') {
      return Response.json({
        ok: true,
        maps: Object.values(MAP_GEOMETRIES).map((m) => ({
          id: m.id,
          name: m.name,
          subtitle: m.subtitle,
        })),
        teams: VAL_TEAMS.map((t) => ({
          id: t.id,
          name: t.name,
          tag: t.tag,
          circuit: t.circuit,
          primaryAwper: t.primaryAwper,
          styleSummary: t.styleSummary,
        })),
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/analyze') {
      try {
        const body = await readJsonBody<AnalyzeRequest>(request);
        return Response.json(runValkyrieAnalysis(body));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'INVALID_JSON';
        const status = msg === 'PAYLOAD_TOO_LARGE' ? 413 : 400;
        return Response.json({ ok: false, error: msg }, { status });
      }
    }

    if (request.method === 'GET' && url.pathname === '/api/export/clusters.csv') {
      const teamId = url.searchParams.get('team') || 'nova-gc';
      const mapId = (url.searchParams.get('map') as ValMapId) || 'ascent';
      const side = (url.searchParams.get('side') as AnalyzeRequest['side']) || 'ALL';
      const analysis = runValkyrieAnalysis({ teamId, mapId, side });
      const csv = exportClustersCsv(analysis.clusters);
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="valkyrie-clusters-${analysis.teamTag.toLowerCase()}-${mapId}.csv"`,
        },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/grid/ingest') {
      try {
        const body = await readJsonBody<{ mode?: string; seriesId?: string; payload?: unknown }>(request);
        const res = await ingestGridValSeries(body, env);
        return Response.json(res);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'GRID_INGEST_FAILED';
        const status = msg.startsWith('GRID_UPSTREAM_') ? 502 : 400;
        return Response.json({ ok: false, error: msg }, { status });
      }
    }

    return Response.json({ ok: false, error: 'NOT_FOUND' }, { status: 404 });
  },
};
