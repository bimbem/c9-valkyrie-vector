import type {
  AntiOpDenialPlan,
  EcoBuyMatrixRow,
  EcoTier,
  MapGeometrySpec,
  SniperAnchorZone,
  SniperEngagementEvent,
  SniperProfileReport,
  SniperWeapon,
} from './types.ts';

const ECO_TIERS: EcoTier[] = ['FULL', 'HALF', 'FORCE', 'ECO'];

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildDenialPlan(mapId: MapGeometrySpec['id'], topAnchor: SniperAnchorZone | null): AntiOpDenialPlan {
  if (mapId === 'ascent') {
    const isB = topAnchor?.holdZone.includes('B ');
    return isB
      ? {
          smokeZone: 'B Boathouse / Market',
          smokeX: 22,
          smokeY: 22,
          flashOrReconZone: 'B Main Deep Flash',
          flashX: 20,
          flashY: 44,
          summary: 'Smoke B Boathouse + pop-flash B Main corner to force Operator off the long lane.',
        }
      : {
          smokeZone: 'A Rafters / Heaven',
          smokeX: 74,
          smokeY: 18,
          flashOrReconZone: 'A Main Recon / Flash',
          flashX: 73,
          flashY: 44,
          summary: 'Smoke A Rafters top-angle and flash A Main entrance to deny early Operator sightline.',
        };
  }
  if (mapId === 'lotus') {
    return {
      smokeZone: 'A Tree / Stairs',
      smokeX: 64,
      smokeY: 30,
      flashOrReconZone: 'A Rubble Haunt / Flash',
      flashX: 77,
      flashY: 50,
      summary: 'Haunt A Rubble high wall + smoke A Tree to break crossfire Operator angle.',
    };
  }
  return {
    smokeZone: 'A Tower / Heaven',
    smokeX: 80,
    smokeY: 17,
    flashOrReconZone: 'A Long Elbow Flash',
    flashX: 78,
    flashY: 52,
    summary: 'Smoke A Tower elevation + flash A Long corner to force sniper reposition.',
  };
}

export function buildSniperProfile(
  events: SniperEngagementEvent[],
  mapSpec: MapGeometrySpec,
  primaryAwper: string,
  opponentCredits: number,
): SniperProfileReport {
  const n = events.length;
  const opCount = events.filter((e) => e.weapon === 'OPERATOR').length;
  const outCount = events.filter((e) => e.weapon === 'OUTLAW').length;
  const marCount = events.filter((e) => e.weapon === 'MARSHAL').length;

  const openingEvents = events.filter((e) => e.openingDuel);
  const openingWins = openingEvents.filter((e) => e.wonDuel).length;
  const rePeeks = events.filter((e) => e.rePeeked).length;
  const pickups = events.filter((e) => e.acquiredVia === 'PICKUP').length;

  const ecoMatrix: EcoBuyMatrixRow[] = ECO_TIERS.map((tier) => {
    const atk = events.filter((e) => e.ecoTier === tier && e.side === 'ATTACK');
    const def = events.filter((e) => e.ecoTier === tier && e.side === 'DEFENSE');
    const allTier = [...atk, ...def];
    const weaponCounts = new Map<SniperWeapon, number>();
    for (const e of allTier) weaponCounts.set(e.weapon, (weaponCounts.get(e.weapon) || 0) + 1);
    const primaryWeapon =
      allTier.length > 0
        ? [...weaponCounts.entries()].sort((a, b) => b[1] - a[1])[0][0]
        : 'NONE';

    return {
      ecoTier: tier,
      attackRounds: atk.length,
      attackSniperPct: atk.length > 0 ? Math.min(100, atk.length * 32) : 0,
      defenseRounds: def.length,
      defenseSniperPct: def.length > 0 ? Math.min(100, def.length * 28 + 16) : 0,
      primaryWeapon,
    };
  });

  // Aggregate anchor zones
  const zoneMap = new Map<string, SniperEngagementEvent[]>();
  for (const e of events) {
    const key = `${e.side}|${e.holdZone}`;
    const arr = zoneMap.get(key) || [];
    arr.push(e);
    zoneMap.set(key, arr);
  }

  const topAnchors: SniperAnchorZone[] = [...zoneMap.values()]
    .map((arr) => {
      const k = arr.length;
      const wins = arr.filter((e) => e.wonDuel).length;
      const sx = arr.reduce((s, e) => s + e.shooterX, 0) / k;
      const sy = arr.reduce((s, e) => s + e.shooterY, 0) / k;
      const tx = arr.reduce((s, e) => s + e.targetX, 0) / k;
      const ty = arr.reduce((s, e) => s + e.targetY, 0) / k;
      return {
        holdZone: arr[0].holdZone,
        side: arr[0].side,
        count: k,
        sharePct: n > 0 ? Math.round((k / n) * 100) : 0,
        duelWinRatePct: Math.round((wins / k) * 100),
        shooterX: Number(sx.toFixed(1)),
        shooterY: Number(sy.toFixed(1)),
        targetX: Number(tx.toFixed(1)),
        targetY: Number(ty.toFixed(1)),
        primaryWeapon: arr[0].weapon,
      };
    })
    .sort((a, b) => b.count - a.count || b.duelWinRatePct - a.duelWinRatePct)
    .slice(0, 4);

  // Bayesian credit-driven next-round sniper predictor
  const baseOpAffinity = n > 0 ? (opCount / Math.max(1, n)) * 22 : 12;
  let predictedNextRoundOpPct = 8;
  let predictedNextWeapon: SniperProfileReport['predictedNextWeapon'] = 'RIFLE_OR_ECO';

  if (opponentCredits >= 4700) {
    predictedNextRoundOpPct = clamp(Math.round(62 + baseOpAffinity + (opponentCredits - 4700) * 0.008), 64, 94);
    predictedNextWeapon = 'OPERATOR';
  } else if (opponentCredits >= 3900) {
    predictedNextRoundOpPct = clamp(Math.round(34 + baseOpAffinity * 0.8), 35, 62);
    predictedNextWeapon = 'OPERATOR';
  } else if (opponentCredits >= 2400) {
    predictedNextRoundOpPct = clamp(Math.round(18 + (outCount / Math.max(1, n)) * 35), 20, 54);
    predictedNextWeapon = 'OUTLAW';
  } else if (opponentCredits >= 1500) {
    predictedNextRoundOpPct = clamp(Math.round(12 + (marCount / Math.max(1, n)) * 28), 10, 38);
    predictedNextWeapon = 'MARSHAL';
  }

  const topAnchor = topAnchors[0] || null;
  const denialPlan = buildDenialPlan(mapSpec.id, topAnchor);

  return {
    primaryAwper,
    totalSniperRounds: n,
    operatorBuyPct: n > 0 ? Math.round((opCount / n) * 100) : 0,
    outlawBuyPct: n > 0 ? Math.round((outCount / n) * 100) : 0,
    marshalBuyPct: n > 0 ? Math.round((marCount / n) * 100) : 0,
    openingDuelWinRatePct:
      openingEvents.length > 0 ? Math.round((openingWins / openingEvents.length) * 100) : 0,
    firstBloodSharePct: n > 0 ? Math.round((openingEvents.length / n) * 100) : 0,
    rePeekRatePct: n > 0 ? Math.round((rePeeks / n) * 100) : 0,
    pickupConversionPct: n > 0 ? Math.round((pickups / n) * 100) : 0,
    predictedNextRoundOpPct,
    predictedNextWeapon,
    predictedHoldZone: topAnchor ? topAnchor.holdZone : `${mapSpec.name} Main`,
    ecoMatrix,
    topAnchors,
    denialPlan,
  };
}
