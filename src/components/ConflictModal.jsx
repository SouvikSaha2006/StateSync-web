import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  GitMerge,
  Laptop,
  Tablet,
  History,
  Sparkles,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ConflictModal({ conflict, onResolve }) {
  const [selections, setSelections] = useState({
    formula: "local",
    widgetTitle: "remote",
    role: "local",
  });

  if (!conflict) return null;

  const { baseValue, localValue, remoteValue } = conflict;

  const pick = (field, side) => {
    setSelections((prev) => ({ ...prev, [field]: side }));
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 backdrop-blur-sm p-4 font-body">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-4xl rounded-2xl border border-border bg-background p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center">
                <GitMerge className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl tracking-tight text-foreground">
                  Per-Field 3-Way <span className="italic">CRDT Merge</span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Compare Base State, Local (Laptop A), and Remote (Tablet B),
                  then select which device wins each field.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-700">
              3-Way Diff
            </span>
          </div>

          {/* 3-Column Comparison: Base | Local | Remote */}
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Column 1: Base State */}
            <div className="rounded-xl border border-border bg-secondary/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <History className="h-4 w-4" />
                  <span>Base State</span>
                </div>
                <span className="rounded-full bg-background border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                  Ancestor
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-lg border border-border bg-background/70 p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                    Widget Title
                  </div>
                  <div className="text-muted-foreground">
                    {baseValue?.widgetTitle}
                  </div>
                </div>

                <div className="rounded-lg border border-border bg-background/70 p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                    Formula
                  </div>
                  <code className="block font-mono text-[11px] text-muted-foreground">
                    {baseValue?.formula?.expression}
                  </code>
                </div>

                <div className="rounded-lg border border-border bg-background/70 p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                    Role
                  </div>
                  <div className="text-muted-foreground">{baseValue?.role}</div>
                </div>
              </div>
            </div>

            {/* Column 2: Local (Laptop A) */}
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Laptop className="h-4 w-4 text-accent" />
                  <span>Local (Laptop A)</span>
                </div>
                <span className="rounded-full bg-background border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                  HEAD
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Widget Title
                    </span>
                    <input
                      type="radio"
                      name="merge-widgetTitle"
                      checked={selections.widgetTitle === "local"}
                      onChange={() => pick("widgetTitle", "local")}
                      className="accent-accent"
                    />
                  </div>
                  <div className="font-medium text-foreground">
                    {localValue?.widgetTitle}
                  </div>
                </label>

                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Formula
                    </span>
                    <input
                      type="radio"
                      name="merge-formula"
                      checked={selections.formula === "local"}
                      onChange={() => pick("formula", "local")}
                      className="accent-accent"
                    />
                  </div>
                  <code className="block font-mono text-[11px] bg-emerald-500/10 text-emerald-800 px-1.5 py-1 rounded">
                    {localValue?.formula?.expression}
                  </code>
                </label>

                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Role
                    </span>
                    <input
                      type="radio"
                      name="merge-role"
                      checked={selections.role === "local"}
                      onChange={() => pick("role", "local")}
                      className="accent-accent"
                    />
                  </div>
                  <div className="font-medium text-foreground">
                    {localValue?.role}
                  </div>
                </label>
              </div>
            </div>

            {/* Column 3: Remote (Tablet B) */}
            <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <Tablet className="h-4 w-4 text-amber-600" />
                  <span>Remote (Tablet B)</span>
                </div>
                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                  Incoming
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Widget Title
                    </span>
                    <input
                      type="radio"
                      name="merge-widgetTitle"
                      checked={selections.widgetTitle === "remote"}
                      onChange={() => pick("widgetTitle", "remote")}
                      className="accent-accent"
                    />
                  </div>
                  <div className="font-medium bg-amber-500/10 text-amber-800 px-1.5 py-0.5 rounded">
                    {remoteValue?.widgetTitle}
                  </div>
                </label>

                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Formula
                    </span>
                    <input
                      type="radio"
                      name="merge-formula"
                      checked={selections.formula === "remote"}
                      onChange={() => pick("formula", "remote")}
                      className="accent-accent"
                    />
                  </div>
                  <code className="block font-mono text-[11px] bg-amber-500/10 text-amber-800 px-1.5 py-1 rounded">
                    {remoteValue?.formula?.expression}
                  </code>
                </label>

                <label className="block rounded-lg border border-border bg-background p-2.5 cursor-pointer hover:border-accent/60">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      Role
                    </span>
                    <input
                      type="radio"
                      name="merge-role"
                      checked={selections.role === "remote"}
                      onChange={() => pick("role", "remote")}
                      className="accent-accent"
                    />
                  </div>
                  <div className="font-medium text-foreground">
                    {remoteValue?.role}
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Resolution Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="text-[11px] text-muted-foreground">
              Selected: Title ({selections.widgetTitle}) • Formula (
              {selections.formula}) • Role ({selections.role})
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className="rounded-full text-xs"
                onClick={() => onResolve("local")}
              >
                Keep Local
              </Button>
              <Button
                variant="secondary"
                className="rounded-full text-xs"
                onClick={() => onResolve("remote")}
              >
                Accept Remote
              </Button>
              <Button
                className="rounded-full text-xs bg-accent text-accent-foreground hover:bg-accent/90 gap-1.5"
                onClick={() => onResolve({ selections })}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Merge Selected Fields
                <Check className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
