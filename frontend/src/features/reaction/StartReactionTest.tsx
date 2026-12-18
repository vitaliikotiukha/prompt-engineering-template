import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { ReactionRecord, ReactionRating } from '@/types/f1';

const STORAGE_KEY = 'f1_pitwall_reaction_history';

type FsmState = 'IDLE' | 'SEQUENCE' | 'HOLD' | 'LIGHTS_OUT' | 'FINISHED' | 'JUMPSTART';

interface StoredHistory {
  bestScoreMs: number | null;
  recentAttempts: ReactionRecord[];
}

export const StartReactionTest: React.FC = () => {
  const [fsmState, setFsmState] = useState<FsmState>('IDLE');
  const [illuminatedCols, setIlluminatedCols] = useState<number[]>([]);
  const [resultTime, setResultTime] = useState<number | null>(null);
  const [verdict, setVerdict] = useState<ReactionRating | null>(null);
  const [isJumpstart, setIsJumpstart] = useState(false);
  const [flashType, setFlashType] = useState<'flash-red' | 'flash-green' | null>(null);

  const [history, setHistory] = useState<StoredHistory>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // fallback
    }
    return { bestScoreMs: null, recentAttempts: [] };
  });

  const sequenceTimersRef = useRef<number[]>([]);
  const holdTimerRef = useRef<number | null>(null);
  const lightsOutTimeRef = useRef<number>(0);
  const flashTimerRef = useRef<number | null>(null);

  // Clear timers
  const clearTimers = useCallback(() => {
    sequenceTimersRef.current.forEach((t) => clearTimeout(t));
    sequenceTimersRef.current = [];
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const triggerFlash = useCallback((type: 'flash-red' | 'flash-green') => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    setFlashType(type);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashType(null);
    }, 250);
  }, []);

  const getVerdict = (timeMs: number): ReactionRating => {
    if (timeMs < 200) {
      return {
        category: 'ELITE',
        label: 'Рівень пілота F1 (< 200 ms)',
        className: 'verdict-elite',
      };
    } else if (timeMs <= 260) {
      return {
        category: 'PRO',
        label: 'Відмінна реакція (200–260 ms)',
        className: 'verdict-pro',
      };
    } else if (timeMs <= 340) {
      return {
        category: 'NORMAL',
        label: 'Середня реакція водія (260–340 ms)',
        className: 'verdict-normal',
      };
    } else {
      return {
        category: 'LATE',
        label: 'Запізнілий старт (> 340 ms)',
        className: 'verdict-late',
      };
    }
  };

  const saveAttempt = useCallback((timeMs: number, v: ReactionRating) => {
    setHistory((prev) => {
      const newBest = prev.bestScoreMs === null ? timeMs : Math.min(prev.bestScoreMs, timeMs);
      const newRecord: ReactionRecord = {
        id: `rec_${Date.now()}`,
        timestamp: Date.now(),
        timeMs,
        category: v.category,
        label: v.label,
      };
      const updatedAttempts = [newRecord, ...prev.recentAttempts].slice(0, 5);
      const updatedHistory = { bestScoreMs: newBest, recentAttempts: updatedAttempts };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
      } catch (err) {
        console.error('Failed to save to localStorage:', err);
      }
      return updatedHistory;
    });
  }, []);

  const resetToIdle = useCallback(() => {
    clearTimers();
    setFsmState('IDLE');
    setIlluminatedCols([]);
    setIsJumpstart(false);
  }, [clearTimers]);

  const triggerJumpstart = useCallback(() => {
    clearTimers();
    setFsmState('JUMPSTART');
    setIlluminatedCols([]);
    setIsJumpstart(true);
    triggerFlash('flash-red');
  }, [clearTimers, triggerFlash]);

  const enterHold = useCallback(() => {
    setFsmState('HOLD');
    // Random pause between 800ms and 2500ms (FIA regulation)
    const randomDelay = Math.floor(Math.random() * (2500 - 800 + 1)) + 800;

    holdTimerRef.current = window.setTimeout(() => {
      // Extinguish all lights
      setFsmState('LIGHTS_OUT');
      setIlluminatedCols([]);
      lightsOutTimeRef.current = performance.now();
    }, randomDelay);
  }, []);

  const startSequence = useCallback(() => {
    clearTimers();
    setFsmState('SEQUENCE');
    setIlluminatedCols([]);
    setIsJumpstart(false);
    setResultTime(null);
    setVerdict(null);

    // Sequential illumination: column 1..5 every 1000ms
    for (let i = 1; i <= 5; i++) {
      const t = window.setTimeout(() => {
        setIlluminatedCols((prev) => [...prev, i]);
        if (i === 5) {
          enterHold();
        }
      }, i * 1000);
      sequenceTimersRef.current.push(t);
    }
  }, [clearTimers, enterHold]);

  const recordReaction = useCallback(() => {
    setFsmState('FINISHED');
    const timeMs = Math.round(performance.now() - lightsOutTimeRef.current);
    const verd = getVerdict(timeMs);
    setResultTime(timeMs);
    setVerdict(verd);
    saveAttempt(timeMs, verd);
    triggerFlash('flash-green');
  }, [saveAttempt, triggerFlash]);

  const handleInteraction = useCallback(() => {
    if (fsmState === 'IDLE') {
      startSequence();
    } else if (fsmState === 'SEQUENCE' || fsmState === 'HOLD') {
      triggerJumpstart();
    } else if (fsmState === 'LIGHTS_OUT') {
      recordReaction();
    } else if (fsmState === 'FINISHED' || fsmState === 'JUMPSTART') {
      resetToIdle();
    }
  }, [fsmState, startSequence, triggerJumpstart, recordReaction, resetToIdle]);

  // Spacebar listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleInteraction();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleInteraction]);

  // Cleanup on unmount
  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const clearHistory = () => {
    localStorage.removeItem(STORAGE_KEY);
    setHistory({ bestScoreMs: null, recentAttempts: [] });
  };

  const getTouchZoneTitle = () => {
    if (fsmState === 'IDLE') return 'Click or Press SPACE to Start';
    if (fsmState === 'SEQUENCE' || fsmState === 'HOLD') return 'Sequence in progress...';
    if (fsmState === 'LIGHTS_OUT') return 'LIGHTS OUT!';
    if (fsmState === 'JUMPSTART') return 'FALSE START!';
    return 'Attempt Complete!';
  };

  const getTouchZoneSubtitle = () => {
    if (fsmState === 'IDLE')
      return '5 Red Lights will illuminate sequentially (1s step), then extinguish randomly (0.8 - 2.5s)';
    if (fsmState === 'SEQUENCE' || fsmState === 'HOLD')
      return 'Wait for lights out! DO NOT click early.';
    if (fsmState === 'LIGHTS_OUT') return 'CLICK OR PRESS SPACE NOW!';
    if (fsmState === 'JUMPSTART') return 'Click or press Space to reset and retry.';
    return 'Click anywhere or press Space to try again.';
  };

  return (
    <div className="spa-section">
      {flashType && <div className={`flash-overlay ${flashType}`} />}

      <div className="section-header">
        <div>
          <h1 className="section-title">Start Reaction Test</h1>
          <p className="section-subtitle">
            FIA start gantry sequence simulation with jumpstart detection and high-precision timer
          </p>
        </div>
      </div>

      <div className="reaction-layout">
        {/* FIA Gantry Housing */}
        <div className="gantry-housing">
          <div className="gantry-header">FIA FORMULA 1 STARTING SYSTEM</div>
          <div className="lights-columns-container">
            {[1, 2, 3, 4, 5].map((col) => {
              const isLit = illuminatedCols.includes(col);
              return (
                <div key={col} className="light-column" data-col={col}>
                  <div className={`red-light ${isLit ? 'illuminated' : ''}`} />
                  <div className={`red-light ${isLit ? 'illuminated' : ''}`} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Touch / Click Zone */}
        <div className="reaction-touch-zone" tabIndex={0} onMouseDown={handleInteraction}>
          <div className="touch-zone-title">{getTouchZoneTitle()}</div>
          <div className="touch-zone-subtitle">{getTouchZoneSubtitle()}</div>
          <div>
            <span className="keyboard-badge">SPACEBAR</span> or{' '}
            <span className="keyboard-badge">LEFT CLICK</span>
          </div>
        </div>

        {/* Results Banner */}
        {(fsmState === 'FINISHED' || fsmState === 'JUMPSTART') && (
          <div className="reaction-result-banner active">
            {isJumpstart ? (
              <div className="jumpstart-warning">FALSE START / 5 SEC PENALTY</div>
            ) : (
              <>
                <div className="result-time-display">{resultTime} ms</div>
                {verdict && (
                  <div>
                    <span className={`result-verdict-badge ${verdict.className}`}>
                      {verdict.label}
                    </span>
                  </div>
                )}
              </>
            )}
            <div style={{ marginTop: '0.75rem' }}>
              <button
                className="btn-subtle"
                style={{ padding: '0.5rem 1.2rem', fontSize: '0.85rem' }}
                onClick={resetToIdle}
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* History & Best Score */}
        <div className="reaction-history-grid">
          <div className="best-score-card">
            <div className="summary-metric-label">Personal Best</div>
            <div className="best-score-val">
              {history.bestScoreMs !== null ? `${history.bestScoreMs} ms` : '—'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--f1-text-muted)' }}>
              Top F1 Pilot Reaction
            </div>
          </div>

          <div className="card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.5rem',
              }}
            >
              <div className="card-title" style={{ margin: 0 }}>
                Recent 5 Attempts
              </div>
              <button className="btn-subtle" style={{ fontSize: '0.7rem' }} onClick={clearHistory}>
                Clear
              </button>
            </div>
            <table className="attempts-table">
              <thead>
                <tr>
                  <th style={{ width: '50px' }}>Run</th>
                  <th>Reaction</th>
                  <th>Classification</th>
                </tr>
              </thead>
              <tbody>
                {history.recentAttempts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      style={{
                        textAlign: 'center',
                        color: 'var(--f1-text-muted)',
                        padding: '1rem',
                      }}
                    >
                      No attempts yet. Complete a start test!
                    </td>
                  </tr>
                ) : (
                  history.recentAttempts.map((att, idx) => (
                    <tr key={att.id}>
                      <td>#{idx + 1}</td>
                      <td style={{ fontWeight: 800, color: '#fff' }}>{att.timeMs} ms</td>
                      <td>
                        <span
                          className="result-verdict-badge"
                          style={{ fontSize: '0.72rem', padding: '0.15rem 0.5rem', margin: 0 }}
                        >
                          {att.category}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
