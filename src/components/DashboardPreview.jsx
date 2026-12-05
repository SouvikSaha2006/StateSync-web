import {
  Home,
  Layers,
  Camera,
  GitMerge,
  MonitorSmartphone,
  ShieldCheck,
  ScrollText,
  Sparkles,
  QrCode,
  Terminal,
  Settings,
  ChevronDown,
  ChevronRight,
  Search,
  Bell,
  CheckCircle2,
  Plus,
  MoreVertical,
  RefreshCw,
  Zap,
  WifiOff,
  History,
  FileDiff,
  SlidersHorizontal,
} from "lucide-react";

const SIDEBAR_ITEMS = [
  { label: "Home", icon: Home, active: true },
  { label: "Active Sessions", icon: Layers, badge: "3" },
  { label: "Snapshots", icon: Camera },
  { label: "Conflicts", icon: GitMerge, chevron: true },
  { label: "Devices", icon: MonitorSmartphone },
  { label: "Permissions", icon: ShieldCheck },
  { label: "Audit Log", icon: ScrollText },
];

const WORKFLOW_ITEMS = [
  { label: "Auto-Resume", icon: Sparkles },
  { label: "Handoff QR", icon: QrCode },
  { label: "DevTools", icon: Terminal },
  { label: "Settings", icon: Settings },
];

const ACTION_PILLS = [
  { label: "Sync Now", icon: RefreshCw, accent: true },
  { label: "QR Handoff", icon: QrCode },
  { label: "Simulate Crash", icon: Zap },
  { label: "Go Offline", icon: WifiOff },
  { label: "Time Travel", icon: History },
  { label: "Export Diff", icon: FileDiff },
];

const CONNECTED_DEVICES = [
  { name: "MacBook Pro (Chrome)", status: "Synced 2s ago" },
  { name: "iPad Air (Safari)", status: "Standby • Step 2" },
  { name: "Pixel 9 (Mobile)", status: "QR Ready" },
];

const RECENT_DELTAS = [
  {
    timestamp: "12:41:08.240",
    operation: "Formula Scratchpad Edit",
    payload: "248 B",
    status: "Synced",
    tone: "green",
  },
  {
    timestamp: "12:40:51.912",
    operation: "Offline Queue Merge",
    payload: "1.1 KB",
    status: "Resolved",
    tone: "amber",
  },
  {
    timestamp: "12:40:19.004",
    operation: "Modal & Scroll Capture",
    payload: "112 B",
    status: "Synced",
    tone: "green",
  },
  {
    timestamp: "12:39:44.671",
    operation: "Role Switch: Admin",
    payload: "64 B",
    status: "Synced",
    tone: "green",
  },
];

export default function DashboardPreview() {
  return (
    <div
      className="rounded-2xl overflow-hidden p-3 md:p-4"
      style={{
        background: "rgba(255, 255, 255, 0.4)",
        border: "1px solid rgba(255, 255, 255, 0.5)",
        boxShadow: "var(--shadow-dashboard)",
      }}
    >
      <div className="bg-background rounded-xl border border-border overflow-hidden text-[11px] select-none pointer-events-none font-body text-foreground">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-background">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-md bg-primary text-primary-foreground flex items-center justify-center font-semibold text-xs">
              S
            </div>
            <span className="font-semibold text-xs text-foreground">
              StateSync Studio
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          </div>

          <div className="hidden sm:flex items-center justify-between w-64 px-2.5 py-1 rounded-md border border-border bg-secondary/40 text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Search className="h-3 w-3" />
              <span>Search sessions, deltas...</span>
            </div>
            <kbd className="rounded border border-border bg-background px-1 py-0.5 text-[9px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-[10px] font-medium text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Sync Active • 12ms
            </span>
            <Bell className="h-3.5 w-3.5 text-muted-foreground" />
            <div className="h-6 w-6 rounded-full bg-accent/15 text-accent flex items-center justify-center font-semibold text-[10px]">
              SS
            </div>
          </div>
        </div>

        {/* Body: Sidebar + Main Content */}
        <div className="flex">
          {/* Sidebar */}
          <aside className="hidden md:flex flex-col w-40 shrink-0 border-r border-border bg-background p-2.5 justify-between">
            <div className="space-y-0.5">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-between px-2 py-1.5 rounded-md ${
                      item.active
                        ? "bg-secondary text-foreground font-medium"
                        : "text-muted-foreground"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="rounded-full bg-accent/15 text-accent px-1.5 py-0.5 text-[9px] font-semibold">
                        {item.badge}
                      </span>
                    )}
                    {item.chevron && (
                      <ChevronRight className="h-3 w-3 text-muted-foreground" />
                    )}
                  </div>
                );
              })}

              <div className="pt-3 pb-1 px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Workflows
              </div>
              {WORKFLOW_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md text-muted-foreground"
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 bg-secondary/30 p-4 space-y-3.5">
            {/* Greeting + Action Pills */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Welcome back — Resumed Step 2/4
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-[10px] text-muted-foreground">
                  <SlidersHorizontal className="h-3 w-3" />
                  Customize
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {ACTION_PILLS.map((pill) => {
                  const Icon = pill.icon;
                  return (
                    <span
                      key={pill.label}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium ${
                        pill.accent
                          ? "bg-accent text-accent-foreground"
                          : "border border-border bg-background text-foreground"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {pill.label}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Two Equal-Width Cards */}
            <div className="flex flex-col sm:flex-row gap-3">
              {/* Left Card: State Continuity Health */}
              <div className="flex-1 basis-0 rounded-xl border border-border bg-background p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">
                      State Continuity Health
                    </span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  </div>

                  <div className="mt-1.5 flex items-baseline gap-0.5">
                    <span className="text-2xl font-semibold tracking-tight text-foreground">
                      99
                    </span>
                    <span className="text-xs text-muted-foreground">.98%</span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                    <span className="text-muted-foreground">Last 30 Days</span>
                    <span className="font-medium text-emerald-600">
                      +14.2K Resumes
                    </span>
                    <span className="font-medium text-accent">0 Data Loss</span>
                  </div>
                </div>

                {/* Hand-crafted SVG Cubic Bézier Area Chart */}
                <div className="mt-2 h-20 w-full">
                  <svg
                    viewBox="0 0 300 80"
                    className="h-full w-full overflow-visible"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient
                        id="continuityAreaGrad"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="hsl(var(--accent))"
                          stopOpacity="0.15"
                        />
                        <stop
                          offset="100%"
                          stopColor="hsl(var(--accent))"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0 60 C 35 58, 55 34, 90 38 C 125 42, 145 20, 180 24 C 215 28, 240 10, 300 12 L 300 80 L 0 80 Z"
                      fill="url(#continuityAreaGrad)"
                    />
                    <path
                      d="M 0 60 C 35 58, 55 34, 90 38 C 125 42, 145 20, 180 24 C 215 28, 240 10, 300 12"
                      fill="none"
                      stroke="hsl(var(--accent))"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Right Card: Connected Devices */}
              <div className="flex-1 basis-0 rounded-xl border border-border bg-background p-3.5 flex flex-col">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-foreground">
                    Connected Devices
                  </span>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Plus className="h-3.5 w-3.5" />
                    <MoreVertical className="h-3.5 w-3.5" />
                  </div>
                </div>

                <div className="flex flex-col">
                  {CONNECTED_DEVICES.map((device) => (
                    <div
                      key={device.name}
                      className="py-3 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-foreground">
                        {device.name}
                      </span>
                      <span className="text-muted-foreground">
                        {device.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Table: Recent State Deltas */}
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-foreground">
                  Recent State Deltas
                </span>
                <span className="text-[10px] text-muted-foreground">
                  CRDT Vector Clock
                </span>
              </div>

              <div className="grid grid-cols-4 text-[10px] font-medium text-muted-foreground pb-1.5 border-b border-border">
                <span>Timestamp</span>
                <span>Operation</span>
                <span>Payload</span>
                <span className="text-right">Status</span>
              </div>

              <div className="divide-y divide-border/60">
                {RECENT_DELTAS.map((row) => (
                  <div
                    key={row.timestamp}
                    className="grid grid-cols-4 items-center py-1.5 text-[11px]"
                  >
                    <span className="text-muted-foreground font-mono text-[10px]">
                      {row.timestamp}
                    </span>
                    <span className="font-medium text-foreground truncate pr-2">
                      {row.operation}
                    </span>
                    <span className="text-muted-foreground">{row.payload}</span>
                    <div className="flex justify-end">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          row.tone === "green"
                            ? "bg-emerald-500/10 text-emerald-700"
                            : "bg-amber-500/10 text-amber-700"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
