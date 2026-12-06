import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, Copy, Check, X, ExternalLink, Smartphone, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HandoffModal({ open, handoffData, onClose }) {
  const [copied, setCopied] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const navigate = useNavigate();

  if (!open || !handoffData) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(handoffData.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (!cleaned) return;
    onClose();
    navigate(`/handoff/${cleaned}`);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/20 backdrop-blur-sm p-4 font-body">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-md rounded-2xl border border-border bg-background p-6 shadow-2xl"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-accent/10 text-accent flex items-center justify-center">
                <QrCode className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-2xl tracking-tight text-foreground">
                  Handoff to <span className="italic">Device</span>
                </h2>
                <p className="text-xs text-muted-foreground">
                  Scan or open in another browser to teleport exact state.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close handoff modal"
              className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* QR Code */}
          <div className="mt-5 flex flex-col items-center rounded-xl border border-border bg-secondary/30 p-5">
            <div className="rounded-xl bg-background p-3 border border-border shadow-sm">
              <QRCodeSVG value={handoffData.url} size={220} level="L" />
            </div>

            <div className="mt-4 flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Handoff Code:</span>
              <span className="rounded-md border border-border bg-background px-2.5 py-1 font-mono text-sm font-semibold tracking-widest text-foreground">
                {handoffData.token}
              </span>
            </div>

            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5 text-accent" />
              <span>
                {handoffData.source === "relay"
                  ? "Backed by SQLite + WebSocket Relay (15m TTL)"
                  : "Deterministic URL-encoded fallback active"}
              </span>
            </div>
          </div>

          {/* Copyable URL */}
          <div className="mt-4 flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={handoffData.url}
              className="flex-1 rounded-lg border border-border bg-secondary/40 px-3 py-2 text-xs text-muted-foreground font-mono truncate focus:outline-none"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-lg gap-1.5 shrink-0"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </Button>
          </div>

          {/* Join via 6-Digit Code */}
          <form
            onSubmit={handleJoinByCode}
            className="mt-3 flex items-center gap-2 rounded-xl border border-border bg-secondary/20 px-3 py-2"
          >
            <span className="text-[11px] font-medium text-muted-foreground shrink-0">
              Join via code:
            </span>
            <input
              type="text"
              maxLength={6}
              value={joinCode}
              onChange={(e) =>
                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))
              }
              placeholder="Q8Q3DH"
              aria-label="6-digit handoff code"
              className="flex-1 min-w-0 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-mono uppercase tracking-widest text-foreground focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={joinCode.trim().length < 4}
              className="rounded-lg gap-1 text-xs shrink-0"
            >
              <span>Resume</span>
              <ArrowRight className="h-3 w-3" />
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between pt-3 border-t border-border">
            <a
              href={handoffData.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
            >
              <span>Open in New Tab</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button
              type="button"
              className="rounded-full text-xs"
              onClick={onClose}
            >
              Done
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
