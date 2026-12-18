import { RefreshCw } from 'lucide-react';
import React, { useState, useMemo } from 'react';
import {
  useGetDriverStandingsQuery,
  useGetConstructorStandingsQuery,
  useSyncF1DataMutation,
} from '@/store/api/f1Api';
import type { DriverStanding, ConstructorStanding } from '@/types/f1';

type ActiveTab = 'drivers' | 'constructors';
type SortColumn = 'position' | 'wins' | 'points';

const AUTO_POLL_MS = 5 * 60 * 1000;

export const DriverCompareStandings: React.FC = () => {
  const {
    data: drivers = [],
    isLoading: isDriversLoading,
    isFetching: isDriversFetching,
  } = useGetDriverStandingsQuery(undefined, {
    pollingInterval: AUTO_POLL_MS,
    refetchOnMountOrArgChange: 120,
  });
  const {
    data: constructors = [],
    isLoading: isConstructorsLoading,
    isFetching: isConstructorsFetching,
  } = useGetConstructorStandingsQuery(undefined, {
    pollingInterval: AUTO_POLL_MS,
    refetchOnMountOrArgChange: 120,
  });
  const [syncF1Data, { isLoading: isSyncing }] = useSyncF1DataMutation();

  const [activeTab, setActiveTab] = useState<ActiveTab>('drivers');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortCol, setSortCol] = useState<SortColumn>('points');
  const [sortAsc, setSortAsc] = useState(false);

  // H2H Selected drivers
  const [selectedDriverAId, setSelectedDriverAId] = useState<string>('');
  const [selectedDriverBId, setSelectedDriverBId] = useState<string>('');

  // Default driver selections once drivers load
  const driverA = useMemo(() => {
    if (drivers.length === 0) return null;
    return drivers.find((d) => d.driverId === selectedDriverAId) || drivers[0];
  }, [drivers, selectedDriverAId]);

  const driverB = useMemo(() => {
    if (drivers.length < 2) return drivers[0] || null;
    return drivers.find((d) => d.driverId === selectedDriverBId) || drivers[1];
  }, [drivers, selectedDriverBId]);

  const handleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortAsc((prev) => !prev);
    } else {
      setSortCol(col);
      setSortAsc(col === 'position'); // Default ascending for position, descending for wins/points
    }
  };

  // Filtered & Sorted Drivers
  const processedDrivers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = drivers.filter((d) => {
      const fullName = `${d.givenName} ${d.familyName}`.toLowerCase();
      const code = (d.code || '').toLowerCase();
      const team = (d.constructorName || '').toLowerCase();
      return fullName.includes(q) || code.includes(q) || team.includes(q);
    });

    return [...filtered].sort((a, b) => {
      const valA = a[sortCol];
      const valB = b[sortCol];
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [drivers, searchQuery, sortCol, sortAsc]);

  // Filtered & Sorted Constructors
  const processedConstructors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = constructors.filter((c) => {
      const name = c.name.toLowerCase();
      const nat = (c.nationality || '').toLowerCase();
      return name.includes(q) || nat.includes(q);
    });

    return [...filtered].sort((a, b) => {
      const valA = a[sortCol] ?? a.position;
      const valB = b[sortCol] ?? b.position;
      return sortAsc ? valA - valB : valB - valA;
    });
  }, [constructors, searchQuery, sortCol, sortAsc]);

  // Ratio calculation helpers
  const getRatio = (valA: number, valB: number) => {
    if (valA === valB || valA + valB === 0) return { a: 50, b: 50 };
    const a = (valA / (valA + valB)) * 100;
    return { a, b: 100 - a };
  };

  const getInvertedRatio = (valA: number, valB: number) => {
    if (valA === valB || valA <= 0 || valB <= 0) return { a: 50, b: 50 };
    const invA = 1 / valA;
    const invB = 1 / valB;
    const a = (invA / (invA + invB)) * 100;
    return { a, b: 100 - a };
  };

  if (isDriversLoading || isConstructorsLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--f1-text-muted)' }}>
        Loading Standings & Telemetry...
      </div>
    );
  }

  // Calculate H2H metrics
  const pointsRatio = getRatio(driverA?.points ?? 0, driverB?.points ?? 0);
  const winsRatio = getRatio(driverA?.wins ?? 0, driverB?.wins ?? 0);
  const gridPosA = driverA?.avgGridPosition ?? 10.0;
  const gridPosB = driverB?.avgGridPosition ?? 10.0;
  const gridRatio = getInvertedRatio(gridPosA, gridPosB);
  const top10Ratio = getRatio(driverA?.top10Finishes ?? 0, driverB?.top10Finishes ?? 0);

  const getSortClass = (col: SortColumn) => {
    if (sortCol !== col) return 'sortable';
    return `sortable ${sortAsc ? 'sorted-asc' : 'sorted-desc'}`;
  };

  const currentSeason = drivers[0]?.season ?? constructors[0]?.season ?? '2026';
  const currentRound = drivers[0]?.round ?? constructors[0]?.round;
  const isRefreshing = isSyncing || isDriversFetching || isConstructorsFetching;

  return (
    <div className="spa-section">
      <div
        className="section-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 className="section-title">Driver Compare & Standings</h1>
          <p className="section-subtitle">
            Championship leaderboards and Head-to-Head relative metric telemetry
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span className="race-badge">
            Season {currentSeason}
            {currentRound ? ` • After Round ${currentRound}` : ''}
          </span>
          <button
            type="button"
            className="btn-subtle"
            onClick={() => void syncF1Data()}
            disabled={isRefreshing}
            title="Sync latest post-race standings from Jolpica F1 API"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin' : ''} />
            {isRefreshing ? 'Syncing...' : 'Sync Standings'}
          </button>
        </div>
      </div>

      <div className="standings-layout">
        {/* Head-to-Head Comparison Card */}
        {driverA && driverB && (
          <div className="card h2h-card">
            <div className="card-title">Head-to-Head Driver Comparison</div>

            <div className="h2h-selectors-row">
              <div>
                <label
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#60a5fa',
                    textTransform: 'uppercase',
                  }}
                >
                  Driver A
                </label>
                <select
                  className="driver-select"
                  style={{ marginTop: '0.25rem' }}
                  value={driverA.driverId}
                  onChange={(e) => setSelectedDriverAId(e.target.value)}
                >
                  {drivers.map((d) => (
                    <option key={d.driverId} value={d.driverId}>
                      {d.givenName} {d.familyName} ({d.constructorName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="vs-badge">VS</div>

              <div>
                <label
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#f87171',
                    textTransform: 'uppercase',
                  }}
                >
                  Driver B
                </label>
                <select
                  className="driver-select"
                  style={{ marginTop: '0.25rem' }}
                  value={driverB.driverId}
                  onChange={(e) => setSelectedDriverBId(e.target.value)}
                >
                  {drivers.map((d) => (
                    <option key={d.driverId} value={d.driverId}>
                      {d.givenName} {d.familyName} ({d.constructorName})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Comparison Metrics */}
            <div className="h2h-metrics-list">
              {/* 1. Points */}
              <div className="metric-row">
                <div className="metric-labels-row">
                  <span className="metric-val-a">{driverA.points}</span>
                  <span className="metric-title">Championship Points</span>
                  <span className="metric-val-b">{driverB.points}</span>
                </div>
                <div className="metric-bar-container">
                  <div className="bar-fill-a" style={{ width: `${pointsRatio.a}%` }} />
                  <div className="bar-fill-b" style={{ width: `${pointsRatio.b}%` }} />
                </div>
              </div>

              {/* 2. Wins */}
              <div className="metric-row">
                <div className="metric-labels-row">
                  <span className="metric-val-a">{driverA.wins}</span>
                  <span className="metric-title">Grand Prix Wins</span>
                  <span className="metric-val-b">{driverB.wins}</span>
                </div>
                <div className="metric-bar-container">
                  <div className="bar-fill-a" style={{ width: `${winsRatio.a}%` }} />
                  <div className="bar-fill-b" style={{ width: `${winsRatio.b}%` }} />
                </div>
              </div>

              {/* 3. Average Starting Grid (Inverted: lower is better) */}
              <div className="metric-row">
                <div className="metric-labels-row">
                  <span className="metric-val-a">P{gridPosA.toFixed(1)}</span>
                  <span className="metric-title">Avg Starting Grid (Lower is Better)</span>
                  <span className="metric-val-b">P{gridPosB.toFixed(1)}</span>
                </div>
                <div className="metric-bar-container">
                  <div className="bar-fill-a" style={{ width: `${gridRatio.a}%` }} />
                  <div className="bar-fill-b" style={{ width: `${gridRatio.b}%` }} />
                </div>
              </div>

              {/* 4. Top 10 Finishes */}
              <div className="metric-row">
                <div className="metric-labels-row">
                  <span className="metric-val-a">{driverA.top10Finishes ?? 0}</span>
                  <span className="metric-title">Top 10 Points Finishes</span>
                  <span className="metric-val-b">{driverB.top10Finishes ?? 0}</span>
                </div>
                <div className="metric-bar-container">
                  <div className="bar-fill-a" style={{ width: `${top10Ratio.a}%` }} />
                  <div className="bar-fill-b" style={{ width: `${top10Ratio.b}%` }} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Standings Table Card */}
        <div className="card">
          <div className="table-toolbar">
            <div className="standings-tab-group">
              <button
                className={`tab-btn ${activeTab === 'drivers' ? 'active' : ''}`}
                onClick={() => setActiveTab('drivers')}
              >
                Drivers Championship
              </button>
              <button
                className={`tab-btn ${activeTab === 'constructors' ? 'active' : ''}`}
                onClick={() => setActiveTab('constructors')}
              >
                Constructors Cup
              </button>
            </div>

            <div className="search-input-wrapper">
              <input
                type="text"
                className="search-input"
                placeholder="Search driver or constructor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="standings-table-container">
            <table className="standings-table">
              <thead>
                {activeTab === 'drivers' ? (
                  <tr>
                    <th
                      className={getSortClass('position')}
                      style={{ width: '60px' }}
                      onClick={() => handleSort('position')}
                    >
                      Pos
                    </th>
                    <th>Driver</th>
                    <th>Car / Team</th>
                    <th
                      className={getSortClass('wins')}
                      style={{ textAlign: 'right', width: '80px' }}
                      onClick={() => handleSort('wins')}
                    >
                      Wins
                    </th>
                    <th
                      className={getSortClass('points')}
                      style={{ textAlign: 'right', width: '100px' }}
                      onClick={() => handleSort('points')}
                    >
                      Points
                    </th>
                  </tr>
                ) : (
                  <tr>
                    <th
                      className={getSortClass('position')}
                      style={{ width: '60px' }}
                      onClick={() => handleSort('position')}
                    >
                      Pos
                    </th>
                    <th>Constructor</th>
                    <th>Nationality</th>
                    <th
                      className={getSortClass('wins')}
                      style={{ textAlign: 'right', width: '80px' }}
                      onClick={() => handleSort('wins')}
                    >
                      Wins
                    </th>
                    <th
                      className={getSortClass('points')}
                      style={{ textAlign: 'right', width: '100px' }}
                      onClick={() => handleSort('points')}
                    >
                      Points
                    </th>
                  </tr>
                )}
              </thead>
              <tbody>
                {activeTab === 'drivers' ? (
                  processedDrivers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        style={{
                          textAlign: 'center',
                          padding: '2.5rem',
                          color: 'var(--f1-text-muted)',
                          fontSize: '0.95rem',
                        }}
                      >
                        Пілотів чи команд не знайдено
                      </td>
                    </tr>
                  ) : (
                    processedDrivers.map((d: DriverStanding) => {
                      const posClass =
                        d.position === 1
                          ? 'pos-1'
                          : d.position === 2
                            ? 'pos-2'
                            : d.position === 3
                              ? 'pos-3'
                              : '';
                      return (
                        <tr key={d.driverId}>
                          <td className={`pos-cell ${posClass}`}>P{d.position}</td>
                          <td>
                            <div className="driver-name-cell">
                              <span className="driver-code-tag">{d.permanentNumber || d.code}</span>
                              <span>
                                {d.givenName} <strong>{d.familyName}</strong>
                              </span>
                            </div>
                          </td>
                          <td className="constructor-cell">{d.constructorName}</td>
                          <td
                            style={{
                              textAlign: 'right',
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 700,
                            }}
                          >
                            {d.wins}
                          </td>
                          <td className="points-cell" style={{ textAlign: 'right' }}>
                            {d.points}
                          </td>
                        </tr>
                      );
                    })
                  )
                ) : processedConstructors.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      style={{
                        textAlign: 'center',
                        padding: '2.5rem',
                        color: 'var(--f1-text-muted)',
                      }}
                    >
                      Пілотів чи команд не знайдено
                    </td>
                  </tr>
                ) : (
                  processedConstructors.map((c: ConstructorStanding) => {
                    const posClass =
                      c.position === 1
                        ? 'pos-1'
                        : c.position === 2
                          ? 'pos-2'
                          : c.position === 3
                            ? 'pos-3'
                            : '';
                    return (
                      <tr key={c.constructorId}>
                        <td className={`pos-cell ${posClass}`}>P{c.position}</td>
                        <td style={{ fontWeight: 800, color: '#fff' }}>{c.name}</td>
                        <td className="constructor-cell">{c.nationality}</td>
                        <td
                          style={{
                            textAlign: 'right',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                          }}
                        >
                          {c.wins}
                        </td>
                        <td className="points-cell" style={{ textAlign: 'right' }}>
                          {c.points}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
