import { useEffect, useMemo, useRef, useState } from "react";
import { Bell, X, AlertTriangle, Info, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/hooks/use-activity";
import { generateAlerts, type Alert as AlertType } from "@/lib/activity-store";

const SEVERITY = {
  danger: { Icon: AlertCircle, ring: "ring-danger/40", chip: "bg-danger/15 text-danger" },
  warning: { Icon: AlertTriangle, ring: "ring-warning/40", chip: "bg-warning/15 text-warning" },
  info: { Icon: Info, ring: "ring-ocean/40", chip: "bg-ocean/15 text-ocean" },
} as const;

export function AlertsBell() {
  const events = useActivity();
  const alerts = useMemo<AlertType[]>(() => generateAlerts(events), [events]);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [shake, setShake] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const prevDangerRef = useRef(0);

  const visible = alerts.filter((a) => !dismissed.includes(a.id));
  const dangerCount = visible.filter((a) => a.severity === "danger").length;

  useEffect(() => {
    if (dangerCount > prevDangerRef.current) {
      setShake(true);
      const t = setTimeout(() => setShake(false), 700);
      return () => clearTimeout(t);
    }
    prevDangerRef.current = dangerCount;
  }, [dangerCount]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  return (
    <div className="relative" ref={popoverRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background transition-all hover:border-eco hover:text-eco ${shake ? "animate-shake" : ""}`}
        aria-label="Alerts"
      >
        <Bell className="h-4 w-4" />
        {visible.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-danger-foreground">
            {visible.length}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-12 z-50 w-80 origin-top-right overflow-hidden rounded-2xl border border-border bg-card shadow-glow"
          style={{ animation: "slide-up 0.25s cubic-bezier(0.22, 1, 0.36, 1)" }}
        >
          <div className="flex items-center justify-between border-b border-border bg-gradient-primary px-4 py-3 text-primary-foreground">
            <div className="text-sm font-semibold">Notifications</div>
            <span className="text-xs opacity-80">{visible.length} active</span>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {visible.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                <Bell className="mx-auto mb-2 h-6 w-6 opacity-50" />
                You're all clear. No alerts right now.
              </div>
            ) : (
              visible.map((a, i) => {
                const meta = SEVERITY[a.severity];
                return (
                  <div
                    key={a.id}
                    className={`flex items-start gap-3 border-b border-border/60 p-4 last:border-0 ring-inset ${meta.ring}`}
                    style={{ animation: `fade-in-up 0.4s ease-out ${i * 60}ms both` }}
                  >
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.chip}`}>
                      <meta.Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold leading-tight">{a.title}</div>
                      <p className="mt-1 text-xs text-muted-foreground">{a.message}</p>
                    </div>
                    <button
                      onClick={() => setDismissed((d) => [...d, a.id])}
                      className="text-muted-foreground transition-colors hover:text-foreground"
                      aria-label="Dismiss"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
          {visible.length > 0 && (
            <div className="border-t border-border p-2">
              <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => setDismissed(alerts.map((a) => a.id))}>
                Dismiss all
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
