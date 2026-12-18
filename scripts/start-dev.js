import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

console.log('🏁 ============================================');
console.log('🏎️  Starting F1 PitWall Fullstack Environment');
console.log('🏁 ============================================\n');

// Start Backend
console.log('[Runner] Spawning Backend (Express on port 3000)...');
const backend = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(rootDir, 'backend'),
  stdio: 'inherit',
  shell: true,
});

// Start Frontend
console.log('[Runner] Spawning Frontend (Vite on port 5174/5173)...');
const frontend = spawn(npmCmd, ['run', 'dev'], {
  cwd: path.join(rootDir, 'frontend'),
  stdio: 'inherit',
  shell: true,
});

const cleanup = () => {
  console.log('\n[Runner] Shutting down services...');
  if (backend && !backend.killed) backend.kill('SIGINT');
  if (frontend && !frontend.killed) frontend.kill('SIGINT');
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

backend.on('error', (err) => console.error('[Runner] Backend error:', err));
frontend.on('error', (err) => console.error('[Runner] Frontend error:', err));

backend.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`[Runner] Backend exited with code ${code}`);
  }
});

frontend.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`[Runner] Frontend exited with code ${code}`);
  }
});
