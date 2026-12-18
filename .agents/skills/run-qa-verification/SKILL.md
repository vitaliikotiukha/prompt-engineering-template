---
name: run-qa-verification
description: >-
  Use this skill to run comprehensive quality assurance, linter checks, TypeScript compilation,
  backend import integrity, and verify implementation against docs/<feature>/test-cases.md.
---

# Run QA & Verification Skill

This skill provides a systematic quality assurance and verification protocol to ensure that all code compiles, adheres to strict typing, passes linters, and satisfies the acceptance test cases defined in the project's documentation.

---

## 1. Activation Trigger
Use this skill whenever:
- A new feature or bugfix has been implemented.
- Before submitting a pull request, finishing a development turn, or asking the user to review.
- The user requests a health check, code audit, or test-case validation.

---

## 2. Automated Quality Pipeline

Execute the following verification steps sequentially:

### Step 2.1: Full-Stack Lint, Typecheck & Format Verification
From the repository root, run the unified quality suite (`oxlint` + `oxlint-tsgolint`, `tsc`, `prettier`, `ruff`, `mypy`):
```bash
npm run check
```
*Criteria*: Zero errors and zero warnings across frontend (`oxlint`, `tsc -b`, `prettier --check`), Express backend (`oxlint`, `tsc --noEmit`, `prettier --check`), and FastAPI backend (`ruff check`, `mypy`, `ruff format --check`). If issues are present, fix them before proceeding.

### Step 2.2: Frontend Production Build
Ensure strict TypeScript compilation and Vite production bundle build cleanly:
```bash
cd frontend
npm run build
```
*Criteria*: `tsc -b && vite build` must complete with exit code 0. No `any` leaks or mismatched types between frontend interfaces and backend schemas.

### Step 2.3: Backend Integrity & Dependency Check
Ensure the FastAPI application starts cleanly, all dependencies resolve, and all routers/models import without runtime errors:
```bash
cd backend
uv run python -c "from app.main import app; print('[QA] Backend imports and resolves successfully')"
```
*Criteria*: Python prints success message with exit code 0.

### Step 2.4: F1 PitWall Standalone Validation (If applicable)
If working on the `f1-pitwall/` SPA module, verify syntax and standalone bundle integrity:
```bash
node -c f1-pitwall/js/app.js
node -c f1-pitwall/js/api.js
node -c f1-pitwall/js/fallbackData.js
node -c f1-pitwall/js/dashboard.js
node -c f1-pitwall/js/strategy.js
node -c f1-pitwall/js/reaction.js
node -c f1-pitwall/js/standings.js
node -c f1-pitwall/js/bundle.js
```
*Criteria*: All scripts pass syntax check with exit code 0.

---

## 3. Test-Case Matrix Verification Protocol

Open the relevant feature test documentation at `docs/<feature>/test-cases.md`:

| Category | Test Case Range | Verification Action | Expected Result |
| :--- | :--- | :--- | :--- |
| **Happy Path** | `TC-<FEAT>-001` - `099` | Verify standard user journey, full CRUD, rendering of primary UI components. | Expected UI rendered, HTTP 200/201, persistent state preserved. |
| **Boundary / Edge** | `TC-<FEAT>-101` - `199` | Test numerical limits (e.g. 40 vs 70 laps), empty lists `[]`, extreme strings, rapid clicks. | Graceful UI bounds, no crashes, no NaN or undefined values. |
| **Negative / Errors** | `TC-<FEAT>-201` - `299` | Test invalid inputs, network failure / offline mode, rate limits (429), not-found IDs (404). | Informative user alerts, fallback data engagement, HTTP 400/422/404 handled cleanly. |

---

## 4. Standardized QA Verification Report

At the conclusion of the verification run, generate a concise Markdown report for the user:

```markdown
### 📋 QA Verification Summary

- **Frontend Linting (`oxlint`)**: ✅ Passed (0 errors)
- **Frontend Typecheck (`tsc -b`)**: ✅ Passed (clean build)
- **Backend Integrity (`FastAPI`)**: ✅ Passed (all layers resolved)
- **Test-Case Alignment**:
  - `TC-<FEAT>-001` (Happy Path): ✅ Verified
  - `TC-<FEAT>-101` (Edge Cases): ✅ Verified
  - `TC-<FEAT>-201` (Error Handling): ✅ Verified

**Status**: Ready for review / deployment.
```

