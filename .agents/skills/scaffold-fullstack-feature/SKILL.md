---
name: scaffold-fullstack-feature
description: >-
  Use this skill to implement an end-to-end full-stack feature slice across the FastAPI backend
  and React frontend according to an approved docs/<feature>/ specification.
---

# Scaffold Full-Stack Feature Skill

This skill guides the agent step-by-step through implementing a complete, production-ready feature slice in both the **FastAPI backend** and the **React 19 + TypeScript frontend**, adhering strictly to the project's layered architectural rules.

---

## 1. Prerequisites Checklist

Before writing any code, verify:
1. `docs/<feature>/architecture.md` exists and defines:
   - Data entities and fields.
   - API endpoints (URL paths, HTTP methods, request/response models).
   - Component tree and state requirements.
2. `docs/<feature>/business-requirements.md` exists and defines user stories and acceptance criteria.
3. `docs/<feature>/test-cases.md` exists with test IDs (`TC-<FEAT>-*`).

---

## 2. Phase 1: Backend Scaffolding (5-Layer Pipeline)

Follow the strict dependency order:
```
types ➔ models ➔ json storage ➔ repositories ➔ services ➔ dependencies ➔ routers ➔ main.py
```

### Step 1.1: Request/Response DTOs (`backend/app/types/<feature>.py`)
- Create Pydantic v2 schemas:
  - `<Entity>CreateRequest(BaseModel)`: fields required to create the entity.
  - `<Entity>UpdateRequest(BaseModel)`: optional fields for partial update.
  - `<Entity>Response(BaseModel)`: output representation including `id`, timestamps, and computed fields.
- Export models in `backend/app/types/__init__.py`.

### Step 1.2: Domain Entity (`backend/app/models/<feature>.py`)
- Define the persistent domain model:
  - Must include `id: str` (UUID or unique identifier).
  - Include timestamps: `created_at: str`, `updated_at: str`.
- Export entity in `backend/app/models/__init__.py`.

### Step 1.3: Data Seed (`backend/data/<entities>.json`)
- Initialize the storage file with an empty JSON array `[]` (or default seed items).
- Never leave the file unformatted or non-JSON.

### Step 1.4: Repository (`backend/app/repositories/<feature>_repository.py`)
- Implement `<Entity>Repository` utilizing `load_json_list` and `save_json_list` from `app.utils.json_store`.
- Standard CRUD methods:
  - `list(self) -> list[<Entity>]`
  - `get_by_id(self, id: str) -> Optional[<Entity>]`
  - `create(self, entity: <Entity>) -> <Entity>`
  - `update(self, id: str, updates: dict) -> Optional[<Entity>]`
  - `delete(self, id: str) -> bool`
- **Rule**: Repositories must NOT contain business logic or domain calculations.

### Step 1.5: Service (`backend/app/services/<feature>_service.py`)
- Implement `<Entity>Service` accepting `repository: <Entity>Repository` in `__init__`.
- Implement business validations, state checks, computations, and transformations.
- Raise appropriate exceptions or return `None` on not-found.

### Step 1.6: Dependency Providers (`backend/app/dependencies.py`)
- Add singleton or factory functions:
  ```python
  def get_<entity>_repository() -> <Entity>Repository:
      return <Entity>Repository()

  def get_<entity>_service(repo: <Entity>Repository = Depends(get_<entity>_repository)) -> <Entity>Service:
      return <Entity>Service(repo)
  ```

### Step 1.7: Router (`backend/app/routers/<entities>.py`)
- Create `router = APIRouter(prefix="/api/<entities>", tags=["<feature>"])`.
- Inject service via `service: <Entity>Service = Depends(get_<entity>_service)`.
- Implement endpoints returning proper HTTP status codes:
  - `GET /` -> `list[<Entity>Response]` (200)
  - `GET /{id}` -> `<Entity>Response` (200 or 404)
  - `POST /` -> `<Entity>Response` (201)
  - `PUT /{id}` -> `<Entity>Response` (200 or 404)
  - `DELETE /{id}` -> 204 No Content (or 404)
- **Rule**: Never call repository or `json_store` directly in router handlers.

### Step 1.8: Register in Main (`backend/app/main.py`)
- Import router and register: `app.include_router(<entities>_router)`.
- Verify backend imports:
  ```bash
  cd backend && uv run python -c "from app.main import app; print('Backend OK')"
  ```

---

## 3. Phase 2: Frontend Scaffolding (React 19 + TypeScript + RTK Query)

Follow the modular structure in `frontend/src/`:

### Step 2.1: Domain Types (`frontend/src/types/<feature>.ts`)
- Define TypeScript interfaces matching backend Pydantic schemas:
  - `interface <Entity> { id: string; ... }`
  - `interface Create<Entity>Payload { ... }`
  - `interface Update<Entity>Payload { ... }`
- **Rule**: Strict types only. `any` is forbidden.

### Step 2.2: RTK Query Service (`frontend/src/store/api/<feature>Api.ts`)
- Use `createApi` and `fetchBaseQuery({ baseUrl: '/api' })` or extend existing base API.
- Define `tagTypes: ['<Feature>']`.
- Provide query endpoints with `providesTags: ['<Feature>']`.
- Provide mutation endpoints with `invalidatesTags: ['<Feature>']`.
- Register the API reducer and middleware in `frontend/src/store/store.ts`.

### Step 2.3: Client State Slice (`frontend/src/store/slices/<feature>Slice.ts`) (Optional)
- Only create if client-only UI state is required (e.g., active modal, view mode, local filters).

### Step 2.4: Feature Components (`frontend/src/features/<feature>/`)
- Create feature container page: `<Feature>Page.tsx`.
- Create dialogs/forms: `<Feature>FormDialog.tsx`.
- Use Tailwind CSS v4 and shadcn/ui components (`src/components/ui/`).
- Use `cn()` from `src/lib/utils.ts` for conditional classes.
- Use icons from `lucide-react`.

### Step 2.5: Connect Navigation (`frontend/src/App.tsx`)
- Add feature route or navigation tab.

---

## 4. Phase 3: Verification & Quality Gate
Before reporting completion, run:
1. `cd frontend && npm run lint` (`oxlint`).
2. `cd frontend && npm run build` (`tsc -b && vite build`).
3. `cd backend && uv run python -c "from app.main import app; print('Backend OK')"`.
4. Validate test cases defined in `docs/<feature>/test-cases.md`.
