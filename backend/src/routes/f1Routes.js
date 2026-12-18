import { Router } from 'express';
import { f1Service } from '../services/f1Service.js';

export const f1Router = Router();

/**
 * @param {unknown} err
 * @returns {string}
 */
function getErrorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

// GET /api/f1/next-race
f1Router.get('/next-race', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const data = await f1Service.getNextRace(forceRefresh);
    res.json(data);
  } catch (err) {
    res
      .status(500)
      .json({ error: 'Failed to retrieve next race data', message: getErrorMessage(err) });
  }
});

// GET /api/f1/telemetry
f1Router.get('/telemetry', async (_req, res) => {
  try {
    const data = await f1Service.getTelemetry();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve telemetry', message: getErrorMessage(err) });
  }
});

// GET /api/f1/standings/drivers
f1Router.get('/standings/drivers', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const data = await f1Service.getDriverStandings(forceRefresh);
    res.json(data);
  } catch (err) {
    res
      .status(500)
      .json({ error: 'Failed to retrieve driver standings', message: getErrorMessage(err) });
  }
});

// GET /api/f1/standings/constructors
f1Router.get('/standings/constructors', async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === '1';
    const data = await f1Service.getConstructorStandings(forceRefresh);
    res.json(data);
  } catch (err) {
    res
      .status(500)
      .json({ error: 'Failed to retrieve constructor standings', message: getErrorMessage(err) });
  }
});
