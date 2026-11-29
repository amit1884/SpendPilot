# Codex Evidence Pack

This document records how Codex contributes to SpendPilot and where to verify the results.

## Lifecycle Stages

- **Setup** established contributor instructions and evidence tracking.
- **Design, implementation, and verification** delivered and exercised the first full-stack build.
- **Release and maintenance** have no entries yet.

## Evidence Log

### Repository setup · 2026-11-29

- **Stage** — Setup.
- **Capabilities used** — Workspace inspection, local skill guidance, and Markdown authoring.
- **Model used** — GPT-6 family. Exact variant unknown.
- **Outcome** — Created the contributor guide and added the rule for maintaining this evidence pack.
- **Evidence** — [Repository Guidelines](../AGENTS.md).

### First full-stack build · 2026-11-29

- **Stages** — Design, implementation, and verification.
- **Plan** — Establish the API schemas and mirrored calculations, wire the four financial tools into Google ADK and SSE, build the dashboard and browser fallback, then verify both brands and document startup.
- **Codex capabilities used** — Specification review, official documentation lookup, workspace editing, dependency installation, terminal smoke tests, and interactive browser testing.
- **Models** — Codex GPT-6 family, exact variant unknown. The app is configured for Gemini 2.5 Flash (`gemini-2.5-flash`). Verification used a scripted model with the real ADK runner and deterministic engines for the offline scenarios. A live Gemini request requires credentials.
- **Verification** — Python compilation and TypeScript/Vite production build passed. Uvicorn returned valid SSE for all four workflows across both demo brands. A scripted ADK response verified tool execution, terminology normalization, and the structured final event. Browser checks covered plan application, the lingering-sales chart, pitch drawer, brand switching, budget lock, and reset. TypeScript smoke checks covered offline scenarios and CSV calibration.
- **Evidence** — [Startup and architecture](../README.md), [ADK integration](../backend/app/agent.py), [dashboard entry point](../frontend/src/App.tsx), and [browser fallback](../frontend/src/lib/offlineChat.ts).

### Hackathon agent modes · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — Workspace editing, frontend build, and scripted checks of streaming, fallback, and request cancellation.
- **Models** — Codex GPT-6 family, exact variant unknown. Live Agent continues to target Gemini 2.5 Flash. Demo Mode uses local deterministic responses. The live integration was exercised with an ADK scripted model.
- **Outcome** — Added a judge-facing mode selector, defaulted to Demo Mode, and made switching to Demo Mode immediately complete an in-flight prompt. Replies display their actual source.
- **Evidence** — [Judge walkthrough](../README.md#judge-walkthrough), [mode routing](../frontend/src/store/useAppStore.ts), and [backend fallback](../backend/app/agent.py). The production build and scripted routing checks passed.

### Project architecture and API documentation · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — Repository inspection, Markdown and Mermaid authoring, OpenAPI inspection, and FastAPI contract checks.
- **Models** — Codex GPT-6 family, exact variant unknown. Contract checks used the deterministic server fallback.
- **Outcome** — Documented both agent flows, the projection engines, all API routes, and the SSE contract. Added a standing rule to keep the guide current when behavior changes.
- **Evidence** — [Project guide](project-guide.md) and [repository guidelines](../AGENTS.md). Verified the documented request and SSE example against the app in-process.

### Local browser smoke test · 2026-11-29

- **Stage** — Verification.
- **Capabilities used** — Local FastAPI and Vite startup and interactive browser testing.
- **Models** — Codex GPT-6 family, exact variant unknown. The browser exercised the deterministic demo and server fallback paths.
- **Outcome** — Verified all four demo prompts, plan application, the ₹50L to ₹40L budget cut, the lingering-sales chart, and Live Agent fallback with a missing key. Browser checks ran in the Codex in-app browser because Chrome access was unavailable.
- **Evidence** — [Judge walkthrough](../README.md#judge-walkthrough) and [agent request flow](project-guide.md#agent-request-flow).

### Sample CSV scenarios · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — Fixture authoring, React UI editing, and interactive browser verification.
- **Models** — Codex GPT-6 family, exact variant unknown. CSV import and KPI updates used local deterministic calculations.
- **Outcome** — Added two synthetic CSV scenarios with one-click loading and download links. Verified that both files produce distinct projected revenue and ROAS values in the running dashboard.
- **Evidence** — [Judge walkthrough](../README.md#judge-walkthrough), [Meta-heavy budget](../frontend/src/data/sample-csv/meta-heavy.csv), and [lean channel mix](../frontend/src/data/sample-csv/lean-mix.csv).

### Demo agent progress · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — React and Zustand editing, production build, and interactive browser verification.
- **Models** — Codex GPT-6 family, exact variant unknown. The demo loader uses deterministic browser calculations.
- **Outcome** — Added a labeled progress panel with three timed stages and cancellation when the workspace or mode changes. Verified that all stages appear and the final sales chart replaces the loading state.
- **Evidence** — [Chat progress panel](../frontend/src/components/chat/ChatPanel.tsx) and [agent request flow](project-guide.md#agent-request-flow).

### Accounts and shared workspaces · 2026-11-29

- **Stages** — Implementation and verification.
- **Capabilities used** — FastAPI and SQLite implementation, React workspace and invite flows, API contract checks, and browser testing.
- **Models** — Codex GPT-6 family, exact variant unknown. Chat authorization checks used the deterministic server engine.
- **Outcome** — Added accounts, session revocation, tenant-scoped scenario persistence, membership checks, and single-use owner invitations. The guest dashboard stays available, and Gemini calls require workspace membership.
- **Evidence** — [Account and workspace API](project-guide.md#account-and-workspace-api) and [workspace walkthrough](../README.md#accounts-and-workspaces). API checks verified multiple memberships, cross-tenant access denial, invite email matching, replay prevention, saved scenario isolation, and logout. Browser checks verified signup, workspace creation, scenario saving, invite creation, and sign-out.

### Demo accounts and empty private workspaces · 2026-11-29

- **Stages** — Implementation and verification.
- **Capabilities used** — SQLite account seeding, tenant authorization, React onboarding, API checks, and browser verification.
- **Models** — Codex GPT-6 family, exact variant unknown. Demo accounts use deterministic analysis.
- **Outcome** — Moved AuraSkin and VoltKicks into separate demo workspaces and removed the dataset dropdown. New private workspaces open to CSV onboarding.
- **Evidence** — [Project guide](project-guide.md#account-and-workspace-api). Browser checks verified the ₹50L and ₹80L demo scenarios and the private upload screen. API checks verified demo immutability, workspace isolation, and model gating.

### Local testing README · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — Repository documentation, production build, and API contract checks with a temporary SQLite database.
- **Models** — Codex GPT-6 family, exact variant unknown. The smoke test used the no-key deterministic fallback.
- **Outcome** — Added a two-process setup and separate test instructions for demo accounts, private workspaces, CSV uploads, invitations, and optional Live Agent.
- **Evidence** — [Local testing README](../README.md). Verified the health response, both demo budgets, the empty private workspace, and authenticated no-key fallback.

### Shared UI component migration · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — Official shadcn/ui registry integration, Radix component wiring, theme styling, production build, and browser testing.
- **Models** — Codex GPT-6 family, exact variant unknown. Browser checks used the deterministic demo.
- **Outcome** — Migrated shared controls and panels to shadcn/ui. Recharts still renders both financial charts using the project theme. Verified sheet dismissal, keyboard slider changes, budget lock, sample import, account forms, and the lingering-sales chart.
- **Evidence** — [Frontend architecture](project-guide.md#architecture) and [shared UI components](../frontend/src/components/ui).

### Themed workspace and chart selectors · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — shadcn Select integration, theme styling, production build, and interactive browser checks.
- **Models** — Codex GPT-6 family, exact variant unknown. Browser checks used the deterministic demo workspace.
- **Outcome** — Added violet selection and focus states, workspace iconography, and chart channel colors. Verified keyboard selection, Escape dismissal, the full workspace label at a narrow viewport, and the chart update when changing channels.
- **Evidence** — [Workspace selector](../frontend/src/components/layout/WorkspaceBar.tsx) and [chart selector](../frontend/src/components/widgets/SaturationCurveWidget.tsx).

### Backend request limits · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — FastAPI middleware, atomic SQLite quota tracking, Render documentation lookup, and automated API tests.
- **Models** — Codex GPT-6 family, exact variant unknown. Verification used a scripted ADK failure and deterministic fallback.
- **Outcome** — Added configurable per-IP request limits and a shared daily Live Agent budget. Verified CORS on HTTP 429, health and preflight exemptions, concurrent reservation, UTC reset, and continued chat in Demo Mode after quota exhaustion.
- **Evidence** — [Rate limit contract](project-guide.md#api-rate-limits) and [automated tests](../backend/tests/test_rate_limits.py).

### Live Gemini audit verification · 2026-11-29

- **Stage** — Verification.
- **Capabilities used** — Local FastAPI SSE smoke test with a temporary SQLite database and the configured Gemini key.
- **Models** — Codex GPT-6 family, exact variant unknown. The backend used Gemini 2.5 Flash through Google ADK.
- **Outcome** — The synthetic AuraSkin audit returned HTTP 200, ran `audit_ad_waste`, and emitted a structured final event without offline fallback. The final reply flagged ₹8.5L and identified Meta Ads as the largest contributor.
- **Evidence** — [Live Agent test instructions](../README.md#test-live-agent-and-fallback) and [agent implementation](../backend/app/agent.py).

### Bulk campaign CSV sample · 2026-11-29

- **Stages** — Implementation and verification.
- **Capabilities used** — Synthetic CSV generation, parser changes, production build, and local import checks.
- **Models** — Codex GPT-6 family, exact variant unknown. CSV aggregation and calibration are deterministic.
- **Outcome** — Added a 1,000-row campaign fixture and summed repeated channel records before calibration. Verified ₹50L spend, ₹1.15 Cr paid revenue, and 2.30× ROAS in both demo presets and the private workspace template.
- **Evidence** — [Campaign sample](../frontend/src/data/sample-csv/campaign-performance-1000.csv) and [CSV import instructions](../README.md#test-accounts-csv-uploads-and-invites).

### Signed-out landing page · 2026-11-29

- **Stages** — Implementation and verification.
- **Capabilities used** — React UI and responsive styling, production build, and interactive browser testing.
- **Models** — Codex GPT-6 family, exact variant unknown. The landing preview uses the deterministic demo dataset.
- **Outcome** — Added a signed-out product preview and separate account and demo actions. Verified that the hero's **Try a demo** button opens the AuraSkin workspace directly.
- **Evidence** — [Guest landing component](../frontend/src/components/layout/GuestLanding.tsx).

### Explicit Live Agent configuration error · 2026-11-29

- **Stages** — Maintenance and verification.
- **Capabilities used** — FastAPI error contract, frontend error handling, automated API checks, and frontend build.
- **Models** — Codex GPT-6 family, exact variant unknown. Missing-key checks make no model call.
- **Outcome** — Private Live Agent requests with no Gemini key return HTTP 503 and show a configuration error in chat. Demo Mode and fallback for configured-agent failures remain available.
- **Evidence** — [Live Agent API contract](project-guide.md#post-apichatstream) and [backend tests](../backend/tests/test_rate_limits.py).
