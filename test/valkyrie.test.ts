import assert from 'node:assert/strict';
import test from 'node:test';
import { SAMPLE_GRID_VAL_PAYLOAD } from '../src/data/valorant-telemetry.ts';
import { normalizeGridValPayload } from '../src/grid-val-client.ts';
import {
  clusterUtilityEvents,
  computeKdeGrid,
  computeTempoHistogram,
  exportClustersCsv,
} from '../src/spatial-clusters.ts';
import worker, { resetRateLimitBuckets, runValkyrieAnalysis } from '../src/worker.ts';

const MOCK_ENV = {
  ASSETS: { async fetch() { return new Response('ok', { status: 200 }); } },
  RATE_LIMIT_PER_MIN: '60',
};

test('1. GET /api/health returns 200 with 3 maps and 3 teams', async () => {
  resetRateLimitBuckets();
  const res = await worker.fetch(new Request('http://localhost/api/health'), MOCK_ENV);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; mapsLoaded: number; teamsLoaded: number };
  assert.equal(body.ok, true);
  assert.equal(body.mapsLoaded, 3);
  assert.equal(body.teamsLoaded, 3);
});

test('2. GET /api/bootstrap returns maps and VCT/GC teams', async () => {
  resetRateLimitBuckets();
  const res = await worker.fetch(new Request('http://localhost/api/bootstrap'), MOCK_ENV);
  assert.equal(res.status, 200);
  const body = (await res.json()) as { ok: boolean; maps: unknown[]; teams: unknown[] };
  assert.equal(body.maps.length, 3);
  assert.equal(body.teams.length, 3);
});

test('3. Spatial clustering groups recurring utility within r <= 9.5u', () => {
  const analysis = runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent' });
  assert.ok(analysis.clusters.length >= 4);
  assert.ok(analysis.clusters[0].sampleCount >= 3);
});

test('4. Round-Tempo histogram percentages sum to 100%', () => {
  const analysis = runValkyrieAnalysis({ teamId: 'stratos-vct', mapId: 'ascent' });
  const sum = analysis.tempoHistogram.buckets.reduce((s, b) => s + b.pct, 0);
  assert.equal(sum, 100);
});

test('5. Empty tempo histogram returns 0% across all buckets', () => {
  const empty = computeTempoHistogram([]);
  assert.equal(empty.totalEvents, 0);
  assert.equal(empty.buckets.reduce((s, b) => s + b.pct, 0), 0);
});

test('6. KDE density grid normalizes to [0, 1] with peak 1', () => {
  const analysis = runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent' });
  const flat = analysis.kdeGrid.flat();
  assert.equal(analysis.kdeGrid.length, 25);
  assert.ok(Math.max(...flat) === 1);
  assert.ok(Math.min(...flat) >= 0);
});

test('7. Credit-driven Operator predictor scales with opponent economy', () => {
  const rich = runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent', opponentCredits: 5600 });
  const broke = runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent', opponentCredits: 1600 });
  assert.ok(rich.sniperProfile.predictedNextRoundOpPct >= 65);
  assert.equal(rich.sniperProfile.predictedNextWeapon, 'OPERATOR');
  assert.ok(broke.sniperProfile.predictedNextRoundOpPct <= 35);
});

test('8. Side x Economy matrix covers FULL, HALF, FORCE, ECO', () => {
  const analysis = runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent' });
  assert.equal(analysis.sniperProfile.ecoMatrix.length, 4);
});

test('9. RFC-4180 CSV export sanitizes formula prefixes and returns valid CSV', async () => {
  resetRateLimitBuckets();
  const res = await worker.fetch(
    new Request('http://localhost/api/export/clusters.csv?team=nova-gc&map=ascent&side=ALL'),
    MOCK_ENV,
  );
  assert.equal(res.status, 200);
  assert.ok(res.headers.get('content-type')?.includes('text/csv'));
  const text = await res.text();
  assert.ok(text.startsWith('cluster_id,map,side,category,zone,count,'));
  const csvSanitized = exportClustersCsv([
    {
      ...clusterUtilityEvents(runValkyrieAnalysis({ teamId: 'nova-gc', mapId: 'ascent' }).utilityEvents)[0],
      coachNote: '=CMD()',
    },
  ]);
  assert.ok(csvSanitized.includes("'=CMD()"));
});

test('10. GRID VALORANT JSON ingestion normalizes sample payload', () => {
  const res = normalizeGridValPayload(SAMPLE_GRID_VAL_PAYLOAD, 'sample_grid_payload');
  assert.equal(res.ok, true);
  assert.equal(res.utilityEventsCount, 2);
  assert.equal(res.sniperEventsCount, 1);
});

test('11. POST /api/analyze returns 400 on malformed JSON', async () => {
  resetRateLimitBuckets();
  const res = await worker.fetch(
    new Request('http://localhost/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid',
    }),
    MOCK_ENV,
  );
  assert.equal(res.status, 400);
});

test('12. IP rate limiter enforces RATE_LIMIT_PER_MIN and returns 429', async () => {
  resetRateLimitBuckets();
  const tight = { ...MOCK_ENV, RATE_LIMIT_PER_MIN: '2' };
  assert.equal((await worker.fetch(new Request('http://localhost/api/health'), tight)).status, 200);
  assert.equal((await worker.fetch(new Request('http://localhost/api/health'), tight)).status, 200);
  assert.equal((await worker.fetch(new Request('http://localhost/api/health'), tight)).status, 429);
});
