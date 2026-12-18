import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AiStrategistPanel } from '@/features/strategy/AiStrategistPanel';
import type { CompoundType, StrategyParams } from '@/types/f1';
import { simulateRace } from '@/lib/strategyMath';

function parsePaceString(str: string): number | null {
  if (!str) return null;
  const trimmed = str.trim();
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':');
    const mins = parseFloat(parts[0]);
    const secs = parseFloat(parts[1]);
    if (isNaN(mins) || isNaN(secs) || mins < 0 || secs < 0 || secs >= 60) return null;
    return mins * 60 + secs;
  }
  const val = parseFloat(trimmed);
  if (isNaN(val) || val <= 30 || val > 300) return null;
  return val;
}

function formatSecondsToLap(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const remSecs = (seconds % 60).toFixed(3);
  return `${mins}:${remSecs.padStart(6, '0')}`;
}

function formatTotalTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = (totalSeconds % 60).toFixed(2);
  return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(5, '0')}s`;
}

export const StrategySimulator: React.FC = () => {
  const [params, setParams] = useState<StrategyParams>({
    totalLaps: 57,
    basePaceSeconds: 80.0,
    stint1Compound: 'MEDIUM',
    stint2Compound: 'HARD',
    plannedPitLap: 22,
    incidentType: 'NONE',
    incidentLap: 22,
  });

  const [paceInputStr, setPaceInputStr] = useState('1:20.000');
  const [hasPaceError, setHasPaceError] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const simulationResult = simulateRace(params);

  // Redraw Canvas
  const drawGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const width = rect.width;
    const height = rect.height;

    // Background
    ctx.fillStyle = '#0f1015';
    ctx.fillRect(0, 0, width, height);

    const padLeft = 60;
    const padRight = 30;
    const padTop = 30;
    const padBottom = 40;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const nonPitTimes = simulationResult.lapResults.map((r) =>
      r.isPitLap ? r.lapTime - r.pitLoss : r.lapTime
    );
    const minTime = Math.floor(Math.min(...nonPitTimes) - 1);
    const maxTime = Math.ceil(Math.max(...nonPitTimes) + 2);

    // Grid & Y-Axis
    ctx.strokeStyle = '#2b3145';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px SF Mono, monospace';
    ctx.textAlign = 'right';

    const ySteps = 5;
    for (let i = 0; i <= ySteps; i++) {
      const val = minTime + (i / ySteps) * (maxTime - minTime);
      const y = padTop + plotH - (i / ySteps) * plotH;

      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillText(`${val.toFixed(1)}s`, padLeft - 8, y + 4);
    }

    // X-Axis Laps
    ctx.textAlign = 'center';
    const xStepLaps = 10;
    for (let l = 10; l <= params.totalLaps; l += xStepLaps) {
      const x = padLeft + ((l - 1) / (params.totalLaps - 1)) * plotW;
      ctx.beginPath();
      ctx.moveTo(x, padTop + plotH);
      ctx.lineTo(x, padTop + plotH + 5);
      ctx.stroke();

      ctx.fillText(`L${l}`, x, padTop + plotH + 18);
    }

    // Shaded Incident Area if active
    if (params.incidentType !== 'NONE') {
      const incX = padLeft + ((params.incidentLap - 1) / (params.totalLaps - 1)) * plotW;
      ctx.fillStyle =
        params.incidentType === 'SC' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(249, 115, 22, 0.15)';
      ctx.fillRect(incX - 15, padTop, 30, plotH);

      ctx.fillStyle = params.incidentType === 'SC' ? '#eab308' : '#f97316';
      ctx.font = 'bold 10px SF Mono, monospace';
      ctx.fillText(params.incidentType, incX, padTop + 14);
    }

    // Vertical Pit Stop Line
    const pitX = padLeft + ((params.plannedPitLap - 1) / (params.totalLaps - 1)) * plotW;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pitX, padTop);
    ctx.lineTo(pitX, padTop + plotH);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 10px SF Mono, monospace';
    ctx.fillText('PIT', pitX, padTop - 8);

    const getCompoundColor = (comp: CompoundType) => {
      if (comp === 'SOFT') return '#e10600';
      if (comp === 'MEDIUM') return '#f59e0b';
      return '#ffffff';
    };

    // Stint 1 Curve
    ctx.lineWidth = 3;
    ctx.strokeStyle = getCompoundColor(params.stint1Compound);
    ctx.beginPath();

    for (let i = 0; i < params.plannedPitLap; i++) {
      const r = simulationResult.lapResults[i];
      const cleanTime = r.isPitLap ? r.lapTime - r.pitLoss : r.lapTime;
      const x = padLeft + ((r.lapNumber - 1) / (params.totalLaps - 1)) * plotW;
      const y = padTop + plotH - ((cleanTime - minTime) / (maxTime - minTime)) * plotH;

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Stint 2 Curve
    ctx.lineWidth = 3;
    ctx.strokeStyle = getCompoundColor(params.stint2Compound);
    ctx.beginPath();

    for (let i = params.plannedPitLap; i < params.totalLaps; i++) {
      const r = simulationResult.lapResults[i];
      const cleanTime = r.isPitLap ? r.lapTime - r.pitLoss : r.lapTime;
      const x = padLeft + ((r.lapNumber - 1) / (params.totalLaps - 1)) * plotW;
      const y = padTop + plotH - ((cleanTime - minTime) / (maxTime - minTime)) * plotH;

      if (i === params.plannedPitLap) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [params, simulationResult]);

  useEffect(() => {
    drawGraph();
    window.addEventListener('resize', drawGraph);
    return () => window.removeEventListener('resize', drawGraph);
  }, [drawGraph]);

  const handleLapsChange = (newLaps: number) => {
    setParams((prev) => {
      const plannedPitLap = prev.plannedPitLap >= newLaps ? newLaps - 1 : prev.plannedPitLap;
      const incidentLap = prev.incidentLap > newLaps ? newLaps : prev.incidentLap;
      return { ...prev, totalLaps: newLaps, plannedPitLap, incidentLap };
    });
  };

  const handlePaceChange = (raw: string) => {
    setPaceInputStr(raw);
    const parsed = parsePaceString(raw);
    if (parsed === null) {
      setHasPaceError(true);
      setTimeout(() => {
        setHasPaceError(false);
        setPaceInputStr('1:20.000');
        setParams((prev) => ({ ...prev, basePaceSeconds: 80.0 }));
      }, 1200);
    } else {
      setHasPaceError(false);
      setParams((prev) => ({ ...prev, basePaceSeconds: parsed }));
    }
  };

  const handleApplyAiParams = useCallback((patch: Partial<StrategyParams>) => {
    setParams((prev) => {
      const totalLaps = patch.totalLaps ?? prev.totalLaps;
      const rawPit = patch.plannedPitLap ?? prev.plannedPitLap;
      const plannedPitLap = Math.min(Math.max(1, rawPit), totalLaps - 1);
      const rawIncidentLap = patch.incidentLap ?? prev.incidentLap;
      const incidentLap = Math.min(Math.max(1, rawIncidentLap), totalLaps);
      const basePaceSeconds = patch.basePaceSeconds ?? prev.basePaceSeconds;

      return {
        ...prev,
        ...patch,
        totalLaps,
        plannedPitLap,
        incidentLap,
        basePaceSeconds,
      };
    });

    if (patch.basePaceSeconds !== undefined) {
      setPaceInputStr(formatSecondsToLap(patch.basePaceSeconds));
      setHasPaceError(false);
    }
  }, []);

  const avgLapSeconds = simulationResult.totalRaceTimeSeconds / params.totalLaps;
  const optimalPit = simulationResult.optimalPitLap;
  const pitLapData = simulationResult.lapResults.find((lap) => lap.isPitLap);
  const aiSummaryPayload = {
    totalRaceTimeSeconds: simulationResult.totalRaceTimeSeconds,
    optimalPitLap: optimalPit,
    avgLapSeconds,
    stint1Laps: params.plannedPitLap,
    stint2Laps: Math.max(1, params.totalLaps - params.plannedPitLap),
    pitLossSeconds: pitLapData?.pitLoss ?? 22.0,
  };

  return (
    <div className="spa-section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Strategy Simulator</h1>
          <p className="section-subtitle">
            Non-linear tire degradation model, optimal pit window and incident modifiers
          </p>
        </div>
      </div>

      <div className="strategy-grid">
        {/* Controls Panel */}
        <div className="card controls-panel">
          <div className="card-title">Race Strategy Inputs</div>

          {/* Total Laps */}
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="slider-total-laps">Race Distance</label>
              <span className="form-value-badge">{params.totalLaps} Laps</span>
            </div>
            <input
              id="slider-total-laps"
              type="range"
              className="f1-range-slider"
              min="40"
              max="70"
              value={params.totalLaps}
              onChange={(e) => handleLapsChange(parseInt(e.target.value, 10))}
            />
          </div>

          {/* Base Clean Pace */}
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="input-base-pace">Base Clean Pace</label>
            </div>
            <input
              id="input-base-pace"
              type="text"
              className={`text-input ${hasPaceError ? 'input-error' : ''}`}
              value={paceInputStr}
              onChange={(e) => setPaceInputStr(e.target.value)}
              onBlur={(e) => handlePaceChange(e.target.value)}
              placeholder="1:20.000 or seconds"
            />
          </div>

          {/* Stint 1 Compound */}
          <div className="form-group">
            <div className="form-label-row">
              <label>Starting Compound (Stint 1)</label>
            </div>
            <div className="compound-selector-group">
              <button
                className={`compound-btn ${params.stint1Compound === 'SOFT' ? 'active' : ''}`}
                data-compound="SOFT"
                onClick={() => setParams((p) => ({ ...p, stint1Compound: 'SOFT' }))}
              >
                <span className="tyre-dot" /> Soft (-0.8s)
              </button>
              <button
                className={`compound-btn ${params.stint1Compound === 'MEDIUM' ? 'active' : ''}`}
                data-compound="MEDIUM"
                onClick={() => setParams((p) => ({ ...p, stint1Compound: 'MEDIUM' }))}
              >
                <span className="tyre-dot" /> Medium (-0.3s)
              </button>
              <button
                className={`compound-btn ${params.stint1Compound === 'HARD' ? 'active' : ''}`}
                data-compound="HARD"
                onClick={() => setParams((p) => ({ ...p, stint1Compound: 'HARD' }))}
              >
                <span className="tyre-dot" /> Hard (+0.4s)
              </button>
            </div>
          </div>

          {/* Planned Pit Lap */}
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="slider-pit-lap">Planned Pit Stop Lap</label>
              <span className="form-value-badge">Lap {params.plannedPitLap}</span>
            </div>
            <input
              id="slider-pit-lap"
              type="range"
              className="f1-range-slider"
              min="1"
              max={params.totalLaps - 1}
              value={params.plannedPitLap}
              onChange={(e) =>
                setParams((p) => ({ ...p, plannedPitLap: parseInt(e.target.value, 10) }))
              }
            />
          </div>

          {/* Stint 2 Compound */}
          <div className="form-group">
            <div className="form-label-row">
              <label>Second Compound (Stint 2)</label>
            </div>
            <div className="compound-selector-group">
              <button
                className={`compound-btn ${params.stint2Compound === 'SOFT' ? 'active' : ''}`}
                data-compound="SOFT"
                onClick={() => setParams((p) => ({ ...p, stint2Compound: 'SOFT' }))}
              >
                <span className="tyre-dot" /> Soft
              </button>
              <button
                className={`compound-btn ${params.stint2Compound === 'MEDIUM' ? 'active' : ''}`}
                data-compound="MEDIUM"
                onClick={() => setParams((p) => ({ ...p, stint2Compound: 'MEDIUM' }))}
              >
                <span className="tyre-dot" /> Medium
              </button>
              <button
                className={`compound-btn ${params.stint2Compound === 'HARD' ? 'active' : ''}`}
                data-compound="HARD"
                onClick={() => setParams((p) => ({ ...p, stint2Compound: 'HARD' }))}
              >
                <span className="tyre-dot" /> Hard
              </button>
            </div>
          </div>

          {/* Safety Car Event */}
          <div className="form-group">
            <div className="form-label-row">
              <label>Safety Car Event</label>
            </div>
            <div className="incident-button-group">
              <button
                className={`btn-incident ${params.incidentType === 'NONE' ? 'active' : ''}`}
                onClick={() => setParams((p) => ({ ...p, incidentType: 'NONE' }))}
              >
                None (22s)
              </button>
              <button
                className={`btn-incident ${params.incidentType === 'VSC' ? 'active' : ''}`}
                onClick={() => setParams((p) => ({ ...p, incidentType: 'VSC' }))}
              >
                VSC (14s)
              </button>
              <button
                className={`btn-incident ${params.incidentType === 'SC' ? 'active' : ''}`}
                onClick={() => setParams((p) => ({ ...p, incidentType: 'SC' }))}
              >
                Safety Car (11s)
              </button>
            </div>
          </div>

          {/* Incident Lap */}
          <div className="form-group">
            <div className="form-label-row">
              <label htmlFor="slider-incident-lap">Incident Trigger Lap</label>
              <span className="form-value-badge">Lap {params.incidentLap}</span>
            </div>
            <input
              id="slider-incident-lap"
              type="range"
              className="f1-range-slider"
              min="1"
              max={params.totalLaps}
              value={params.incidentLap}
              onChange={(e) =>
                setParams((p) => ({ ...p, incidentLap: parseInt(e.target.value, 10) }))
              }
            />
          </div>
        </div>

        {/* Canvas Graph & Results Panel */}
        <div className="card results-panel">
          <div className="card-title">Simulation Results & Pace Curve</div>

          <div className="strategy-summary-banner">
            <div className="summary-metric">
              <div className="summary-metric-label">Total Race Time</div>
              <div className="summary-metric-val">
                {formatTotalTime(simulationResult.totalRaceTimeSeconds)}
              </div>
            </div>
            <div className="summary-metric">
              <div className="summary-metric-label">Optimal Pit Window</div>
              <div className="summary-metric-val highlight-green">
                Lap {Math.max(1, optimalPit - 1)} - {optimalPit + 1}
              </div>
            </div>
            <div className="summary-metric">
              <div className="summary-metric-label">Average Pace</div>
              <div className="summary-metric-val">{formatSecondsToLap(avgLapSeconds)}</div>
            </div>
          </div>

          <div className="canvas-container">
            <canvas ref={canvasRef} />
            <div className="canvas-legend">
              <div className="legend-item">
                <span className="legend-color-box" style={{ background: '#e10600' }} /> Soft Curve
              </div>
              <div className="legend-item">
                <span className="legend-color-box" style={{ background: '#f59e0b' }} /> Medium Curve
              </div>
              <div className="legend-item">
                <span className="legend-color-box" style={{ background: '#ffffff' }} /> Hard Curve
              </div>
              <div className="legend-item">
                <span
                  className="legend-color-box"
                  style={{ background: '#ef4444', borderTop: '2px dashed #fff' }}
                />{' '}
                Pit Stop
              </div>
            </div>
          </div>
        </div>
      </div>

      <AiStrategistPanel
        params={params}
        summary={aiSummaryPayload}
        onApplyParams={handleApplyAiParams}
      />
    </div>
  );
};
