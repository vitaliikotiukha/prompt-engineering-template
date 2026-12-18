import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getCircuitMetadata } from '../data/circuitCatalog.js';
import {
  fallbackNextRace,
  fallbackTrackTelemetry,
  fallbackDriverStandings,
  fallbackConstructorStandings,
} from '../data/fallbackData.js';

/**
 * @typedef {object} JolpicaRaceResultItem
 * @property {string} position
 * @property {string} grid
 * @property {{ driverId: string }} Driver
 */

/**
 * @typedef {object} JolpicaRace
 * @property {string} raceName
 * @property {string} date
 * @property {string} [time]
 * @property {string} round
 * @property {string} season
 * @property {{ circuitId?: string, circuitName: string, Location: { country: string, locality: string } }} Circuit
 * @property {JolpicaRaceResultItem[]} [Results]
 */

/**
 * @typedef {object} JolpicaDriverStandingItem
 * @property {string} position
 * @property {string} points
 * @property {string} wins
 * @property {{ driverId: string, code?: string, givenName: string, familyName: string, permanentNumber?: string }} Driver
 * @property {Array<{ constructorId: string, name: string }>} [Constructors]
 */

/**
 * @typedef {object} JolpicaConstructorStandingItem
 * @property {string} position
 * @property {string} points
 * @property {string} wins
 * @property {{ constructorId: string, name: string, nationality: string }} Constructor
 */

/**
 * @typedef {object} JolpicaStandingsList
 * @property {string} season
 * @property {string} round
 * @property {JolpicaDriverStandingItem[]} [DriverStandings]
 * @property {JolpicaConstructorStandingItem[]} [ConstructorStandings]
 */

/**
 * @typedef {object} JolpicaResponse
 * @property {{
 *   total?: string,
 *   RaceTable?: { season?: string, round?: string, Races?: JolpicaRace[] },
 *   StandingsTable?: {
 *     season?: string,
 *     round?: string,
 *     StandingsLists?: JolpicaStandingsList[]
 *   }
 * }} [MRData]
 */

/**
 * @typedef {typeof fallbackDriverStandings[number]} DriverStandingItem
 * @typedef {typeof fallbackConstructorStandings[number]} ConstructorStandingItem
 * @typedef {typeof fallbackNextRace & { isFallback: boolean }} NextRacePayload
 */

/**
 * @typedef {object} PersistedSnapshot
 * @property {string} updatedAt
 * @property {NextRacePayload} [nextRace]
 * @property {DriverStandingItem[]} [driverStandings]
 * @property {ConstructorStandingItem[]} [constructorStandings]
 */

const JOLPICA_API_ROOT = 'https://api.jolpi.ca/ergast/f1';
const TIMEOUT_MS = 6000;
const MIN_REQUEST_GAP_MS = 350;
const STANDARD_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RACE_WINDOW_TTL_MS = 60 * 1000; // 1 minute during/right after race finish
const MANUAL_REFRESH_COOLDOWN_MS = 15 * 1000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SNAPSHOT_FILE = path.resolve(__dirname, '../../.cache/f1_live_snapshot.json');

/** @type {Promise<void>} */
let requestQueue = Promise.resolve();
let lastRequestAt = 0;
let lastOnlinePingAt = 0;
let lastOnlineOk = false;

/** @type {{ data: NextRacePayload | null, fetchedAt: number, inflight: Promise<NextRacePayload> | null }} */
const nextRaceCache = { data: null, fetchedAt: 0, inflight: null };

/** @type {{ data: DriverStandingItem[] | null, fetchedAt: number, inflight: Promise<DriverStandingItem[]> | null }} */
const driverCache = { data: null, fetchedAt: 0, inflight: null };

/** @type {{ data: ConstructorStandingItem[] | null, fetchedAt: number, inflight: Promise<ConstructorStandingItem[]> | null }} */
const constructorCache = { data: null, fetchedAt: 0, inflight: null };

/**
 * Cached derived driver race metrics (avgGridPosition & top10Finishes) keyed by `${season}-${round}`
 * so paginated race results are only fetched once per completed Grand Prix round.
 * @type {{ key: string, stats: Map<string, { avgGridPosition: number, top10Finishes: number }>, inflight: Promise<Map<string, { avgGridPosition: number, top10Finishes: number }>> | null }}
 */
const driverMetricsCache = { key: '', stats: new Map(), inflight: null };

/**
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * @param {unknown} err
 * @returns {string}
 */
function getErrorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Load previously persisted live snapshot on startup so offline restarts keep the latest race round.
 */
async function loadPersistedSnapshot() {
  try {
    const raw = await fs.readFile(SNAPSHOT_FILE, 'utf-8');
    const parsed = /** @type {PersistedSnapshot} */ (JSON.parse(raw));
    if (parsed.nextRace) nextRaceCache.data = parsed.nextRace;
    if (Array.isArray(parsed.driverStandings) && parsed.driverStandings.length > 0) {
      driverCache.data = parsed.driverStandings;
    }
    if (Array.isArray(parsed.constructorStandings) && parsed.constructorStandings.length > 0) {
      constructorCache.data = parsed.constructorStandings;
    }
  } catch {
    // Snapshot does not exist yet on first run
  }
}

void loadPersistedSnapshot();

async function savePersistedSnapshot() {
  try {
    await fs.mkdir(path.dirname(SNAPSHOT_FILE), { recursive: true });
    /** @type {PersistedSnapshot} */
    const snapshot = {
      updatedAt: new Date().toISOString(),
      nextRace: nextRaceCache.data ?? undefined,
      driverStandings: driverCache.data ?? undefined,
      constructorStandings: constructorCache.data ?? undefined,
    };
    await fs.writeFile(SNAPSHOT_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
  } catch {
    // Non-fatal if disk cache cannot be written
  }
}

/**
 * Returns shorter cache TTL when a scheduled Grand Prix is underway or has just finished,
 * ensuring standings and next-race info update promptly after the checkered flag.
 * @returns {number}
 */
function getEffectiveTtlMs() {
  const scheduledDate = nextRaceCache.data?.raceDate;
  if (scheduledDate) {
    const targetMs = Date.parse(scheduledDate);
    if (!Number.isNaN(targetMs) && Date.now() >= targetMs) {
      return RACE_WINDOW_TTL_MS;
    }
  }
  return STANDARD_TTL_MS;
}

/**
 * @param {number} fetchedAt
 * @param {boolean} forceRefresh
 * @returns {boolean}
 */
function isCacheFresh(fetchedAt, forceRefresh) {
  if (!fetchedAt) return false;
  const age = Date.now() - fetchedAt;
  if (forceRefresh) {
    return age < MANUAL_REFRESH_COOLDOWN_MS;
  }
  return age < getEffectiveTtlMs();
}

/**
 * Serialized, rate-limit-friendly Jolpica fetch with retry on burst 429/403 responses.
 * @param {string} endpointPath
 * @returns {Promise<JolpicaResponse>}
 */
function fetchJolpica(endpointPath) {
  const run = async () => {
    const elapsed = Date.now() - lastRequestAt;
    if (elapsed < MIN_REQUEST_GAP_MS) {
      await sleep(MIN_REQUEST_GAP_MS - elapsed);
    }

    const url = `${JOLPICA_API_ROOT}/${endpointPath.replace(/^\/+/, '')}`;

    for (let attempt = 0; attempt < 2; attempt += 1) {
      lastRequestAt = Date.now();
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          headers: {
            Accept: 'application/json',
            'User-Agent': 'F1-PitWall-Telemetry/1.0',
          },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if ((response.status === 429 || response.status === 403) && attempt === 0) {
          await sleep(750);
          continue;
        }

        if (!response.ok) {
          throw new Error(`HTTP Error ${response.status} for ${endpointPath}`);
        }

        const json = /** @type {JolpicaResponse} */ (await response.json());
        lastOnlineAtSuccess();
        return json;
      } catch (err) {
        clearTimeout(timeoutId);
        if (attempt === 0) {
          await sleep(400);
          continue;
        }
        throw err;
      }
    }

    throw new Error(`Exhausted retries for ${endpointPath}`);
  };

  const resultPromise = requestQueue.then(run, run);
  requestQueue = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

function lastOnlineAtSuccess() {
  lastOnlinePingAt = Date.now();
  lastOnlineOk = true;
}

/**
 * Computes real avgGridPosition & top10Finishes across all completed races of `season`.
 * Cached per `${season}-${round}` so it only re-runs when a new race round is published.
 * @param {string} season
 * @param {number} round
 * @returns {Promise<Map<string, { avgGridPosition: number, top10Finishes: number }>>}
 */
async function getDriverSeasonMetrics(season, round) {
  const key = `${season}-${round}`;
  if (driverMetricsCache.key === key && driverMetricsCache.stats.size > 0) {
    return driverMetricsCache.stats;
  }
  if (driverMetricsCache.inflight && driverMetricsCache.key === key) {
    return driverMetricsCache.inflight;
  }

  driverMetricsCache.key = key;
  driverMetricsCache.inflight = (async () => {
    /** @type {Map<string, { grids: number[], top10: number }>} */
    const rawStats = new Map();
    const pageSize = 100;

    for (let offset = 0; offset < 700; offset += pageSize) {
      const page = await fetchJolpica(`${season}/results.json?limit=${pageSize}&offset=${offset}`);
      const races = page?.MRData?.RaceTable?.Races ?? [];
      for (const race of races) {
        for (const res of race.Results ?? []) {
          const driverId = res.Driver.driverId;
          let entry = rawStats.get(driverId);
          if (!entry) {
            entry = { grids: [], top10: 0 };
            rawStats.set(driverId, entry);
          }
          const grid = Number.parseInt(res.grid, 10);
          if (grid > 0) entry.grids.push(grid);
          const finishPos = Number.parseInt(res.position, 10);
          if (finishPos >= 1 && finishPos <= 10) entry.top10 += 1;
        }
      }

      const total = Number.parseInt(page?.MRData?.total ?? '0', 10);
      if (!races.length || offset + pageSize >= total) break;
    }

    /** @type {Map<string, { avgGridPosition: number, top10Finishes: number }>} */
    const computed = new Map();
    for (const [driverId, entry] of rawStats.entries()) {
      const avgGrid =
        entry.grids.length > 0
          ? Number((entry.grids.reduce((sum, g) => sum + g, 0) / entry.grids.length).toFixed(1))
          : 15.0;
      computed.set(driverId, {
        avgGridPosition: avgGrid,
        top10Finishes: entry.top10,
      });
    }

    driverMetricsCache.stats = computed;
    driverMetricsCache.inflight = null;
    return computed;
  })().catch((err) => {
    driverMetricsCache.inflight = null;
    console.warn('[F1 Service] Could not compute detailed grid stats:', getErrorMessage(err));
    return driverMetricsCache.stats;
  });

  return driverMetricsCache.inflight;
}

/**
 * Fetches standings list for `/current/`, falling back to previous season if a new year has 0 completed rounds yet.
 * @param {'driverstandings.json' | 'constructorstandings.json'} resource
 * @returns {Promise<JolpicaStandingsList>}
 */
async function fetchLatestStandingsList(resource) {
  const currentData = await fetchJolpica(`current/${resource}`);
  const currentList = currentData?.MRData?.StandingsTable?.StandingsLists?.[0];
  if (currentList) return currentList;

  const prevYear = new Date().getUTCFullYear() - 1;
  const prevData = await fetchJolpica(`${prevYear}/${resource}`);
  const prevList = prevData?.MRData?.StandingsTable?.StandingsLists?.[0];
  if (prevList) return prevList;

  throw new Error(`No standings returned from Jolpica API for ${resource}`);
}

export const f1Service = {
  /**
   * @param {boolean} [forceRefresh]
   * @returns {Promise<NextRacePayload>}
   */
  async getNextRace(forceRefresh = false) {
    if (nextRaceCache.data && isCacheFresh(nextRaceCache.fetchedAt, forceRefresh)) {
      return nextRaceCache.data;
    }
    if (nextRaceCache.inflight) return nextRaceCache.inflight;

    nextRaceCache.inflight = (async () => {
      try {
        const data = await fetchJolpica('current/next.json');
        const race = data?.MRData?.RaceTable?.Races?.[0];
        if (!race) throw new Error('No upcoming race returned from Jolpica API');

        const circuitMeta = getCircuitMetadata(race.Circuit.circuitId, race.Circuit.circuitName);

        /** @type {NextRacePayload} */
        const payload = {
          ...fallbackNextRace,
          isFallback: false,
          circuitId: race.Circuit.circuitId ?? 'losail',
          raceName: race.raceName,
          circuitName: race.Circuit.circuitName,
          country: race.Circuit.Location.country,
          locality: race.Circuit.Location.locality,
          raceDate: `${race.date}T${race.time || '14:00:00Z'}`,
          round: Number.parseInt(race.round, 10),
          season: race.season,
          sectors: circuitMeta.sectors,
          drsZonesCount: circuitMeta.drsZonesCount,
          drsDetails: circuitMeta.drsDetails,
        };

        nextRaceCache.data = payload;
        nextRaceCache.fetchedAt = Date.now();
        void savePersistedSnapshot();
        return payload;
      } catch (err) {
        console.warn('[F1 Service] Using cached/fallback for Next Race:', getErrorMessage(err));
        return (
          nextRaceCache.data ?? {
            ...fallbackNextRace,
            isFallback: true,
          }
        );
      } finally {
        nextRaceCache.inflight = null;
      }
    })();

    return nextRaceCache.inflight;
  },

  async getTelemetry() {
    if (Date.now() - lastOnlinePingAt < STANDARD_TTL_MS && lastOnlineOk) {
      return {
        ...fallbackTrackTelemetry,
        isFallback: false,
      };
    }

    try {
      await fetchJolpica('current/next.json');
      return {
        ...fallbackTrackTelemetry,
        isFallback: false,
      };
    } catch {
      lastOnlineOk = false;
      return {
        ...fallbackTrackTelemetry,
        isFallback: true,
      };
    }
  },

  /**
   * @param {boolean} [forceRefresh]
   * @returns {Promise<DriverStandingItem[]>}
   */
  async getDriverStandings(forceRefresh = false) {
    if (driverCache.data && isCacheFresh(driverCache.fetchedAt, forceRefresh)) {
      return driverCache.data;
    }
    if (driverCache.inflight) return driverCache.inflight;

    driverCache.inflight = (async () => {
      try {
        const standingsList = await fetchLatestStandingsList('driverstandings.json');
        const list = standingsList.DriverStandings;
        if (!list || !list.length) {
          throw new Error('Empty DriverStandings from Jolpica API');
        }

        const season = standingsList.season;
        const round = Number.parseInt(standingsList.round, 10);
        const seasonMetrics = await getDriverSeasonMetrics(season, round);

        const mapped = list.map((item, idx) => {
          const latestConstructor = item.Constructors?.[item.Constructors.length - 1];
          const driverStats = seasonMetrics.get(item.Driver.driverId);
          const fallbackDriver = fallbackDriverStandings.find(
            (d) => d.driverId === item.Driver.driverId
          );

          return {
            position: Number.parseInt(item.position, 10) || idx + 1,
            driverId: item.Driver.driverId,
            code: item.Driver.code || item.Driver.familyName.substring(0, 3).toUpperCase(),
            givenName: item.Driver.givenName,
            familyName: item.Driver.familyName,
            permanentNumber: item.Driver.permanentNumber || `${idx + 1}`,
            constructorId: latestConstructor?.constructorId || 'unknown',
            constructorName: latestConstructor?.name || 'Unknown',
            points: Number.parseFloat(item.points),
            wins: Number.parseInt(item.wins, 10),
            avgGridPosition:
              driverStats?.avgGridPosition ?? fallbackDriver?.avgGridPosition ?? idx + 2.5,
            top10Finishes:
              driverStats?.top10Finishes ?? fallbackDriver?.top10Finishes ?? Math.max(0, 15 - idx),
            season,
            round,
          };
        });

        driverCache.data = mapped;
        driverCache.fetchedAt = Date.now();
        void savePersistedSnapshot();
        return mapped;
      } catch (err) {
        console.warn(
          '[F1 Service] Using cached/fallback for Driver Standings:',
          getErrorMessage(err)
        );
        return driverCache.data ?? fallbackDriverStandings;
      } finally {
        driverCache.inflight = null;
      }
    })();

    return driverCache.inflight;
  },

  /**
   * @param {boolean} [forceRefresh]
   * @returns {Promise<ConstructorStandingItem[]>}
   */
  async getConstructorStandings(forceRefresh = false) {
    if (constructorCache.data && isCacheFresh(constructorCache.fetchedAt, forceRefresh)) {
      return constructorCache.data;
    }
    if (constructorCache.inflight) return constructorCache.inflight;

    constructorCache.inflight = (async () => {
      try {
        const standingsList = await fetchLatestStandingsList('constructorstandings.json');
        const list = standingsList.ConstructorStandings;
        if (!list || !list.length) {
          throw new Error('Empty ConstructorStandings from Jolpica API');
        }

        const season = standingsList.season;
        const round = Number.parseInt(standingsList.round, 10);

        const mapped = list.map((item, idx) => ({
          position: Number.parseInt(item.position, 10) || idx + 1,
          constructorId: item.Constructor.constructorId,
          name: item.Constructor.name,
          nationality: item.Constructor.nationality,
          points: Number.parseFloat(item.points),
          wins: Number.parseInt(item.wins, 10),
          season,
          round,
        }));

        constructorCache.data = mapped;
        constructorCache.fetchedAt = Date.now();
        void savePersistedSnapshot();
        return mapped;
      } catch (err) {
        console.warn(
          '[F1 Service] Using cached/fallback for Constructor Standings:',
          getErrorMessage(err)
        );
        return constructorCache.data ?? fallbackConstructorStandings;
      } finally {
        constructorCache.inflight = null;
      }
    })();

    return constructorCache.inflight;
  },
};
