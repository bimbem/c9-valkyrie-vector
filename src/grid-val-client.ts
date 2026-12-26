import { SAMPLE_GRID_VAL_PAYLOAD } from './data/valorant-telemetry.ts';
import type { SniperEngagementEvent, UtilityCastEvent } from './types.ts';

const GRID_CACHE = new Map<string, { expiresAt: number; payload: unknown }>();
const CACHE_TTL_MS = 30_000;

export interface GridValEnv {
  GRID_API_KEY?: string;
  GRID_SERIES_STATE_URL?: string;
}

export interface GridValIngestResult {
  ok: true;
  source: 'live_grid' | 'sample_grid_payload' | 'custom_grid_json';
  seriesId: string;
  tournamentName: string;
  mapName: string;
  utilityEventsCount: number;
  sniperEventsCount: number;
  utilityEvents: UtilityCastEvent[];
  sniperEvents: SniperEngagementEvent[];
}

export function normalizeGridValPayload(
  raw: unknown,
  source: GridValIngestResult['source'],
): GridValIngestResult {
  const root = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const dataObj = (root.data && typeof root.data === 'object' ? root.data : root) as Record<string, unknown>;
  const state = (
    dataObj.seriesState && typeof dataObj.seriesState === 'object'
      ? dataObj.seriesState
      : dataObj
  ) as Record<string, unknown>;

  const seriesId = typeof state.id === 'string' && state.id ? state.id : 'grid-val-custom';
  const tournamentObj = (state.tournament && typeof state.tournament === 'object'
    ? state.tournament
    : {}) as Record<string, unknown>;
  const mapObj = (state.map && typeof state.map === 'object' ? state.map : {}) as Record<string, unknown>;

  const rawUtil = Array.isArray(state.utilityEvents) ? state.utilityEvents : [];
  const rawSnip = Array.isArray(state.sniperEvents) ? state.sniperEvents : [];

  const utilityEvents: UtilityCastEvent[] = rawUtil.map((u, idx) => {
    const o = (u || {}) as Record<string, unknown>;
    const timeSec = Number(o.timeSec || 25);
    const postPlant = Boolean(o.postPlant);
    return {
      id: `grid-u-${idx + 1}`,
      mapId: 'ascent',
      round: Number(o.round || idx + 1),
      side: o.side === 'ATTACK' ? 'ATTACK' : 'DEFENSE',
      agent: String(o.agent || 'Sova'),
      player: String(o.player || 'player'),
      category: (o.category as UtilityCastEvent['category']) || 'recon',
      abilityName: String(o.abilityName || 'Ability'),
      tempo: postPlant ? 'POST_PLANT' : timeSec <= 20 ? 'EARLY' : timeSec <= 55 ? 'MID' : 'LATE',
      timeSec,
      originX: Number(o.originX || 50),
      originY: Number(o.originY || 50),
      originZ: Number(o.originZ || 1.5),
      targetX: Number(o.targetX || 65),
      targetY: Number(o.targetY || 35),
      targetZ: Number(o.targetZ || 2.5),
      roundWon: Boolean(o.roundWon),
      postPlant,
    };
  });

  const sniperEvents: SniperEngagementEvent[] = rawSnip.map((s, idx) => {
    const o = (s || {}) as Record<string, unknown>;
    return {
      id: `grid-s-${idx + 1}`,
      mapId: 'ascent',
      round: Number(o.round || idx + 1),
      side: o.side === 'ATTACK' ? 'ATTACK' : 'DEFENSE',
      ecoTier: (o.ecoTier as SniperEngagementEvent['ecoTier']) || 'FULL',
      credits: Number(o.credits || 5200),
      player: String(o.player || 'awper'),
      agent: String(o.agent || 'Jett'),
      weapon: (o.weapon as SniperEngagementEvent['weapon']) || 'OPERATOR',
      acquiredVia: o.acquiredVia === 'PICKUP' ? 'PICKUP' : 'FREEZETIME_BUY',
      holdZone: String(o.holdZone || 'A Rafters -> A Main'),
      shooterX: Number(o.shooterX || 74),
      shooterY: Number(o.shooterY || 16),
      targetX: Number(o.targetX || 74),
      targetY: Number(o.targetY || 50),
      openingDuel: Boolean(o.openingDuel),
      wonDuel: Boolean(o.wonDuel),
      timeSec: Number(o.timeSec || 12),
      rePeeked: Boolean(o.rePeeked),
    };
  });

  return {
    ok: true,
    source,
    seriesId,
    tournamentName: typeof tournamentObj.name === 'string' ? tournamentObj.name : 'Official GRID VALORANT Series',
    mapName: typeof mapObj.name === 'string' ? mapObj.name : 'Ascent',
    utilityEventsCount: utilityEvents.length,
    sniperEventsCount: sniperEvents.length,
    utilityEvents,
    sniperEvents,
  };
}

export async function ingestGridValSeries(
  body: { mode?: string; seriesId?: string; payload?: unknown },
  env: GridValEnv,
): Promise<GridValIngestResult> {
  if (body.payload && typeof body.payload === 'object') {
    return normalizeGridValPayload(body.payload, 'custom_grid_json');
  }

  if (body.mode === 'live' && body.seriesId && env.GRID_API_KEY?.trim()) {
    const cacheKey = body.seriesId.trim();
    const cached = GRID_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return normalizeGridValPayload(cached.payload, 'live_grid');
    }

    const endpoint =
      env.GRID_SERIES_STATE_URL || 'https://api-op.grid.gg/live-data-feed/series-state/graphql';
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.GRID_API_KEY.trim(),
      },
      body: JSON.stringify({
        query: 'query SeriesState($id: ID!) { seriesState(id: $id) { id tournament { name } } }',
        variables: { id: cacheKey },
      }),
      signal: AbortSignal.timeout(4500),
    });

    if (!resp.ok) throw new Error(`GRID_UPSTREAM_${resp.status}`);
    const json = await resp.json();
    GRID_CACHE.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload: json });
    return normalizeGridValPayload(json, 'live_grid');
  }

  return normalizeGridValPayload(SAMPLE_GRID_VAL_PAYLOAD, 'sample_grid_payload');
}
