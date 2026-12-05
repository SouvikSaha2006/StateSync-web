# ✦ StateSync

**Local-First CRDT Continuity Engine — Websites That *Resume* Themselves.**

StateSync reconstructs exact operational state—scroll depth, unsaved formulas, open modals, workflow stages, and role permissions—across browser crashes, offline gaps, and cross-device handoffs.

---

## Architecture Overview

```text
┌───────────────────┐     ┌──────────────────────────────┐     ┌──────────────────────────────┐
│     UI Events     │ ──▶ │  Ephemeral Capture + Yjs CRDT │ ──▶ │ IndexedDB + BroadcastChannel │
│ (Scroll, Modals,  │     │ (Vector Clocks, Binary Deltas,│     │ (Durable Local Persistence & │
│  Formulas, Role)  │     │  Optional AES-GCM 256 Crypto)│     │  0ms Same-Device Tab Sync)   │
└───────────────────┘     └──────────────────────────────┘     └──────────────┬───────────────┘
                                                                              │
                                                                              ▼
                                                               ┌──────────────────────────────┐
                                                               │   FastAPI WebSocket Relay    │
                                                               │  + SQLite Handoff (15m TTL)  │
                                                               │  + Deterministic Base64 URL  │
                                                               └──────────────────────────────┘
```

### Deterministic Fallback Guarantee
If the FastAPI WebSocket/SQLite backend is offline or unreachable, `StateSyncEngine` seamlessly falls back to **IndexedDB (`y-indexeddb` + `idb`)**, **`BroadcastChannel('statesync_tabs')`**, and **URL-safe base64 state encoding (`?s=...`)** for QR handoffs so live continuity never fails.

---

## Features

### 1. 100vh Video Hero & Frosted Dashboard Preview (`/`)
- Fullscreen muted autoplay background video with staggered **Framer Motion** entrance animations.
- Editorial typography pairing **Instrument Serif** display headings with **Inter** UI body copy.
- Frosted-glass live dashboard preview (`DashboardPreview.jsx`) with custom cubic Bézier SVG area chart, connected devices, and recent state deltas.

### 2. Multi-Workspace Enterprise Studio (`/workspace`)
Refactored into a Linear/Mercury-style app shell (`h-screen` sidebar + slim single-row header + pure-white card canvas) with 3 switchable, CRDT-persisted applications:
- **FinOps Dashboard**: 4-stage builder stepper (`Data Sources` → `Widget Config` → `Formula Scratchpad` → `Review & Publish`), crash-persistent Widget Inspector Modal, live keystroke-persisted Formula Scratchpad (supporting `MRR`, `Churn_Cost`, `ARR`, `Growth`, `Seats`, `SUM`, `AVG`, `MIN`, `MAX`), and Operational Notes.
- **Legal Contract Reviewer** (`LegalReviewerApp.jsx`): Scrollable 6-clause enterprise Master Services Agreement (MSA) with clause highlighting, per-keystroke inline redline comments, and a crash-persistent **Approve / Reject Clause** modal.
- **Live Ops Console** (`LiveOpsApp.jsx`): Filterable system event stream (`ALL | INFO | WARN | ERROR`), live query bar (e.g. `crdt OR sync_latency`), resizable split-pane ratio slider, and structured log detail inspector.

### 3. Semantic Resume Briefing & Scroll Restoration
- Automatically captures container scroll `(x, y)` (debounced 150ms) and restores the exact pixel position on reload, crash recovery, or handoff.
- Displays a **Semantic Resume Briefing** banner reconstructing device, app, workflow step, unsaved edit count, role, and scroll depth.

### 4. Zero-Knowledge Encryption & Portable `.statesync` Teleport
- **Client-Side AES-GCM 256-bit Encryption** (`src/lib/statesync/crypto.js`): Uses native `window.crypto.subtle` with PBKDF2 (`100,000` iterations, SHA-256) to encrypt deltas and `.statesync` archives.
- **Export & Drag-and-Drop Import**: Click **Export `.statesync`** in the header to download a portable session file, or drag-and-drop any `.statesync` file onto `/workspace` to hydrate the exact session immediately.

### 5. Per-Field 3-Way CRDT Conflict Resolver (`ConflictModal.jsx`)
- Triggered automatically when reconnecting with queued offline edits or via the Chaos Simulator.
- Compares **Base State**, **Local (Laptop A)**, and **Remote (Tablet B)** side-by-side with per-field radio selectors for `Widget Title`, `Formula`, and `Role`, plus **Keep Local**, **Accept Remote**, and **Merge Selected Fields**.

### 6. Live Device Topology & "Beam Session"
- Tracks active tabs/devices via `BroadcastChannel` presence heartbeats (`presence-ping` / `presence-pong`) with live ping in `ms`.
- Clicking **Beam Session** broadcasts a `FORCE_TELEPORT` event so other open tabs jump to the exact active app, workflow stage, and scroll position.

### 7. Cross-Device QR Handoff (`/handoff/:token`)
- Generates a live QR code (`qrcode.react`), 6-character cryptographic token, and copyable URL.
- Opening `/handoff/:token` hydrates the exact state into local IndexedDB and redirects to `/workspace` with the Semantic Resume Briefing active.

### 8. Collapsible `StateSyncDevTools` & Judge Demo Mode
- Collapsed by default as a floating dark-charcoal pill at the bottom-right (`>_ StateSync DevTools`, `Frame X/Y`, `ZK: ON/OFF`, quick `Simulate Crash`).
- Expands into 3 tabs:
  1. **Time-Travel Scrubber**: Horizontal range slider live-replaying IndexedDB snapshots backward and forward in time.
  2. **Live Delta Inspector**: Real-time JSON diff (or AES-GCM `iv` + `ciphertext` when ZK encryption is enabled), Vector Clock, and storage engine status.
  3. **Chaos Simulator**: `Toggle Offline Mode`, `Simulate Hard Crash` (with `ERR_PROCESS_TERMINATED` overlay), and `Inject Multi-Device Conflict`.
- Visiting `/workspace?demo=true` displays a floating 4-step **Judge Demo Mode** walkthrough pill.

### 9. Executive Telemetry & ROI Calculator (`/analytics`) & SDK Docs (`/docs`)
- **`/analytics`** (`AnalyticsPage.jsx`): Live KPIs computed from IndexedDB snapshots (`Total State Recoveries`, `Avg Hydration Speed`, `Delta Compression Savings`, `Zero-Loss Uptime`), custom SVG cubic Bézier chart, and an interactive **Enterprise ROI Calculator**.
- **`/docs`** (`DocsPage.jsx`): Stripe/Linear-style documentation with 5-line React quickstart, copy-to-clipboard code blocks, Dual-Layer Sync SVG architecture diagram, and Hook API reference.

---

## Project Structure

```text
statesync-web/
├── backend/
│   ├── requirements.txt          # FastAPI, Uvicorn, WebSockets
│   └── server.py                 # WS /ws/{session_id}, POST/GET /api/handoff (SQLite)
├── src/
│   ├── components/
│   │   ├── apps/
│   │   │   ├── LegalReviewerApp.jsx
│   │   │   └── LiveOpsApp.jsx
│   │   ├── ui/
│   │   │   └── button.jsx        # shadcn/ui Button (JS/JSX)
│   │   ├── ConflictModal.jsx     # Per-field 3-way CRDT merge modal
│   │   ├── DashboardPreview.jsx  # Coded landing page dashboard preview
│   │   ├── DeviceTopologyBar.jsx
│   │   ├── HandoffModal.jsx      # QR code & 6-char handoff modal
│   │   ├── JudgeDemoPill.jsx     # 4-step ?demo=true walkthrough pill
│   │   ├── Navbar.jsx
│   │   └── StateSyncDevTools.jsx # Bottom-docked scrubber, inspector & chaos drawer
│   ├── lib/
│   │   ├── statesync/
│   │   │   ├── StateSyncEngine.js
│   │   │   ├── crypto.js         # Web Crypto AES-GCM 256-bit
│   │   │   ├── index.js
│   │   │   ├── schema.js         # INITIAL_OPERATIONAL_STATE & formula parser
│   │   │   └── useStateSync.js   # React hook
│   │   └── utils.js
│   ├── pages/
│   │   ├── AnalyticsPage.jsx     # /analytics
│   │   ├── DocsPage.jsx          # /docs
│   │   ├── HandoffPage.jsx       # /handoff/:token
│   │   ├── LandingPage.jsx       # /
│   │   └── WorkspacePage.jsx     # /workspace
│   ├── App.jsx
│   ├── index.css                 # Light-mode CSS variables & Google Fonts
│   └── main.jsx
├── index.html
├── jsconfig.json
├── package.json
├── postcss.config.js
├── tailwind.config.js
└── vite.config.js
```

---

## SDK Quickstart (`src/lib/statesync/`)

```jsx
import { useStateSync } from "@/lib/statesync";

export function AnalyticsStudio() {
  const { state, updateState } = useStateSync("dashboard-v1");

  return (
    <input
      value={state.scratchpadFormula.expression}
      onChange={(e) =>
        updateState(
          { scratchpadFormula: { expression: e.target.value } },
          "Formula Edit"
        )
      }
    />
  );
}
```

### `useStateSync(sessionId)` API
| Property / Method | Description |
| --- | --- |
| `state` | Current CRDT-backed operational state (`activeApp`, `workflowStage`, `scrollPosition`, `openModalId`, `role`, `dashboardWidgets`, `scratchpadFormula`, `unsavedNotes`, `legalState`, `opsState`, `vectorClock`). |
| `updateState(patch, label)` | Applies a Yjs transaction, broadcasts across tabs (`0ms`), and records a diff snapshot in IndexedDB. |
| `snapshots` / `scrubToSnapshot(id)` / `restoreSnapshot(id)` | IndexedDB snapshot history with live time-travel replay and commit. |
| `conflict` / `resolveConflict(choice)` | Surfaces concurrent edits and resolves via `'local'`, `'remote'`, `'merge'`, or `{ selections }`. |
| `isOffline` / `setSimulatedOffline(bool)` | Simulates network loss while buffering Yjs deltas in `offlineQueue`. |
| `triggerHardCrash()` | Captures scroll/modal/device state and forces `window.location.reload()`. |
| `encryptionEnabled` / `setEncryptionEnabled(bool)` | Toggles Web Crypto AES-GCM 256-bit payload encryption (`latestEncryptedDelta`). |
| `exportStateBundle()` / `importStateBundle(bundle)` | Exports and hydrates portable `.statesync` session files. |
| `peers` / `beamSession()` | Live tab/device topology and `FORCE_TELEPORT` cross-tab sync. |
| `generateHandoffToken()` / `hydrateFromHandoff(token, s)` | Creates and hydrates 6-character QR handoff sessions. |

---

## Backend Relay API (`backend/server.py`)

| Endpoint | Method | Description |
| --- | --- | --- |
| `/health` | `GET` | Health check (`{"status": "ok"}`). |
| `/ws/{session_id}` | `WebSocket` | Broadcasts compressed state deltas and `FORCE_TELEPORT` events to peers in the same session room. |
| `/api/handoff` | `POST` | Generates a 6-character token (15-minute TTL), stores compacted state in SQLite (`handoff.db`), and returns `{ token, url, expires_at }`. |
| `/api/handoff/{token}` | `GET` | Retrieves the stored state snapshot (or `404`/`410` if missing/expired). |

---

## Local Development

### Frontend (Vite + React + Tailwind CSS)
```bash
npm install
npm run dev
```

Build & lint:
```bash
npm run build
npm run lint
```

### Backend Relay (Optional — Deterministic Fallback Works Without It)
```bash
pip install -r backend/requirements.txt
uvicorn backend.server:app --reload --port 8000
```
