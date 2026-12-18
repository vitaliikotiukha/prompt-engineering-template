# Project agents guide

This repository is a full-stack boilerplate: **FastAPI** backend and **React (TypeScript)** frontend.

## Layout

- `backend/` — API with layered architecture (`types`, `models`, `repositories`, `services`, `routers`, `utils`). Data is stored in JSON files under `backend/data/` (one file per entity, contents are a JSON array). Uses **uv**, **Pydantic**, and FastAPI dependency injection (routers depend on services; services use repositories).
- `frontend/` — **React + TypeScript**, **shadcn/ui**, **Redux Toolkit** (RTK Query for API, slices for UI state). No authentication.
- `docs/` — Feature documentation unified per feature for the entire app (business requirements, architecture, test cases).

## Current scope

Single domain entity: **Item**, with full CRUD exposed at `/api/items` and managed in the UI.

## Working conventions

- Add new features under the same layer folders on the backend and under `src/features/` on the frontend.
- Document each feature in a single folder under `docs/<feature>/` containing `business-requirements.md`, `architecture.md`, and `test-cases.md`.
- Keep AI assistant entry points minimal: this file is the source of truth; `Claude.md` points here.

## Local development

1. Backend (Express F1 API): from `backend/`, run `npm install` then `npm run dev` (or `npm run dev` from repo root to launch both backend and frontend).
2. Backend (FastAPI template): from `backend/`, run `uv sync` then `uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8001`.
3. Frontend: from `frontend/`, run `npm install` then `npm run dev` (dev server port **5174**; default API base: `http://localhost:8001/api`).

## Quality checks (linters, typecheckers, formatters)

From the repository root:
- `npm run lint` / `npm run lint:fix` — runs **Oxlint** (type-aware on frontend TS/React, Node rules on Express backend & `scripts/`) and **Ruff** (`ruff check` on FastAPI Python).
- `npm run typecheck` — runs **TypeScript** (`tsc -b` strict mode on frontend, `tsc --noEmit` with `checkJs` on Express backend) and **Mypy** (`strict = true` + `pydantic.mypy` on FastAPI Python).
- `npm run format` / `npm run format:check` — runs **Prettier** (TS/TSX/JS/CSS/JSON/HTML) and **Ruff Format** (Python).
- `npm run check` — runs all linters, typecheckers, and format checks across the entire stack.

VS Code: `.vscode/launch.json` starts the backend; `.vscode/tasks.json` installs dependencies, runs quality checks, and starts the frontend dev server.
