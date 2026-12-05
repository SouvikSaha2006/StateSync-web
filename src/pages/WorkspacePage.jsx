import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wifi,
  WifiOff,
  QrCode,
  Terminal,
  Sparkles,
  CheckCircle2,
  Database,
  Sliders,
  Calculator,
  Rocket,
  RotateCcw,
  Lock,
  X,
  BarChart3,
  TrendingUp,
  Activity,
  ChevronRight,
  Clock,
  Download,
  UploadCloud,
  Scale,
  LayoutDashboard,
  BookOpen,
  Radio,
  Send,
  Check,
} from "lucide-react";
import {
  useStateSync,
  WORKFLOW_STAGES,
  ROLES,
  FORMULA_VARIABLES,
} from "@/lib/statesync";
import { Button } from "@/components/ui/button";
import ConflictModal from "@/components/ConflictModal";
import HandoffModal from "@/components/HandoffModal";
import StateSyncDevTools from "@/components/StateSyncDevTools";
import LegalReviewerApp from "@/components/apps/LegalReviewerApp";
import LiveOpsApp from "@/components/apps/LiveOpsApp";
import JudgeDemoPill from "@/components/JudgeDemoPill";

const ENTERPRISE_APPS = [
  { id: "finops", label: "FinOps Dashboard", icon: LayoutDashboard },
  { id: "legal", label: "Legal Contract Reviewer", icon: Scale },
  { id: "ops", label: "Live Ops Console", icon: Terminal },
];

const STEP_ICONS = {
  1: Database,
  2: Sliders,
  3: Calculator,
  4: Rocket,
};

const DATA_SOURCES = [
  {
    id: "src-stripe",
    name: "Stripe Billing Stream",
    status: "Connected • 14.2K MRR",
    latency: "18ms",
  },
  {
    id: "src-postgres",
    name: "Analytics Warehouse (PG)",
    status: "Synced • 420 Seats",
    latency: "24ms",
  },
  {
    id: "src-crdt",
    name: "Local IndexedDB CRDT",
    status: "Primary Durable Store",
    latency: "0.4ms",
  },
];

function WidgetChartGlyph({ chartType }) {
  if (chartType === "bar") return <BarChart3 className="h-4 w-4 text-accent" />;
  if (chartType === "line") return <Activity className="h-4 w-4 text-accent" />;
  return <TrendingUp className="h-4 w-4 text-accent" />;
}

export default function WorkspacePage() {
  const [searchParams] = useSearchParams();
  const isDemo = searchParams.get("demo") === "true";

  const {
    state,
    updateState,
    snapshots,
    restoreSnapshot,
    scrubToSnapshot,
    conflict,
    resolveConflict,
    isOffline,
    wsConnected,
    offlineQueueCount,
    encryptionEnabled,
    latestEncryptedDelta,
    peers,
    beamSession,
    setEncryptionEnabled,
    exportStateBundle,
    importStateBundle,
    setSimulatedOffline,
    triggerHardCrash,
    injectConflict,
    resumeBriefing,
    dismissBriefing,
    generateHandoffToken,
    isReady,
  } = useStateSync("default-studio");

  // Collapsed by default
  const [devToolsOpen, setDevToolsOpen] = useState(false);
  const [judgePillVisible, setJudgePillVisible] = useState(isDemo);
  const [handoffModalOpen, setHandoffModalOpen] = useState(false);
  const [handoffData, setHandoffData] = useState(null);
  const [publishedToast, setPublishedToast] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [importError, setImportError] = useState(null);
  const [beamed, setBeamed] = useState(false);

  const dragCounter = useRef(0);
  const scrollContainerRef = useRef(null);
  const hasRestoredScroll = useRef(false);

  const canEdit = state.role === "Editor" || state.role === "Admin";
  const isAdmin = state.role === "Admin";
  const activeApp = state.activeApp || "finops";
  const activeAppLabel =
    ENTERPRISE_APPS.find((a) => a.id === activeApp)?.label || "FinOps Dashboard";

  // Restore scroll position inside the main scrollable canvas once engine is ready
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (isReady && el && !hasRestoredScroll.current) {
      hasRestoredScroll.current = true;
      const y = state.scrollPosition?.y || 0;
      const x = state.scrollPosition?.x || 0;
      if (y > 0 || x > 0) {
        requestAnimationFrame(() => {
          el.scrollTo({ top: y, left: x, behavior: "instant" });
        });
      }
    }
  }, [isReady, state.scrollPosition]);

  // Capture scroll position on the main scrollable canvas (debounced 150ms)
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!isReady || !el) return;
    let timer = null;

    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        const nextX = Math.round(el.scrollLeft);
        const nextY = Math.round(el.scrollTop);
        if (
          nextY !== (state.scrollPosition?.y || 0) ||
          nextX !== (state.scrollPosition?.x || 0)
        ) {
          updateState(
            { scrollPosition: { x: nextX, y: nextY } },
            `Scroll Capture (${nextY}px)`
          );
        }
      }, 150);
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [isReady, state.scrollPosition, updateState]);

  const handleOpenHandoff = async () => {
    const data = await generateHandoffToken();
    setHandoffData(data);
    setHandoffModalOpen(true);
  };

  const handleBeam = () => {
    beamSession();
    setBeamed(true);
    setTimeout(() => setBeamed(false), 1800);
  };

  const handleExportStateSync = async () => {
    const bundle = await exportStateBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `statesync-session-${Date.now()}.statesync`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    dragCounter.current += 1;
    if (e.dataTransfer?.types?.includes("Files")) {
      setIsDraggingFile(true);
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setIsDraggingFile(false);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    dragCounter.current = 0;
    setIsDraggingFile(false);
    setImportError(null);

    const file = e.dataTransfer?.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const bundle = JSON.parse(text);
      const hydrated = await importStateBundle(bundle);
      const el = scrollContainerRef.current;
      if (el && hydrated?.scrollPosition) {
        requestAnimationFrame(() => {
          el.scrollTo({
            top: hydrated.scrollPosition.y || 0,
            left: hydrated.scrollPosition.x || 0,
            behavior: "instant",
          });
        });
      }
    } catch (err) {
      setImportError(
        err?.message || "Failed to hydrate .statesync file. Check format."
      );
      setTimeout(() => setImportError(null), 4000);
    }
  };

  const inspectedWidget = (state.dashboardWidgets || []).find(
    (w) => state.openModalId === `widget-${w.id}`
  );

  const handleSelectWidget = (widget) => {
    updateState(
      {
        selectedWidgetId: widget.id,
        openModalId: `widget-${widget.id}`,
      },
      `Open Inspector: ${widget.title}`
    );
  };

  const handleCloseInspector = () => {
    updateState({ openModalId: null }, "Close Widget Inspector");
  };

  const handleUpdateWidget = (widgetId, patch) => {
    if (!canEdit) return;
    const nextWidgets = (state.dashboardWidgets || []).map((w) =>
      w.id === widgetId ? { ...w, ...patch } : w
    );
    updateState({ dashboardWidgets: nextWidgets }, "Update Widget Config");
  };

  const handleFormulaChange = (expr) => {
    if (!canEdit) return;
    updateState(
      {
        scratchpadFormula: {
          ...state.scratchpadFormula,
          expression: expr,
        },
      },
      "Formula Scratchpad Edit"
    );
  };

  const handlePublish = () => {
    if (!isAdmin) return;
    updateState({ workflowStage: 4 }, "Published Studio Snapshot");
    setPublishedToast(true);
    setTimeout(() => setPublishedToast(false), 2600);
  };

  const cardClass =
    "bg-background rounded-xl border border-border/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5";

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      className="h-screen flex overflow-hidden bg-secondary/40 text-foreground font-body relative"
    >
      {/* Global Drag-and-Drop .statesync Overlay */}
      <AnimatePresence>
        {isDraggingFile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-md p-6"
          >
            <div className="w-full max-w-lg rounded-3xl border-2 border-dashed border-accent bg-accent/5 p-10 text-center space-y-3 shadow-2xl">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-accent text-accent-foreground flex items-center justify-center">
                <UploadCloud className="h-7 w-7" />
              </div>
              <h2 className="font-display text-3xl text-foreground">
                Drop <span className="italic">.statesync</span> File
              </h2>
              <p className="text-xs text-muted-foreground">
                Instantly hydrate workspace app, scroll position, open modals,
                unsaved edits, and role permissions.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-background border-r border-border flex-col justify-between p-4">
        <div className="space-y-6">
          {/* Top Brand + Sync Status */}
          <div className="space-y-3">
            <Link
              to="/"
              className="inline-flex items-center text-lg font-semibold tracking-tight text-foreground hover:opacity-80 transition-opacity whitespace-nowrap"
            >
              ✦ StateSync
            </Link>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                  isOffline
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-700"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"
                }`}
              >
                {isOffline ? (
                  <>
                    <WifiOff className="h-3 w-3" />
                    <span>Offline • Queuing</span>
                  </>
                ) : (
                  <>
                    <Wifi className="h-3 w-3" />
                    <span>
                      Synced • {wsConnected ? "WS + 12ms" : "12ms"}
                    </span>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* WORKSPACES */}
          <div className="space-y-1.5">
            <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              WORKSPACES
            </div>
            <nav className="space-y-1">
              {ENTERPRISE_APPS.map((app) => {
                const Icon = app.icon;
                const isSelected = activeApp === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() =>
                      updateState(
                        { activeApp: app.id, openModalId: null },
                        `Switch App -> ${app.label}`
                      )
                    }
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-xs transition-colors text-left ${
                      isSelected
                        ? "bg-accent/10 text-accent font-medium rounded-lg"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{app.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* PLATFORM */}
          <div className="space-y-1.5">
            <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              PLATFORM
            </div>
            <nav className="space-y-1">
              <Link
                to="/analytics"
                className="flex items-center gap-2.5 px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
              >
                <BarChart3 className="h-4 w-4 shrink-0" />
                <span>Analytics & ROI</span>
              </Link>
              <Link
                to="/docs"
                className="flex items-center gap-2.5 px-2.5 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>SDK Docs</span>
              </Link>
            </nav>
          </div>
        </div>

        {/* Bottom: Compact Connected Devices Card */}
        <div className="rounded-xl border border-border bg-secondary/30 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
              <Radio className="h-3.5 w-3.5 text-accent" />
              Connected Devices
            </span>
            <span className="rounded-full bg-background border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {peers.length}
            </span>
          </div>

          <div className="space-y-1.5 max-h-28 overflow-y-auto">
            {peers.map((peer) => (
              <div
                key={peer.tabId}
                className="flex items-center justify-between text-[11px] rounded-lg bg-background border border-border/60 px-2.5 py-1.5"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-medium text-foreground truncate">
                    {peer.isSelf ? "This Tab" : peer.deviceName}
                  </span>
                </div>
                <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                  {peer.pingMs}ms
                </span>
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full h-7 rounded-lg text-[11px] gap-1.5"
            onClick={handleBeam}
          >
            {beamed ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span>Beamed!</span>
              </>
            ) : (
              <>
                <Send className="h-3 w-3 text-accent" />
                <span>Beam Session</span>
              </>
            )}
          </Button>
        </div>
      </aside>

      {/* Right Column: Slim Header + Scrollable Canvas */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Slim Single-Row Top Header */}
        <header className="h-14 bg-background/80 backdrop-blur-md border-b border-border px-4 md:px-6 flex items-center justify-between gap-3 shrink-0">
          {/* Left: Current Workspace Title + Breadcrumb Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="lg:hidden text-base font-semibold tracking-tight text-foreground whitespace-nowrap"
            >
              ✦
            </Link>
            <h1 className="font-display text-2xl tracking-tight text-foreground whitespace-nowrap truncate">
              {activeAppLabel}
            </h1>
            <span className="hidden sm:inline-flex items-center rounded-full border border-border bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground whitespace-nowrap">
              Step {state.workflowStage} of 4
            </span>
          </div>

          {/* Right: Role Segmented Control + Export + Handoff QR */}
          <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
            {/* Mobile App Switcher */}
            <select
              aria-label="Switch workspace app"
              value={activeApp}
              onChange={(e) =>
                updateState(
                  { activeApp: e.target.value, openModalId: null },
                  `Switch App -> ${e.target.value}`
                )
              }
              className="lg:hidden rounded-full border border-border bg-background px-2.5 py-1 text-xs text-foreground"
            >
              {ENTERPRISE_APPS.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.label}
                </option>
              ))}
            </select>

            <div
              className="hidden md:flex items-center rounded-full border border-border bg-secondary/50 p-0.5"
              role="group"
              aria-label="Role permissions"
            >
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() =>
                    updateState({ role: r }, `Role Switch: ${r}`)
                  }
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    state.role === r
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-full gap-1.5 text-xs whitespace-nowrap"
              onClick={handleExportStateSync}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export .statesync</span>
            </Button>

            <Button
              type="button"
              size="sm"
              className="h-8 rounded-full gap-1.5 text-xs whitespace-nowrap"
              onClick={handleOpenHandoff}
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Handoff QR</span>
            </Button>
          </div>
        </header>

        {/* Main Scrollable Canvas */}
        <main
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 pb-24"
        >
          {importError && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800">
              {importError}
            </div>
          )}

          {/* Semantic Resume Briefing Banner */}
          <AnimatePresence>
            {resumeBriefing && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
                className="rounded-xl border border-accent/30 bg-background shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="h-8 w-8 shrink-0 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                      Resumed Session
                    </div>
                    <p className="mt-0.5 text-xs md:text-sm text-foreground leading-relaxed">
                      On{" "}
                      <span className="font-medium">
                        {state.deviceMeta?.deviceName || "Desktop"}
                      </span>
                      , you were in{" "}
                      <span className="font-medium">{activeAppLabel}</span> (Step{" "}
                      {state.workflowStage}/4) with{" "}
                      <span className="font-medium">
                        {state.scratchpadFormula?.editCount || 0} unsaved edits
                      </span>
                      , <span className="font-medium">{state.role}</span>{" "}
                      permissions, and scroll restored to{" "}
                      <span className="font-medium">
                        {state.scrollPosition?.y || 0}px
                      </span>
                      .
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 rounded-full text-xs"
                    onClick={() => {
                      setDevToolsOpen(true);
                      dismissBriefing();
                    }}
                  >
                    Inspect Diff
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 rounded-full text-xs"
                    onClick={dismissBriefing}
                  >
                    Continue Working
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!canEdit && (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs text-muted-foreground shadow-sm">
              <Lock className="h-3.5 w-3.5" />
              <span>
                Viewer Mode (Read-Only) — Switch to Editor or Admin to mutate
              </span>
            </div>
          )}

          {/* App 1: FinOps Dashboard */}
          {activeApp === "finops" && (
            <>
              {/* Compact 4-Stage Workflow Stepper */}
              <section
                aria-label="Dashboard Builder Workflow"
                className="bg-background rounded-xl border border-border/80 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-2.5"
              >
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((stepNum) => {
                    const Icon = STEP_ICONS[stepNum];
                    const isActive = state.workflowStage === stepNum;
                    const isCompleted = state.workflowStage > stepNum;
                    return (
                      <button
                        key={stepNum}
                        type="button"
                        onClick={() =>
                          updateState(
                            { workflowStage: stepNum },
                            `Workflow Stage -> ${stepNum}/4 (${WORKFLOW_STAGES[stepNum]})`
                          )
                        }
                        className={`flex items-center gap-2.5 rounded-lg border py-2.5 px-4 text-left transition-all ${
                          isActive
                            ? "border-accent bg-accent/5"
                            : "border-border/60 bg-background hover:bg-secondary/40"
                        }`}
                      >
                        <div
                          className={`h-7 w-7 shrink-0 rounded-md flex items-center justify-center text-xs font-semibold ${
                            isActive
                              ? "bg-accent text-accent-foreground"
                              : isCompleted
                                ? "bg-emerald-500/10 text-emerald-700"
                                : "bg-secondary text-muted-foreground"
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <Icon className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            Step {stepNum}
                          </div>
                          <div className="text-xs font-semibold text-foreground truncate">
                            {WORKFLOW_STAGES[stepNum]}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Interactive Analytics Widgets (Above the fold) */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      Interactive Analytics Widgets
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Click any widget to open its crash-persistent Inspector
                      Modal.
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {state.dashboardWidgets?.length || 0} configured
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(state.dashboardWidgets || []).map((widget) => {
                    const isSelected = state.selectedWidgetId === widget.id;
                    return (
                      <button
                        key={widget.id}
                        type="button"
                        onClick={() => handleSelectWidget(widget)}
                        className={`group text-left bg-background rounded-xl border shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-5 transition-all hover:shadow-md ${
                          isSelected
                            ? "border-accent ring-2 ring-accent/20"
                            : "border-border/80"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                            {widget.metric}
                          </span>
                          <WidgetChartGlyph chartType={widget.chartType} />
                        </div>

                        <div className="mt-2.5 text-3xl font-semibold tracking-tight text-foreground">
                          {widget.value}
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm font-medium text-foreground">
                            {widget.title}
                          </span>
                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Live Formula Scratchpad & Operational Notes */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={`${cardClass} space-y-4`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        Live Formula Scratchpad
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Keystroke-level CRDT persistence — no Save button
                        required.
                      </p>
                    </div>
                    <span className="rounded-full bg-accent/10 text-accent px-2.5 py-1 text-[11px] font-medium">
                      {state.scratchpadFormula?.editCount || 0} edits
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="formula-input"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Expression
                    </label>
                    <input
                      id="formula-input"
                      type="text"
                      disabled={!canEdit}
                      value={state.scratchpadFormula?.expression || ""}
                      onChange={(e) => handleFormulaChange(e.target.value)}
                      placeholder="e.g. MRR * 12 - Churn_Cost"
                      className="w-full rounded-xl border border-border bg-secondary/30 px-3.5 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {Object.entries(FORMULA_VARIABLES).map(([name, val]) => (
                      <button
                        key={name}
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          handleFormulaChange(
                            `${state.scratchpadFormula?.expression || ""} + ${name}`.replace(
                              /^\s*\+\s*/,
                              ""
                            )
                          )
                        }
                        className="rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-[11px] font-mono text-foreground hover:bg-secondary disabled:opacity-50"
                      >
                        {name}: {val}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-border bg-secondary/30 p-3 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      Live Evaluated Projection
                    </span>
                    <span className="text-xl font-semibold font-mono text-accent">
                      {state.scratchpadFormula?.result ?? "—"}
                    </span>
                  </div>
                </div>

                <div className={`${cardClass} space-y-4 flex flex-col`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">
                        Operational Notes & Runbook
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Survives hard crashes, offline gaps, and device
                        handoffs.
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      Auto-synced
                    </span>
                  </div>

                  <textarea
                    disabled={!canEdit}
                    value={state.unsavedNotes || ""}
                    onChange={(e) =>
                      updateState(
                        { unsavedNotes: e.target.value },
                        "Update Operational Notes"
                      )
                    }
                    rows={5}
                    placeholder="Write incident notes, Q4 projections, or deployment checklist..."
                    className="flex-1 w-full rounded-xl border border-border bg-secondary/30 p-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-60"
                  />
                </div>
              </section>

              {/* Connected Data Sources */}
              <section className="space-y-3">
                <h2 className="text-sm font-semibold text-foreground">
                  Connected Data Sources
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {DATA_SOURCES.map((src) => (
                    <div
                      key={src.id}
                      className={`${cardClass} flex items-center justify-between`}
                    >
                      <div>
                        <div className="text-sm font-medium text-foreground">
                          {src.name}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {src.status}
                        </div>
                      </div>
                      <span className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-mono text-foreground">
                        {src.latency}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Review & Publish */}
              <section className={`${cardClass} space-y-5`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl tracking-tight text-foreground">
                      Review & <span className="italic">Publish</span>
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Verify CRDT vector clocks, scroll position (
                      {state.scrollPosition?.y || 0}px), and role permissions
                      before publishing.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    {publishedToast && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Published to CRDT Log
                      </span>
                    )}
                    <Button
                      type="button"
                      disabled={!isAdmin}
                      className="rounded-full gap-2"
                      onClick={handlePublish}
                    >
                      <Rocket className="h-4 w-4" />
                      {isAdmin
                        ? "Publish Studio State"
                        : "Admin Required to Publish"}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
                    <div className="text-xs text-muted-foreground">
                      Active Device
                    </div>
                    <div className="mt-1 text-sm font-semibold text-foreground">
                      {state.deviceMeta?.deviceName || "Desktop"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
                    <div className="text-xs text-muted-foreground">
                      Captured Scroll Y
                    </div>
                    <div className="mt-1 text-sm font-semibold font-mono text-foreground">
                      {state.scrollPosition?.y || 0} px
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-secondary/20 p-3.5">
                    <div className="text-xs text-muted-foreground">
                      Vector Clock
                    </div>
                    <div className="mt-1 text-xs font-mono text-foreground truncate">
                      {JSON.stringify(state.vectorClock || {})}
                    </div>
                  </div>
                </div>
              </section>
            </>
          )}

          {/* App 2: Legal Contract Reviewer */}
          {activeApp === "legal" && (
            <LegalReviewerApp
              state={state}
              updateState={updateState}
              canEdit={canEdit}
            />
          )}

          {/* App 3: Live Ops Console */}
          {activeApp === "ops" && (
            <LiveOpsApp
              state={state}
              updateState={updateState}
              canEdit={canEdit}
            />
          )}

          {/* Recent State Deltas */}
          <section className={`${cardClass} space-y-3`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                Recent State Deltas ({snapshots.length})
              </h3>
              <button
                type="button"
                onClick={() => setDevToolsOpen(true)}
                className="text-xs font-medium text-accent hover:underline"
              >
                Open Time-Travel Scrubber
              </button>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                Make any edit above or drop a .statesync file onto this window
                to record your first CRDT delta.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {snapshots.slice(0, 5).map((snap) => (
                  <div
                    key={snap.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                      <span className="font-medium text-foreground truncate">
                        {snap.actionLabel}
                      </span>
                      <span className="text-muted-foreground hidden sm:inline">
                        • {snap.device}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-muted-foreground">
                        {snap.byteSize} B
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-full text-[11px] gap-1"
                        onClick={() => restoreSnapshot(snap.id)}
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Configurable Widget Inspector Modal (Persisted via openModalId) */}
      <AnimatePresence>
        {inspectedWidget && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-foreground/20 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-accent font-semibold">
                    Widget Inspector (Crash-Persistent)
                  </span>
                  <h3 className="font-display text-2xl text-foreground">
                    {inspectedWidget.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleCloseInspector}
                  aria-label="Close widget inspector"
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-muted-foreground mb-1">
                    Widget Title
                  </label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    value={inspectedWidget.title}
                    onChange={(e) =>
                      handleUpdateWidget(inspectedWidget.id, {
                        title: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-muted-foreground mb-1">
                      Display Value
                    </label>
                    <input
                      type="text"
                      disabled={!canEdit}
                      value={inspectedWidget.value}
                      onChange={(e) =>
                        handleUpdateWidget(inspectedWidget.id, {
                          value: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-muted-foreground mb-1">
                      Chart Type
                    </label>
                    <select
                      disabled={!canEdit}
                      value={inspectedWidget.chartType}
                      onChange={(e) =>
                        handleUpdateWidget(inspectedWidget.id, {
                          chartType: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-border bg-secondary/30 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60"
                    >
                      <option value="area">Area</option>
                      <option value="bar">Bar</option>
                      <option value="line">Line</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  Try clicking &ldquo;Simulate Crash&rdquo; in DevTools.
                </span>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full text-xs"
                  onClick={handleCloseInspector}
                >
                  Close
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom-Docked Collapsible DevTools (Collapsed Pill by Default) */}
      <StateSyncDevTools
        open={devToolsOpen}
        onOpen={() => setDevToolsOpen(true)}
        onClose={() => setDevToolsOpen(false)}
        state={state}
        snapshots={snapshots}
        scrubToSnapshot={scrubToSnapshot}
        restoreSnapshot={restoreSnapshot}
        isOffline={isOffline}
        wsConnected={wsConnected}
        offlineQueueCount={offlineQueueCount}
        encryptionEnabled={encryptionEnabled}
        latestEncryptedDelta={latestEncryptedDelta}
        setEncryptionEnabled={setEncryptionEnabled}
        setSimulatedOffline={setSimulatedOffline}
        triggerHardCrash={triggerHardCrash}
        injectConflict={injectConflict}
      />

      {/* Judge Demo Mode Floating Pill */}
      <JudgeDemoPill
        visible={judgePillVisible}
        onDismiss={() => setJudgePillVisible(false)}
      />

      {/* Modals */}
      <ConflictModal conflict={conflict} onResolve={resolveConflict} />
      <HandoffModal
        open={handoffModalOpen}
        handoffData={handoffData}
        onClose={() => setHandoffModalOpen(false)}
      />
    </div>
  );
}
