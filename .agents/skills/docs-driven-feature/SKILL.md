---
name: docs-driven-feature
description: >-
  Use this skill when analyzing requirements from BRD.txt or user requests to create or update
  the standardized 3-document specification (business-requirements.md, architecture.md, test-cases.md)
  under docs/<feature>/.
---

# Docs-Driven Feature Specification Skill

This skill guides the agent in translating raw business requirements (such as [BRD.txt](../../docs/BRD.txt) or conversational prompts) into the required 3-document specification package before any coding begins.

---

## Standard 3-Document Structure

For any feature `<feature_name>`, create a dedicated folder `docs/<feature_name>/` containing:

1. **`business-requirements.md`**:
   - Feature purpose and user goals.
   - User stories in `As a <role>, I want <capability>, so that <benefit>` format.
   - Functional requirements (FR x.y) mapped directly to BRD sections.
   - Non-functional requirements (performance, accessibility, responsiveness).
   - Out-of-scope boundaries.

2. **`architecture.md`**:
   - Backend layers required: DTOs, domain models, repository methods, service logic, API endpoints (`GET`, `POST`, etc.).
   - Frontend components required: Feature layout, dialogs, forms, state slices, and RTK Query hooks.
   - Data contracts: JSON schema of stored entity in `backend/data/<entity>.json`.
   - Diagrams: Mermaid sequence diagrams or component interaction flows.

3. **`test-cases.md`**:
   - Test matrix categorized by ID:
     - `TC-<FEAT>-001`: Happy path scenarios.
     - `TC-<FEAT>-101`: Edge cases & boundary tests (e.g. min/max pit laps, tire cliffs, jumpstart thresholds).
     - `TC-<FEAT>-201`: Negative & error handling (invalid inputs, missing data, network fallback).
   - Expected outputs and verification criteria for each test case.

---

## Step-by-Step Execution Workflow

1. **Analyze Requirements**:
   - Read the relevant section in [BRD.txt](../../docs/BRD.txt) (e.g. Live Dashboard, Strategy Simulator, Reaction Test, Standings Compare).
   - Check [docs/core/architecture.md](../../docs/core/architecture.md) for existing patterns.

2. **Draft the Documents**:
   - Create `docs/<feature_name>/business-requirements.md`.
   - Create `docs/<feature_name>/architecture.md`.
   - Create `docs/<feature_name>/test-cases.md`.

3. **Validate Alignment**:
   - Verify that all entity names match between `architecture.md` and `business-requirements.md`.
   - Verify that every FR in `business-requirements.md` has at least one corresponding test case in `test-cases.md`.
   - Present the created documentation links to the user for review before scaffolding code.
