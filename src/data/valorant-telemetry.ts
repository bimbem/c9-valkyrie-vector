import type {
  EcoTier,
  MapGeometrySpec,
  SniperEngagementEvent,
  SniperWeapon,
  TempoBucket,
  UtilityCastEvent,
  UtilityCategory,
  ValMapId,
  ValSide,
  ValTeamProfile,
} from '../types.ts';

export const MAP_GEOMETRIES: Record<ValMapId, MapGeometrySpec> = {
  ascent: {
    id: 'ascent',
    name: 'Ascent',
    subtitle: 'Mid-Control Courtyard · A Rafters / B Boathouse Elevation',
    sites: [
      { label: 'A SITE', x: 64, y: 20, w: 20, h: 20 },
      { label: 'B SITE', x: 14, y: 22, w: 20, h: 22 },
    ],
    callouts: [
      { name: 'A Rafters', x: 74, y: 15 },
      { name: 'A Main', x: 74, y: 54 },
      { name: 'A Tree', x: 56, y: 31 },
      { name: 'Mid Courtyard', x: 48, y: 48 },
      { name: 'Mid Market', x: 37, y: 34 },
      { name: 'B Main', x: 20, y: 58 },
      { name: 'B Boathouse', x: 18, y: 16 },
      { name: 'CT Spawn', x: 48, y: 12 },
      { name: 'T Spawn', x: 48, y: 86 },
    ],
    walls: [
      { x: 6, y: 6, w: 88, h: 3 },
      { x: 6, y: 91, w: 88, h: 3 },
      { x: 35, y: 20, w: 8, h: 11 },
      { x: 57, y: 20, w: 6, h: 11 },
      { x: 36, y: 52, w: 8, h: 14 },
      { x: 56, y: 52, w: 8, h: 14 },
      { x: 46, y: 60, w: 8, h: 10 },
    ],
  },
  lotus: {
    id: 'lotus',
    name: 'Lotus',
    subtitle: '3-Site Rotating Doors · A Rubble / B Pillar / C Mound',
    sites: [
      { label: 'A SITE', x: 70, y: 22, w: 18, h: 20 },
      { label: 'B SITE', x: 42, y: 26, w: 16, h: 18 },
      { label: 'C SITE', x: 12, y: 24, w: 18, h: 20 },
    ],
    callouts: [
      { name: 'A Rubble', x: 78, y: 56 },
      { name: 'A Tree', x: 63, y: 32 },
      { name: 'B Pillar', x: 50, y: 36 },
      { name: 'B Main', x: 49, y: 56 },
      { name: 'C Mound', x: 21, y: 56 },
      { name: 'Waterfall', x: 22, y: 16 },
      { name: 'CT Spawn', x: 50, y: 11 },
      { name: 'T Spawn', x: 50, y: 86 },
    ],
    walls: [
      { x: 6, y: 6, w: 88, h: 3 },
      { x: 6, y: 91, w: 88, h: 3 },
      { x: 31, y: 22, w: 9, h: 16 },
      { x: 60, y: 22, w: 9, h: 16 },
      { x: 34, y: 54, w: 8, h: 14 },
      { x: 58, y: 54, w: 8, h: 14 },
    ],
  },
  haven: {
    id: 'haven',
    name: 'Haven',
    subtitle: '3-Site Long Sightlines · A Tower / Mid Window / C Long',
    sites: [
      { label: 'A SITE', x: 68, y: 20, w: 19, h: 19 },
      { label: 'B SITE', x: 41, y: 24, w: 18, h: 18 },
      { label: 'C SITE', x: 12, y: 22, w: 19, h: 20 },
    ],
    callouts: [
      { name: 'A Tower', x: 80, y: 16 },
      { name: 'A Long', x: 78, y: 58 },
      { name: 'Mid Window', x: 49, y: 47 },
      { name: 'Garage', x: 31, y: 44 },
      { name: 'C Long', x: 16, y: 60 },
      { name: 'CT Spawn', x: 50, y: 11 },
      { name: 'T Spawn', x: 50, y: 86 },
    ],
    walls: [
      { x: 6, y: 6, w: 88, h: 3 },
      { x: 6, y: 91, w: 88, h: 3 },
      { x: 32, y: 21, w: 7, h: 15 },
      { x: 60, y: 21, w: 7, h: 15 },
      { x: 24, y: 52, w: 8, h: 14 },
      { x: 66, y: 52, w: 8, h: 14 },
    ],
  },
};

function tempoFromSec(sec: number, postPlant: boolean): TempoBucket {
  if (postPlant) return 'POST_PLANT';
  if (sec <= 20) return 'EARLY';
  if (sec <= 55) return 'MID';
  return 'LATE';
}

interface UtilitySeed {
  mapId: ValMapId;
  side: ValSide;
  agent: string;
  player: string;
  category: UtilityCategory;
  abilityName: string;
  originX: number;
  originY: number;
  originZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  baseSec: number;
  postPlant: boolean;
  count: number;
  winBias: number;
}

function expandUtilitySeeds(teamTag: string, seeds: UtilitySeed[]): UtilityCastEvent[] {
  const out: UtilityCastEvent[] = [];
  let seq = 1;
  for (const s of seeds) {
    for (let i = 0; i < s.count; i += 1) {
      const jitterX = ((i % 3) - 1) * 2.1;
      const jitterY = (((i + 1) % 3) - 1) * 2.1;
      const timeSec = Math.max(4, Math.min(98, s.baseSec + ((i % 4) - 1) * 3));
      const round = ((seq * 3) % 24) + 1;
      const roundWon = (i + seq) % 10 < Math.round(s.winBias * 10);
      out.push({
        id: `${teamTag}-u-${seq}`,
        mapId: s.mapId,
        round,
        side: s.side,
        agent: s.agent,
        player: s.player,
        category: s.category,
        abilityName: s.abilityName,
        tempo: tempoFromSec(timeSec, s.postPlant),
        timeSec,
        originX: Number((s.originX + jitterX * 0.6).toFixed(1)),
        originY: Number((s.originY + jitterY * 0.6).toFixed(1)),
        originZ: s.originZ,
        targetX: Number((s.targetX + jitterX).toFixed(1)),
        targetY: Number((s.targetY + jitterY).toFixed(1)),
        targetZ: s.targetZ,
        roundWon,
        postPlant: s.postPlant,
      });
      seq += 1;
    }
  }
  return out;
}

interface SniperSeed {
  mapId: ValMapId;
  side: ValSide;
  ecoTier: EcoTier;
  credits: number;
  player: string;
  agent: string;
  weapon: SniperWeapon;
  acquiredVia: 'FREEZETIME_BUY' | 'PICKUP';
  holdZone: string;
  shooterX: number;
  shooterY: number;
  targetX: number;
  targetY: number;
  openingDuel: boolean;
  wonDuel: boolean;
  timeSec: number;
  rePeeked: boolean;
}

function makeSniperEvents(teamTag: string, list: SniperSeed[]): SniperEngagementEvent[] {
  return list.map((s, idx) => ({
    id: `${teamTag}-s-${idx + 1}`,
    round: idx + 3,
    ...s,
  }));
}

export const VAL_TEAMS: ValTeamProfile[] = [
  {
    id: 'nova-gc',
    name: 'Nova Sentinel',
    tag: 'NVA-GC',
    circuit: 'VCT Game Changers Championship',
    primaryAwper: 'kestrel',
    styleSummary:
      'Disciplined Game Changers finalist running Sova + Fade double-recon into A Tree/Rafters Operator holds on Defense and structured early Mid-Market smokes on Attack.',
    utilityEvents: expandUtilitySeeds('nva', [
      // Ascent (18 events)
      { mapId: 'ascent', side: 'DEFENSE', agent: 'Sova', player: 'valen', category: 'recon', abilityName: 'Recon Bolt (A Main)', originX: 66, originY: 24, originZ: 2.4, targetX: 74, targetY: 50, targetZ: 4.8, baseSec: 9, postPlant: false, count: 5, winBias: 0.8 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Omen', player: 'miri', category: 'smoke', abilityName: 'Dark Cover (A Heaven)', originX: 70, originY: 56, originZ: 1.5, targetX: 73, targetY: 18, targetZ: 5.2, baseSec: 36, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Omen', player: 'miri', category: 'smoke', abilityName: 'Dark Cover (Mid Market)', originX: 52, originY: 64, originZ: 1.5, targetX: 38, targetY: 35, targetZ: 1.8, baseSec: 15, postPlant: false, count: 4, winBias: 0.6 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Kayo', player: 'solis', category: 'flash', abilityName: 'FLASH/drive (A Tree)', originX: 65, originY: 46, originZ: 1.6, targetX: 57, targetY: 31, targetZ: 3.1, baseSec: 40, postPlant: false, count: 3, winBias: 0.67 },
      { mapId: 'ascent', side: 'DEFENSE', agent: 'Killjoy', player: 'lyra', category: 'trap', abilityName: 'Nanoswarm (B Main)', originX: 22, originY: 30, originZ: 1.2, targetX: 21, targetY: 54, targetZ: 0.2, baseSec: 68, postPlant: false, count: 2, winBias: 0.5 },
      // Lotus (10 events)
      { mapId: 'lotus', side: 'ATTACK', agent: 'Fade', player: 'valen', category: 'recon', abilityName: 'Haunt (A Rubble)', originX: 74, originY: 68, originZ: 1.6, targetX: 77, targetY: 44, targetZ: 5.4, baseSec: 12, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Omen', player: 'miri', category: 'smoke', abilityName: 'Dark Cover (A Stairs)', originX: 72, originY: 64, originZ: 1.5, targetX: 68, targetY: 24, targetZ: 2.8, baseSec: 42, postPlant: false, count: 3, winBias: 0.67 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Viper', player: 'lyra', category: 'molly', abilityName: 'Snake Bite (C Mound)', originX: 18, originY: 54, originZ: 1.5, targetX: 20, targetY: 28, targetZ: 0.4, baseSec: 78, postPlant: true, count: 3, winBias: 0.8 },
      // Haven (9 events)
      { mapId: 'haven', side: 'DEFENSE', agent: 'Sova', player: 'valen', category: 'recon', abilityName: 'Recon Bolt (C Long)', originX: 20, originY: 26, originZ: 1.8, targetX: 17, targetY: 56, targetZ: 4.5, baseSec: 10, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'haven', side: 'ATTACK', agent: 'Omen', player: 'miri', category: 'smoke', abilityName: 'Dark Cover (A Tower)', originX: 74, originY: 62, originZ: 1.5, targetX: 79, targetY: 18, targetZ: 5.5, baseSec: 46, postPlant: false, count: 3, winBias: 0.67 },
      { mapId: 'haven', side: 'DEFENSE', agent: 'Killjoy', player: 'lyra', category: 'trap', abilityName: 'Turret + Swarm (Garage)', originX: 30, originY: 34, originZ: 1.2, targetX: 31, targetY: 46, targetZ: 0.3, baseSec: 28, postPlant: false, count: 2, winBias: 0.5 },
    ]),
    sniperEvents: makeSniperEvents('nva', [
      // Ascent
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 5600, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Rafters -> A Main', shooterX: 75, shooterY: 16, targetX: 74, targetY: 52, openingDuel: true, wonDuel: true, timeSec: 11, rePeeked: false },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 6100, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Rafters -> A Main', shooterX: 74, shooterY: 17, targetX: 73, targetY: 50, openingDuel: true, wonDuel: true, timeSec: 14, rePeeked: false },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 5300, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'Mid Arch -> Mid Courtyard', shooterX: 44, shooterY: 28, targetX: 49, targetY: 54, openingDuel: true, wonDuel: false, timeSec: 18, rePeeked: true },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'HALF', credits: 3200, player: 'kestrel', agent: 'Jett', weapon: 'OUTLAW', acquiredVia: 'FREEZETIME_BUY', holdZone: 'B Lane -> B Main', shooterX: 24, shooterY: 30, targetX: 20, targetY: 56, openingDuel: false, wonDuel: true, timeSec: 27, rePeeked: false },
      { mapId: 'ascent', side: 'ATTACK', ecoTier: 'FULL', credits: 5900, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'Mid Top -> Mid Market', shooterX: 49, shooterY: 66, targetX: 38, targetY: 34, openingDuel: true, wonDuel: true, timeSec: 22, rePeeked: false },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FORCE', credits: 2100, player: 'kestrel', agent: 'Jett', weapon: 'MARSHAL', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Tree -> A Main', shooterX: 57, shooterY: 31, targetX: 73, targetY: 48, openingDuel: true, wonDuel: false, timeSec: 16, rePeeked: false },
      // Lotus
      { mapId: 'lotus', side: 'DEFENSE', ecoTier: 'FULL', credits: 5400, player: 'kestrel', agent: 'Chamber', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Tree -> A Rubble', shooterX: 64, shooterY: 31, targetX: 77, targetY: 54, openingDuel: true, wonDuel: true, timeSec: 12, rePeeked: false },
      { mapId: 'lotus', side: 'DEFENSE', ecoTier: 'FULL', credits: 5800, player: 'kestrel', agent: 'Chamber', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'C Waterfall -> C Mound', shooterX: 22, shooterY: 16, targetX: 21, targetY: 55, openingDuel: true, wonDuel: true, timeSec: 15, rePeeked: false },
      { mapId: 'lotus', side: 'ATTACK', ecoTier: 'FULL', credits: 6200, player: 'kestrel', agent: 'Chamber', weapon: 'OPERATOR', acquiredVia: 'PICKUP', holdZone: 'B Main -> B Pillar', shooterX: 49, shooterY: 55, targetX: 50, targetY: 34, openingDuel: false, wonDuel: true, timeSec: 44, rePeeked: false },
      // Haven
      { mapId: 'haven', side: 'DEFENSE', ecoTier: 'FULL', credits: 5700, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Tower -> A Long', shooterX: 80, shooterY: 16, targetX: 78, targetY: 56, openingDuel: true, wonDuel: true, timeSec: 10, rePeeked: false },
      { mapId: 'haven', side: 'DEFENSE', ecoTier: 'FULL', credits: 5500, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'C Site -> C Long', shooterX: 19, shooterY: 25, targetX: 16, targetY: 58, openingDuel: true, wonDuel: true, timeSec: 13, rePeeked: false },
      { mapId: 'haven', side: 'DEFENSE', ecoTier: 'HALF', credits: 3100, player: 'kestrel', agent: 'Jett', weapon: 'OUTLAW', acquiredVia: 'FREEZETIME_BUY', holdZone: 'Mid Window -> Mid', shooterX: 49, shooterY: 46, targetX: 50, targetY: 66, openingDuel: true, wonDuel: false, timeSec: 19, rePeeked: true },
    ]),
  },
  {
    id: 'stratos-vct',
    name: 'Stratos Protocol',
    tag: 'STR-VCT',
    circuit: 'VCT Americas',
    primaryAwper: 'jaxon',
    styleSummary:
      'Hyper-aggressive VCT Americas roster burning 65% of utility in the first 20s to seize Mid control, backed by high-risk Chamber/Jett Operator & Outlaw force buys.',
    utilityEvents: expandUtilitySeeds('str', [
      { mapId: 'ascent', side: 'ATTACK', agent: 'Omen', player: 'dante', category: 'smoke', abilityName: 'Dark Cover (Mid Catwalk)', originX: 50, originY: 68, originZ: 1.5, targetX: 48, targetY: 42, targetZ: 1.8, baseSec: 11, postPlant: false, count: 5, winBias: 0.6 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Yoru', player: 'jaxon', category: 'flash', abilityName: 'Blindside (Mid Courtyard)', originX: 50, originY: 62, originZ: 1.6, targetX: 49, targetY: 47, targetZ: 2.8, baseSec: 13, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'ascent', side: 'DEFENSE', agent: 'Sova', player: 'riven', category: 'recon', abilityName: 'Recon Bolt (B Main)', originX: 20, originY: 28, originZ: 1.5, targetX: 20, targetY: 58, targetZ: 4.1, baseSec: 8, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Killjoy', player: 'vex', category: 'molly', abilityName: 'Nanoswarm (A Dice Post-Plant)', originX: 68, originY: 44, originZ: 1.4, targetX: 72, targetY: 28, targetZ: 0.3, baseSec: 80, postPlant: true, count: 3, winBias: 0.67 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Breach', player: 'riven', category: 'flash', abilityName: 'Flashpoint (A Rubble)', originX: 75, originY: 64, originZ: 1.6, targetX: 76, targetY: 40, targetZ: 2.9, baseSec: 14, postPlant: false, count: 5, winBias: 0.8 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Omen', player: 'dante', category: 'smoke', abilityName: 'Dark Cover (B Pillar)', originX: 49, originY: 66, originZ: 1.5, targetX: 50, targetY: 32, targetZ: 1.6, baseSec: 18, postPlant: false, count: 4, winBias: 0.5 },
      { mapId: 'haven', side: 'ATTACK', agent: 'Breach', player: 'riven', category: 'flash', abilityName: 'Flashpoint (Mid Window)', originX: 50, originY: 68, originZ: 1.6, targetX: 49, targetY: 46, targetZ: 3.1, baseSec: 12, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'haven', side: 'DEFENSE', agent: 'Omen', player: 'dante', category: 'smoke', abilityName: 'Dark Cover (A Long)', originX: 72, originY: 24, originZ: 1.8, targetX: 78, targetY: 54, targetZ: 1.5, baseSec: 16, postPlant: false, count: 4, winBias: 0.75 },
    ]),
    sniperEvents: makeSniperEvents('str', [
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 4900, player: 'jaxon', agent: 'Chamber', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'Mid Arch -> Mid Courtyard', shooterX: 44, shooterY: 29, targetX: 50, targetY: 56, openingDuel: true, wonDuel: true, timeSec: 10, rePeeked: true },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'HALF', credits: 2900, player: 'jaxon', agent: 'Chamber', weapon: 'OUTLAW', acquiredVia: 'FREEZETIME_BUY', holdZone: 'B Main -> B Lobby', shooterX: 20, shooterY: 44, targetX: 20, targetY: 66, openingDuel: true, wonDuel: true, timeSec: 12, rePeeked: true },
      { mapId: 'ascent', side: 'ATTACK', ecoTier: 'FULL', credits: 5100, player: 'jaxon', agent: 'Chamber', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Main -> A Site', shooterX: 74, shooterY: 52, targetX: 73, targetY: 20, openingDuel: true, wonDuel: false, timeSec: 15, rePeeked: true },
      { mapId: 'lotus', side: 'DEFENSE', ecoTier: 'FULL', credits: 5000, player: 'jaxon', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Rubble Push', shooterX: 76, shooterY: 42, targetX: 78, targetY: 64, openingDuel: true, wonDuel: true, timeSec: 9, rePeeked: true },
      { mapId: 'lotus', side: 'DEFENSE', ecoTier: 'FORCE', credits: 2200, player: 'jaxon', agent: 'Jett', weapon: 'MARSHAL', acquiredVia: 'FREEZETIME_BUY', holdZone: 'C Mound -> C Lobby', shooterX: 21, shooterY: 40, targetX: 21, targetY: 66, openingDuel: true, wonDuel: false, timeSec: 11, rePeeked: true },
      { mapId: 'haven', side: 'DEFENSE', ecoTier: 'FULL', credits: 5300, player: 'jaxon', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'C Long -> C Lobby', shooterX: 16, shooterY: 36, targetX: 16, targetY: 66, openingDuel: true, wonDuel: true, timeSec: 10, rePeeked: true },
    ]),
  },
  {
    id: 'kurogane-pac',
    name: 'Kurogane Collective',
    tag: 'KRG-PAC',
    circuit: 'VCT Pacific',
    primaryAwper: 'renji',
    styleSummary:
      'Methodical VCT Pacific late-round squad that fakes A-main utility at 0:25 and executes stacked 5-man B/C hits after 55s with heavy post-plant mollies.',
    utilityEvents: expandUtilitySeeds('krg', [
      { mapId: 'ascent', side: 'ATTACK', agent: 'Astra', player: 'haru', category: 'smoke', abilityName: 'Nebula (B Market + CT)', originX: 48, originY: 72, originZ: 1.5, targetX: 29, targetY: 28, targetZ: 1.8, baseSec: 64, postPlant: false, count: 5, winBias: 0.8 },
      { mapId: 'ascent', side: 'ATTACK', agent: 'Viper', player: 'sora', category: 'molly', abilityName: 'Snake Bite (B Default Plant)', originX: 22, originY: 56, originZ: 1.5, targetX: 24, targetY: 28, targetZ: 0.2, baseSec: 84, postPlant: true, count: 4, winBias: 0.75 },
      { mapId: 'ascent', side: 'DEFENSE', agent: 'Cypher', player: 'taka', category: 'trap', abilityName: 'Trapwire (A Main + Tree)', originX: 66, originY: 34, originZ: 1.2, targetX: 68, targetY: 42, targetZ: 0.8, baseSec: 58, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Omen', player: 'haru', category: 'smoke', abilityName: 'Dark Cover (C Waterfall)', originX: 24, originY: 62, originZ: 1.5, targetX: 22, targetY: 18, targetZ: 2.0, baseSec: 66, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'lotus', side: 'ATTACK', agent: 'Viper', player: 'sora', category: 'molly', abilityName: 'Snake Bite (C Post-Plant)', originX: 20, originY: 56, originZ: 1.5, targetX: 19, targetY: 30, targetZ: 0.3, baseSec: 86, postPlant: true, count: 4, winBias: 0.75 },
      { mapId: 'haven', side: 'ATTACK', agent: 'Astra', player: 'haru', category: 'smoke', abilityName: 'Nebula (C CT + Garage)', originX: 26, originY: 68, originZ: 1.5, targetX: 28, targetY: 28, targetZ: 1.8, baseSec: 68, postPlant: false, count: 4, winBias: 0.75 },
      { mapId: 'haven', side: 'ATTACK', agent: 'Sova', player: 'kenji', category: 'recon', abilityName: 'Shock + Recon (B Site)', originX: 48, originY: 68, originZ: 1.6, targetX: 49, targetY: 30, targetZ: 3.4, baseSec: 62, postPlant: false, count: 3, winBias: 0.67 },
    ]),
    sniperEvents: makeSniperEvents('krg', [
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 6000, player: 'renji', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'B Boathouse -> B Main', shooterX: 18, shooterY: 17, targetX: 20, targetY: 54, openingDuel: false, wonDuel: true, timeSec: 48, rePeeked: false },
      { mapId: 'ascent', side: 'DEFENSE', ecoTier: 'FULL', credits: 5800, player: 'renji', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Rafters -> A Main', shooterX: 74, shooterY: 16, targetX: 74, targetY: 50, openingDuel: true, wonDuel: true, timeSec: 32, rePeeked: false },
      { mapId: 'lotus', side: 'DEFENSE', ecoTier: 'FULL', credits: 5900, player: 'renji', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'C Waterfall -> C Mound', shooterX: 22, shooterY: 16, targetX: 21, targetY: 54, openingDuel: false, wonDuel: true, timeSec: 52, rePeeked: false },
      { mapId: 'haven', side: 'DEFENSE', ecoTier: 'FULL', credits: 6100, player: 'renji', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Tower -> A Long', shooterX: 80, shooterY: 16, targetX: 78, targetY: 56, openingDuel: true, wonDuel: true, timeSec: 28, rePeeked: false },
    ]),
  },
];

export const SAMPLE_GRID_VAL_PAYLOAD = {
  seriesState: {
    id: 'grid-vct-gc-2026-c9w-nva-01',
    tournament: { name: 'VCT Game Changers Championship 2026' },
    map: { name: 'Ascent' },
    teams: [
      { id: 'c9w', name: 'Cloud9 White', side: 'attack' },
      { id: 'nva', name: 'Nova Sentinel', side: 'defense' },
    ],
    utilityEvents: [
      { round: 4, side: 'DEFENSE', agent: 'Sova', player: 'valen', category: 'recon', abilityName: 'Recon Bolt (A Main)', timeSec: 9, originX: 66, originY: 24, originZ: 2.4, targetX: 74, targetY: 50, targetZ: 4.8, roundWon: true, postPlant: false },
      { round: 6, side: 'ATTACK', agent: 'Omen', player: 'miri', category: 'smoke', abilityName: 'Dark Cover (A Heaven)', timeSec: 38, originX: 70, originY: 56, originZ: 1.5, targetX: 73, targetY: 18, targetZ: 5.2, roundWon: true, postPlant: false },
    ],
    sniperEvents: [
      { round: 4, side: 'DEFENSE', ecoTier: 'FULL', credits: 5600, player: 'kestrel', agent: 'Jett', weapon: 'OPERATOR', acquiredVia: 'FREEZETIME_BUY', holdZone: 'A Rafters -> A Main', shooterX: 75, shooterY: 16, targetX: 74, targetY: 52, openingDuel: true, wonDuel: true, timeSec: 11, rePeeked: false },
    ],
  },
};
