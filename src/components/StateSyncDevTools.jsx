import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Terminal,
  History,
  FileDiff,
  Zap,
  Wifi,
  WifiOff,
  GitMerge,
  ChevronDown,
  ChevronUp,
  X,
  Database,
  Radio,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const TABS = [
  { id: "scrubber", label: "Time-Travel Scrubber", icon: History },
  { id: "inspector", label: "Live Delta Inspector", icon: FileDiff },
  { id: "chaos", label: "Chaos Simulator", icon: Zap },
];

export default function StateSyncDevTools({
  open,
  onOpen,
  onClose,
  state,
  snapshots,
  scrubToSnapshot,
  restoreSnapshot,
  isOffline,
  wsConnected,
  offlineQueueCount,
  encryptionEnabled,
  latestEncryptedDelta,
  setEncryptionEnabled,
  setSimulatedOffline,
  triggerHardCrash,
  injectConflict,
}) {
  const [activeTab, setActiveTab] = useState("scrubber");
  const [minimized, setMinimized] = useState(false);
  const [crashing, setCrashing] = useState(false);

  // Chronological order: oldest (0) -> newest (length - 1)
  const timeline = useMemo(() => [...(snapshots || [])].reverse(), [snapshots]);
  const [manualScrubIndex, setManualScrubIndex] = useState(null);

  const maxIndex = Math.max(0, timeline.length - 1);
  const scrubIndex =
    manualScrubIndex === null ? maxIndex : Math.min(manualScrubIndex, maxIndex);

  const activeSnap = timeline[scrubIndex] || null;
  const latestSnap = snapshots?.[0] || null;

  const handleScrubChange = (e) => {
    const idx = Number(e.target.value);
    setManualScrubIndex(idx);
    const target = timeline[idx];
    if (target && scrubToSnapshot) {
      scrubToSnapshot(target.id);
    }
  };

  const handleSimulateCrash = () => {
    setCrashing(true);
    setTimeout(() => {
      triggerHardCrash();
    }, 650);
  };

  return (
    <>
      {/* Realistic Hard Crash Overlay */}
      <AnimatePresence>
        {crashing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-foreground text-background p-6 font-mono text-center"
          >
            <AlertTriangle className="h-10 w-10 text-amber-400 mb-3" />
            <div className="text-lg font-semibold tracking-tight">
              ERR_PROCESS_TERMINATED (SIGKILL)
            </div>
            <p className="mt-2 text-xs opacity-80 max-w-md">
              Capturing final scroll depth, open modals, and Yjs CRDT vector
              clock to IndexedDB before hard browser reload...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed Floating Pill Bar (Bottom-Right) */}
      <AnimatePresence>
        {!open && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={onOpen}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") onOpen?.();
            }}
            className="fixed bottom-4 right-6 z-40 rounded-full bg-foreground text-background px-4 py-2 shadow-lg flex items-center gap-3 text-xs cursor-pointer hover:bg-foreground/95 transition-colors font-body"
          >
            <span className="inline-flex items-center gap-1.5 font-semibold whitespace-nowrap">
              <Terminal className="h-3.5 w-3.5 text-accent" />
              <span>&gt;_ StateSync DevTools</span>
            </span>

            <span className="h-3 w-px bg-background/20" />

            <span className="font-mono text-[11px] text-background/80 whitespace-nowrap">
              Frame {timeline.length ? scrubIndex + 1 : 0}/{timeline.length}
            </span>

            <span
              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap ${
                encryptionEnabled
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-background/10 text-background/75"
              }`}
            >
              ZK: {encryptionEnabled ? "ON" : "OFF"}
            </span>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSimulateCrash();
              }}
              className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 px-2.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap"
            >
              <Zap className="h-3 w-3" />
              <span>Simulate Crash</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Docked Collapsible Drawer */}
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label="StateSync DevTools"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background/95 backdrop-blur-md shadow-[0_-16px_48px_-12px_rgba(0,0,0,0.1)] font-body"
          >
            <div className="max-w-7xl mx-auto px-4 md:px-8">
              {/* Drawer Header & Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                    <Terminal className="h-4 w-4 text-accent" />
                    <span>StateSync DevTools</span>
                  </div>

                  <div className="flex items-center gap-1 rounded-full border border-border bg-secondary/40 p-0.5">
                    {TABS.map((tab) => {
                      const Icon = tab.icon;
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(tab.id);
                            setMinimized(false);
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-3 w-3 text-accent" />
                          <span className="hidden sm:inline">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEncryptionEnabled(!encryptionEnabled)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      encryptionEnabled
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                        : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {encryptionEnabled ? (
                      <ShieldCheck className="h-3.5 w-3.5" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden md:inline">
                      {encryptionEnabled ? "ZK AES-GCM: ON" : "ZK Encryption: OFF"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMinimized((m) => !m)}
                    aria-label={minimized ? "Expand DevTools" : "Minimize DevTools"}
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    {minimized ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close DevTools"
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Drawer Body */}
              {!minimized && (
                <div className="py-4 max-h-72 overflow-y-auto">
                  {/* Tab 1: Time-Travel Scrubber */}
                  {activeTab === "scrubber" && (
                    <div className="space-y-4">
                      {timeline.length === 0 ? (
                        <div className="text-xs text-muted-foreground py-4 text-center">
                          No snapshots recorded yet. Edit a formula, switch steps, or open a widget to start recording.
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-semibold text-foreground">
                                {activeSnap?.actionLabel || "Snapshot"}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {activeSnap
                                  ? `${new Date(activeSnap.timestamp).toLocaleTimeString()} • ${activeSnap.device} • ${activeSnap.byteSize} bytes`
                                  : "—"}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="rounded-full border border-border bg-secondary/40 px-2.5 py-1 font-mono text-[11px] text-foreground">
                                Frame {scrubIndex + 1} / {timeline.length}
                              </span>
                              {activeSnap && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  className="h-7 rounded-full text-[11px] gap-1"
                                  onClick={() => restoreSnapshot(activeSnap.id)}
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Commit Snapshot
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                              Oldest
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={Math.max(0, timeline.length - 1)}
                              value={scrubIndex}
                              onChange={handleScrubChange}
                              aria-label="Time-travel snapshot scrubber"
                              className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-secondary accent-accent"
                            />
                            <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                              Latest
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Tab 2: Live Delta Inspector */}
                  {activeTab === "inspector" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-2 rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {encryptionEnabled
                              ? "Zero-Knowledge Encrypted Payload (AES-GCM 256)"
                              : "Latest State Mutation Diff"}
                          </span>
                          <span className="font-mono text-[11px] text-accent">
                            {latestSnap ? `${latestSnap.byteSize} bytes` : "0 bytes"}
                          </span>
                        </div>
                        {encryptionEnabled && latestEncryptedDelta ? (
                          <div className="space-y-1.5 text-[11px] font-mono">
                            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-emerald-800 break-all">
                              <span className="font-semibold">iv:</span>{" "}
                              {latestEncryptedDelta.iv}
                            </div>
                            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-emerald-800 break-all max-h-28 overflow-y-auto">
                              <span className="font-semibold">ciphertext:</span>{" "}
                              {latestEncryptedDelta.ciphertext}
                            </div>
                          </div>
                        ) : (
                          <pre className="text-[11px] font-mono text-foreground overflow-x-auto max-h-40">
                            {JSON.stringify(
                              latestSnap?.diff || { changedKeys: [] },
                              null,
                              2
                            )}
                          </pre>
                        )}
                      </div>

                      <div className="space-y-3">
                        <div className="rounded-xl border border-border bg-secondary/20 p-3 space-y-2">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Storage Engine Status
                          </div>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <Database className="h-3.5 w-3.5 text-emerald-600" />
                                IndexedDB
                              </span>
                              <span className="text-emerald-700 font-medium">
                                Active
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <Radio className="h-3.5 w-3.5 text-emerald-600" />
                                BroadcastChannel
                              </span>
                              <span className="text-emerald-700 font-medium">
                                0ms Sync
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                <Wifi className="h-3.5 w-3.5 text-accent" />
                                WebSocket Relay
                              </span>
                              <span className="text-foreground font-medium">
                                {isOffline
                                  ? "Paused"
                                  : wsConnected
                                    ? "Connected"
                                    : "Fallback"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-xl border border-border bg-secondary/20 p-3">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                            Vector Clock
                          </div>
                          <pre className="text-[10px] font-mono text-foreground overflow-x-auto">
                            {JSON.stringify(state?.vectorClock || {}, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 3: One-Click Chaos Simulator */}
                  {activeTab === "chaos" && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setSimulatedOffline(!isOffline)}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          isOffline
                            ? "border-amber-500/40 bg-amber-500/10"
                            : "border-border bg-secondary/20 hover:bg-secondary/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          {isOffline ? (
                            <Wifi className="h-4 w-4 text-emerald-700" />
                          ) : (
                            <WifiOff className="h-4 w-4 text-amber-600" />
                          )}
                          <span className="rounded-full bg-background border border-border px-2 py-0.5 font-mono text-[10px] text-foreground">
                            {offlineQueueCount} pending
                          </span>
                        </div>
                        <div className="mt-2.5 text-xs font-semibold text-foreground">
                          {isOffline ? "Reconnect Network" : "Toggle Offline Mode"}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Cuts WebSocket sync and queues local CRDT deltas until
                          reconnected.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={handleSimulateCrash}
                        className="rounded-xl border border-border bg-secondary/20 hover:bg-secondary/40 p-4 text-left transition-all"
                      >
                        <Zap className="h-4 w-4 text-amber-600" />
                        <div className="mt-2.5 text-xs font-semibold text-foreground">
                          Simulate Hard Crash
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Flashes crash overlay, forces hard reload, and proves
                          full state reconstruction.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={injectConflict}
                        className="rounded-xl border border-border bg-secondary/20 hover:bg-secondary/40 p-4 text-left transition-all"
                      >
                        <GitMerge className="h-4 w-4 text-accent" />
                        <div className="mt-2.5 text-xs font-semibold text-foreground">
                          Inject Multi-Device Conflict
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Simulates concurrent Tablet B edit to pop open the
                          Conflict Resolver.
                        </p>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
