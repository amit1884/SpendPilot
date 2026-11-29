# SpendPilot

SpendPilot is an AI Growth CFO for D2C brands. It compares the return on the next rupee of ad spend, estimates avoidable spend, and models how sales respond to reallocations and budget cuts.

## Run locally

Use Python 3.12 and Node.js 20.19+ or 22.12+.

In terminal 1, start the API.

```sh
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

The backend runs deterministically with an empty `GEMINI_API_KEY`. To use Google ADK with Gemini 2.5 Flash, set the key in `backend/.env` and restart Uvicorn. The app switches to deterministic analysis after model errors or timeouts. Progress labels report execution status and tool names.

In terminal 2, start the dashboard.

```sh
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Open [the local dashboard](http://localhost:5173). The API must be running to open a demo workspace. Once loaded, all four demo scenarios run in the browser. Set `VITE_API_URL` before building if your API uses a different address.

## Accounts and workspaces

Select **Sign in / Sign up**, create an account, and create a workspace. New workspaces start without dashboard data. Upload a CSV, then select **Save scenario** to store the dataset and current slider values. Use the workspace selector to open another workspace. Each workspace has its own saved scenario. Chat history is temporary.

To invite someone, open **Members** as the workspace owner, enter their email, and choose **Create invite link**. Copy and share the link. The recipient signs in or signs up with the invited email and selects **Accept invitation**. Links expire after seven days and can be redeemed once.

The landing screen offers two password-free demo accounts, **AuraSkin India** and **VoltKicks India**. Each opens its own sample workspace. Demo changes are temporary. Gemini calls require a private workspace. The server stores accounts, sessions, memberships, invitations, and scenarios in `backend/data/spendpilot.sqlite3`. Set `SPENDPILOT_DB` to override the database path.

## Judge walkthrough

On the landing screen, choose **Try AuraSkin India** or **Try VoltKicks India**. Sign out to try the other demo account. Private workspaces also offer an agent mode selector after data is uploaded.

- **Demo Mode** is selected on page load. It generates repeatable sample responses with simulated progress in the browser from the selected brand and current slider values. After the workspace loads, this mode needs no API access, Gemini key, or model quota.
- **Live Agent** streams Google ADK tool activity through FastAPI and requires a signed-in workspace and configured Gemini key for live responses. If the key is missing, Gemini reaches its quota, or the stream fails, the same prompt completes in Demo Mode. Select **Demo Mode** during a live request to restart the pending prompt in the browser. Each reply displays the mode that produced it.

Select AuraSkin India or VoltKicks India, then run a quick prompt in Growth Copilot. Apply the proposed plan to update the sliders and KPI cards. Use **Lock budget** to redistribute spend across the other channels when you move a slider. The **Pitch script** opens a three-minute walkthrough.

Open **Sample CSVs** in the top bar to load or download two synthetic datasets. In the AuraSkin India demo workspace, **Meta-heavy budget** shows ₹50L spend, ₹1.30 Cr projected revenue, and 1.70× ROAS. **Lean channel mix** shows ₹40L spend, ₹1.45 Cr projected revenue, and 2.50× ROAS. Select **Reset workspace** to restore the preset.

Use **Upload CSV** to import your own monthly INR data for one or more channels from the selected brand.

```csv
channel,spend,revenue
meta,2600000,4700000
youtube,800000,1400000
```

Use channel IDs or full names. The import calibrates each supplied channel's revenue curve to the CSV's observed paid revenue while retaining the preset curve shape. Private uploads start with zero organic revenue and use only the uploaded channel values. Demo imports retain the chosen demo workspace’s organic revenue baseline. Blended ROAS uses paid revenue divided by ad spend.

## Verify

From the project root, compile the backend and build the frontend.

```sh
python3.12 -m py_compile backend/app/*.py
npm --prefix frontend run build
```

With Uvicorn running, `GET /api/health` reports engine configuration and `GET /api/brands` returns the presets. `POST /api/chat/stream` accepts a message, brand dataset, and spend map, then emits SSE `step` and `final` events. See [FastAPI's local OpenAPI UI](http://localhost:8000/docs) for the request schema.

## Architecture

The React dashboard uses Zustand for scenario state, Recharts for live plots, and a TypeScript mirror of the Python projection engine for interactive updates. FastAPI validates requests and streams execution events from Google ADK's `LlmAgent` and `Runner`. Four tools handle waste audits, reallocation, budget cuts, and the Lingering Sales Effect. `InMemorySessionService` isolates each request. [Google ADK agent documentation](https://adk.dev/agents/llm-agents/)

The local API accepts requests from any origin and stores no conversation history. Use HTTPS, rate limits, restricted CORS, and a persistent database volume for a public deployment. Email verification, password recovery, and email delivery are outside the local workflow. When Gemini is enabled, chat prompts and financial tool results are submitted to the model provider.

See the [project guide](docs/project-guide.md) for flow diagrams, API schemas and examples, and verification steps.

See the [Codex evidence pack](docs/codex-evidence-pack.md) for lifecycle and verification records.
