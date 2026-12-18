import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Wand2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useAnalyzeStrategyMutation, useParseStrategyScenarioMutation } from '@/store/api/aiApi';
import type {
  AiLanguage,
  StrategyAiBriefResponse,
  StrategyParams,
  StrategySimulationSummaryPayload,
} from '@/types/f1';

export interface AiStrategistPanelProps {
  params: StrategyParams;
  summary: StrategySimulationSummaryPayload;
  onApplyParams: (patch: Partial<StrategyParams>) => void;
}

interface PresetScenario {
  label: string;
  prompt: string;
}

const PRESETS_BY_LANG: Record<AiLanguage, PresetScenario[]> = {
  uk: [
    {
      label: 'Soft → Hard + SC коло 14',
      prompt: '60 кіл, старт на Soft, Safety Car на 14 колі, піт-стоп під SC і перехід на Hard',
    },
    {
      label: 'Агресивний Medium → Soft',
      prompt: '52 кола, темп 1:18.5, Medium до 38 кола, потім Soft на фінал без інцидентів',
    },
    {
      label: 'VSC вікно коло 24',
      prompt: '57 кіл, старт на Medium, VSC на 24 колі, заїзд на піт-стоп за Hard',
    },
  ],
  en: [
    {
      label: 'Soft → Hard + SC Lap 14',
      prompt: '60 laps, start on Soft, Safety Car on lap 14, pit under SC onto Hard',
    },
    {
      label: 'Aggressive Medium → Soft',
      prompt: '52 laps, 1:18.5 base pace, Medium until lap 38 then Soft sprint, no incidents',
    },
    {
      label: 'VSC Window Lap 24',
      prompt: '57 laps, start on Medium, VSC on lap 24, box for Hard tyres',
    },
  ],
};

function formatSuggestedPatch(patch: Partial<StrategyParams>): string {
  const parts: string[] = [];
  if (patch.totalLaps !== undefined) parts.push(`${patch.totalLaps} laps`);
  if (patch.stint1Compound !== undefined) parts.push(`Stint 1: ${patch.stint1Compound}`);
  if (patch.stint2Compound !== undefined) parts.push(`Stint 2: ${patch.stint2Compound}`);
  if (patch.plannedPitLap !== undefined) parts.push(`Pit: Lap ${patch.plannedPitLap}`);
  if (patch.incidentType !== undefined) parts.push(`Incident: ${patch.incidentType}`);
  if (patch.incidentLap !== undefined) parts.push(`Incident Lap: ${patch.incidentLap}`);
  if (patch.basePaceSeconds !== undefined) parts.push(`Pace: ${patch.basePaceSeconds.toFixed(2)}s`);
  return parts.join(' • ');
}

export const AiStrategistPanel: React.FC<AiStrategistPanelProps> = ({
  params,
  summary,
  onApplyParams,
}) => {
  const [language, setLanguage] = useState<AiLanguage>('uk');
  const [scenarioInput, setScenarioInput] = useState('');
  const [scenarioFeedback, setScenarioFeedback] = useState<{
    explanation: string;
    source: 'llm' | 'fallback';
    model?: string;
  } | null>(null);
  const [scenarioError, setScenarioError] = useState<string | null>(null);

  const [brief, setBrief] = useState<StrategyAiBriefResponse | null>(null);
  const [briefFingerprint, setBriefFingerprint] = useState<string | null>(null);
  const [briefError, setBriefError] = useState<string | null>(null);

  const [analyzeStrategy, { isLoading: isAnalyzing }] = useAnalyzeStrategyMutation();
  const [parseScenario, { isLoading: isParsing }] = useParseStrategyScenarioMutation();

  const currentFingerprint = useMemo(
    () => `${JSON.stringify(params)}:${language}`,
    [params, language]
  );
  const isBriefStale = brief !== null && briefFingerprint !== currentFingerprint;

  const isUk = language === 'uk';
  const presets = PRESETS_BY_LANG[language];

  const handleAnalyze = async () => {
    setBriefError(null);
    try {
      const result = await analyzeStrategy({ params, summary, language }).unwrap();
      setBrief(result);
      setBriefFingerprint(currentFingerprint);
    } catch {
      setBriefError(
        isUk
          ? 'Не вдалося зв’язатися з AI-сервісом. Перевір, чи запущено бекенд.'
          : 'Failed to reach AI service. Ensure the backend server is running.'
      );
    }
  };

  const handleScenarioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = scenarioInput.trim();
    if (!trimmed || isParsing) return;

    setScenarioError(null);
    try {
      const result = await parseScenario({
        prompt: trimmed,
        currentParams: params,
        language,
      }).unwrap();
      onApplyParams(result.params);
      setScenarioFeedback({
        explanation: result.explanation,
        source: result.source,
        model: result.model,
      });
    } catch {
      setScenarioError(
        isUk
          ? 'Не вдалося обробити сценарій. Спробуй сформулювати коротше або перевір бекенд.'
          : 'Failed to parse scenario. Try a shorter description or check the backend.'
      );
    }
  };

  const handleApplySuggestion = () => {
    if (!brief?.suggestedParams) return;
    onApplyParams(brief.suggestedParams);
  };

  return (
    <div className="card ai-strategist-card">
      <div className="ai-panel-header">
        <div className="ai-panel-title-group">
          <div className="ai-title-row">
            <Sparkles size={18} className="ai-accent-icon" />
            <h2 className="ai-panel-title">AI Race Strategist</h2>
          </div>
          <p className="ai-panel-subtitle">
            {isUk
              ? 'Описуй сценарій природною мовою або отримуй інженерний бріфінг по поточній стратегії'
              : 'Describe a race scenario in plain text or generate an engineer brief for the current setup'}
          </p>
        </div>

        <div className="ai-header-actions">
          <div className="ai-lang-toggle" role="group" aria-label="AI Language">
            <button
              type="button"
              className={`ai-lang-btn ${language === 'uk' ? 'active' : ''}`}
              onClick={() => setLanguage('uk')}
            >
              UA
            </button>
            <button
              type="button"
              className={`ai-lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            className="ai-primary-btn"
            onClick={() => void handleAnalyze()}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? (
              <>
                <Loader2 size={15} className="ai-spin" />
                <span>{isUk ? 'Аналізую...' : 'Analyzing...'}</span>
              </>
            ) : (
              <>
                <Sparkles size={15} />
                <span>{isUk ? 'Аналіз стратегії' : 'Analyze Strategy'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Flow 2: Natural Language Scenario Builder */}
      <div className="ai-scenario-section">
        <div className="ai-subsection-label">
          {isUk
            ? 'Швидкий сценарій (Natural Language → Параметри)'
            : 'Scenario Builder (Natural Language → Params)'}
        </div>
        <form className="ai-scenario-form" onSubmit={(e) => void handleScenarioSubmit(e)}>
          <input
            type="text"
            className="text-input ai-scenario-input"
            value={scenarioInput}
            onChange={(e) => setScenarioInput(e.target.value)}
            maxLength={400}
            placeholder={
              isUk
                ? 'Напр.: 60 кіл, старт на Soft, Safety Car на 16 колі, перехід на Hard...'
                : 'e.g. 60 laps, start on Soft, Safety Car on lap 16, switch to Hard...'
            }
          />
          <button
            type="submit"
            className="ai-secondary-btn"
            disabled={isParsing || scenarioInput.trim().length === 0}
          >
            {isParsing ? <Loader2 size={15} className="ai-spin" /> : <Send size={15} />}
            <span>{isUk ? 'Застосувати' : 'Apply'}</span>
          </button>
        </form>

        <div className="ai-preset-chips">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="ai-preset-chip"
              onClick={() => setScenarioInput(preset.prompt)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {scenarioError && <div className="ai-error-banner">{scenarioError}</div>}

        {scenarioFeedback && (
          <div className="ai-scenario-feedback">
            <span className={`ai-source-pill ${scenarioFeedback.source}`}>
              {scenarioFeedback.source === 'llm'
                ? `LIVE AI • ${scenarioFeedback.model ?? 'gemini'}`
                : 'FALLBACK PARSER'}
            </span>
            <span>{scenarioFeedback.explanation}</span>
          </div>
        )}
      </div>

      {/* Flow 1: AI Strategy Briefing */}
      {briefError && <div className="ai-error-banner">{briefError}</div>}

      {brief ? (
        <div className="ai-brief-box">
          <div className="ai-brief-topbar">
            <div className="ai-brief-headline">{brief.headline}</div>
            <div className="ai-brief-badges">
              <span className={`ai-confidence-pill conf-${brief.confidence.toLowerCase()}`}>
                {isUk ? 'Впевненість' : 'Confidence'}: {brief.confidence}
              </span>
              <span className={`ai-source-pill ${brief.source}`}>
                {brief.source === 'llm' ? `LIVE AI • ${brief.model ?? 'gemini'}` : 'RULE FALLBACK'}
              </span>
            </div>
          </div>

          {isBriefStale && (
            <div className="ai-stale-notice">
              <RefreshCw size={13} />
              <span>
                {isUk
                  ? 'Параметри або мову змінено після останнього аналізу — натисни «Аналіз стратегії» для оновлення.'
                  : 'Parameters or language changed since last analysis — click "Analyze Strategy" to refresh.'}
              </span>
            </div>
          )}

          <p className="ai-brief-verdict">{brief.verdict}</p>

          <div className="ai-brief-columns">
            <div className="ai-brief-list-card risks">
              <div className="ai-list-title">
                <AlertTriangle size={14} />
                <span>{isUk ? 'Ключові ризики' : 'Key Risks'}</span>
              </div>
              <ul>
                {brief.risks.map((risk, idx) => (
                  <li key={`${idx}-${risk.slice(0, 16)}`}>{risk}</li>
                ))}
              </ul>
            </div>

            <div className="ai-brief-list-card recs">
              <div className="ai-list-title">
                <CheckCircle2 size={14} />
                <span>{isUk ? 'Рекомендації інженера' : 'Engineer Recommendations'}</span>
              </div>
              <ul>
                {brief.recommendations.map((rec, idx) => (
                  <li key={`${idx}-${rec.slice(0, 16)}`}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          {brief.suggestedParams && (
            <div className="ai-suggestion-bar">
              <div className="ai-suggestion-info">
                <span className="ai-suggestion-label">
                  {isUk ? 'Запропонована корекція:' : 'Suggested Adjustment:'}
                </span>
                <span className="ai-suggestion-summary">
                  {formatSuggestedPatch(brief.suggestedParams)}
                </span>
              </div>
              <button type="button" className="ai-apply-btn" onClick={handleApplySuggestion}>
                <Wand2 size={14} />
                <span>{isUk ? 'Застосувати рекомендацію' : 'Apply AI Strategy'}</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="ai-empty-state">
          {isUk
            ? 'Налаштуй параметри або введи сценарій вище й натисни «Аналіз стратегії», щоб отримати розбір гоночного інженера.'
            : 'Configure your race inputs or type a scenario above, then click "Analyze Strategy" for a race engineer brief.'}
        </div>
      )}
    </div>
  );
};
