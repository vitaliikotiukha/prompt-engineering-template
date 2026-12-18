import { useState } from 'react';
import './f1.css';
import { LiveDashboard } from '@/features/dashboard/LiveDashboard';
import { StrategySimulator } from '@/features/strategy/StrategySimulator';
import { StartReactionTest } from '@/features/reaction/StartReactionTest';
import { DriverCompareStandings } from '@/features/standings/DriverCompareStandings';
import { ItemsPage } from '@/features/items/ItemsPage';
import { useGetTelemetryQuery } from '@/store/api/f1Api';

type NavTab = 'dashboard' | 'strategy' | 'reaction' | 'standings' | 'items';

const SHOW_ITEMS_TAB = false;

function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const {
    data: telemetry,
    isError,
    isLoading,
  } = useGetTelemetryQuery(undefined, {
    pollingInterval: 5 * 60 * 1000,
  });

  const isOffline = isError || Boolean(telemetry?.isFallback);

  const getStatusText = () => {
    if (isLoading) return 'CONNECTING...';
    if (isOffline) return 'FALLBACK / OFFLINE';
    return 'ONLINE / JOLPICA';
  };

  return (
    <div className="f1-app-root">
      {/* Header */}
      <header className="app-header">
        <div className="brand-wrapper">
          <div className="f1-badge">F1</div>
          <div className="app-title">
            PitWall <span>Telemetry & Strategy</span>
          </div>
        </div>

        <nav>
          <ul className="nav-tabs">
            <li>
              <button
                className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                Dashboard
              </button>
            </li>
            <li>
              <button
                className={`nav-link ${activeTab === 'strategy' ? 'active' : ''}`}
                onClick={() => setActiveTab('strategy')}
              >
                Strategy
              </button>
            </li>
            <li>
              <button
                className={`nav-link ${activeTab === 'reaction' ? 'active' : ''}`}
                onClick={() => setActiveTab('reaction')}
              >
                Reaction Test
              </button>
            </li>
            <li>
              <button
                className={`nav-link ${activeTab === 'standings' ? 'active' : ''}`}
                onClick={() => setActiveTab('standings')}
              >
                Standings
              </button>
            </li>
            {SHOW_ITEMS_TAB && (
              <li>
                <button
                  className={`nav-link ${activeTab === 'items' ? 'active' : ''}`}
                  onClick={() => setActiveTab('items')}
                >
                  Items
                </button>
              </li>
            )}
          </ul>
        </nav>

        <div className="status-wrapper">
          <div className={`api-status-pill ${isOffline ? 'offline' : ''}`}>
            <span className="api-status-dot" />
            <span>{getStatusText()}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        {activeTab === 'dashboard' && <LiveDashboard />}
        {activeTab === 'strategy' && <StrategySimulator />}
        {activeTab === 'reaction' && <StartReactionTest />}
        {activeTab === 'standings' && <DriverCompareStandings />}
        {SHOW_ITEMS_TAB && activeTab === 'items' && <ItemsPage />}
      </main>
    </div>
  );
}

export default App;
