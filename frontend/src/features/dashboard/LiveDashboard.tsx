import React, { useState, useEffect, useRef } from 'react';
import { resolveCircuitGeometry } from '@/lib/circuitMaps';
import {
  useGetNextRaceQuery,
  useGetTelemetryQuery,
  useSyncF1DataMutation,
} from '@/store/api/f1Api';

type SimulationState = 'normal' | 'live' | 'completed';
type FlagStatus = 'GREEN' | 'YELLOW' | 'VSC' | 'SC';

interface TooltipData {
  visible: boolean;
  x: number;
  y: number;
  title: string;
  length: string;
  speed: string;
  corners: string;
}

const AUTO_POLL_MS = 5 * 60 * 1000;

export const LiveDashboard: React.FC = () => {
  const { data: race, isLoading: isRaceLoading } = useGetNextRaceQuery(undefined, {
    pollingInterval: AUTO_POLL_MS,
    refetchOnMountOrArgChange: 120,
  });
  const { data: telemetry, isLoading: isTelemetryLoading } = useGetTelemetryQuery(undefined, {
    pollingInterval: AUTO_POLL_MS,
    refetchOnMountOrArgChange: 120,
  });
  const [syncF1Data] = useSyncF1DataMutation();
  const syncedRoundRef = useRef<number | null>(null);

  const [simState, setSimState] = useState<SimulationState>('normal');
  const [userFlagStatus, setUserFlagStatus] = useState<FlagStatus | null>(null);
  const activeFlag: FlagStatus = userFlagStatus ?? (telemetry?.status as FlagStatus) ?? 'GREEN';

  // Countdown state
  const [timeLeft, setTimeLeft] = useState({
    days: '00',
    hours: '00',
    mins: '00',
    secs: '00',
    isLive: false,
    isCompleted: false,
  });

  useEffect(() => {
    if (!race?.raceDate) return;

    const target = new Date(race.raceDate).getTime();

    const updateTimer = () => {
      if (simState === 'live') {
        setTimeLeft({
          days: '00',
          hours: '00',
          mins: '00',
          secs: '00',
          isLive: true,
          isCompleted: false,
        });
        return;
      }
      if (simState === 'completed') {
        setTimeLeft({
          days: '00',
          hours: '00',
          mins: '00',
          secs: '00',
          isLive: false,
          isCompleted: true,
        });
        return;
      }

      const now = Date.now();
      const delta = target - now;

      // Session Live state: delta <= 0 and within 2 hours
      if (delta <= 0 && delta > -2 * 60 * 60 * 1000) {
        setTimeLeft({
          days: '00',
          hours: '00',
          mins: '00',
          secs: '00',
          isLive: true,
          isCompleted: false,
        });
        return;
      }

      // Event completed — trigger automatic standings & next-race sync once per finished round
      if (delta <= -2 * 60 * 60 * 1000) {
        if (syncedRoundRef.current !== race.round) {
          syncedRoundRef.current = race.round;
          void syncF1Data();
        }
        setTimeLeft({
          days: '00',
          hours: '00',
          mins: '00',
          secs: '00',
          isLive: false,
          isCompleted: true,
        });
        return;
      }

      const days = Math.floor(delta / (1000 * 60 * 60 * 24));
      const hours = Math.floor((delta % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((delta % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((delta % (1000 * 60)) / 1000);

      setTimeLeft({
        days: String(Math.max(0, days)).padStart(2, '0'),
        hours: String(Math.max(0, hours)).padStart(2, '0'),
        mins: String(Math.max(0, minutes)).padStart(2, '0'),
        secs: String(Math.max(0, seconds)).padStart(2, '0'),
        isLive: false,
        isCompleted: false,
      });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [race?.raceDate, race?.round, simState, syncF1Data]);

  // SVG Tooltip State
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData>({
    visible: false,
    x: 0,
    y: 0,
    title: '',
    length: '',
    speed: '',
    corners: '',
  });

  const circuitGeometry = resolveCircuitGeometry(race?.circuitId, race?.circuitName, race?.country);

  const handleSectorEnter = (sectorNum: number, isDrs = false) => {
    if (isDrs) {
      const drsCount = race?.drsZonesCount ?? 1;
      setTooltip((prev) => ({
        ...prev,
        visible: true,
        title: `DRS Zone (${drsCount} ${drsCount === 1 ? 'Zone' : 'Zones'} Total)`,
        length: `${(circuitGeometry.lengthKm * 0.12).toFixed(2)} km`,
        speed: '320+ km/h (DRS Open)',
        corners: race?.drsDetails ?? 'Main Straight Detection & Activation',
      }));
      return;
    }

    const secKey = `sector${sectorNum}` as 'sector1' | 'sector2' | 'sector3';
    const sec = race?.sectors ? race.sectors[secKey] : null;

    setTooltip((prev) => ({
      ...prev,
      visible: true,
      title: `Sector ${sectorNum}`,
      length: sec ? `${sec.lengthKm} km` : '—',
      speed: sec ? `${sec.avgSpeedKmh} km/h` : '—',
      corners: sec ? sec.keyTurns : '—',
    }));
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setTooltip((prev) => ({ ...prev, x, y }));
  };

  const handleSectorLeave = () => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  };

  if (isRaceLoading || isTelemetryLoading || !race || !telemetry) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--f1-text-muted)' }}>
        Loading Live Telemetry...
      </div>
    );
  }

  const getFlagBoxClass = () => {
    if (activeFlag === 'YELLOW') return 'flag-status-box flag-yellow';
    if (activeFlag === 'VSC' || activeFlag === 'SC') return 'flag-status-box flag-orange';
    return 'flag-status-box';
  };

  const getFlagText = () => {
    if (activeFlag === 'GREEN') return 'GREEN FLAG / TRACK CLEAR';
    if (activeFlag === 'YELLOW') return 'YELLOW FLAG / CAUTION';
    if (activeFlag === 'VSC') return 'VSC DEPLOYED';
    return 'SAFETY CAR DEPLOYED';
  };

  return (
    <div className="spa-section">
      <div className="section-header">
        <div>
          <h1 className="section-title">Live Dashboard</h1>
          <p className="section-subtitle">
            Real-time Grand Prix countdown, track architecture and telemetry
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Countdown Card */}
        <div className="card countdown-card">
          <div className="countdown-header-info">
            <div>
              <span className="race-badge">
                Round {race.round} • Season {race.season}
              </span>
              <h2 className="race-name-main">{race.raceName}</h2>
              <div className="circuit-location">
                {race.circuitName}, {race.country}
              </div>
            </div>
            <div className="timer-controls">
              <button
                className="btn-subtle"
                onClick={() => setSimState('normal')}
                title="Reset to standard countdown"
              >
                Reset Timer
              </button>
              <button
                className="btn-subtle"
                onClick={() => setSimState('live')}
                title="Simulate session live"
              >
                Simulate Live
              </button>
              <button
                className="btn-subtle"
                onClick={() => setSimState('completed')}
                title="Simulate completed"
              >
                Simulate Ended
              </button>
            </div>
          </div>

          {timeLeft.isLive ? (
            <div className="session-live-banner">SESSION LIVE • RACING IN PROGRESS</div>
          ) : timeLeft.isCompleted ? (
            <div
              className="session-live-banner"
              style={{ background: 'linear-gradient(90deg, #4b5563, #1f2937)' }}
            >
              SEASON EVENT COMPLETE • AWAITING NEXT GP
            </div>
          ) : (
            <div className="timer-container">
              <div className="timer-block">
                <div className="timer-value">{timeLeft.days}</div>
                <div className="timer-label">Days</div>
              </div>
              <div className="timer-separator">:</div>
              <div className="timer-block">
                <div className="timer-value">{timeLeft.hours}</div>
                <div className="timer-label">Hours</div>
              </div>
              <div className="timer-separator">:</div>
              <div className="timer-block">
                <div className="timer-value">{timeLeft.mins}</div>
                <div className="timer-label">Mins</div>
              </div>
              <div className="timer-separator">:</div>
              <div className="timer-block">
                <div className="timer-value">{timeLeft.secs}</div>
                <div className="timer-label">Secs</div>
              </div>
            </div>
          )}
        </div>

        {/* Interactive Track Map */}
        <div className="card track-card">
          <div
            className="card-title"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              flexWrap: 'wrap',
            }}
          >
            <span>{race.circuitName} Map</span>
            <span
              style={{
                fontSize: '0.75rem',
                fontFamily: 'var(--font-mono)',
                color: 'var(--f1-text-muted)',
                fontWeight: 600,
              }}
            >
              {circuitGeometry.lengthKm.toFixed(3)} km • {race.drsZonesCount}{' '}
              {race.drsZonesCount === 1 ? 'DRS Zone' : 'DRS Zones'}
            </span>
          </div>

          <div ref={containerRef} className="track-svg-container" onMouseMove={handleMouseMove}>
            {tooltip.visible && (
              <div
                className="sector-tooltip active"
                style={{ left: `${tooltip.x}px`, top: `${tooltip.y}px` }}
              >
                <div className="tooltip-title">{tooltip.title}</div>
                <div className="tooltip-row">
                  <span>Length:</span>
                  <strong>{tooltip.length}</strong>
                </div>
                <div className="tooltip-row">
                  <span>Avg Speed:</span>
                  <strong>{tooltip.speed}</strong>
                </div>
                <div
                  className="tooltip-row"
                  style={{ marginTop: '0.2rem', fontSize: '0.72rem', color: '#cbd5e1' }}
                >
                  <span>Corners:</span> {tooltip.corners}
                </div>
              </div>
            )}

            <svg
              className="track-svg"
              viewBox="0 0 700 450"
              preserveAspectRatio="xMidYMid meet"
              aria-label={`${race.circuitName} circuit layout`}
            >
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="rgba(43, 49, 69, 0.4)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />

              {/* Track Asphalt Base */}
              <path className="track-bed" d={circuitGeometry.fullPath} />

              {/* Sector 1 (Red) */}
              <path
                className="track-sector sector-1"
                d={circuitGeometry.sector1Path}
                onMouseEnter={() => handleSectorEnter(1)}
                onMouseLeave={handleSectorLeave}
              />

              {/* Sector 2 (Blue) */}
              <path
                className="track-sector sector-2"
                d={circuitGeometry.sector2Path}
                onMouseEnter={() => handleSectorEnter(2)}
                onMouseLeave={handleSectorLeave}
              />

              {/* Sector 3 (Yellow) */}
              <path
                className="track-sector sector-3"
                d={circuitGeometry.sector3Path}
                onMouseEnter={() => handleSectorEnter(3)}
                onMouseLeave={handleSectorLeave}
              />

              {/* DRS Zone */}
              <path
                className="drs-zone"
                d={circuitGeometry.drsPath}
                onMouseEnter={() => handleSectorEnter(0, true)}
                onMouseLeave={handleSectorLeave}
              />

              {/* Start / Finish Line & Racing Direction Arrow */}
              <line
                className="start-finish-line"
                x1={circuitGeometry.startFinish.x1}
                y1={circuitGeometry.startFinish.y1}
                x2={circuitGeometry.startFinish.x2}
                y2={circuitGeometry.startFinish.y2}
              />
              <path className="direction-arrow" d={circuitGeometry.directionArrowPath} />
            </svg>
          </div>
        </div>

        {/* Telemetry Widget */}
        <div className="card telemetry-card">
          <div className="card-title">Track Telemetry</div>

          <div className={getFlagBoxClass()}>
            <div className="flag-indicator-circle" />
            <div className="flag-text">{getFlagText()}</div>
            <div className="flag-sim-controls">
              <button className="btn-flag" onClick={() => setUserFlagStatus('GREEN')}>
                Green
              </button>
              <button className="btn-flag" onClick={() => setUserFlagStatus('YELLOW')}>
                Yellow
              </button>
              <button className="btn-flag" onClick={() => setUserFlagStatus('VSC')}>
                VSC
              </button>
              <button className="btn-flag" onClick={() => setUserFlagStatus('SC')}>
                SC
              </button>
            </div>
          </div>

          <div className="weather-metrics-grid">
            <div className="weather-metric-box">
              <div className="weather-metric-value">{telemetry.trackTemp}°C</div>
              <div className="weather-metric-label">Track Temp</div>
            </div>
            <div className="weather-metric-box">
              <div className="weather-metric-value">{telemetry.airTemp}°C</div>
              <div className="weather-metric-label">Air Temp</div>
            </div>
            <div className="weather-metric-box">
              <div className="weather-metric-value">{telemetry.humidity}%</div>
              <div className="weather-metric-label">Humidity</div>
            </div>
            <div className="weather-metric-box">
              <div className="weather-metric-value">
                {telemetry.windSpeedKmh} km/h {telemetry.windDirection}
              </div>
              <div className="weather-metric-label">Wind Speed</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
