/**
 * @typedef {'SOFT' | 'MEDIUM' | 'HARD'} CompoundType
 * @typedef {'NONE' | 'VSC' | 'SC'} IncidentType
 * @typedef {'uk' | 'en'} AiLanguage
 * @typedef {'HIGH' | 'MEDIUM' | 'LOW'} ConfidenceLevel
 *
 * @typedef {Object} StrategyParams
 * @property {number} totalLaps
 * @property {number} basePaceSeconds
 * @property {CompoundType} stint1Compound
 * @property {CompoundType} stint2Compound
 * @property {number} plannedPitLap
 * @property {IncidentType} incidentType
 * @property {number} incidentLap
 *
 * @typedef {Object} StrategySimulationSummary
 * @property {number} totalRaceTimeSeconds
 * @property {number} optimalPitLap
 * @property {number} avgLapSeconds
 * @property {number} stint1Laps
 * @property {number} stint2Laps
 * @property {number} pitLossSeconds
 *
 * @typedef {Object} StrategyAiBriefResponse
 * @property {string} headline
 * @property {ConfidenceLevel} confidence
 * @property {string} verdict
 * @property {string[]} risks
 * @property {string[]} recommendations
 * @property {Partial<StrategyParams> | null} suggestedParams
 * @property {'llm' | 'fallback'} source
 * @property {string=} model
 *
 * @typedef {Object} StrategyParseScenarioResponse
 * @property {StrategyParams} params
 * @property {string} explanation
 * @property {'llm' | 'fallback'} source
 * @property {string=} model
 */

/** @type {readonly CompoundType[]} */
const VALID_COMPOUNDS = ['SOFT', 'MEDIUM', 'HARD'];

/** @type {readonly IncidentType[]} */
const VALID_INCIDENTS = ['NONE', 'VSC', 'SC'];

/**
 * Clamp a numeric value within [min, max].
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clampNumber(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Normalize and validate partial or full strategy params against safe defaults.
 * @param {unknown} raw
 * @param {StrategyParams} fallback
 * @returns {StrategyParams}
 */
export function sanitizeStrategyParams(raw, fallback) {
  const obj = raw && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {};

  const totalLapsRaw = Number(obj.totalLaps);
  const totalLaps = Number.isFinite(totalLapsRaw)
    ? clampNumber(Math.round(totalLapsRaw), 40, 70)
    : clampNumber(Math.round(fallback.totalLaps), 40, 70);

  const basePaceRaw = Number(obj.basePaceSeconds);
  const basePaceSeconds = Number.isFinite(basePaceRaw)
    ? Number(clampNumber(basePaceRaw, 50, 180).toFixed(3))
    : Number(clampNumber(fallback.basePaceSeconds, 50, 180).toFixed(3));

  const stint1Candidate =
    typeof obj.stint1Compound === 'string' ? obj.stint1Compound.toUpperCase() : '';
  /** @type {CompoundType} */
  const stint1Compound = VALID_COMPOUNDS.includes(/** @type {CompoundType} */ (stint1Candidate))
    ? /** @type {CompoundType} */ (stint1Candidate)
    : fallback.stint1Compound;

  const stint2Candidate =
    typeof obj.stint2Compound === 'string' ? obj.stint2Compound.toUpperCase() : '';
  /** @type {CompoundType} */
  const stint2Compound = VALID_COMPOUNDS.includes(/** @type {CompoundType} */ (stint2Candidate))
    ? /** @type {CompoundType} */ (stint2Candidate)
    : fallback.stint2Compound;

  const plannedPitRaw = Number(obj.plannedPitLap);
  const plannedPitLap = Number.isFinite(plannedPitRaw)
    ? clampNumber(Math.round(plannedPitRaw), 1, totalLaps - 1)
    : clampNumber(Math.round(fallback.plannedPitLap), 1, totalLaps - 1);

  const incidentCandidate =
    typeof obj.incidentType === 'string' ? obj.incidentType.toUpperCase() : '';
  /** @type {IncidentType} */
  const incidentType = VALID_INCIDENTS.includes(/** @type {IncidentType} */ (incidentCandidate))
    ? /** @type {IncidentType} */ (incidentCandidate)
    : fallback.incidentType;

  const incidentLapRaw = Number(obj.incidentLap);
  const incidentLap = Number.isFinite(incidentLapRaw)
    ? clampNumber(Math.round(incidentLapRaw), 1, totalLaps)
    : clampNumber(Math.round(fallback.incidentLap), 1, totalLaps);

  return {
    totalLaps,
    basePaceSeconds,
    stint1Compound,
    stint2Compound,
    plannedPitLap,
    incidentType,
    incidentLap,
  };
}

/**
 * Sanitize optional suggestedParams patch returned by LLM.
 * Returns null if no meaningful changes differ from current params.
 * @param {unknown} rawPatch
 * @param {StrategyParams} current
 * @returns {Partial<StrategyParams> | null}
 */
export function sanitizeSuggestedParams(rawPatch, current) {
  if (!rawPatch || typeof rawPatch !== 'object') {
    return null;
  }

  const normalized = sanitizeStrategyParams(rawPatch, current);
  /** @type {Partial<StrategyParams>} */
  const diff = {};

  if (normalized.totalLaps !== current.totalLaps) diff.totalLaps = normalized.totalLaps;
  if (Math.abs(normalized.basePaceSeconds - current.basePaceSeconds) >= 0.01) {
    diff.basePaceSeconds = normalized.basePaceSeconds;
  }
  if (normalized.stint1Compound !== current.stint1Compound) {
    diff.stint1Compound = normalized.stint1Compound;
  }
  if (normalized.stint2Compound !== current.stint2Compound) {
    diff.stint2Compound = normalized.stint2Compound;
  }
  if (normalized.plannedPitLap !== current.plannedPitLap) {
    diff.plannedPitLap = normalized.plannedPitLap;
  }
  if (normalized.incidentType !== current.incidentType) {
    diff.incidentType = normalized.incidentType;
  }
  if (normalized.incidentLap !== current.incidentLap) {
    diff.incidentLap = normalized.incidentLap;
  }

  return Object.keys(diff).length > 0 ? diff : null;
}

/**
 * Deterministic rule-based strategy analysis fallback when LLM is unavailable.
 * @param {StrategyParams} params
 * @param {StrategySimulationSummary} summary
 * @param {AiLanguage} language
 * @returns {StrategyAiBriefResponse}
 */
export function buildFallbackStrategyBrief(params, summary, language) {
  const isUk = language === 'uk';
  const pitDelta = params.plannedPitLap - summary.optimalPitLap;
  const absPitDelta = Math.abs(pitDelta);
  const stint1Laps = summary.stint1Laps;
  const stint2Laps = summary.stint2Laps;

  /** @type {string[]} */
  const risks = [];
  /** @type {string[]} */
  const recommendations = [];
  /** @type {Partial<StrategyParams>} */
  const suggested = {};

  if (params.stint1Compound === 'SOFT' && stint1Laps > 14) {
    risks.push(
      isUk
        ? `Стінт 1 на Soft триває ${stint1Laps} кіл — після 12-го кола активується різкий cliff (+0.12 с/коло).`
        : `Stint 1 on Soft runs ${stint1Laps} laps — non-linear cliff (+0.12s/lap) hits hard after lap 12.`
    );
    recommendations.push(
      isUk
        ? `Скороти перший стінт на Soft до 12–14 кіл або перейди на Medium для старту.`
        : `Shorten Stint 1 on Soft to 12–14 laps or switch to Medium for the opening stint.`
    );
  }

  if (params.stint2Compound === 'SOFT' && stint2Laps > 15) {
    risks.push(
      isUk
        ? `Фінальний стінт на Soft (${stint2Laps} кіл) надто довгий — темп суттєво впаде наприкінці гонки.`
        : `Final Soft stint (${stint2Laps} laps) is too long — expect severe late-race pace drop.`
    );
    suggested.stint2Compound = stint2Laps > 25 ? 'HARD' : 'MEDIUM';
  }

  if (params.stint1Compound === params.stint2Compound) {
    risks.push(
      isUk
        ? `Обрано однаковий компаунд (${params.stint1Compound}) на обидва стінти — за регламентом FIA у сухій гонці потрібні мінімум два різні типи шин.`
        : `Same compound (${params.stint1Compound}) selected for both stints — FIA dry-race rules require two distinct compounds.`
    );
    suggested.stint2Compound = params.stint1Compound === 'HARD' ? 'MEDIUM' : 'HARD';
  }

  if (
    params.incidentType !== 'NONE' &&
    params.incidentLap !== params.plannedPitLap &&
    Math.abs(params.incidentLap - params.plannedPitLap) <= 6
  ) {
    const cheapDelta = params.incidentType === 'SC' ? '11s' : '14s';
    risks.push(
      isUk
        ? `Втрачається «дешевий» піт-стоп під ${params.incidentType} (${cheapDelta} замість 22s) на колі ${params.incidentLap}.`
        : `Missing cheap ${params.incidentType} pit window (${cheapDelta} vs 22s) on lap ${params.incidentLap}.`
    );
    recommendations.push(
      isUk
        ? `Перенеси піт-стоп на коло ${params.incidentLap}, щоб зекономити на дельті піт-лейну.`
        : `Align pit stop to lap ${params.incidentLap} to capitalize on the reduced pit-lane loss.`
    );
    suggested.plannedPitLap = clampNumber(params.incidentLap, 1, params.totalLaps - 1);
  } else if (absPitDelta >= 2) {
    const dirUk = pitDelta > 0 ? 'пізніше' : 'раніше';
    const dirEn = pitDelta > 0 ? 'later' : 'earlier';
    risks.push(
      isUk
        ? `Запланований піт-стоп на колі ${params.plannedPitLap} на ${absPitDelta} кіл ${dirUk} за математичний оптимум (коло ${summary.optimalPitLap}).`
        : `Planned stop on lap ${params.plannedPitLap} is ${absPitDelta} laps ${dirEn} than optimal (lap ${summary.optimalPitLap}).`
    );
    recommendations.push(
      isUk
        ? `Зсунь піт-стоп до вікна оптимального кола ${summary.optimalPitLap} для мінімізації загального часу.`
        : `Shift pit stop toward optimal lap ${summary.optimalPitLap} to minimize total race time.`
    );
    suggested.plannedPitLap = clampNumber(summary.optimalPitLap, 1, params.totalLaps - 1);
  }

  if (risks.length === 0) {
    risks.push(
      isUk
        ? 'Критичних провалів деградації не виявлено; головний ризик — трафік після виїзду з піт-лейну.'
        : 'No critical degradation cliff detected; primary risk is emerging into midfield traffic.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      isUk
        ? `Стратегія ${params.stint1Compound} → ${params.stint2Compound} з піт-стопом на колі ${params.plannedPitLap} близька до оптимальної. Тримай запас ±1 коло для реагування на undercut.`
        : `${params.stint1Compound} → ${params.stint2Compound} with lap ${params.plannedPitLap} stop is close to optimal. Keep a ±1 lap buffer to cover an undercut.`
    );
  }

  const isOptimal = absPitDelta <= 1 && risks.length <= 1;
  /** @type {ConfidenceLevel} */
  const confidence = isOptimal ? 'HIGH' : 'MEDIUM';

  const headline = isUk
    ? isOptimal
      ? 'Збалансована стратегія в оптимальному вікні'
      : 'Є потенціал прискорити гонку корекцією піт-вікна'
    : isOptimal
      ? 'Well-Balanced Strategy Inside Optimal Window'
      : 'Race Time Gains Available via Pit Window Adjustment';

  const verdict = isUk
    ? `Схема ${params.stint1Compound} (${stint1Laps} кіл) → ${params.stint2Compound} (${stint2Laps} кіл) на дистанції ${params.totalLaps} кіл. Оптимальне коло зупинки за моделлю — ${summary.optimalPitLap}, втрата на піт-лейні становить ${summary.pitLossSeconds.toFixed(0)} с.`
    : `${params.stint1Compound} (${stint1Laps} laps) → ${params.stint2Compound} (${stint2Laps} laps) over ${params.totalLaps} laps. Model optimal pit lap is ${summary.optimalPitLap} with ${summary.pitLossSeconds.toFixed(0)}s pit-lane loss.`;

  return {
    headline,
    confidence,
    verdict,
    risks,
    recommendations,
    suggestedParams: sanitizeSuggestedParams(suggested, params),
    source: 'fallback',
    model: 'rule-engine',
  };
}

/**
 * Deterministic rule-based parser for natural language scenario prompts (fallback).
 * @param {string} prompt
 * @param {StrategyParams} currentParams
 * @param {AiLanguage} language
 * @returns {StrategyParseScenarioResponse}
 */
export function buildFallbackScenarioParse(prompt, currentParams, language) {
  const lower = prompt.toLowerCase();
  /** @type {Partial<StrategyParams>} */
  const patch = {};

  // Parse total laps (e.g., "60 laps", "60 кіл")
  const lapsMatch = lower.match(/\b(\d{2})\s*(?:laps?|кіл|кола|коло)\b/);
  if (lapsMatch) {
    patch.totalLaps = Number(lapsMatch[1]);
  }

  // Parse base pace (e.g., "1:18.5", "1:20.000")
  const paceMatch = lower.match(/\b(\d):([0-5]\d(?:\.\d{1,3})?)\b/);
  if (paceMatch) {
    patch.basePaceSeconds = Number(paceMatch[1]) * 60 + Number(paceMatch[2]);
  }

  // Parse compounds in order of appearance
  const compoundMatches = [...lower.matchAll(/\b(soft|medium|hard|софт|медіум|хард)\b/g)].map(
    (m) => {
      const token = m[1];
      if (token === 'soft' || token === 'софт') return /** @type {CompoundType} */ ('SOFT');
      if (token === 'medium' || token === 'медіум') return /** @type {CompoundType} */ ('MEDIUM');
      return /** @type {CompoundType} */ ('HARD');
    }
  );
  if (compoundMatches.length >= 1) {
    patch.stint1Compound = compoundMatches[0];
  }
  if (compoundMatches.length >= 2) {
    patch.stint2Compound = compoundMatches[1];
  }

  // Parse incident type
  if (/\bvsc\b|virtual\s+safety/.test(lower)) {
    patch.incidentType = 'VSC';
  } else if (/\bsafety\s*car\b|\bsc\b|сейфті/.test(lower)) {
    patch.incidentType = 'SC';
  } else if (/\bno\s+(?:sc|vsc|incident|safety)|\bnone\b|без\s+(?:sc|vsc|інцидент)/.test(lower)) {
    patch.incidentType = 'NONE';
  }

  // Parse pit lap (e.g., "pit lap 18", "піт на 18", "lap 18")
  const pitMatch = lower.match(
    /(?:pit(?:\s*stop)?|піт(?:-?стоп)?|зупинк\w*)\D{0,15}(\d{1,2})\b|\b(\d{1,2})(?:-?(?:му|го|th|st|nd|rd))?\s*(?:колі|lap)\b/
  );
  if (pitMatch) {
    const lapNum = Number(pitMatch[1] || pitMatch[2]);
    if (Number.isFinite(lapNum)) {
      patch.plannedPitLap = lapNum;
    }
  }

  // Parse incident lap (e.g., "sc lap 25", "safety car на 25")
  const incMatch = lower.match(/(?:safety\s*car|vsc|sc|сейфті)\D{0,15}(\d{1,2})\b/);
  if (incMatch) {
    const lapNum = Number(incMatch[1]);
    if (Number.isFinite(lapNum)) {
      patch.incidentLap = lapNum;
      if (patch.plannedPitLap === undefined) {
        patch.plannedPitLap = lapNum;
      }
    }
  }

  const nextParams = sanitizeStrategyParams({ ...currentParams, ...patch }, currentParams);
  const changedCount = Object.keys(patch).length;
  const isUk = language === 'uk';

  const explanation =
    changedCount > 0
      ? isUk
        ? `Застосовано сценарій (резервний парсер): ${nextParams.totalLaps} кіл, ${nextParams.stint1Compound} → ${nextParams.stint2Compound}, піт-стоп на колі ${nextParams.plannedPitLap}, інцидент: ${nextParams.incidentType}.`
        : `Scenario applied (fallback parser): ${nextParams.totalLaps} laps, ${nextParams.stint1Compound} → ${nextParams.stint2Compound}, pit on lap ${nextParams.plannedPitLap}, incident: ${nextParams.incidentType}.`
      : isUk
        ? 'Не вдалося розпізнати конкретні параметри (резервний парсер). Спробуй вказати компаунди, кількість кіл або коло піт-стопу.'
        : 'Could not extract specific parameters (fallback parser). Try specifying compounds, total laps, or pit lap.';

  return {
    params: nextParams,
    explanation,
    source: 'fallback',
    model: 'rule-parser',
  };
}
