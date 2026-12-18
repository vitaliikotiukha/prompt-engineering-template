import type {
  CompoundType,
  StrategyParams,
  SimulationResult,
  LapSimulationResult,
} from '@/types/f1';

// Mathematical Degradation Model
export function calculateLapTime(
  basePace: number,
  compound: CompoundType,
  tyreAge: number
): number {
  let initialDelta = 0;
  let degradation = 0;

  if (compound === 'SOFT') {
    initialDelta = -0.8;
    if (tyreAge <= 12) {
      degradation = tyreAge * 0.05;
    } else {
      // Non-linear Cliff after lap 12 (+0.12s per lap)
      degradation = 12 * 0.05 + (tyreAge - 12) * 0.12;
    }
  } else if (compound === 'MEDIUM') {
    initialDelta = -0.3;
    degradation = tyreAge * 0.06;
  } else if (compound === 'HARD') {
    initialDelta = +0.4;
    degradation = tyreAge * 0.02;
  }

  return basePace + initialDelta + degradation;
}

export function simulateRace(params: StrategyParams, computeOptimal = true): SimulationResult {
  const lapResults: LapSimulationResult[] = [];
  let totalRaceTimeSeconds = 0;

  for (let lap = 1; lap <= params.totalLaps; lap++) {
    const isFirstStint = lap <= params.plannedPitLap;
    const compound = isFirstStint ? params.stint1Compound : params.stint2Compound;
    const tyreAge = isFirstStint ? lap - 1 : lap - params.plannedPitLap - 1;

    let lapTime = calculateLapTime(params.basePaceSeconds, compound, tyreAge);
    let pitLoss = 0;

    if (lap === params.plannedPitLap) {
      // Pit Delta with incident modifiers
      if (params.incidentType === 'VSC' && lap === params.incidentLap) {
        pitLoss = 14.0;
      } else if (params.incidentType === 'SC' && lap === params.incidentLap) {
        pitLoss = 11.0;
      } else {
        pitLoss = 22.0;
      }
      lapTime += pitLoss;
    }

    lapResults.push({
      lapNumber: lap,
      compound,
      tyreAge,
      lapTime,
      isPitLap: lap === params.plannedPitLap,
      pitLoss,
    });

    totalRaceTimeSeconds += lapTime;
  }

  return {
    lapResults,
    totalRaceTimeSeconds,
    optimalPitLap: computeOptimal ? findOptimalPitLap(params) : 22,
  };
}

export function findOptimalPitLap(params: StrategyParams): number {
  let bestLap = 20;
  let minTotalTime = Infinity;

  const minLap = Math.max(5, Math.floor(params.totalLaps * 0.15));
  const maxLap = Math.min(params.totalLaps - 5, Math.floor(params.totalLaps * 0.85));

  for (let testPit = minLap; testPit <= maxLap; testPit++) {
    const testParams = { ...params, plannedPitLap: testPit };
    const res = simulateRace(testParams, false);
    if (res.totalRaceTimeSeconds < minTotalTime) {
      minTotalTime = res.totalRaceTimeSeconds;
      bestLap = testPit;
    }
  }

  return bestLap;
}
