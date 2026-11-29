# SpendPilot project guide

SpendPilot lets D2C teams audit ad spend, model budget changes, and compare projected sales. The landing screen offers AuraSkin and VoltKicks demo accounts. New private workspaces start with an upload prompt. Live Agent uses Google ADK and Gemini 2.5 Flash through FastAPI.

## Demo and private workspaces

- **Try a demo** or **Try AuraSkin India** opens a fictional skincare portfolio with ₹50L in monthly spend.
- **Try VoltKicks India** opens a fictional sneaker portfolio with ₹80L in monthly spend.
- **Create an account** or **Sign in** opens the private workspace flow. A new workspace prompts for a CSV. An existing workspace opens its saved scenario.

Open the [hosted dashboard](https://spend-pilot-codex.vercel.app/) and use the [three-minute judge walkthrough](../README.md#three-minute-judge-walkthrough). On a demo account, use **Sample CSVs** to load or download examples. Applying a scenario changes the current slider values. Later prompts use those values, so reset before comparing against the original preset. **Reset workspace** clears the conversation and restores the seeded demo. Sign out to switch demo accounts or enter a private workspace.

The demo button calls `POST /api/auth/demo/{brand_id}`. The API issues a session and provides the seeded scenario via the workspace API. The browser runs subsequent demo calculations locally. Demo sessions can read the seeded workspace. The API rejects permanent writes and membership changes. For local Gemini testing, create a private workspace, upload a sample CSV, and select **Live Agent**.

### How to read the results

- **Blended ROAS** divides paid revenue by spend across funded channels. **Next-Rupee Return** estimates the return on the next ₹10,000 of channel spend. A profitable channel can still have a low next-rupee estimate.
- **Flagged spend** is the model’s estimate of spend below the built-in 1.5× return threshold. This threshold is an app assumption.
- **Projected revenue** includes the brand’s organic baseline. Private CSV imports start with zero organic revenue. The reallocation and cut scenarios use a greedy budget optimizer to compare available channels.
- **Lingering Sales Effect** splits modeled channel revenue across four weeks. A single CSV reporting period provides observed spend and paid revenue. Scenario estimates use calibrated preset curves and carryover assumptions, and the demo brands are synthetic.

## Architecture

```mermaid
flowchart LR
    User["Judge or contributor"] --> UI["React dashboard"]
    UI <--> State["Zustand workspace state"]
    State --> Demo["Browser demo router"]
    Demo --> TS["TypeScript projection engine"]
    State --> Client["POST SSE client"]
    Client --> API["FastAPI"]
    API --> Accounts["Accounts, memberships, and scenarios"]
    Accounts --> DB["SQLite"]
    API --> ADK["Google ADK runner"]
    ADK <--> Gemini["Gemini 2.5 Flash"]
    ADK --> Tools["Four financial tools"]
    API --> Fallback["Server demo router"]
    Fallback --> Tools
    Tools --> Python["Python projection engine"]
    API -->|SSE steps and final response| Client
    State --> Widgets["KPI cards, budget sliders, Recharts"]
```

- `frontend/src/components/ui/` contains local shadcn/ui primitives for shared controls and panels. `styles.css` supplies SpendPilot’s light violet design tokens and shared Recharts colors.
- `frontend/src/store/useAppStore.ts` owns the selected brand, budget, chat, active widgets, and agent mode. Only demo accounts load a preset scenario. Private workspaces load their saved scenario or wait for a CSV upload. Budget edits update the cards and charts locally. Recommendations become the current scenario only when applied.
- `frontend/src/lib/offlineChat.ts` and `mmmEngine.ts` route demo prompts and calculate projections in the browser. CSV imports are parsed in the browser. Multiple rows for a channel are summed within the imported reporting period, then the channel is calibrated to its total observed paid revenue. Live Agent sends the resulting brand and spend map with the prompt. In a demo workspace, **Sample CSVs** loads a bundled synthetic file through the same parser as **Upload CSV**, using the selected preset as its base. Loading a file replaces the current scenario. All bundled files, including the 1,000-row campaign sample, can be downloaded from the drawer.
- `backend/app/main.py` serves the FastAPI routes. `models.py` defines validation, `datasets.py` holds the server presets, and `agent.py` binds the tools to each request. ADK uses an isolated in-memory session per request. The server keeps no conversation history between requests.
- `backend/app/mmm_engine.py` mirrors the TypeScript calculations. Next-Rupee Return measures the paid revenue gained from the next ₹10,000 of spend. The waste audit uses a 1.5× threshold. The optimizer assigns the budget in ₹25,000 increments after funding the channel minimums, with a final partial increment when needed. The four-week sales split uses each channel's carryover factor. Total projected revenue includes organic sales. Blended ROAS uses paid revenue only.

## Agent request flow

```mermaid
flowchart TD
    Prompt["Submit a prompt or select a quick prompt"] --> Selected{"Selected mode"}
    Selected -->|Demo Mode| Local["Simulate progress and run deterministic browser analysis"]
    Selected -->|Live Agent| Send["POST prompt, brand, and current spend"]
    Send -->|Transport failure or 50-second client deadline| Local
    Send -->|Gemini key missing| ConfigError["Show configuration error"]
    Send -->|Switch to Demo Mode while pending| Switch["Abort stream and replay prompt in browser"]
    Switch --> Local
    Send --> Access{"Signed-in workspace member?"}
    Access -->|Guest or demo account| Offline
    Access -->|Private workspace member| Key{"Gemini key configured?"}
    Key -->|No| ConfigError
    Key -->|Yes| Quota{"Daily quota available?"}
    Quota -->|No| Offline["Run deterministic server analysis"]
    Quota -->|Yes| Run["Run ADK tools and stream progress"]
    Run -->|Quota, timeout, or invalid result| Offline
    Run -->|Validated response| Final["Receive final SSE event"]
    Offline --> Final
    Local --> Update["Show response source and update widgets"]
    Final --> Update
    Update --> Apply["Apply a proposed plan to update sliders and KPIs"]
```

The backend gives the live agent 45 seconds and up to six ADK model calls before falling back. The UI labels deterministic answers **Demo Mode**, including answers calculated by the server after a live failure. The selected mode stays on **Live Agent** after automatic fallback, so the next prompt retries live unless the user switches modes.

### Financial tools and demo scenarios

- `audit_ad_waste()` evaluates the current spend and returns the flagged channels and total avoidable spend.
- `optimize_budget_allocation(target_budget)` distributes the target INR budget and returns the allocation, projected revenue, revenue change, and blended ROAS.
- `simulate_budget_cut(cut_percentage)` optimizes the reduced budget and returns projected revenue retained and channel-level spend changes.
- `analyze_lingering_impact(channel_id)` returns immediate week-one revenue and the projected carryover in weeks two through four.

## API reference

The default base URL is `http://localhost:8000`. FastAPI exposes Swagger UI at `/docs`, ReDoc at `/redoc`, and the generated schema at `/openapi.json`. The SSE contract is documented below because the stream events are separate from the JSON request schema.

### GET /api/health

Returns HTTP 200 with `status: "ok"`, `engine: "google-adk"`, and `mode: "adk"` when a Gemini key is configured or `mode: "offline"` otherwise. This endpoint checks configuration and makes no Gemini request.

### GET /api/brands

Returns HTTP 200 and an array of `BrandDataset` objects for AuraSkin India and VoltKicks India. Use a returned dataset directly as the chat request's `brand` or supply a compatible dataset.

- `BrandDataset` contains `id`, `name`, `category`, `baseOrganicRevenue`, and `channels`. Each brand has 1–12 channels with unique IDs.
- Each channel contains `id`, `name`, `color` in `#RRGGBB` form, `currentSpend`, `vMax`, `gamma`, `alpha`, and `decay`. The curve uses `vMax` for its revenue ceiling, `gamma` for spend at half that ceiling, and `alpha` for shape. The carryover factor `decay` is between 0 and 1 inclusive.
- IDs follow `^[a-z][a-z0-9_]{0,31}$`. Monetary fields use finite JSON numbers in INR, from 0 to 100,000,000 inclusive. `gamma` ranges from 1 to 100,000,000 inclusive, and `alpha` must be greater than 0 and at most 5.

### POST /api/chat/stream

Send `Content-Type: application/json` with three required fields.

- `message` is a string of 1–2,000 characters containing at least one non-whitespace character.
- `brand` is the full `BrandDataset`, including channel configurations.
- `liveSpendMap` maps each brand channel ID to its current spend in INR. Its keys must match the brand channels exactly.

Invalid input returns HTTP 422 with FastAPI's JSON `detail` array. The request schema rejects unknown fields. A valid request returns HTTP 200 with `text/event-stream`, `Cache-Control: no-cache`, and `X-Accel-Buffering: no`. There is no mode field in the request. The UI's Demo Mode runs in the browser, while the API also checks workspace access, Gemini configuration, and availability. Guest and demo account requests run the server demo. For a live call, send both `Authorization: Bearer <token>` and `X-Workspace-Id: <id>`. An invalid session returns 401, a missing workspace header with a valid session returns 400, and a workspace outside the session user’s memberships returns 404. An authenticated Live Agent request without a configured Gemini key returns HTTP 503 JSON with `detail.code: "gemini_key_missing"` and a user-facing `detail.message`. No SSE events are sent for this error.

Example using `curl` and `jq` to run an audit against the first preset.

```sh
curl -fsS http://localhost:8000/api/brands |
  jq '.[0] | {
    message: "Where am I wasting ad spend?",
    brand: .,
    liveSpendMap: (.channels | map({key: .id, value: .currentSpend}) | from_entries)
  }' |
  curl -fsSN http://localhost:8000/api/chat/stream \
    -H 'Content-Type: application/json' \
    -H 'Accept: text/event-stream' \
    --data-binary @-
```

### Stream events

Each frame ends with a blank line. Parse the JSON on its `data:` line. A normal stream emits progress frames followed by one final frame. Because the endpoint uses POST, the dashboard reads the streaming fetch response.

```text
event: step
data: {"status":"Reading portfolio baseline","mode":"offline"}

event: final
data: {"replyMarkdown":"**₹8.5L** is beyond the 1.5× Next-Rupee Return threshold.","activeWidgets":["budget_reallocator","saturation_curve"],"focusedChannelId":"meta","proposedAllocation":null,"scenarioLabel":null}

```

- `step` contains a human-readable `status` and a `mode` of `adk` or `offline`. A stream can start in `adk` and switch to `offline` after a model error. Progress reports execution status and tool names.
- `final` contains `replyMarkdown`, `activeWidgets`, and three nullable fields. `focusedChannelId` selects a channel, `proposedAllocation` holds spend by channel ID for a plan, and `scenarioLabel` names that plan.
- Widget IDs are `budget_reallocator` for the budget sliders, `saturation_curve` for Diminishing Returns, and `lingering_impact` for the four-week Lingering Sales Effect chart.

## API rate limits

- Each client IP gets 60 requests per minute across `/api/*`. POSTs under `/api/auth/*` and to `/api/invites/accept` share a stricter limit of 10 per minute. POSTs to `/api/chat/stream` have a limit of 8 per minute.
- Blocked requests return HTTP 429 with a JSON `detail` message and a CORS-exposed `Retry-After` header in seconds. `/api/health` and CORS preflights are exempt.
- Per-IP counters are in memory and apply per backend process. On Render’s public ingress, the limiter reads the platform-provided Cloudflare client IP. Elsewhere, it uses the socket peer. [Render client IP guidance](https://render.com/articles/host-pocketbase-on-render)
- The SQLite quota admits up to 30 Live Agent requests across all accounts per UTC day. Failed live attempts count. When the quota is reached, chat returns an offline `step` and a normal `final` event. The quota survives restarts only when the SQLite file persists.
- Override the limits with the variables in the [backend env example](../backend/.env.example). From `backend/`, run `python -m unittest discover -s tests -v` to verify CORS, rate-limit responses, and the daily quota.

## Account and workspace API

```mermaid
flowchart LR
    Account["Sign up or sign in"] --> Create["Create workspace as owner"]
    Create --> Save["Upload CSV and save scenario"]
    Create --> Invite["Create a link for the recipient email"]
    Invite --> SignIn["Recipient signs in with the invited email"]
    SignIn --> Accept["Redeem one-time link"]
    Accept --> Member["Open workspace as member"]
    Save --> Member
```

Protected routes accept `Authorization: Bearer <token>`. Sessions expire after 24 hours. The browser keeps the token in session storage. The database stores salted scrypt password hashes and hashes of bearer and invite tokens.

- `POST /api/auth/signup` (201) and `POST /api/auth/login` (200) take `{email,password}` and return `{token,email,demo}`. Passwords are 10–128 characters. Duplicate signup returns 409. Invalid credentials return 401.
- `POST /api/auth/demo/{brand_id}` (200) issues a demo session and opens access to its seeded workspace. Supported IDs are `auraskin` and `voltkicks`; other IDs return 404. Demo accounts cannot persist edits, create workspaces, manage invitations, or invoke Gemini.
- `POST /api/auth/logout` (204) revokes the current token.
- `GET /api/workspaces` (200) lists the caller’s memberships as `{id,name,role}` entries. `POST /api/workspaces` (201) takes `{name}` and returns a workspace with the caller as owner.
- `GET /api/workspaces/{id}/scenario` (200) returns `null` or `{brand,liveSpendMap,imported}`. `PUT /api/workspaces/{id}/scenario` (204) replaces the saved scenario. Both owners and members can save.
- `GET /api/workspaces/{id}/members` (200) lists `{email,role}` entries for members of that workspace.
- `POST /api/workspaces/{id}/invites` (201) takes `{email}` and returns `{token,expiresAt}`, with expiry as Unix seconds. Only owners can create invitations. Other members receive 403. The UI builds a shareable URL from the token.
- `POST /api/invites/accept` (200) takes `{token}` and returns `{workspaceId}`. The account email must match the invitation. Invalid, expired, used, or mismatched links return 400.
- Workspace routes return 404 to authenticated nonmembers. Protected routes return 401 for missing or expired sessions.

## Running and verifying changes

Use the [deployed SpendPilot dashboard](https://spend-pilot-codex.vercel.app/) for the product walkthrough in Demo Mode and the [deployed API docs](https://spendpilot-aqg6.onrender.com/docs) for endpoint exploration. For a Gemini-powered Live Agent test, run the app locally with your own key because the hosted deployment has limited Gemini quota.

Use the [local setup instructions](../README.md#start-locally) for Python 3.12, Node.js, and the two dev servers. Set `VITE_API_URL` for a different API origin. Configure `backend/.env` with `GEMINI_API_KEY` to enable live calls. Keep the key on the server. The local API allows all CORS origins. Guest chat is limited to the deterministic engine. Workspace routes require a valid session and enforce membership. Live calls send the prompt, brand context, and requested financial tool results to Gemini.

- Run `python3.12 -m py_compile backend/app/*.py` and `npm --prefix frontend run build` from the repository root.
- Open a demo workspace with the API running, then test the four quick prompts in Demo Mode. Apply a recommendation and verify that the sliders, spend, and KPI projections update.
- Start the API and run the guest SSE example to test deterministic output. For a private workspace, check Live Agent tool steps and the final payload with a Gemini key. With the key absent, confirm HTTP 503 and a configuration error in the UI.
- Switch to Demo Mode during a pending live request and confirm that the same prompt completes once. Repeat the scenario checks for both brands when changing budget logic.

Update this guide, its Mermaid diagrams, and its API examples with changes to the corresponding behavior. Record Codex-assisted implementation and verification in the [Codex evidence pack](codex-evidence-pack.md).
