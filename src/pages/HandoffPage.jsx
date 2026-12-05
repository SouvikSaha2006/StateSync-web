import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Smartphone, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { useStateSync } from "@/lib/statesync";
import { Navbar, PlaceholderBackLink } from "@/components/Navbar";
import { Button } from "@/components/ui/button";

export default function HandoffPage() {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isReady, hydrateFromHandoff } = useStateSync("default-studio");

  const [status, setStatus] = useState("hydrating"); // 'hydrating' | 'done' | 'error'
  const [sourceLabel, setSourceLabel] = useState("");

  useEffect(() => {
    if (!isReady) return;
    let active = true;

    const encodedFallback = searchParams.get("s");
    hydrateFromHandoff(token, encodedFallback).then((res) => {
      if (!active) return;
      if (res.ok) {
        setStatus("done");
        setSourceLabel(res.source);
        setTimeout(() => {
          if (active) navigate("/workspace", { replace: true });
        }, 650);
      } else {
        setStatus("error");
      }
    });

    return () => {
      active = false;
    };
  }, [isReady, token, searchParams, hydrateFromHandoff, navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground font-body">
      <Navbar />

      <main className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center max-w-xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full rounded-2xl border border-border bg-secondary/20 p-8 space-y-5"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-1.5 text-xs text-muted-foreground">
            <Smartphone className="h-3.5 w-3.5 text-accent" />
            <span>Cross-Device Session Hydration</span>
          </div>

          <h1 className="font-display text-4xl md:text-5xl tracking-tight text-foreground">
            {status === "error" ? (
              <>
                Handoff <span className="italic">Unavailable</span>
              </>
            ) : (
              <>
                Teleporting <span className="italic">Session</span>
              </>
            )}
          </h1>

          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-mono font-medium text-foreground">
            {status === "hydrating" && (
              <Loader2 className="h-4 w-4 text-accent animate-spin" />
            )}
            {status === "done" && (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            )}
            {status === "error" && (
              <AlertCircle className="h-4 w-4 text-amber-600" />
            )}
            <span>{token || "LOCAL"}</span>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {status === "hydrating" &&
              "Hydrating CRDT vector clock, workflow stage, and unsaved edits into local IndexedDB..."}
            {status === "done" &&
              `Hydrated via ${sourceLabel}. Redirecting to your resumed workspace...`}
            {status === "error" &&
              "This handoff token has expired or no snapshot payload was found. Generate a new QR code from the Studio."}
          </p>

          {status === "error" && (
            <div className="pt-2 flex items-center justify-center gap-3">
              <PlaceholderBackLink />
              <Button asChild className="rounded-full">
                <Link to="/workspace">Open Studio</Link>
              </Button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
