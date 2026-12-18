export interface SectorInfo {
  lengthKm: number;
  avgSpeedKmh: number;
  keyTurns: string;
}

export interface NextRaceInfo {
  circuitId?: string;
  raceName: string;
  circuitName: string;
  country: string;
  locality?: string;
  raceDate: string;
  round: number;
  season: string;
  sectors: {
    sector1: SectorInfo;
    sector2: SectorInfo;
    sector3: SectorInfo;
  };
  drsZonesCount: number;
  drsDetails?: string;
  isFallback?: boolean;
}

export interface TrackTelemetry {
  status: 'GREEN' | 'YELLOW' | 'VSC' | 'SC';
  flagText: string;
  trackTemp: number;
  airTemp: number;
  humidity: number;
  windSpeedKmh: number;
  windDirection: string;
  rainfall?: number;
  isFallback?: boolean;
}

export interface DriverStanding {
  position: number;
  driverId: string;
  code: string;
  givenName: string;
  familyName: string;
  permanentNumber: string;
  constructorId: string;
  constructorName: string;
  points: number;
  wins: number;
  avgGridPosition?: number;
  top10Finishes?: number;
  season?: string;
  round?: number;
}

export interface ConstructorStanding {
  position: number;
  constructorId: string;
  name: string;
  nationality: string;
  points: number;
  wins: number;
  season?: string;
  round?: number;
}

export type CompoundType = 'SOFT' | 'MEDIUM' | 'HARD';
export type IncidentType = 'NONE' | 'VSC' | 'SC';

export interface StrategyParams {
  totalLaps: number;
  basePaceSeconds: number;
  stint1Compound: CompoundType;
  stint2Compound: CompoundType;
  plannedPitLap: number;
  incidentType: IncidentType;
  incidentLap: number;
}

export interface LapSimulationResult {
  lapNumber: number;
  compound: CompoundType;
  tyreAge: number;
  lapTime: number;
  isPitLap: boolean;
  pitLoss: number;
}

export interface StrategySummary {
  lapResults: LapSimulationResult[];
  totalRaceTimeSeconds: number;
  optimalPitLap: number;
}

export interface ReactionRecord {
  id: string;
  timestamp: number;
  timeMs: number;
  category: 'ELITE' | 'PRO' | 'NORMAL' | 'LATE';
  label: string;
}

export interface ReactionRating {
  category: 'ELITE' | 'PRO' | 'NORMAL' | 'LATE';
  label: string;
  className: string;
}

export type SimulationResult = StrategySummary;

export interface ReactionStorageSchema {
  bestScoreMs: number | null;
  recentAttempts: ReactionRecord[];
}

export type AiLanguage = 'uk' | 'en';
export type AiResponseSource = 'llm' | 'fallback';
export type AiConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface StrategySimulationSummaryPayload {
  totalRaceTimeSeconds: number;
  optimalPitLap: number;
  avgLapSeconds: number;
  stint1Laps: number;
  stint2Laps: number;
  pitLossSeconds: number;
}

export interface StrategyAnalyzeRequest {
  params: StrategyParams;
  summary: StrategySimulationSummaryPayload;
  language: AiLanguage;
}

export interface StrategyAiBriefResponse {
  headline: string;
  confidence: AiConfidenceLevel;
  verdict: string;
  risks: string[];
  recommendations: string[];
  suggestedParams: Partial<StrategyParams> | null;
  source: AiResponseSource;
  model?: string;
}

export interface StrategyParseScenarioRequest {
  prompt: string;
  currentParams: StrategyParams;
  language: AiLanguage;
}

export interface StrategyParseScenarioResponse {
  params: StrategyParams;
  explanation: string;
  source: AiResponseSource;
  model?: string;
}
