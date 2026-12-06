<div align="center">

# ✦ StateSync Web

**Websites That Resume Themselves — Local-First CRDT Continuity Engine & Cross-Device Recovery Platform.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://statesync-web-two.vercel.app)
[![React](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Yjs CRDT](https://img.shields.io/badge/Yjs-CRDT-FF6B35?style=for-the-badge)](https://docs.yjs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![WebSockets](https://img.shields.io/badge/WebSockets-Delta%20Relay-4A5568?style=for-the-badge&logo=socketdotio&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API)
[![AES-GCM 256-bit](https://img.shields.io/badge/AES--GCM-256--bit-10B981?style=for-the-badge&logo=letsencrypt&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)

[Live Demo](https://statesync-web-two.vercel.app) · [Architecture](#core-architecture) · [SDK Quickstart](#statesynccore-sdk-quickstart) · [Judge Walkthrough](#3-minute-judge-walkthrough-script) · [Local Setup](#local-development--deployment-guide)

</div>

---

## The Problem: Data Is Saved, Context Is Lost

Modern web applications are built around **database persistence**, not **operational continuity**. When a browser tab crashes, a laptop battery dies, a Wi-Fi connection drops mid-edit, or a user switches from desktop to mobile, traditional apps lose everything that made the session *active*: scroll depth, open modals, unsaved formula scratchpads, workflow stages, active log filters, and role permissions.

| Capability | Traditional Web App | StateSync Web |
| :--- | :--- | :--- |
| **Crash / Reload Recovery** | Reloads empty or stale server state; unsaved edits are lost | **0ms IndexedDB + Yjs CRDT** hydration restores exact operational state |
| **Ephemeral UI Context** | Scroll `(x, y)`, modals, and active tabs reset on refresh | Debounced capture & restoration of scroll, modals, routes, and filters |
| **Offline Edits & Reconnect** | Fails requests or overwrites remote changes with last-write-wins | Deterministic CRDT merge + **3-Way Per-Field Conflict Resolution** |
| **Cross-Tab / Cross-Device** | Requires manual re-login, URL hunting, or polling | **BroadcastChannel** (0ms tab sync) + **QR / 6-Digit Code Handoff** |
| **Zero-Knowledge Privacy** | Plaintext JSON transmitted to relay servers | Client-side **AES-GCM 256-bit** (PBKDF2) encryption before sync |
| **Debugging & Auditability** | Opaque network logs; no state replay | Built-in **`StateSyncDevTools`** with Time-Travel Scrubber & Chaos Simulator |

---

## Core Architecture

StateSync Web is built on a **Dual-Layer Local-First Engine** (`src/lib/statesync/StateSyncEngine.js`) that separates durable CRDT state from ephemeral UI telemetry, secures deltas client-side, and synchronizes across tabs and devices with deterministic offline fallback.

```mermaid
flowchart TD
    UI["React Workspace UI<br/>FinOps · Legal · Live Ops"] --> Hook["useStateSync() Hook<br/>src/lib/statesync/useStateSync.js"]
    Hook --> Engine["StateSyncEngine<br/>Dual-Layer Continuity Core"]

    subgraph LocalFirst["Local-First Persistence (0ms Reads/Writes)"]
        Durable["Durable Layer<br/>Yjs CRDT + y-indexeddb + idb"]
        Ephemeral["Ephemeral UI Layer<br/>Scroll (x,y) · Modals · Stage · Role"]
    end

    Engine --> Durable
    Engine --> Ephemeral

    Engine --> Crypto["Zero-Knowledge Security Layer<br/>Web Crypto API · AES-GCM 256-bit + PBKDF2"]

    Crypto --> BC["BroadcastChannel API<br/>0ms Cross-Tab Sync & Tab Beaming"]
    Crypto --> WS["FastAPI WebSocket Relay<br/>/ws/{session_id}"]
    Engine --> HandoffAPI["FastAPI SQLite Handoff Store<br/>POST/GET /api/handoff (15m TTL)"]
    HandoffAPI -.->|"Offline Fallback (<400 chars)"| Base64["Minimal URL Base64 Payload<br/>?s=..."]
```

- **Durable Layer:** `Yjs` CRDT (`Y.Doc` / `Y.Map`) backed by `y-indexeddb` and `idb` snapshot storage for instant `0ms` local reads/writes and deterministic conflict-free convergence.
- **Ephemeral UI Layer:** Debounced capture for scroll coordinates `(x, y)`, `openModalId`, `activeApp`, `workflowStage`, `role`, and app-specific scratchpads/filters.
- **Zero-Knowledge Security Layer:** Native Web Crypto API (`crypto.subtle`) deriving `AES-GCM` 256-bit keys via `PBKDF2` (100,000 iterations) in `src/lib/statesync/crypto.js` so relay nodes only see opaque ciphertext.
- **Multi-Channel Sync & Fallback:** `BroadcastChannel` (`statesync_tabs`) for instant cross-tab sync, plus a FastAPI WebSocket Delta Relay (`/ws/{session_id}`) and SQLite Handoff Store (`/api/handoff`) for cross-device teleportation—with automatic minimal base64 URL fallback if the backend is offline.

---

## Enterprise Capabilities & USPs

- **Semantic Context Reconstruction:** Automatically generates a human-readable **"Smart Resume Briefing"** banner upon session recovery, summarizing the exact active app, workflow stage, role, and pending edits so users orient themselves in seconds.
- **3-Way Per-Field Conflict Resolution:** When divergent edits collide, `ConflictModal.jsx` presents a Git-style 3-way diff (**Base** vs. **Local** vs. **Remote**) with per-field cherry-picking and one-click merge.
- **Cross-Device QR Handoff & 6-Digit Code Join:** `HandoffModal.jsx` generates a low-density (`level="L"`, `220px`) QR code pointing to `/handoff/{token}` (~50 chars) backed by SQLite with a 15-minute TTL—plus a **"Join via 6-Digit Code"** input (e.g., `Q8Q3DH`) on both the modal and `/handoff` for instant keyboard entry.
- **Live Device Topology & Tab Beaming:** `DeviceTopologyBar.jsx` displays all connected browser tabs and devices in real time, allowing one-click `FORCE_TELEPORT` session beaming across peers.
- **Portable `.statesync` Files:** Export the complete CRDT + snapshot bundle to a local `.statesync` JSON file and drag-and-drop it into any browser to resurrect a session completely offline.
- **Built-In `StateSyncDevTools` & Chaos Simulator:** A floating developer drawer (`StateSyncDevTools.jsx`) featuring a **Time-Travel Scrubber**, **Live Delta & Ciphertext Inspector**, and one-click **Toggle Offline**, **Simulate Hard Crash**, and **Inject Conflict** chaos controls.

---

## Multi-Workspace Proof & Platform Routes

StateSync Web exposes **6 application routes** (`src/App.jsx`) and **3 switchable enterprise workspaces** inside `/workspace`—all powered by the same `useStateSync("default-studio")` engine:

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/` | `LandingPage.jsx` | Product overview, live `DashboardPreview`, and interactive entry points |
| `/workspace` | `WorkspacePage.jsx` | Unified Studio hosting all 3 switchable apps, `DeviceTopologyBar`, and `StateSyncDevTools` |
| `/handoff` | `HandoffPage.jsx` | Manual **Join via 6-Digit Code** entry screen for cross-device session recovery |
| `/handoff/:token` | `HandoffPage.jsx` | Automatic QR/token hydration from FastAPI SQLite store (with minimal base64 fallback) |
| `/analytics` | `AnalyticsPage.jsx` | Session continuity metrics, snapshot telemetry, and recovery diagnostics |
| `/docs` | `DocsPage.jsx` | Interactive architecture reference, SDK API docs, and relay specifications |

### Switchable Enterprise Apps in `/workspace`
1. **FinOps Dashboard Builder:** Live KPI widgets, 4-stage workflow stepper, and an interactive **Formula Scratchpad** (`SUM(14200, 840) / 150`) that preserves unsaved expressions across crashes.
2. **Legal Contract Reviewer (`LegalReviewerApp.jsx`):** Clause-by-clause review with highlighted clause IDs, approval statuses, and inline legal commentary.
3. **Live Ops Console (`LiveOpsApp.jsx`):** Real-time log stream with persisted search queries, severity filters, selected log inspection, and adjustable split-pane ratios.

---

## `@statesync/core` SDK Quickstart

Any React application can adopt StateSync's continuity engine using the `useStateSync` hook (`src/lib/statesync/useStateSync.js`):

```jsx
import { useStateSync } from "@/lib/statesync";

export function WorkspacePanel() {
  const { state, updateState, resumeBriefing, generateHandoffToken, isReady } =
    useStateSync("default-studio");

  if (!isReady) return <p>Hydrating local CRDT state...</p>;

  return (
    <div>
      {resumeBriefing && <p>{resumeBriefing.summary}</p>}
      <input
        value={state.scratchpadFormula.expression}
        onChange={(e) => updateState({ scratchpadFormula: { ...state.scratchpadFormula, expression: e.target.value } }, "Edit formula")}
      />
      <button onClick={generateHandoffToken}>Teleport via QR</button>
    </div>
  );
}
```

---

## Repository Structure

```text
StateSync-web/
├── backend/
│   ├── requirements.txt             # FastAPI, Uvicorn[standard], WebSockets
│   └── server.py                    # WebSocket delta relay + SQLite handoff store (15m TTL)
├── src/
│   ├── App.jsx                      # React Router routes (/, /workspace, /handoff, /handoff/:token, /docs, /analytics)
│   ├── main.jsx                     # Vite React 19 entry point
│   ├── index.css                    # Tailwind CSS & typography tokens
│   ├── components/
│   │   ├── ConflictModal.jsx        # 3-way per-field conflict resolution UI
│   │   ├── DashboardPreview.jsx     # Interactive landing page workspace preview
│   │   ├── DeviceTopologyBar.jsx    # Connected peers & one-click tab beaming bar
│   │   ├── HandoffModal.jsx         # Low-density QR generator & 6-digit code join form
│   │   ├── JudgeDemoPill.jsx        # Guided demo pill for evaluators
│   │   ├── Navbar.jsx               # Top navigation & route links
│   │   ├── StateSyncDevTools.jsx    # Time-travel scrubber, delta inspector & chaos simulator
│   │   ├── apps/
│   │   │   ├── LegalReviewerApp.jsx # Legal contract review workspace
│   │   │   └── LiveOpsApp.jsx       # Live ops log console workspace
│   │   └── ui/
│   │       └── button.jsx           # Reusable button primitive
│   ├── lib/
│   │   ├── utils.js                 # Classname merge helper
│   │   └── statesync/
│   │       ├── StateSyncEngine.js   # Dual-layer Yjs CRDT, BroadcastChannel, WS & handoff core
│   │       ├── crypto.js            # Web Crypto API AES-GCM 256-bit + PBKDF2 encryption
│   │       ├── index.js             # Public SDK barrel exports
│   │       ├── schema.js            # Operational state schema, device meta & formula evaluator
│   │       └── useStateSync.js      # React hook binding to StateSyncEngine
│   └── pages/
│       ├── AnalyticsPage.jsx        # Continuity & recovery telemetry view
│       ├── DocsPage.jsx             # SDK & architecture documentation page
│       ├── HandoffPage.jsx          # QR token hydration & 6-digit code resume page
│       ├── LandingPage.jsx          # Product landing page
│       └── WorkspacePage.jsx        # Multi-app studio & DevTools host
├── .env.example                     # Frontend env var template (VITE_API_URL, VITE_WS_URL)
├── package.json                     # Vite scripts: dev, build, lint, preview
├── render.yaml                      # Render Blueprint for FastAPI backend
└── vercel.json                      # Vercel SPA rewrite rules
```

---

## API & WebSocket Reference

Defined in `backend/server.py` (FastAPI + SQLite + WebSockets):

| Method / Protocol | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Service metadata (`{"service": "StateSync Relay & Handoff Server", "status": "ok"}`) |
| `GET` | `/health` | Render health check endpoint returning `{"status": "ok"}` |
| `WS` | `/ws/{session_id}` | Room-scoped WebSocket relay broadcasting `yjs-update` deltas & `FORCE_TELEPORT` events to peers |
| `POST` | `/api/handoff` | Persists JSON state in SQLite (`handoffs` table) with a 15-minute TTL and returns a 6-char `token` |
| `GET` | `/api/handoff/{token}` | Retrieves & validates a non-expired handoff payload (`404` if missing, `410` if expired) |

---

## Local Development & Deployment Guide

### 1. Run Locally
```bash
# Terminal 1 — Frontend (Vite + React)
npm install
npm run dev

# Terminal 2 — Backend (FastAPI + WebSocket Relay)
cd backend
pip install -r requirements.txt
uvicorn server:app --reload --port 8000
```

Available npm scripts in `package.json`:
- `npm run dev` — Start Vite dev server
- `npm run build` — Production client bundle (`dist/`)
- `npm run lint` — Run `oxlint` static analysis
- `npm run preview` — Preview production build locally

### 2. Environment Variables

| Variable | Scope | Default | Description |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Frontend (Vercel) | `http://localhost:8000` | Base URL of the FastAPI backend (no trailing slash) |
| `VITE_WS_URL` | Frontend (Vercel) | Auto-derived from `VITE_API_URL` | Optional explicit WebSocket base URL (`wss://...`) |
| `PORT` | Backend (Render) | `8000` | HTTP/WebSocket bind port |
| `ALLOWED_ORIGINS` | Backend (Render) | `*` | Comma-separated CORS origins (e.g. Vercel domain) |
| `DB_PATH` | Backend (Render) | `backend/handoff.db` | SQLite database file path |
| `UVICORN_RELOAD` | Backend (Local) | `false` | Set `true` for auto-reload when running `python server.py` |

### 3. Production Deployment (Vercel + Render)
- **Backend (Render):** Deploy using `render.yaml` (Root Directory: `backend`, Build: `pip install -r requirements.txt`, Start: `uvicorn server:app --host 0.0.0.0 --port $PORT`, Health Check: `/health`).
- **Frontend (Vercel):** Import the repository (SPA routing handled by `vercel.json`), set `VITE_API_URL` to your Render service URL, and deploy.

---

## 3-Minute Judge Walkthrough Script

Open the live deployment (**[https://statesync-web-two.vercel.app](https://statesync-web-two.vercel.app)**) and click **Launch Studio** (`/workspace`):

1. **Crash Recovery (0ms Hydration):**
   - Switch to **Legal** or **FinOps**, advance the workflow stage, and edit the **Formula Scratchpad**.
   - Open the bottom-right **`StateSyncDevTools`** drawer and click **Simulate Hard Crash** (or hit `Ctrl+R`).
   - Observe the **Smart Resume Briefing** banner and instant restoration of your exact stage, formula, and scroll depth.
2. **3-Way Conflict Merging:**
   - In **`StateSyncDevTools`**, click **Inject Conflict**.
   - Inspect the **Base vs. Local vs. Remote** diff in `ConflictModal` and cherry-pick fields to resolve deterministically.
3. **AES-GCM Encryption + Time-Travel:**
   - Toggle **Zero-Knowledge Encryption** ON in `StateSyncDevTools`, make an edit, and inspect the live **AES-GCM Ciphertext** delta.
   - Drag the **Time-Travel Scrubber** to scrub backward and forward across recorded IndexedDB snapshots.
4. **Mobile QR Handoff & 6-Digit Code Join:**
   - Click **Handoff QR** in the top workspace bar and scan the low-density QR code with your phone camera—or open `/handoff` on mobile and type the **6-digit code** (e.g., `Q8Q3DH`) and tap **Resume**.

---

## Author & License

Built by **Souvik Saha** (Solo Submission — Web Development Track) · [GitHub (@SouvikSaha2006)](https://github.com/SouvikSaha2006)

Licensed under the [MIT License](https://opensource.org/licenses/MIT).
