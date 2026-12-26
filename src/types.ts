export type ValMapId = 'ascent' | 'lotus' | 'haven';
export type ValSide = 'ATTACK' | 'DEFENSE';
export type UtilityCategory = 'smoke' | 'recon' | 'flash' | 'molly' | 'trap';
export type TempoBucket = 'EARLY' | 'MID' | 'LATE' | 'POST_PLANT';
export type EcoTier = 'FULL' | 'HALF' | 'FORCE' | 'ECO';
export type SniperWeapon = 'OPERATOR' | 'OUTLAW' | 'MARSHAL';

export interface MapSiteBox {
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapCallout {
  name: string;
  x: number;
  y: number;
}

export interface MapWallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MapGeometrySpec {
  id: ValMapId;
  name: string;
  subtitle: string;
  sites: MapSiteBox[];
  callouts: MapCallout[];
  walls: MapWallRect[];
}

export interface UtilityCastEvent {
  id: string;
  mapId: ValMapId;
  round: number;
  side: ValSide;
  agent: string;
  player: string;
  category: UtilityCategory;
  abilityName: string;
  tempo: TempoBucket;
  timeSec: number;
  originX: number;
  originY: number;
  originZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  roundWon: boolean;
  postPlant: boolean;
}

export interface UtilityCluster {
  clusterId: string;
  mapId: ValMapId;
  side: ValSide;
  category: UtilityCategory;
  callsignZone: string;
  sampleCount: number;
  usageSharePct: number;
  roundWinRatePct: number;
  centroidX: number;
  centroidY: number;
  avgOriginX: number;
  avgOriginY: number;
  avgZ: number;
  dominantTempo: TempoBucket;
  agents: string[];
  coachNote: string;
}

export interface TempoHistogramBucket {
  bucket: TempoBucket;
  label: string;
  windowLabel: string;
  count: number;
  pct: number;
}

export interface TempoHistogramReport {
  totalEvents: number;
  buckets: TempoHistogramBucket[];
  coachDiagnosis: string;
}

export interface SniperEngagementEvent {
  id: string;
  mapId: ValMapId;
  round: number;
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

export interface EcoBuyMatrixRow {
  ecoTier: EcoTier;
  attackRounds: number;
  attackSniperPct: number;
  defenseRounds: number;
  defenseSniperPct: number;
  primaryWeapon: SniperWeapon | 'NONE';
}

export interface SniperAnchorZone {
  holdZone: string;
  side: ValSide;
  count: number;
  sharePct: number;
  duelWinRatePct: number;
  shooterX: number;
  shooterY: number;
  targetX: number;
  targetY: number;
  primaryWeapon: SniperWeapon;
}

export interface AntiOpDenialPlan {
  smokeZone: string;
  smokeX: number;
  smokeY: number;
  flashOrReconZone: string;
  flashX: number;
  flashY: number;
  summary: string;
}

export interface SniperProfileReport {
  primaryAwper: string;
  totalSniperRounds: number;
  operatorBuyPct: number;
  outlawBuyPct: number;
  marshalBuyPct: number;
  openingDuelWinRatePct: number;
  firstBloodSharePct: number;
  rePeekRatePct: number;
  pickupConversionPct: number;
  predictedNextRoundOpPct: number;
  predictedNextWeapon: SniperWeapon | 'RIFLE_OR_ECO';
  predictedHoldZone: string;
  ecoMatrix: EcoBuyMatrixRow[];
  topAnchors: SniperAnchorZone[];
  denialPlan: AntiOpDenialPlan;
}

export interface ValTeamProfile {
  id: string;
  name: string;
  tag: string;
  circuit: string;
  primaryAwper: string;
  styleSummary: string;
  utilityEvents: UtilityCastEvent[];
  sniperEvents: SniperEngagementEvent[];
}

export interface AnalyzeRequest {
  teamId?: string;
  mapId?: ValMapId;
  side?: ValSide | 'ALL';
  category?: UtilityCategory | 'ALL';
  tempo?: TempoBucket | 'ALL';
  opponentCredits?: number;
}

export interface AnalyzeResponse {
  ok: true;
  teamId: string;
  teamName: string;
  teamTag: string;
  circuit: string;
  map: MapGeometrySpec;
  side: ValSide | 'ALL';
  category: UtilityCategory | 'ALL';
  tempo: TempoBucket | 'ALL';
  opponentCredits: number;
  utilityEvents: UtilityCastEvent[];
  clusters: UtilityCluster[];
  tempoHistogram: TempoHistogramReport;
  kdeGrid: number[][];
  sniperEvents: SniperEngagementEvent[];
  sniperProfile: SniperProfileReport;
  coachBriefMarkdown: string;
  evalLatencyMs: number;
}
