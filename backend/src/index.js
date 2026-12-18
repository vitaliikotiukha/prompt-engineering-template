import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { f1Router } from './routes/f1Routes.js';
import { aiRouter } from './routes/aiRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Allow CORS for local Vite development servers (5173, 5174, etc.)
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin || allowedOrigins.includes(origin) || origin.startsWith('http://localhost:')) {
        return callback(null, true);
      }
      return callback(null, true); // Permissive in local dev environment
    },
    credentials: true,
  })
);

app.use(express.json());

// API Routes
app.use('/api/f1', f1Router);
app.use('/api/ai', aiRouter);

// Health check endpoint
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'f1-pitwall-backend', time: new Date().toISOString() });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[F1 Backend] Server listening on http://localhost:${PORT}`);
  console.log(`[F1 Backend] Endpoints available at http://localhost:${PORT}/api/f1/...`);
});

export default app;
