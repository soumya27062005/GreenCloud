import { Leaf } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-primary">
            <Leaf className="h-4 w-4 text-primary-foreground" />
          </span>
          <span className="font-medium text-foreground">GreenCloud</span>
          <span className="opacity-60">— Smart Cost & Energy Analyzer</span>
        </div>
        <div>© {new Date().getFullYear()} GreenCloud. Designed By Soumya Gupta.</div>
      </div>
    </footer>
  );
}
