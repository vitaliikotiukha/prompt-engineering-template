import { Router } from 'express';
import { aiStrategyService } from '../services/aiStrategyService.js';
import { sanitizeStrategyParams } from '../services/strategyAiFallback.js';

/**
 * @typedef {import('../services/strategyAiFallback.js').StrategyParams} StrategyParams
 * @typedef {import('../services/strategyAiFallback.js').StrategySimulationSummary} StrategySimulationSummary
 * @typedef {import('../services/strategyAiFallback.js').AiLanguage} AiLanguage
 */

export const aiRouter = Router();

/** @type {StrategyParams} */
const DEFAULT_PARAMS = {
  totalLaps: 57,
  basePaceSeconds: 80.0,
  stint1Compound: 'MEDIUM',
  stint2Compound: 'HARD',
  plannedPitLap: 22,
  incidentType: 'NONE',
  incidentLap: 22,
};

/**
 * @param {unknown} err
 * @returns {string}
 */
function getErrorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

/**
 * @param {unknown} value
 * @returns {AiLanguage}
 */
function parseLanguage(value) {
  return value === 'uk' ? 'uk' : 'en';
}

/**
 * @param {unknown} raw
 * @param {StrategyParams} params
 * @returns {StrategySimulationSummary}
 */
function sanitizeSummary(raw, params) {
  const obj = raw && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {};
  const totalRaceTimeSeconds = Number(obj.totalRaceTimeSeconds);
  const optimalPitLap = Number(obj.optimalPitLap);
  const avgLapSeconds = Number(obj.avgLapSeconds);
  const stint1Laps = Number(obj.stint1Laps);
  const stint2Laps = Number(obj.stint2Laps);
  const pitLossSeconds = Number(obj.pitLossSeconds);

  return {
    totalRaceTimeSeconds: Number.isFinite(totalRaceTimeSeconds)
      ? totalRaceTimeSeconds
      : params.totalLaps * params.basePaceSeconds,
    optimalPitLap: Number.isFinite(optimalPitLap)
      ? Math.round(optimalPitLap)
      : params.plannedPitLap,
    avgLapSeconds: Number.isFinite(avgLapSeconds) ? avgLapSeconds : params.basePaceSeconds,
    stint1Laps: Number.isFinite(stint1Laps) ? Math.round(stint1Laps) : params.plannedPitLap,
    stint2Laps: Number.isFinite(stint2Laps)
      ? Math.round(stint2Laps)
      : Math.max(1, params.totalLaps - params.plannedPitLap),
    pitLossSeconds: Number.isFinite(pitLossSeconds) ? pitLossSeconds : 22.0,
  };
}

// POST /api/ai/strategy/analyze
aiRouter.post('/strategy/analyze', async (req, res) => {
  try {
    const body =
      req.body && typeof req.body === 'object'
        ? /** @type {Record<string, unknown>} */ (req.body)
        : {};
    if (!body.params || typeof body.params !== 'object') {
      res.status(400).json({ error: 'Missing required "params" object in request body' });
      return;
    }

    const params = sanitizeStrategyParams(body.params, DEFAULT_PARAMS);
    const summary = sanitizeSummary(body.summary, params);
    const language = parseLanguage(body.language);

    const brief = await aiStrategyService.analyzeStrategy({ params, summary, language });
    res.json(brief);
  } catch (err) {
    res.status(500).json({ error: 'Failed to analyze strategy', message: getErrorMessage(err) });
  }
});

// POST /api/ai/strategy/parse-scenario
aiRouter.post('/strategy/parse-scenario', async (req, res) => {
  try {
    const body =
      req.body && typeof req.body === 'object'
        ? /** @type {Record<string, unknown>} */ (req.body)
        : {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (!prompt) {
      res.status(400).json({ error: 'Prompt must be a non-empty string' });
      return;
    }
    if (prompt.length > 500) {
      res.status(400).json({ error: 'Prompt exceeds maximum length of 500 characters' });
      return;
    }

    const currentParams = sanitizeStrategyParams(body.currentParams, DEFAULT_PARAMS);
    const language = parseLanguage(body.language);

    const result = await aiStrategyService.parseScenario({ prompt, currentParams, language });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to parse scenario', message: getErrorMessage(err) });
  }
});
