import { useState } from "react";
import { Radio, Send, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DeviceTopologyBar({ peers = [], onBeam }) {
  const [beamed, setBeamed] = useState(false);

  const handleBeam = () => {
    onBeam();
    setBeamed(true);
    setTimeout(() => setBeamed(false), 1800);
  };

  return (
    <div className="rounded-2xl border border-border bg-background/80 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground pr-1">
          <Radio className="h-3.5 w-3.5 text-accent" />
          <span>Live Topology</span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {peers.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {peers.map((peer) => (
            <div
              key={peer.tabId}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/40 px-3 py-1 text-[11px]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span className="font-medium text-foreground">
                {peer.isSelf ? "This Tab" : peer.deviceName}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {peer.tabId}
              </span>
              <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-medium text-accent capitalize">
                {peer.activeApp}
              </span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {peer.pingMs}ms
              </span>
            </div>
          ))}
        </div>
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 rounded-full text-[11px] gap-1.5 shrink-0"
        onClick={handleBeam}
      >
        {beamed ? (
          <>
            <Check className="h-3 w-3 text-emerald-600" />
            <span>Beamed to Tabs</span>
          </>
        ) : (
          <>
            <Send className="h-3 w-3 text-accent" />
            <span>Beam Session</span>
          </>
        )}
      </Button>
    </div>
  );
}
