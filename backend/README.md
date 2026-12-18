# Backend

Contains both:
- **Express.js F1 PitWall API** (`src/`): run `npm install` then `npm run dev` (port **3000**).
- **FastAPI JSON-backed API** (`app/`): run `uv sync` then `uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8001` (port **8001**).

## Quality Checks

From `backend/`:
- `npm run lint` / `npm run lint:fix` — `oxlint` (`src/`) + `uv run ruff check` (`app/`)
- `npm run typecheck` — `tsc -p tsconfig.json --noEmit` (`src/`) + `uv run mypy app`
- `npm run format` / `npm run format:check` — `prettier` (`src/`) + `uv run ruff format` (`app/`)
- `npm run check` — runs all checks together
