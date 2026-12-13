import { Metadata } from 'next';
import { Target } from 'lucide-react';
import ProtocolTimeline from '@/features/protocol/components/ProtocolTimeline';

export const metadata: Metadata = {
  title: 'Protocol | Evosan',
  description: 'The Titan Daily Schedule and Performance Metrics',
};

export default function ProtocolPage() {
  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 px-4 md:px-8 py-4 md:py-6">
      {/* Full-Width Studio Header */}
      <div className="evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-400">
            <Target size={12} />
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.22em]">
              Operational Blueprint
            </span>
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold text-foreground tracking-tight leading-none">
            The Titan Protocol
          </h1>
          <p className="text-muted-foreground text-xs md:text-sm max-w-3xl leading-relaxed">
            Full-day execution cockpit from Senior Engineer to AI Architect. Inspect blocks on the
            24h dial, run timed focus sprints, log block notes, and customize your cadence.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/10 shrink-0">
          <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground block">
            North Star
          </span>
          <span className="text-sm font-semibold text-foreground">AI Systems Architect</span>
        </div>
      </div>

      {/* Full-Width Interactive Cockpit */}
      <ProtocolTimeline />

      {/* Footer Quote */}
      <div className="pt-2 pb-4 text-center">
        <p className="text-muted-foreground italic text-xs border-t border-border pt-5">
          &ldquo;Success is not final, failure is not fatal: it is the courage to continue that
          counts.&rdquo;
        </p>
      </div>
    </div>
  );
}
