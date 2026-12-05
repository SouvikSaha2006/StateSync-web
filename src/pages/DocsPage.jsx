import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  BookOpen,
  Copy,
  Check,
  Sparkles,
  Cpu,
  Layers,
  Database,
  Radio,
  Wifi,
  ArrowRight,
  Code2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";

const INSTALL_SNIPPET = `npm install @statesync/core yjs y-indexeddb idb`;

const QUICKSTART_SNIPPET = `import { useStateSync } from "@statesync/core";

export function AnalyticsStudio() {
  const { state, updateState } = useStateSync("dashboard-v1");
  return <input value={state.scratchpadFormula.expression} onChange={(e) => updateState({ scratchpadFormula: { expression: e.target.value } })} />;
}`;

const HOOK_API_ROWS = [
  {
    name: "state",
    type: "OperationalState",
    desc: "Live CRDT-backed workflow stage, widgets, scratchpad, scroll, and role.",
  },
  {
    name: "updateState(patch, label)",
    type: "Promise<State>",
    desc: "Commits a Yjs transaction, broadcasts across tabs (0ms), and records a delta snapshot.",
  },
  {
    name: "snapshots / scrubToSnapshot",
    type: "Snapshot[] / fn",
    desc: "IndexedDB delta history powering live backward/forward time-travel scrubbing.",
  },
  {
    name: "conflict / resolveConflict",
    type: "Conflict / fn",
    desc: "Surfaces concurrent offline edits and resolves via Local, Remote, or CRDT Auto-Merge.",
  },
  {
    name: "generateHandoffToken()",
    type: "Promise<Handoff>",
    desc: "Issues a 6-char cryptographic token via SQLite relay with deterministic base64 fallback.",
  },
];

function CodeBlock({ title, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-background overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Code2 className="h-3.5 w-3.5 text-accent" />
          <span>{title}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-secondary transition-colors"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-600" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-foreground overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function DualLayerArchitectureDiagram() {
  const nodes = [
    {
      title: "UI Events",
      sub: "Keystrokes, Scroll Y, Modals, Role",
      icon: Sparkles,
      badge: "0ms Capture",
    },
    {
      title: "Ephemeral Capture + Yjs CRDT",
      sub: "Vector Clocks & Binary Deltas",
      icon: Layers,
      badge: "Conflict-Free",
    },
    {
      title: "IndexedDB + BroadcastChannel",
      sub: "Durable Local Store & 0ms Tab Sync",
      icon: Database,
      badge: "Local-First",
    },
    {
      title: "WebSocket Delta Relay",
      sub: "FastAPI Rooms + SQLite Handoff",
      icon: Wifi,
      badge: "Cross-Device",
    },
  ];

  return (
    <div className="rounded-2xl border border-border bg-background p-6 space-y-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Dual-Layer Sync Pipeline
          </span>
          <h3 className="font-display text-2xl text-foreground">
            Zero-Loss Continuity <span className="italic">Architecture</span>
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-[11px] text-muted-foreground">
          <Radio className="h-3 w-3 text-emerald-600" />
          Deterministic Fallback Enabled
        </span>
      </div>

      {/* Desktop SVG Flow Connectors + Cards */}
      <div className="relative">
        <svg
          viewBox="0 0 900 32"
          className="hidden lg:block w-full h-6 mb-1"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="archFlowGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="hsl(var(--accent))" stopOpacity="0.25" />
              <stop offset="50%" stopColor="hsl(var(--accent))" stopOpacity="0.9" />
              <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <line
            x1="110"
            y1="16"
            x2="790"
            y2="16"
            stroke="url(#archFlowGrad)"
            strokeWidth="2"
            strokeDasharray="6 4"
          />
          <circle cx="110" cy="16" r="4" fill="hsl(var(--accent))" />
          <circle cx="336" cy="16" r="4" fill="hsl(var(--accent))" />
          <circle cx="563" cy="16" r="4" fill="hsl(var(--accent))" />
          <circle cx="790" cy="16" r="4" fill="hsl(var(--accent))" />
        </svg>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {nodes.map((node, idx) => {
            const Icon = node.icon;
            return (
              <div
                key={node.title}
                className="relative rounded-xl border border-border bg-secondary/20 p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="h-8 w-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="rounded-full bg-background border border-border px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {node.badge}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-foreground">
                    {idx + 1}. {node.title}
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                    {node.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function DocsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-body">
      <Navbar />

      <div className="flex-1 max-w-6xl w-full mx-auto px-6 md:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Sticky Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-8 space-y-6">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                @statesync/core
              </div>
              <nav className="space-y-1 text-sm">
                <a
                  href="#quickstart"
                  className="block rounded-lg px-3 py-1.5 text-foreground font-medium bg-secondary/50"
                >
                  5-Line Quickstart
                </a>
                <a
                  href="#architecture"
                  className="block rounded-lg px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors"
                >
                  Dual-Layer Architecture
                </a>
                <a
                  href="#api"
                  className="block rounded-lg px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary/30 transition-colors"
                >
                  Hook API Reference
                </a>
              </nav>
            </div>

            <div className="rounded-2xl border border-border bg-secondary/20 p-4 space-y-2">
              <div className="text-xs font-semibold text-foreground">
                Try it in the Live Studio
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Test hard crash recovery, offline delta queuing, and QR device
                handoffs interactively.
              </p>
              <Button asChild size="sm" className="w-full rounded-full text-xs gap-1.5">
                <Link to="/workspace">
                  Launch Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Documentation Content */}
        <main className="lg:col-span-9 space-y-12">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-4 border-b border-border pb-8"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3.5 py-1 text-xs text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-accent" />
              <span>@statesync/core SDK Documentation</span>
            </div>

            <h1 className="font-display text-5xl md:text-6xl tracking-tight text-foreground">
              Local-First <span className="italic">Continuity</span> in 5 Lines
            </h1>

            <p className="text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Adopt deterministic crash recovery, 0ms cross-tab sync, and
              cross-device QR handoffs in any React application without
              rewriting your backend.
            </p>
          </motion.div>

          {/* Section 1: 5-Line Quickstart */}
          <section id="quickstart" className="space-y-4">
            <div>
              <h2 className="font-display text-3xl tracking-tight text-foreground">
                1. Adopt in 5 Lines of React
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Install the core package and bind any operational state key to{" "}
                <code className="font-mono text-xs bg-secondary px-1.5 py-0.5 rounded">
                  useStateSync
                </code>
                .
              </p>
            </div>

            <CodeBlock title="Terminal — Install" code={INSTALL_SNIPPET} />
            <CodeBlock
              title="AnalyticsStudio.jsx — 5-Line Integration"
              code={QUICKSTART_SNIPPET}
            />
          </section>

          {/* Section 2: Visual Architecture Diagram */}
          <section id="architecture" className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Cpu className="h-3.5 w-3.5 text-accent" />
              <span>System Design</span>
            </div>
            <DualLayerArchitectureDiagram />
          </section>

          {/* Section 3: Hook API Reference */}
          <section id="api" className="space-y-4">
            <div>
              <h2 className="font-display text-3xl tracking-tight text-foreground">
                Hook API Reference
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Everything returned by{" "}
                <code className="font-mono text-xs bg-secondary px-1.5 py-0.5 rounded">
                  useStateSync(sessionId)
                </code>
                .
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-background overflow-hidden">
              <div className="divide-y divide-border">
                {HOOK_API_ROWS.map((row) => (
                  <div
                    key={row.name}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5">
                      <div className="font-mono text-xs font-semibold text-foreground">
                        {row.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {row.desc}
                      </div>
                    </div>
                    <span className="self-start sm:self-center shrink-0 rounded-full border border-border bg-secondary/40 px-2.5 py-1 font-mono text-[11px] text-accent">
                      {row.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
