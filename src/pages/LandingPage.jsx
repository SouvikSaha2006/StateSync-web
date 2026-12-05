import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import DashboardPreview from "@/components/DashboardPreview";

const HERO_VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260319_015952_e1deeb12-8fb7-4071-a42a-60779fc64ab6.mp4";

export default function LandingPage() {
  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden relative">
      {/* Background Video */}
      <video
        src={HERO_VIDEO_URL}
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      {/* Navbar */}
      <Navbar frosted />

      {/* Hero Content */}
      <main className="relative z-10 flex flex-col items-center w-full px-4 md:px-8 pt-2 md:pt-4">
        {/* 1. Badge */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-4 py-1.5 text-sm text-muted-foreground font-body"
        >
          Local-First CRDT Continuity Engine ✨
        </motion.div>

        {/* 2. Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-center font-display text-5xl md:text-6xl lg:text-[5rem] leading-[0.95] tracking-tight text-foreground max-w-xl"
        >
          Websites That <span className="italic">Resume</span> Themselves
        </motion.h1>

        {/* 3. Subheadline */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-4 text-center text-base md:text-lg text-muted-foreground max-w-[650px] leading-relaxed font-body"
        >
          Reconstruct exact operational state—scroll depth, unsaved formulas,
          modals, and workflow stages—across crashes, offline gaps, and
          devices.
        </motion.p>

        {/* 4. CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-5 flex items-center gap-3"
        >
          <Button
            asChild
            className="rounded-full px-6 py-5 text-sm font-medium font-body"
          >
            <Link to="/workspace">Launch Live Studio</Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="Watch Interactive Demo"
            className="h-11 w-11 rounded-full border-0 bg-background shadow-[0_2px_12px_rgba(0,0,0,0.08)] hover:bg-background/80"
          >
            <Link to="/workspace?demo=true">
              <Play className="h-4 w-4 fill-foreground text-foreground" />
            </Link>
          </Button>
        </motion.div>

        {/* 5. Custom Coded Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="mt-8 w-full max-w-5xl"
        >
          <DashboardPreview />
        </motion.div>
      </main>
    </div>
  );
}
