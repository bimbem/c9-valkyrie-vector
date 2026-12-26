import type {
  TempoBucket,
  TempoHistogramReport,
  UtilityCastEvent,
  UtilityCluster,
  ValMapId,
} from './types.ts';

const CLUSTER_RADIUS = 9.5;

function dist2d(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}

function inferZoneName(mapId: ValMapId, x: number, y: number): string {
  if (mapId === 'ascent') {
    if (x >= 60 && y <= 34) return 'A Site / Rafters';
    if (x >= 60 && y > 34) return 'A Main';
    if (x <= 32 && y <= 38) return 'B Site / Boathouse';
    if (x <= 32 && y > 38) return 'B Main';
    if (x >= 32 && x <= 44 && y <= 40) return 'Mid Market';
    return 'Mid Courtyard';
  }
  if (mapId === 'lotus') {
    if (x >= 62 && y <= 38) return 'A Site / Tree';
    if (x >= 62 && y > 38) return 'A Rubble';
    if (x <= 34 && y <= 36) return 'C Site / Waterfall';
    if (x <= 34 && y > 36) return 'C Mound';
    return 'B Pillar / Main';
  }
  if (x >= 64 && y <= 36) return 'A Site / Tower';
  if (x >= 64 && y > 36) return 'A Long';
  if (x <= 34 && y <= 36) return 'C Site / Garage';
  if (x <= 34 && y > 36) return 'C Long';
  return 'Mid Window / B';
}

export function clusterUtilityEvents(events: UtilityCastEvent[]): UtilityCluster[] {
  if (events.length === 0) return [];
  const groups: UtilityCastEvent[][] = [];

  for (const ev of events) {
    let matched: UtilityCastEvent[] | null = null;
    for (const g of groups) {
      const head = g[0];
      if (head.side !== ev.side || head.category !== ev.category) continue;
      if (dist2d(head.targetX, head.targetY, ev.targetX, ev.targetY) <= CLUSTER_RADIUS) {
        matched = g;
        break;
      }
    }
    if (matched) matched.push(ev);
    else groups.push([ev]);
  }

  const total = events.length;
  return groups
    .map((g, idx): UtilityCluster => {
      const n = g.length;
      const cx = g.reduce((s, e) => s + e.targetX, 0) / n;
      const cy = g.reduce((s, e) => s + e.targetY, 0) / n;
      const ox = g.reduce((s, e) => s + e.originX, 0) / n;
      const oy = g.reduce((s, e) => s + e.originY, 0) / n;
      const az = g.reduce((s, e) => s + e.targetZ, 0) / n;
      const wins = g.filter((e) => e.roundWon).length;

      const tempoCounts = new Map<TempoBucket, number>();
      for (const e of g) tempoCounts.set(e.tempo, (tempoCounts.get(e.tempo) || 0) + 1);
      const dominantTempo = [...tempoCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];

      const agents = [...new Set(g.map((e) => e.agent))];
      const zone = inferZoneName(g[0].mapId, cx, cy);
      const winRatePct = Math.round((wins / n) * 100);

      const coachNote =
        dominantTempo === 'EARLY'
          ? `Early-round (${g[0].timeSec}s) ${g[0].category} set-play; bait out before mid-round pivot.`
          : dominantTempo === 'POST_PLANT'
            ? `Post-plant denial lineup (${winRatePct}% WR); clear ${zone} flank early.`
            : `Execute cluster on ${zone} (${winRatePct}% WR); pre-place counter-utility.`;

      return {
        clusterId: `CL-${idx + 1}`,
        mapId: g[0].mapId,
        side: g[0].side,
        category: g[0].category,
        callsignZone: zone,
        sampleCount: n,
        usageSharePct: Math.round((n / total) * 100),
        roundWinRatePct: winRatePct,
        centroidX: Number(cx.toFixed(1)),
        centroidY: Number(cy.toFixed(1)),
        avgOriginX: Number(ox.toFixed(1)),
        avgOriginY: Number(oy.toFixed(1)),
        avgZ: Number(az.toFixed(1)),
        dominantTempo,
        agents,
        coachNote,
      };
    })
    .sort((a, b) => b.sampleCount - a.sampleCount || b.roundWinRatePct - a.roundWinRatePct);
}

export function computeTempoHistogram(events: UtilityCastEvent[]): TempoHistogramReport {
  const defs: Array<{ bucket: TempoBucket; label: string; windowLabel: string }> = [
    { bucket: 'EARLY', label: 'Early', windowLabel: '0–20s' },
    { bucket: 'MID', label: 'Mid', windowLabel: '20–55s' },
    { bucket: 'LATE', label: 'Late', windowLabel: '55–100s' },
    { bucket: 'POST_PLANT', label: 'Post-Plant', windowLabel: 'Spike Down' },
  ];

  const total = events.length;
  const counts = new Map<TempoBucket, number>();
  for (const e of events) counts.set(e.tempo, (counts.get(e.tempo) || 0) + 1);

  const buckets = defs.map((d) => {
    const c = counts.get(d.bucket) || 0;
    return {
      ...d,
      count: c,
      pct: total > 0 ? Math.round((c / total) * 100) : 0,
    };
  });

  // Ensure exact 100% sum when non-empty
  if (total > 0) {
    const sum = buckets.reduce((s, b) => s + b.pct, 0);
    if (sum !== 100) {
      const topIdx = buckets.reduce((best, b, i, arr) => (b.count > arr[best].count ? i : best), 0);
      buckets[topIdx].pct += 100 - sum;
    }
  }

  const earlyPct = buckets[0].pct;
  const latePct = buckets[2].pct + buckets[3].pct;
  let coachDiagnosis = 'Balanced utility pacing across early info and late executes.';
  if (total === 0) coachDiagnosis = 'No utility events match the active filter.';
  else if (earlyPct >= 50) {
    coachDiagnosis = `Burns ${earlyPct}% of utility in Early 0–20s — vulnerable to 45s late site pivots.`;
  } else if (latePct >= 50) {
    coachDiagnosis = `Holds ${latePct}% of utility for Late/Post-Plant — punish weak early map control.`;
  }

  return { totalEvents: total, buckets, coachDiagnosis };
}

export function computeKdeGrid(
  events: UtilityCastEvent[],
  gridSize = 25,
  bandwidth = 8.0,
): number[][] {
  const grid: number[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
  if (events.length === 0) return grid;

  const twoSigmaSq = 2 * bandwidth * bandwidth;
  let maxVal = 0;

  for (let gy = 0; gy < gridSize; gy += 1) {
    const y = ((gy + 0.5) / gridSize) * 100;
    for (let gx = 0; gx < gridSize; gx += 1) {
      const x = ((gx + 0.5) / gridSize) * 100;
      let val = 0;
      for (const ev of events) {
        const dx = x - ev.targetX;
        const dy = y - ev.targetY;
        val += Math.exp(-(dx * dx + dy * dy) / twoSigmaSq);
      }
      grid[gy][gx] = val;
      if (val > maxVal) maxVal = val;
    }
  }

  if (maxVal > 0) {
    for (let gy = 0; gy < gridSize; gy += 1) {
      for (let gx = 0; gx < gridSize; gx += 1) {
        grid[gy][gx] = Number((grid[gy][gx] / maxVal).toFixed(3));
      }
    }
  }

  return grid;
}

function csvSafeCell(raw: string | number): string {
  const s = String(raw);
  const neutralized = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportClustersCsv(clusters: UtilityCluster[]): string {
  const header = [
    'cluster_id',
    'map',
    'side',
    'category',
    'zone',
    'count',
    'usage_pct',
    'win_rate_pct',
    'origin_x',
    'origin_y',
    'target_x',
    'target_y',
    'avg_z',
    'dominant_tempo',
    'agents',
    'coach_note',
  ].join(',');

  const rows = clusters.map((c) =>
    [
      c.clusterId,
      c.mapId,
      c.side,
      c.category,
      c.callsignZone,
      c.sampleCount,
      c.usageSharePct,
      c.roundWinRatePct,
      c.avgOriginX,
      c.avgOriginY,
      c.centroidX,
      c.centroidY,
      c.avgZ,
      c.dominantTempo,
      c.agents.join('; '),
      c.coachNote,
    ]
      .map(csvSafeCell)
      .join(','),
  );

  return [header, ...rows].join('\n');
}
