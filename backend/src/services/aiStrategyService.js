import { GoogleGenAI } from '@google/genai';
import { f1Service } from './f1Service.js';
import {
  buildFallbackScenarioParse,
  buildFallbackStrategyBrief,
  sanitizeStrategyParams,
  sanitizeSuggestedParams,
} from './strategyAiFallback.js';

/**
 * @typedef {import('./strategyAiFallback.js').StrategyParams} StrategyParams
 * @typedef {import('./strategyAiFallback.js').StrategySimulationSummary} StrategySimulationSummary
 * @typedef {import('./strategyAiFallback.js').StrategyAiBriefResponse} StrategyAiBriefResponse
 * @typedef {import('./strategyAiFallback.js').StrategyParseScenarioResponse} StrategyParseScenarioResponse
 * @typedef {import('./strategyAiFallback.js').AiLanguage} AiLanguage
 * @typedef {import('./strategyAiFallback.js').ConfidenceLevel} ConfidenceLevel
 */

const DEFAULT_PRIMARY_MODEL = 'gemini-4-hydrogen';
const DEFAULT_FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 12000;

const STRATEGY_BRIEF_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    confidence: { type: 'string', enum: ['HIGH', 'MEDIUM', 'LOW'] },
    verdict: { type: 'string' },
    risks: {
      type: 'array',
      items: { type: 'string' },
    },
    recommendations: {
      type: 'array',
      items: { type: 'string' },
    },
    suggestedParams: {
      type: 'object',
      nullable: true,
      properties: {
        totalLaps: { type: 'integer' },
        basePaceSeconds: { type: 'number' },
        stint1Compound: { type: 'string', enum: ['SOFT', 'MEDIUM', 'HARD'] },
        stint2Compound: { type: 'string', enum: ['SOFT', 'MEDIUM', 'HARD'] },
        plannedPitLap: { type: 'integer' },
        incidentType: { type: 'string', enum: ['NONE', 'VSC', 'SC'] },
        incidentLap: { type: 'integer' },
      },
    },
  },
  required: ['headline', 'confidence', 'verdict', 'risks', 'recommendations'],
};

const SCENARIO_PARSE_SCHEMA = {
  type: 'object',
  properties: {
    params: {
      type: 'object',
      properties: {
        totalLaps: { type: 'integer' },
        basePaceSeconds: { type: 'number' },
        stint1Compound: { type: 'string', enum: ['SOFT', 'MEDIUM', 'HARD'] },
        stint2Compound: { type: 'string', enum: ['SOFT', 'MEDIUM', 'HARD'] },
        plannedPitLap: { type: 'integer' },
        incidentType: { type: 'string', enum: ['NONE', 'VSC', 'SC'] },
        incidentLap: { type: 'integer' },
      },
      required: [
        'totalLaps',
        'basePaceSeconds',
        'stint1Compound',
        'stint2Compound',
        'plannedPitLap',
        'incidentType',
        'incidentLap',
      ],
    },
    explanation: { type: 'string' },
  },
  required: ['params', 'explanation'],
};

/**
 * @returns {string[]}
 */
function getModelCascade() {
  const primary = (process.env.AI_MODEL || DEFAULT_PRIMARY_MODEL).trim();
  const secondary = (process.env.AI_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL).trim();
  if (!secondary || secondary === primary) {
    return [primary];
  }
  return [primary, secondary];
}

/**
 * @returns {number}
 */
function getTimeoutMs() {
  const parsed = Number(process.env.AI_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed >= 3000 ? parsed : DEFAULT_TIMEOUT_MS;
}

/**
 * @returns {GoogleGenAI | null}
 */
function createClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Call Gemini Interactions API with model cascade and structured JSON output.
 * @param {{ systemInstruction: string; input: string; responseFormat: Record<string, unknown> }} options
 * @returns {Promise<{ parsed: Record<string, unknown>; model: string } | null>}
 */
async function callGeminiStructured({ systemInstruction, input, responseFormat }) {
  const client = createClient();
  if (!client) {
    return null;
  }

  const models = getModelCascade();
  const timeout = getTimeoutMs();

  for (const model of models) {
    try {
      const interaction = await client.interactions.create(
        {
          model,
          system_instruction: systemInstruction,
          input,
          store: false,
          response_format: responseFormat,
        },
        {
          timeout,
          maxRetries: 1,
        }
      );

      const rawText = interaction.output_text;
      if (!rawText) {
        continue;
      }

      const parsed = /** @type {unknown} */ (JSON.parse(rawText));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return { parsed: /** @type {Record<string, unknown>} */ (parsed), model };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[AI Strategy] Model ${model} failed: ${message.slice(0, 180)}`);
    }
  }

  return null;
}

/**
 * Load optional live race & weather context without blocking AI flow on failure.
 * @returns {Promise<string>}
 */
async function loadTrackContextSummary() {
  try {
    const [race, telemetry] = await Promise.all([
      f1Service.getNextRace(false),
      f1Service.getTelemetry(),
    ]);
    return JSON.stringify({
      raceName: race.raceName,
      circuitName: race.circuitName,
      country: race.country,
      drsZonesCount: race.drsZonesCount,
      trackTempC: telemetry.trackTemp,
      airTempC: telemetry.airTemp,
      humidityPct: telemetry.humidity,
      windKmh: telemetry.windSpeedKmh,
      flagStatus: telemetry.status,
    });
  } catch {
    return 'unavailable';
  }
}

/**
 * Normalize string array from LLM output.
 * @param {unknown} value
 * @param {number} maxItems
 * @returns {string[]}
 */
function normalizeStringList(value, maxItems) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, maxItems);
}

/**
 * Normalize confidence enum.
 * @param {unknown} value
 * @returns {ConfidenceLevel}
 */
function normalizeConfidence(value) {
  if (value === 'HIGH' || value === 'MEDIUM' || value === 'LOW') {
    return value;
  }
  return 'MEDIUM';
}

export const aiStrategyService = {
  /**
   * Flow 1: Analyze current Strategy Simulator configuration and return structured race engineer brief.
   * @param {{ params: StrategyParams; summary: StrategySimulationSummary; language: AiLanguage }} payload
   * @returns {Promise<StrategyAiBriefResponse>}
   */
  async analyzeStrategy({ params, summary, language }) {
    const trackContext = await loadTrackContextSummary();
    const langInstruction =
      language === 'uk'
        ? 'Respond strictly in natural Ukrainian (Українська мова) using authentic Formula 1 race engineering terminology.'
        : 'Respond strictly in concise English using authentic Formula 1 race engineering terminology.';

    const systemInstruction = [
      'You are a Senior Formula 1 Race Strategy Engineer on the pit wall.',
      'Analyze the provided 1-stop race simulation strictly using the simulator physics:',
      '- SOFT: -0.8s initial delta, +0.05s/lap up to lap 12, then sharp cliff +0.12s/lap after lap 12.',
      '- MEDIUM: -0.3s initial delta, +0.06s/lap linear degradation.',
      '- HARD: +0.4s initial delta, +0.02s/lap degradation.',
      '- Pit-lane loss: 22s under green flag, 14s if pitting on exact VSC lap, 11s if pitting on exact SC lap.',
      'Keep headline under 90 chars, verdict 2-3 sentences max, 2-3 specific risks, 2-3 actionable recommendations.',
      'If a better pit lap or compound choice clearly improves race time or fixes a cliff/FIA-rule issue, populate suggestedParams with ONLY the improved fields; otherwise set suggestedParams to null.',
      langInstruction,
    ].join('\n');

    const input = JSON.stringify({
      strategyParams: params,
      simulationSummary: summary,
      upcomingRaceContext: trackContext,
    });

    const llmResult = await callGeminiStructured({
      systemInstruction,
      input,
      responseFormat: STRATEGY_BRIEF_SCHEMA,
    });

    if (!llmResult) {
      return buildFallbackStrategyBrief(params, summary, language);
    }

    const { parsed, model } = llmResult;
    const headline =
      typeof parsed.headline === 'string' && parsed.headline.trim()
        ? parsed.headline.trim()
        : buildFallbackStrategyBrief(params, summary, language).headline;
    const verdict =
      typeof parsed.verdict === 'string' && parsed.verdict.trim()
        ? parsed.verdict.trim()
        : buildFallbackStrategyBrief(params, summary, language).verdict;
    const risks = normalizeStringList(parsed.risks, 4);
    const recommendations = normalizeStringList(parsed.recommendations, 4);
    const fallbackBrief = buildFallbackStrategyBrief(params, summary, language);

    return {
      headline,
      confidence: normalizeConfidence(parsed.confidence),
      verdict,
      risks: risks.length > 0 ? risks : fallbackBrief.risks,
      recommendations: recommendations.length > 0 ? recommendations : fallbackBrief.recommendations,
      suggestedParams: sanitizeSuggestedParams(parsed.suggestedParams, params),
      source: 'llm',
      model,
    };
  },

  /**
   * Flow 2: Parse a natural-language scenario prompt into validated StrategyParams.
   * @param {{ prompt: string; currentParams: StrategyParams; language: AiLanguage }} payload
   * @returns {Promise<StrategyParseScenarioResponse>}
   */
  async parseScenario({ prompt, currentParams, language }) {
    const langInstruction =
      language === 'uk'
        ? 'Write the "explanation" field in concise Ukrainian (1-2 sentences).'
        : 'Write the "explanation" field in concise English (1-2 sentences).';

    const systemInstruction = [
      'You are an F1 Strategy Simulator parameter parser.',
      'Convert the user natural-language race scenario into valid StrategyParams JSON.',
      'Keep any unspecified fields equal to currentParams.',
      'Constraints:',
      '- totalLaps: integer between 40 and 70',
      '- basePaceSeconds: number between 50 and 180 (e.g. 1:20.000 = 80.0)',
      '- stint1Compound / stint2Compound: SOFT | MEDIUM | HARD',
      '- plannedPitLap: integer between 1 and totalLaps - 1',
      '- incidentType: NONE | VSC | SC',
      '- incidentLap: integer between 1 and totalLaps',
      'If the user mentions pitting under SC/VSC on lap X without specifying plannedPitLap separately, align both incidentLap and plannedPitLap to X.',
      langInstruction,
    ].join('\n');

    const input = JSON.stringify({
      userPrompt: prompt,
      currentParams,
    });

    const llmResult = await callGeminiStructured({
      systemInstruction,
      input,
      responseFormat: SCENARIO_PARSE_SCHEMA,
    });

    if (!llmResult) {
      return buildFallbackScenarioParse(prompt, currentParams, language);
    }

    const { parsed, model } = llmResult;
    const nextParams = sanitizeStrategyParams(parsed.params, currentParams);
    const explanation =
      typeof parsed.explanation === 'string' && parsed.explanation.trim()
        ? parsed.explanation.trim()
        : buildFallbackScenarioParse(prompt, currentParams, language).explanation;

    return {
      params: nextParams,
      explanation,
      source: 'llm',
      model,
    };
  },
};
