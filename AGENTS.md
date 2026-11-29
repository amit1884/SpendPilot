# Repository Guidelines

## Project Structure & Module Organization

`backend/app/` contains FastAPI routes, Pydantic schemas, the Google ADK agent, demo datasets, and the Python projection engine. `frontend/src/` contains React components, Zustand state, Recharts widgets, and the TypeScript projection engine. Keep the engines and demo datasets in sync. Project documentation lives in `docs/`.

## Build, Test, and Development Commands

Follow [README.md](README.md) for dependency and environment setup. Run `uvicorn app.main:app --reload --port 8000` from `backend/` with the virtual environment active. Run `npm run dev` from `frontend/` for the Vite server and `npm run build` for type-checking and the production bundle.

## Coding Style & Naming Conventions

Use four-space indentation and snake_case for Python functions. Use two spaces in TypeScript, PascalCase for React components, and camelCase for state and utilities. Preserve the camelCase API fields shared by Pydantic and TypeScript. Use Diminishing Returns, Next-Rupee Return, and Lingering Sales Effect in product copy.

## Testing Guidelines

Run `python3.12 -m py_compile backend/app/*.py` and the frontend build. For agent or math changes, verify the audit, reallocation, cut, and lingering-sales scenarios against both demo brands. Check that each stream ends with a validated `final` event, allocations sum to their target, and the browser can complete demo scenarios with the API stopped after opening a demo workspace. Add focused regression tests for calculation or routing defects.

## Commit & Pull Request Guidelines

Use short, imperative commit subjects, such as `Add initial project setup`, until a project convention emerges. In pull requests, summarize the change, list the checks you ran, and link the relevant issue when available. Include screenshots for visible UI changes and note any new setup steps reviewers need.

## Codex Evidence Pack

Keep [the Codex evidence pack](docs/codex-evidence-pack.md) current. Update it before closing any Codex-assisted task that advances a lifecycle stage, uses a new Codex capability or model, or produces evidence worth retaining. Record the date, stage, capability used, model identifier if available, outcome, and links to supporting files, pull requests, or verification results. Mark unconfirmed model details as unknown and omit credentials and private inputs.

## Project Documentation

Update the [project guide](docs/project-guide.md) when changing architecture, agent routing, widgets, configuration, or API behavior. Check the affected Mermaid diagrams against the implementation and verify API examples against the current schemas and responses.
