# SpendPilot

SpendPilot helps D2C brands audit ad spend, compare budget allocations, estimate the impact of a budget cut, and explore how sales carry over across weeks.

**For local testing, run two processes: the FastAPI backend and the Vite frontend.** SQLite runs inside the backend, and Demo Mode runs its financial analysis in the browser. You can test the demo, accounts, CSV uploads, workspace switching, and invitations with no Gemini key, model quota, or email service.

## Where to test

- **Test the product on the deployed app.** Open the [SpendPilot dashboard](https://spend-pilot-codex.vercel.app/) and choose **Try AuraSkin India** or **Try VoltKicks India**. Use Demo Mode for the four scenarios, and sign up if you want to test CSV uploads and workspace sharing. The [deployed API documentation](https://spendpilot-aqg6.onrender.com/docs) is also available.
- **Test the Gemini-powered Live Agent locally.** The hosted deployment has limited Gemini quota. Follow [Start locally](#start-locally), add your own Gemini API key to `backend/.env`, and follow [Test Live Agent and fallback](#test-live-agent-and-fallback).

## Start locally

Install Python 3.12, Node.js 20.19 or newer, and npm. The following commands assume a macOS or Linux shell. Start each terminal from the SpendPilot repository root.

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

## Test the demo without a key

1. Select **Try AuraSkin India**. The dashboard should start at ₹50L in monthly ad spend.
2. In Growth Copilot, run **Audit ad waste**, **Reallocate budget**, **Stress-test a 20% cut**, and **Explain YouTube sales**. Each displays simulated progress before the response. Apply the cut to the original ₹50L baseline to see spend drop to ₹40L. The YouTube prompt opens the Lingering Sales Effect chart.
3. Open **Sample CSVs** and load each example. In AuraSkin, **Meta-heavy budget** shows ₹50L spend, ₹1.30 Cr projected revenue, and 1.70× ROAS. **Lean channel mix** shows ₹40L spend, ₹1.45 Cr projected revenue, and 2.50× ROAS. **Reset workspace** restores the original dashboard.
4. Sign out and choose **Try VoltKicks India**. Its original monthly spend is ₹80L.

The API opens each demo workspace and supplies its saved sample data. Once the workspace is loaded, the four prompts run locally in the browser. Demo edits are temporary. The **Pitch script** button opens a three-minute walkthrough.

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
