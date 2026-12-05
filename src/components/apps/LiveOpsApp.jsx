import { useMemo } from "react";
import { Terminal, Search, SlidersHorizontal, Server } from "lucide-react";

const SYSTEM_LOGS = [
  {
    id: "log-101",
    ts: "12:44:01.102",
    level: "INFO",
    service: "crdt-engine",
    message: "Y.Doc compacted 14 deltas into IndexedDB snapshot (218 B)",
    meta: { rtt_ms: 0.4, vectorClock: { "dev-a1": 14 } },
  },
  {
    id: "log-102",
    ts: "12:44:05.884",
    level: "WARN",
    service: "ws-relay",
    message: "WebSocket heartbeat delayed; buffering outgoing deltas locally",
    meta: { bufferedDeltas: 2, fallback: "BroadcastChannel" },
  },
  {
    id: "log-103",
    ts: "12:44:12.419",
    level: "INFO",
    service: "zk-crypto",
    message: "AES-GCM 256-bit payload encrypted with 12-byte random IV",
    meta: { alg: "AES-GCM-256", pbkdf2Iterations: 100000 },
  },
  {
    id: "log-104",
    ts: "12:44:18.902",
    level: "INFO",
    service: "sync_latency",
    message: "Cross-tab BroadcastChannel sync completed in 0.2ms",
    meta: { channel: "statesync_tabs", peers: 2, sync_latency_ms: 0.2 },
  },
  {
    id: "log-105",
    ts: "12:44:27.015",
    level: "ERROR",
    service: "crdt-merge",
    message: "Concurrent write collision detected from Tablet B on scratchpad",
    meta: { conflictId: "conf-991", resolution: "pending-3way-merge" },
  },
  {
    id: "log-106",
    ts: "12:44:33.550",
    level: "INFO",
    service: "handoff-api",
    message: "Issued 6-char handoff token X9K2M4 with 15m SQLite TTL",
    meta: { ttlSeconds: 900, storage: "sqlite3" },
  },
];

const LEVELS = ["ALL", "INFO", "WARN", "ERROR"];

export default function LiveOpsApp({ state, updateState, canEdit }) {
  const opsState = state.opsState || {
    query: "",
    levelFilter: "ALL",
    selectedLogId: "log-104",
    splitRatio: 56,
  };

  const filteredLogs = useMemo(() => {
    const q = (opsState.query || "").trim().toLowerCase();
    return SYSTEM_LOGS.filter((log) => {
      if (
        opsState.levelFilter !== "ALL" &&
        log.level !== opsState.levelFilter
      ) {
        return false;
      }
      if (!q) return true;
      // Support simple OR search like "crdt OR sync_latency"
      const terms = q
        .split(/\s+or\s+/i)
        .map((t) => t.trim())
        .filter(Boolean);
      const haystack =
        `${log.service} ${log.message} ${log.level} ${log.id}`.toLowerCase();
      return terms.some((term) => haystack.includes(term));
    });
  }, [opsState.query, opsState.levelFilter]);

  const selectedLog =
    SYSTEM_LOGS.find((l) => l.id === opsState.selectedLogId) ||
    filteredLogs[0] ||
    SYSTEM_LOGS[0];

  const updateOps = (patch, label) => {
    updateState({ opsState: { ...opsState, ...patch } }, label);
  };

  return (
    <div className="space-y-5">
      {/* Header + Live Query Bar */}
      <div className="rounded-2xl border border-border bg-secondary/20 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center shrink-0">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl tracking-tight text-foreground">
                Live Ops <span className="italic">Console</span>
              </h2>
              <p className="text-xs text-muted-foreground">
                Filterable system logs, resizable split-pane, and live query
                bar — all persisted per keystroke.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() =>
                  updateOps({ levelFilter: lvl }, `Ops Filter: ${lvl}`)
                }
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  opsState.levelFilter === lvl
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Live Query Bar + Split Ratio Control */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              disabled={!canEdit}
              value={opsState.query || ""}
              onChange={(e) =>
                updateOps({ query: e.target.value }, "Ops Query Edit")
              }
              placeholder="Filter logs (e.g. crdt OR sync_latency)..."
              className="w-full rounded-xl border border-border bg-background pl-10 pr-4 py-2 text-xs font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
            />
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-muted-foreground whitespace-nowrap">
              Split {opsState.splitRatio || 56}%
            </span>
            <input
              type="range"
              min={35}
              max={75}
              value={opsState.splitRatio || 56}
              onChange={(e) =>
                updateOps(
                  { splitRatio: Number(e.target.value) },
                  `Resize Split Pane (${e.target.value}%)`
                )
              }
              aria-label="Resize split pane"
              className="w-24 accent-accent cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Resizable Split-Pane View */}
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Left Pane: Log Stream */}
        <div
          style={{ flexBasis: `${opsState.splitRatio || 56}%` }}
          className="rounded-2xl border border-border bg-background overflow-hidden flex-1"
        >
          <div className="px-4 py-2.5 border-b border-border bg-secondary/30 flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              System Event Stream ({filteredLogs.length})
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              Live Tail
            </span>
          </div>

          <div className="divide-y divide-border">
            {filteredLogs.map((log) => {
              const isSelected = selectedLog?.id === log.id;
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() =>
                    updateOps(
                      { selectedLogId: log.id },
                      `Select Log ${log.id}`
                    )
                  }
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors ${
                    isSelected ? "bg-accent/5" : "hover:bg-secondary/30"
                  }`}
                >
                  <span
                    className={`mt-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold shrink-0 ${
                      log.level === "ERROR"
                        ? "bg-amber-500/15 text-amber-800"
                        : log.level === "WARN"
                          ? "bg-amber-500/10 text-amber-700"
                          : "bg-emerald-500/10 text-emerald-700"
                    }`}
                  >
                    {log.level}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-foreground">
                        {log.service}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {log.ts}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground truncate">
                      {log.message}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Pane: Selected Log Detail Inspector */}
        <div
          style={{ flexBasis: `${100 - (opsState.splitRatio || 56)}%` }}
          className="rounded-2xl border border-border bg-background p-5 space-y-4 flex-1"
        >
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold text-foreground">
                Log Inspector • {selectedLog?.id}
              </span>
            </div>
            <span className="font-mono text-[11px] text-muted-foreground">
              {selectedLog?.ts}
            </span>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Message
            </div>
            <p className="text-sm text-foreground leading-relaxed">
              {selectedLog?.message}
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
              Structured Metadata
            </div>
            <pre className="rounded-xl border border-border bg-secondary/30 p-3.5 text-xs font-mono text-foreground overflow-x-auto">
              {JSON.stringify(selectedLog?.meta || {}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
