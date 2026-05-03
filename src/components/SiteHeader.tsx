import { Leaf } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { AlertsBell } from "./AlertsBell";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-primary shadow-soft">
            <Leaf className="h-5 w-5 text-primary-foreground" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            Green<span className="text-gradient-primary">Cloud</span>
          </span>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground lg:flex">
          <a href="#calculator" className="transition-colors hover:text-foreground">Calculator</a>
          <a href="#energy" className="transition-colors hover:text-foreground">AI Energy</a>
          <a href="#advisor" className="transition-colors hover:text-foreground">Advisor</a>
          <a href="#history" className="transition-colors hover:text-foreground">History</a>
          <a href="#simulator" className="transition-colors hover:text-foreground">Simulator</a>
          <a href="#score" className="transition-colors hover:text-foreground">Score</a>
        </nav>
        <div className="flex items-center gap-2">
          <AlertsBell />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
