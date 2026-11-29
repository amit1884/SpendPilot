# SpendPilot

**SpendPilot helps D2C growth teams decide where their next rupee of ad spend should go.** A channel can look strong on average while earning less on the next rupee. SpendPilot identifies that point, proposes a budget scenario, and lets teams see the projected impact before changing what they spend.

## Where to test

- **Start with the hosted demo.** Open the [SpendPilot dashboard](https://spend-pilot-codex.vercel.app/) and select **Try a demo** to open AuraSkin India, or choose either demo workspace card. The four scenarios work without an API key. For API exploration, open the [deployed Swagger UI](https://spendpilot-aqg6.onrender.com/docs).
- **Test Google ADK and Gemini locally.** The hosted deployment has limited Gemini quota. Follow [Start locally](#start-locally), add your own `GEMINI_API_KEY` to `backend/.env`, and follow [Test Live Agent and fallback](#test-live-agent-and-fallback). Live Agent requires a private workspace with a CSV uploaded.

## Three-minute judge walkthrough

1. **Open AuraSkin India.** The fictional skincare brand starts at **₹50L monthly ad spend** and **₹1.38 Cr projected monthly revenue**. Click **Audit ad waste** to see **₹8.5L flagged**, all in Meta Ads. The Diminishing Returns chart shows the channel’s current spend.
2. **Ask what to do with the same budget.** Click **Reallocate budget**, then **Apply Plan to Sliders**. The proposed allocation keeps spend at **₹50L** and raises modeled monthly revenue to **₹1.40 Cr**, about **₹1.95L higher** than the original projection. The sliders, KPI cards, and chart update together.
3. **Stress-test a cut.** Select **Reset workspace**, click **Stress-test a 20% cut**, and apply the plan. Starting from the original preset makes the comparison repeatable. Spend drops to **₹40L**, and the model retains **86.3%** of baseline projected revenue.
4. **Show why timing matters.** Reset again and click **Explain YouTube sales**. The Lingering Sales Effect chart shows about **₹6.0L** in week one and **₹8.1L** combined across weeks two through four.

Each example uses synthetic data and modeled projections. The in-app **Pitch script** gives the same sequence. For a second dataset, sign out and open **Try VoltKicks India**. This fictional sneaker brand starts at **₹80L spend**, **₹2.04 Cr projected revenue**, and **₹17.5L flagged spend**.

## Why SpendPilot stands out

- **A decision workflow with a visible result.** The user goes from a natural-language question to a proposed allocation, then applies it and sees the projected impact beside the existing budget. The team can inspect or adjust the numbers before saving.
- **An agent grounded in financial tools.** Google ADK connects Gemini 2.5 Flash to Python tools for the waste audit, reallocation, budget-cut simulation, and sales carryover. Live Agent streams tool activity and returns a structured response that drives the dashboard. A live Gemini audit was verified end to end through the local API. [Codex evidence pack](docs/codex-evidence-pack.md#live-gemini-audit-verification--2026-11-29)
- **Two distinct ways to evaluate it.** The hosted demo is repeatable and independent of model quota. Local Live Agent testing shows the same product workflow with real tool calls. The UI identifies which mode produced each reply.
- **A path from demo to team use.** Import a one-month CSV, including the bundled 1,000-row example, save a scenario to a private workspace, and invite a teammate. Each workspace stores its own saved scenario. The model separates paid ROAS from Next-Rupee Return and makes its forecasting assumptions explicit.

## How demo workspaces work

The backend opens a password-free demo account and loads its seeded sample workspace. Once it is open, the browser runs Demo Mode’s deterministic analysis and simulated progress for all four quick prompts. Changes to sliders, applied plans, and imported CSVs stay in the current browser session. Select **Reset workspace** to restore that demo’s original data and clear the conversation. Sign out to choose the other demo or create a private workspace.

Use **Sample CSVs** to load or download a different dataset. In AuraSkin, **Meta-heavy budget** produces ₹50L spend, ₹1.30 Cr projected revenue, and 1.70× ROAS. **Lean channel mix** produces ₹40L spend, ₹1.45 Cr projected revenue, and 2.50× ROAS. The [1,000-row campaign sample](frontend/src/data/sample-csv/campaign-performance-1000.csv) tests channel aggregation. To try your own numbers, use **Upload CSV**. To save them for reuse, upload into a private workspace and select **Save scenario**.

## Start locally

Run FastAPI and Vite locally. SQLite runs inside the backend. Install Python 3.12, Node.js 20.19 or newer, and npm. The following commands assume a macOS or Linux shell. Start each terminal from the SpendPilot repository root.

### Terminal 1 — FastAPI and SQLite

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp -n .env.example .env
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Leave `GEMINI_API_KEY` blank for quota-free testing. The API creates the SQLite database on the first account or demo request at `backend/data/spendpilot.sqlite3`. Your local accounts, memberships, and saved scenarios survive restarts. To use a separate database for a fresh test, set `SPENDPILOT_DB` to a new absolute file path in `backend/.env` and restart the API.

### Terminal 2 — Vite dashboard

```sh
cd frontend
npm ci
cp -n .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Open [SpendPilot](http://localhost:5173/). Keep both terminals running. Use the same dashboard origin throughout a test, including when opening invite links. The default `VITE_API_URL` is `http://localhost:8000`. If you start the API on another port, update `frontend/.env` and restart Vite.

Check the API from another terminal:

```sh
curl -fsS http://localhost:8000/api/health
```

With the key blank, expect `{"status":"ok","engine":"google-adk","mode":"offline"}`. [Swagger UI](http://localhost:8000/docs) lists the API routes.

## Test accounts, CSV uploads, and invites

1. Sign out of any demo account. Choose **Create an account** and create a private workspace, or choose **Sign in** if you already have an account. It starts on **Upload your data**.
2. Select **Upload CSV** and try the [1,000-row campaign sample](frontend/src/data/sample-csv/campaign-performance-1000.csv), the smaller [lean-mix.csv](frontend/src/data/sample-csv/lean-mix.csv), or the example below. The 1,000-row file totals ₹50L spend and ₹1.15 Cr paid revenue across four channels. Select **Save scenario**, then reload the page to verify the workspace restores its data. Create another workspace and switch between them to check that each has a separate scenario.
3. As the workspace owner, open **Members**, enter a second test email, and select **Create invite link**.
4. Open the link in a private browsing window on the same computer. Sign up with the exact invited email and select **Accept invitation**. Verify that the shared workspace appears and its saved scenario opens. The link is single-use and expires after seven days.

```csv
channel,spend,revenue
meta,2600000,4700000
youtube,800000,1400000
```

CSV values are spend and paid revenue in INR for one monthly reporting period. Repeated rows for a channel are summed before the dashboard and models are updated. Supported channel IDs are `meta`, `search`, `youtube`, and `qcomm`. Private workspaces start with zero organic revenue. The import calibrates preset curve shapes to the uploaded values, so forecasts remain modeled estimates. [Project guide](docs/project-guide.md)

## Test Live Agent and fallback

- **Missing-key check:** In a private workspace with an uploaded CSV, select **Live Agent** and run an audit. With the key blank, expect a configuration error. To continue without a key, select **Demo Mode** and rerun the prompt.
- **Optional Gemini test:** Set `GEMINI_API_KEY` in `backend/.env`, restart the API, and run one audit in **Live Agent**. Look for Google ADK tool activity and a **Live Agent** response label. Actual availability depends on the configured Gemini account and quota.
- **Quota or timeout:** SpendPilot completes the same prompt with deterministic analysis if Gemini fails. You can also switch to **Demo Mode** during a live request to restart that prompt locally.

Live Agent sends the prompt and financial tool results to Gemini. Use the included sample CSV for a smoke test.

## Protect the backend quota

The backend allows 60 API requests per minute per IP, with tighter limits of 10 authentication requests and 8 chat requests per minute. Requests over a limit return HTTP 429 with `Retry-After`. Health checks and CORS preflights remain available.

Live Agent also shares a default budget of 30 requests per UTC day across all accounts. Each run allows up to six ADK model calls. When the daily budget runs out, chat completes in Demo Mode. See the [backend env example](backend/.env.example) for overrides. Set them in Render’s Environment settings for a hosted backend. Use `SPENDPILOT_LIVE_REQUESTS_PER_DAY=0` to disable model calls.

## Troubleshooting and build checks

- If the dashboard cannot open a workspace, verify that both terminals are running and that the API health URL responds. A blank Gemini key is enough for every local flow except a live model call.
- If a port is taken, stop the other process or choose a different port. For an API port change, update `VITE_API_URL` too.
- If you reuse an existing environment, check the active versions with `python --version` and `node --version` before reinstalling dependencies.
- Stop either local server with **Ctrl+C** in its terminal.

From the repository root, verify Python syntax and the production frontend bundle:

```sh
python3.12 -m py_compile backend/app/*.py
npm --prefix frontend run build
```

For flow diagrams and API examples, see the [project guide](docs/project-guide.md). For implementation and verification history, see the [Codex evidence pack](docs/codex-evidence-pack.md).
