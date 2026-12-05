import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Navbar({
  ctaLabel = "Launch Studio",
  ctaTo = "/workspace",
  frosted = false,
}) {
  return (
    <header className="relative z-10 flex items-center justify-between px-6 md:px-12 lg:px-20 py-5 font-body">
      <Link
        to="/"
        className={`text-xl font-semibold tracking-tight text-foreground hover:opacity-80 transition-opacity whitespace-nowrap ${
          frosted
            ? "bg-background/80 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-border/60 shadow-sm"
            : ""
        }`}
      >
        ✦ StateSync
      </Link>

      <nav
        className={`hidden md:flex items-center gap-8 ${
          frosted
            ? "bg-background/70 backdrop-blur-md px-5 py-2 rounded-full border border-border/50"
            : ""
        }`}
      >
        <Link
          to="/"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Home
        </Link>
        <Link
          to="/workspace"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Live Studio
        </Link>
        <Link
          to="/analytics"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Analytics
        </Link>
        <Link
          to="/docs"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          SDK Docs
        </Link>
        <Link
          to="/docs#architecture"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Architecture
        </Link>
      </nav>

      <Button asChild className="rounded-full px-5 text-sm font-medium">
        <Link to={ctaTo}>{ctaLabel}</Link>
      </Button>
    </header>
  );
}

export function PlaceholderBackLink() {
  return (
    <Button asChild variant="outline" className="rounded-full gap-2">
      <Link to="/">
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>
    </Button>
  );
}
