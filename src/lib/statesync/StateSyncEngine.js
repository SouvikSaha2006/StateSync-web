import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { openDB } from "idb";
import {
  INITIAL_OPERATIONAL_STATE,
  WORKFLOW_STAGES,
  detectDeviceMeta,
  evaluateFormulaExpression,
} from "./schema";
import { encryptPayload, decryptPayload } from "./crypto";

const SNAPSHOT_DB_NAME = "statesync-snapshots-db";
const SNAPSHOT_STORE = "snapshots";
const BROADCAST_CHANNEL_NAME = "statesync_tabs";
const rawApiBase = (
  import.meta.env?.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const rawWsBase = (
  import.meta.env?.VITE_WS_URL ||
  rawApiBase.replace(/^https:\/\//, "wss://").replace(/^http:\/\//, "ws://")
).replace(/\/+$/, "");

const DEFAULT_API_BASE = rawApiBase;
const DEFAULT_WS_BASE = rawWsBase;

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function formatRelativeTime(ts) {
  if (!ts) return "just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  return `${diffHr}h ago`;
}

function encodeStateBase64(stateObj) {
  const json = JSON.stringify(stateObj);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeStateBase64(b64) {
  if (!b64) return null;
  try {
    let normalized = b64.replace(/-/g, "+").replace(/_/g, "/");
    while (normalized.length % 4) normalized += "=";
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function generateCryptoToken(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const array = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    for (let i = 0; i < length; i += 1) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, (b) => chars[b % chars.length]).join("");
}

function computeJsonDiff(prevObj, nextObj) {
  const changedKeys = [];
  const before = {};
  const after = {};

  const allKeys = new Set([
    ...Object.keys(prevObj || {}),
    ...Object.keys(nextObj || {}),
  ]);

  for (const key of allKeys) {
    if (key === "deviceMeta" || key === "vectorClock") continue;
    const prevVal = prevObj?.[key];
    const nextVal = nextObj?.[key];
    if (JSON.stringify(prevVal) !== JSON.stringify(nextVal)) {
      changedKeys.push(key);
      before[key] = prevVal;
      after[key] = nextVal;
    }
  }

  return { changedKeys, before, after };
}

export class StateSyncEngine {
  constructor(sessionId = "default-studio") {
    this.sessionId = sessionId;
    this.ydoc = new Y.Doc();
    this.ymap = this.ydoc.getMap("operationalState");
    this.listeners = new Set();
    this.snapshots = [];
    this.conflict = null;
    this.isOffline = false;
    this.wsConnected = false;
    this.encryptionEnabled = false;
    this.passphrase = "statesync-zk-2026";
    this.latestEncryptedDelta = null;
    this.resumeBriefing = null;
    this.tabId = `tab-${Math.random().toString(36).slice(2, 6)}`;
    this.peers = new Map();
    this.heartbeatTimer = null;
    this.offlineQueue = [];
    this.ws = null;
    this.channel = null;
    this.dbPromise = null;
    this.idbProvider = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    // 1. Open Snapshot IndexedDB
    if (typeof indexedDB !== "undefined") {
      this.dbPromise = openDB(SNAPSHOT_DB_NAME, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains(SNAPSHOT_STORE)) {
            const store = db.createObjectStore(SNAPSHOT_STORE, {
              keyPath: "id",
            });
            store.createIndex("timestamp", "timestamp");
          }
        },
      });
      await this.loadSnapshots();
    }

    // 2. Attach y-indexeddb persistence
    if (typeof indexedDB !== "undefined") {
      this.idbProvider = new IndexeddbPersistence(
        `statesync-session-${this.sessionId}`,
        this.ydoc
      );

      await new Promise((resolve) => {
        if (this.idbProvider.synced) {
          resolve();
        } else {
          this.idbProvider.once("synced", resolve);
          // Safety timeout in case IndexedDB is blocked in private mode
          setTimeout(resolve, 400);
        }
      });
    }

    // 3. Seed or generate semantic resume briefing from persisted state
    const hadExistingState = this.ymap.size > 0;
    if (hadExistingState) {
      const prevState = this.getState();
      this.resumeBriefing = this.generateSemanticBriefing(prevState);
    } else {
      this.writeStateToYMap(INITIAL_OPERATIONAL_STATE, "init");
    }

    // 4. Listen for Yjs document updates (local, BroadcastChannel, WebSocket)
    this.ydoc.on("update", (update, origin) => {
      if (origin !== "broadcast" && this.channel) {
        try {
          this.channel.postMessage({
            type: "yjs-update",
            sessionId: this.sessionId,
            update: Array.from(update),
          });
        } catch {
          // Ignore closed channel errors
        }
      }

      if (origin !== "ws") {
        if (this.isOffline || !this.wsConnected) {
          this.offlineQueue.push(Array.from(update));
        } else if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          try {
            this.ws.send(
              JSON.stringify({
                type: "yjs-update",
                update: Array.from(update),
              })
            );
          } catch {
            this.offlineQueue.push(Array.from(update));
          }
        }
      }

      this.notifyListeners();
    });

    // 5. Setup BroadcastChannel for 0ms same-device cross-tab sync & peer topology
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      this.channel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || msg.sessionId !== this.sessionId) return;

        if (msg.type === "yjs-update" && Array.isArray(msg.update)) {
          Y.applyUpdate(this.ydoc, new Uint8Array(msg.update), "broadcast");
        } else if (msg.type === "snapshots-updated") {
          this.loadSnapshots().then(() => this.notifyListeners());
        } else if (msg.type === "presence-ping" && msg.tabId !== this.tabId) {
          this.upsertPeer(msg);
          this.sendPresence("presence-pong");
        } else if (msg.type === "presence-pong" && msg.tabId !== this.tabId) {
          this.upsertPeer(msg);
        } else if (msg.type === "presence-leave" && msg.tabId !== this.tabId) {
          this.peers.delete(msg.tabId);
          this.notifyListeners();
        } else if (
          msg.type === "FORCE_TELEPORT" &&
          msg.fromTabId !== this.tabId &&
          msg.state
        ) {
          this.applyTeleportState(msg.state, msg.fromDevice || "Remote Tab");
        }
      };

      this.sendPresence("presence-ping");
      this.heartbeatTimer = setInterval(() => {
        this.pruneStalePeers();
        this.sendPresence("presence-ping");
      }, 3000);

      if (typeof window !== "undefined") {
        window.addEventListener("beforeunload", () => {
          this.sendPresence("presence-leave");
        });
      }
    }

    // 6. Attempt WebSocket relay connection (with deterministic fallback)
    this.connectWebSocket();
    this.notifyListeners();
  }

  sendPresence(type) {
    if (!this.channel) return;
    const state = this.getState();
    try {
      this.channel.postMessage({
        type,
        sessionId: this.sessionId,
        tabId: this.tabId,
        deviceId: state.deviceMeta?.deviceId || "dev-local",
        deviceName: state.deviceMeta?.deviceName || "Desktop Browser",
        activeApp: state.activeApp || "finops",
        workflowStage: state.workflowStage || 1,
        sentAt: Date.now(),
      });
    } catch {
      // Ignore closed channel
    }
  }

  upsertPeer(msg) {
    const pingMs = Math.max(1, Math.min(25, Date.now() - (msg.sentAt || Date.now()) + 1));
    this.peers.set(msg.tabId, {
      tabId: msg.tabId,
      deviceId: msg.deviceId,
      deviceName: msg.deviceName,
      activeApp: msg.activeApp || "finops",
      workflowStage: msg.workflowStage || 1,
      pingMs,
      lastSeen: Date.now(),
    });
    this.notifyListeners();
  }

  pruneStalePeers() {
    const now = Date.now();
    let changed = false;
    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > 8000) {
        this.peers.delete(id);
        changed = true;
      }
    }
    if (changed) this.notifyListeners();
  }

  async applyTeleportState(remoteState, fromDevice) {
    const prevState = this.getState();
    const nextState = {
      ...deepClone(INITIAL_OPERATIONAL_STATE),
      ...deepClone(remoteState),
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };
    this.writeStateToYMap(nextState, "teleport");
    this.resumeBriefing = `Beamed live from ${fromDevice} to Step ${nextState.workflowStage}/4 (${nextState.activeApp}).`;
    const diff = computeJsonDiff(prevState, nextState);
    await this.recordSnapshot(`Beamed from ${fromDevice}`, diff, nextState);
    if (typeof window !== "undefined" && nextState.scrollPosition) {
      requestAnimationFrame(() => {
        window.scrollTo({
          top: nextState.scrollPosition.y || 0,
          left: nextState.scrollPosition.x || 0,
          behavior: "smooth",
        });
      });
    }
    this.notifyListeners();
  }

  beamSession() {
    const state = this.getState();
    const payload = {
      type: "FORCE_TELEPORT",
      sessionId: this.sessionId,
      fromTabId: this.tabId,
      fromDevice: `${state.deviceMeta?.deviceName || "Desktop"} (${this.tabId})`,
      state,
    };

    if (this.channel) {
      try {
        this.channel.postMessage(payload);
      } catch {
        // Ignore
      }
    }
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
      } catch {
        // Ignore
      }
    }
  }

  connectWebSocket() {
    if (this.isOffline || typeof WebSocket === "undefined") return;
    try {
      const ws = new WebSocket(`${DEFAULT_WS_BASE}/ws/${this.sessionId}`);
      this.ws = ws;

      ws.onopen = () => {
        this.wsConnected = true;
        this.flushOfflineQueue();
        this.notifyListeners();
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "yjs-update" && Array.isArray(msg.update)) {
            Y.applyUpdate(this.ydoc, new Uint8Array(msg.update), "ws");
          } else if (
            msg.type === "FORCE_TELEPORT" &&
            msg.fromTabId !== this.tabId &&
            msg.state
          ) {
            this.applyTeleportState(msg.state, msg.fromDevice || "Remote Device");
          }
        } catch {
          // Ignore malformed relay messages
        }
      };

      ws.onerror = () => {
        this.wsConnected = false;
        this.notifyListeners();
      };

      ws.onclose = () => {
        this.wsConnected = false;
        this.ws = null;
        this.notifyListeners();
      };
    } catch {
      this.wsConnected = false;
    }
  }

  flushOfflineQueue() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    while (this.offlineQueue.length > 0) {
      const update = this.offlineQueue.shift();
      try {
        this.ws.send(JSON.stringify({ type: "yjs-update", update }));
      } catch {
        this.offlineQueue.unshift(update);
        break;
      }
    }
  }

  getState() {
    const base = deepClone(INITIAL_OPERATIONAL_STATE);
    for (const key of Object.keys(base)) {
      if (this.ymap.has(key)) {
        base[key] = deepClone(this.ymap.get(key));
      }
    }
    return base;
  }

  writeStateToYMap(nextState, origin = "local") {
    this.ydoc.transact(() => {
      for (const [key, value] of Object.entries(nextState)) {
        this.ymap.set(key, deepClone(value));
      }
    }, origin);
  }

  async updateState(partialOrUpdater, actionLabel = "State Update") {
    const prevState = this.getState();
    const patch =
      typeof partialOrUpdater === "function"
        ? partialOrUpdater(prevState)
        : partialOrUpdater;

    const currentMeta = detectDeviceMeta();
    const prevClock = prevState.vectorClock || {};
    const nextClock = {
      ...prevClock,
      [currentMeta.deviceId]: (prevClock[currentMeta.deviceId] || 0) + 1,
    };

    // Re-evaluate scratchpad formula if expression changed
    let nextScratchpad = patch.scratchpadFormula ?? prevState.scratchpadFormula;
    if (
      patch.scratchpadFormula &&
      patch.scratchpadFormula.expression !==
        prevState.scratchpadFormula?.expression
    ) {
      nextScratchpad = {
        ...prevState.scratchpadFormula,
        ...patch.scratchpadFormula,
        result: evaluateFormulaExpression(patch.scratchpadFormula.expression),
        editCount: (prevState.scratchpadFormula?.editCount || 0) + 1,
      };
    }

    const nextState = {
      ...prevState,
      ...patch,
      scratchpadFormula: nextScratchpad,
      deviceMeta: {
        ...currentMeta,
        lastActiveTimestamp: Date.now(),
      },
      vectorClock: nextClock,
    };

    this.writeStateToYMap(nextState, "local");

    const diff = computeJsonDiff(prevState, nextState);
    if (diff.changedKeys.length > 0) {
      await this.recordSnapshot(actionLabel, diff, nextState);
      if (this.encryptionEnabled) {
        try {
          this.latestEncryptedDelta = await encryptPayload(
            diff,
            this.passphrase
          );
          this.notifyListeners();
        } catch {
          // Ignore crypto errors in unsupported contexts
        }
      }
    }

    return nextState;
  }

  async setEncryptionEnabled(enabled) {
    this.encryptionEnabled = Boolean(enabled);
    if (this.encryptionEnabled) {
      const target = this.snapshots[0]?.diff || {
        state: this.getState(),
      };
      try {
        this.latestEncryptedDelta = await encryptPayload(
          target,
          this.passphrase
        );
      } catch {
        this.latestEncryptedDelta = null;
      }
    } else {
      this.latestEncryptedDelta = null;
    }
    this.notifyListeners();
  }

  async exportStateBundle() {
    const state = this.getState();
    if (this.encryptionEnabled) {
      const payload = await encryptPayload(state, this.passphrase);
      return {
        format: "statesync-v1",
        encrypted: true,
        exportedAt: new Date().toISOString(),
        payload,
      };
    }
    return {
      format: "statesync-v1",
      encrypted: false,
      exportedAt: new Date().toISOString(),
      state,
    };
  }

  async importStateBundle(bundle) {
    if (!bundle || bundle.format !== "statesync-v1") {
      throw new Error("Invalid .statesync file format");
    }

    let importedState = bundle.state;
    if (bundle.encrypted) {
      importedState = await decryptPayload(bundle.payload, this.passphrase);
    }

    if (!importedState || typeof importedState !== "object") {
      throw new Error("Corrupted .statesync payload");
    }

    const prevState = this.getState();
    const nextState = {
      ...deepClone(INITIAL_OPERATIONAL_STATE),
      ...deepClone(importedState),
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };

    this.writeStateToYMap(nextState, "import");
    this.resumeBriefing = this.generateSemanticBriefing(nextState);
    const diff = computeJsonDiff(prevState, nextState);
    await this.recordSnapshot("Imported .statesync File", diff, nextState);
    this.notifyListeners();
    return nextState;
  }

  async recordSnapshot(actionLabel, diff, stateSnapshot) {
    if (!this.dbPromise) return;
    const byteSize = new Blob([JSON.stringify(diff)]).size;
    const entry = {
      id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
      device: stateSnapshot.deviceMeta?.deviceName || "Desktop Browser",
      actionLabel,
      diff,
      byteSize,
      state: deepClone(stateSnapshot),
    };

    try {
      const db = await this.dbPromise;
      await db.put(SNAPSHOT_STORE, entry);
      await this.loadSnapshots();

      // Trim to 50 most recent snapshots
      if (this.snapshots.length > 50) {
        const toDelete = this.snapshots.slice(50);
        for (const old of toDelete) {
          await db.delete(SNAPSHOT_STORE, old.id);
        }
        this.snapshots = this.snapshots.slice(0, 50);
      }

      if (this.channel) {
        this.channel.postMessage({
          type: "snapshots-updated",
          sessionId: this.sessionId,
        });
      }
      this.notifyListeners();
    } catch {
      // Ignore IndexedDB quota/private-mode errors gracefully
    }
  }

  async loadSnapshots() {
    if (!this.dbPromise) return;
    try {
      const db = await this.dbPromise;
      const all = await db.getAllFromIndex(SNAPSHOT_STORE, "timestamp");
      this.snapshots = all.reverse();
    } catch {
      this.snapshots = [];
    }
  }

  async restoreSnapshot(snapshotId) {
    const target = this.snapshots.find((s) => s.id === snapshotId);
    if (!target) return;

    const prevState = this.getState();
    const restored = {
      ...deepClone(target.state),
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };

    this.writeStateToYMap(restored, "restore");
    const diff = computeJsonDiff(prevState, restored);
    await this.recordSnapshot(
      `Time-Travel: ${target.actionLabel}`,
      diff,
      restored
    );
  }

  scrubToSnapshot(snapshotId) {
    const target = this.snapshots.find((s) => s.id === snapshotId);
    if (!target) return;

    const replayed = {
      ...deepClone(target.state),
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };
    this.writeStateToYMap(replayed, "scrub");
    this.notifyListeners();
  }

  generateSemanticBriefing(prevState) {
    if (!prevState) return null;
    const device = prevState.deviceMeta?.deviceName || "Desktop Browser";
    const timeAgo = formatRelativeTime(prevState.deviceMeta?.lastActiveTimestamp);
    const stage = prevState.workflowStage || 1;
    const stageName = WORKFLOW_STAGES[stage] || "Workspace";
    const edits = prevState.scratchpadFormula?.editCount || 0;
    const role = prevState.role || "Admin";
    const modalPart = prevState.openModalId
      ? ` with modal "${prevState.openModalId}" open`
      : "";

    return `On ${device} ${timeAgo}, you were on Step ${stage}/4 (${stageName}) with ${edits} unsaved formula edit${edits === 1 ? "" : "s"} and ${role} View active${modalPart}.`;
  }

  dismissBriefing() {
    this.resumeBriefing = null;
    this.notifyListeners();
  }

  setSimulatedOffline(offline) {
    this.isOffline = Boolean(offline);
    if (this.isOffline) {
      if (this.ws) {
        this.ws.close();
        this.ws = null;
      }
      this.wsConnected = false;
    } else {
      this.connectWebSocket();
      if (this.offlineQueue.length > 0) {
        const state = this.getState();
        const hadOfflineEdits = this.offlineQueue.length > 0;
        this.recordSnapshot(
          `Offline Queue Merged (${this.offlineQueue.length} deltas)`,
          { changedKeys: ["offlineQueue"], before: {}, after: {} },
          state
        );
        if (hadOfflineEdits && !this.conflict) {
          this.injectConflict();
        }
      }
    }
    this.notifyListeners();
  }

  async triggerHardCrash() {
    const currentState = this.getState();
    const scrollPosition =
      typeof window !== "undefined"
        ? { x: Math.round(window.scrollX), y: Math.round(window.scrollY) }
        : currentState.scrollPosition;

    const crashState = {
      ...currentState,
      scrollPosition,
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };

    this.writeStateToYMap(crashState, "crash-capture");
    await this.recordSnapshot(
      "Pre-Crash State Capture",
      {
        changedKeys: ["scrollPosition"],
        before: currentState.scrollPosition,
        after: scrollPosition,
      },
      crashState
    );

    if (typeof window !== "undefined") {
      window.location.reload();
    }
  }

  injectConflict() {
    const currentState = this.getState();
    const localFormula = currentState.scratchpadFormula || {
      expression: "SUM(14200, 840) / 150",
      result: "100.27",
      editCount: 0,
    };
    const firstWidget = currentState.dashboardWidgets?.[0] || {
      id: "w-continuity",
      title: "State Continuity Health",
    };
    const localRole = currentState.role || "Admin";

    const remoteExpr = "MRR * 12 - Churn_Cost";
    const remoteTitle = `${firstWidget.title} (Q4 Live)`;
    const remoteRole = localRole === "Editor" ? "Admin" : "Editor";

    this.conflict = {
      id: `conf-${Date.now()}`,
      localDevice: "Laptop A (Local)",
      remoteDevice: "Tablet B (Remote)",
      widgetId: firstWidget.id,
      baseValue: {
        formula: {
          expression: INITIAL_OPERATIONAL_STATE.scratchpadFormula.expression,
          result: INITIAL_OPERATIONAL_STATE.scratchpadFormula.result,
          editCount: 0,
        },
        widgetTitle: INITIAL_OPERATIONAL_STATE.dashboardWidgets[0].title,
        role: INITIAL_OPERATIONAL_STATE.role,
      },
      localValue: {
        formula: deepClone(localFormula),
        widgetTitle: firstWidget.title,
        role: localRole,
      },
      remoteValue: {
        formula: {
          expression: remoteExpr,
          result: evaluateFormulaExpression(remoteExpr),
          editCount: (localFormula.editCount || 0) + 1,
        },
        widgetTitle: remoteTitle,
        role: remoteRole,
      },
      timestamp: Date.now(),
    };
    this.notifyListeners();
  }

  async resolveConflict(choice) {
    if (!this.conflict) return;
    const currentState = this.getState();
    const { localValue, remoteValue, widgetId } = this.conflict;

    let nextFormula = localValue.formula;
    let nextTitle = localValue.widgetTitle;
    let nextRole = localValue.role;
    let label = "Conflict Resolved (Keep Local)";

    if (choice === "remote") {
      nextFormula = remoteValue.formula;
      nextTitle = remoteValue.widgetTitle;
      nextRole = remoteValue.role;
      label = "Conflict Resolved (Accept Remote)";
    } else if (choice === "merge") {
      const useLocalFormula =
        (localValue.formula?.editCount || 0) >=
        (remoteValue.formula?.editCount || 0);
      nextFormula = useLocalFormula ? localValue.formula : remoteValue.formula;
      nextTitle = remoteValue.widgetTitle;
      nextRole = localValue.role;
      label = "Conflict Auto-Merged (CRDT)";
    } else if (choice && typeof choice === "object" && choice.selections) {
      const { formula, widgetTitle, role } = choice.selections;
      nextFormula =
        formula === "remote" ? remoteValue.formula : localValue.formula;
      nextTitle =
        widgetTitle === "remote"
          ? remoteValue.widgetTitle
          : localValue.widgetTitle;
      nextRole = role === "remote" ? remoteValue.role : localValue.role;
      label = "3-Way Field Merge Committed";
    }

    const nextWidgets = (currentState.dashboardWidgets || []).map((w) =>
      w.id === widgetId ? { ...w, title: nextTitle } : w
    );

    this.conflict = null;
    await this.updateState(
      {
        scratchpadFormula: nextFormula,
        dashboardWidgets: nextWidgets,
        role: nextRole,
      },
      label
    );
    this.notifyListeners();
  }

  async generateHandoffToken() {
    const fullState = this.getState();
    const origin = typeof window !== "undefined" ? window.location.origin : "";

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${DEFAULT_API_BASE}/api/handoff`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: fullState }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (res.ok) {
        const data = await res.json();
        return {
          token: data.token,
          url: `${origin}/handoff/${data.token}`,
          source: "relay",
        };
      }
    } catch {
      // Deterministic fallback below
    }

    // Strip heavy arrays/history/logs when falling back to URL base64 encoding
    const minimalFallbackState = {
      activeApp: fullState.activeApp,
      workflowStage: fullState.workflowStage,
      role: fullState.role,
      scratchpadFormula: fullState.scratchpadFormula,
      scrollPosition: fullState.scrollPosition,
      openModalId: fullState.openModalId,
    };
    const fallbackB64 = encodeStateBase64(minimalFallbackState);
    const token = generateCryptoToken(6);
    return {
      token,
      url: `${origin}/handoff/${token}?s=${fallbackB64}`,
      source: "local-fallback",
    };
  }

  async hydrateFromHandoff(token, encodedFallback) {
    let hydratedState = null;
    let source = "local-fallback";
    const normalizedToken = token ? token.trim().toUpperCase() : "";

    if (normalizedToken) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(
          `${DEFAULT_API_BASE}/api/handoff/${encodeURIComponent(normalizedToken)}`,
          {
            signal: controller.signal,
          }
        );
        clearTimeout(timeout);
        if (res.ok) {
          const data = await res.json();
          if (data?.state) {
            hydratedState = data.state;
            source = "relay";
          }
        }
      } catch {
        // Fallback to URL-encoded state
      }
    }

    if (!hydratedState && encodedFallback) {
      hydratedState = decodeStateBase64(encodedFallback);
      source = "url-base64";
    }

    if (!hydratedState) {
      return { ok: false, source: "none" };
    }

    const prevState = this.getState();
    const nextState = {
      ...deepClone(INITIAL_OPERATIONAL_STATE),
      ...deepClone(hydratedState),
      deviceMeta: {
        ...detectDeviceMeta(),
        lastActiveTimestamp: Date.now(),
      },
    };

    this.writeStateToYMap(nextState, "handoff");
    this.resumeBriefing = this.generateSemanticBriefing(nextState);
    const diff = computeJsonDiff(prevState, nextState);
    await this.recordSnapshot(
      `Handoff Hydrated (${token || "QR"})`,
      diff,
      nextState
    );
    this.notifyListeners();

    return { ok: true, source, state: nextState };
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners() {
    const snapshot = this.getSnapshotForHook();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getSnapshotForHook() {
    const currentState = this.getState();
    const selfPeer = {
      tabId: this.tabId,
      deviceId: currentState.deviceMeta?.deviceId || "dev-local",
      deviceName: currentState.deviceMeta?.deviceName || "This Tab",
      activeApp: currentState.activeApp || "finops",
      workflowStage: currentState.workflowStage || 1,
      pingMs: 0,
      isSelf: true,
    };
    const peerList = [selfPeer, ...Array.from(this.peers.values())];

    return {
      state: currentState,
      snapshots: this.snapshots,
      conflict: this.conflict,
      isOffline: this.isOffline,
      wsConnected: this.wsConnected,
      offlineQueueCount: this.offlineQueue.length,
      encryptionEnabled: this.encryptionEnabled,
      latestEncryptedDelta: this.latestEncryptedDelta,
      resumeBriefing: this.resumeBriefing,
      peers: peerList,
    };
  }
}

// Singleton cache per sessionId
const engineInstances = new Map();

export function getStateSyncEngine(sessionId = "default-studio") {
  if (!engineInstances.has(sessionId)) {
    engineInstances.set(sessionId, new StateSyncEngine(sessionId));
  }
  return engineInstances.get(sessionId);
}
