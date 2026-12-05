import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, ChevronRight, X } from "lucide-react";

const DEMO_STEPS = [
  {
    num: 1,
    title: "Edit & Scroll",
    desc: "Edit a formula, switch apps, or scroll down — every mutation is captured in IndexedDB.",
  },
  {
    num: 2,
    title: "Simulate Hard Crash",
    desc: "Open DevTools -> Chaos Simulator and click 'Simulate Hard Crash' to test instant reload recovery.",
  },
  {
    num: 3,
    title: "Inject 3-Way Conflict",
    desc: "Trigger 'Inject Multi-Device Conflict' to compare Base, Local, and Remote fields side-by-side.",
  },
  {
    num: 4,
    title: "Toggle AES-GCM & Time-Travel",
    desc: "Enable ZK AES-GCM in DevTools to inspect ciphertext, then scrub the Time-Travel slider.",
  },
];

export default function JudgeDemoPill({ visible, onDismiss }) {
  const [stepIdx, setStepIdx] = useState(0);

  if (!visible) return null;
  const current = DEMO_STEPS[stepIdx];

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.96 }}
        transition={{ duration: 0.25 }}
        className="fixed top-20 right-4 z-30 w-80 rounded-2xl border border-accent/30 bg-background/95 backdrop-blur-md p-3.5 shadow-xl font-body"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Judge Demo • Step {current.num}/4</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss judge demo"
            className="rounded-full p-1 text-muted-foreground hover:bg-secondary"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2">
          <div className="text-xs font-semibold text-foreground">
            {current.num}. {current.title}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground leading-relaxed">
            {current.desc}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {DEMO_STEPS.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                onClick={() => setStepIdx(idx)}
                aria-label={`Go to demo step ${s.num}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx ? "w-5 bg-accent" : "w-1.5 bg-border"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              setStepIdx((prev) => (prev + 1) % DEMO_STEPS.length)
            }
            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
          >
            <span>{stepIdx === DEMO_STEPS.length - 1 ? "Restart" : "Next Step"}</span>
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
