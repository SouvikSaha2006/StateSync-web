import { useEffect, useState } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Smartphone, CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { useStateSync } from "@/lib/statesync";
import { Navbar, PlaceholderBackLink } from "@/components/Navbar";
import { Button } from "@/components/ui/button";

export default function HandoffPage() {
  const { token } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isReady, hydrateFromHandoff } = useStateSync("default-studio");

  const [status, setStatus] = useState(token ? "hydrating" : "idle"); // 'idle' | 'hydrating' | 'done' | 'error'
  const [sourceLabel, setSourceLabel] = useState("");
  const [manualCode, setManualCode] = useState(token ? token.toUpperCase() : "");
  const [activeToken, setActiveToken] = useState(token || "");

  useEffect(() => {
    if (!isReady || !token) return;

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

  const handleManualResume = async (e) => {
    e.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned || !isReady) return;

    setActiveToken(cleaned);
    setStatus("hydrating");
    const res = await hydrateFromHandoff(cleaned, null);
    if (res.ok) {
      setStatus("done");
      setSourceLabel(res.source);
      setTimeout(() => {
        navigate("/workspace", { replace: true });
      }, 650);
    } else {
      setStatus("error");
    }
  };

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
            ) : status === "idle" ? (
              <>
                Join via <span className="italic">Code</span>
              </>
            ) : (
              <>
                Teleporting <span className="italic">Session</span>
              </>
            )}
          </h1>

          {status !== "idle" && (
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
              <span>{activeToken || "LOCAL"}</span>
            </div>
          )}

          <p className="text-sm text-muted-foreground leading-relaxed">
            {status === "idle" &&
              "Enter the 6-character handoff code shown on your desktop Studio to resume your exact session."}
            {status === "hydrating" &&
              "Hydrating CRDT vector clock, workflow stage, and unsaved edits into local IndexedDB..."}
            {status === "done" &&
              `Hydrated via ${sourceLabel}. Redirecting to your resumed workspace...`}
            {status === "error" &&
              "This handoff token has expired or no snapshot payload was found. Enter a valid 6-character code below or generate a new QR code from the Studio."}
          </p>

          {(status === "idle" || status === "error") && (
            <form
              onSubmit={handleManualResume}
              className="pt-1 flex items-center justify-center gap-2 max-w-xs mx-auto"
            >
              <input
                type="text"
                maxLength={6}
                value={manualCode}
                onChange={(e) =>
                  setManualCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "")
                  )
                }
                placeholder="Q8Q3DH"
                aria-label="6-character handoff code"
                className="flex-1 min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-center text-sm font-mono uppercase tracking-widest text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <Button
                type="submit"
                disabled={!isReady || manualCode.trim().length < 4}
                className="rounded-lg gap-1.5 shrink-0"
              >
                <span>Resume</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </form>
          )}

          {status === "error" && (
            <div className="pt-2 flex items-center justify-center gap-3">
              <PlaceholderBackLink />
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/workspace">Open Studio</Link>
              </Button>
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}
