'use client';

import Link from 'next/link';
import { Lightbulb, TrendingUp, AlertCircle, ArrowUpRight } from 'lucide-react';
import { useGetCorrelationsQuery } from '../slices/dashboardApiSlice';

interface CorrelationResponse {
  insights?: string[];
  source?: 'ai' | 'telemetry_engine' | string;
  neural_analysis?: {
    friction?: string;
    flow?: string;
    directive?: string;
  };
}

export default function InsightsPanel() {
  const { data: rawData, isLoading } = useGetCorrelationsQuery(30);
  const data = rawData as CorrelationResponse | undefined;

  if (isLoading) {
    return (
      <div className="evosan-glass-card rounded-2xl p-5 animate-pulse space-y-3">
        <div className="h-4 w-36 bg-slate-200 dark:bg-white/[0.06] rounded" />
        <div className="h-14 w-full bg-slate-100 dark:bg-white/[0.04] rounded-xl" />
        <div className="h-14 w-full bg-slate-100 dark:bg-white/[0.04] rounded-xl" />
      </div>
    );
  }

  const insights = data?.insights || [];
  const sourceLabel =
    data?.source === 'ai' ? 'AI Correlation Sync' : 'Live Telemetry Engine';

  return (
    <div className="evosan-glass-card rounded-2xl p-5 relative overflow-hidden group">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-sm md:text-base font-semibold text-foreground flex items-center gap-2">
          <Lightbulb className="text-emerald-500 dark:text-emerald-400" size={16} />
          Neural Analysis
        </h3>
        <Link
          href="/insights"
          className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
        >
          Deep Dive <ArrowUpRight size={13} />
        </Link>
      </div>

      {data?.neural_analysis ? (
        <div className="space-y-3">
          {/* SYSTEM FRICTION */}
          <div className="pl-3.5 border-l-2 border-rose-500/40 py-0.5">
            <h4 className="text-[10px] text-rose-600 dark:text-rose-400 uppercase tracking-[0.16em] font-mono font-semibold mb-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              System Friction
            </h4>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              {data.neural_analysis.friction}
            </p>
          </div>

          {/* FLOW TRIGGER */}
          <div className="pl-3.5 border-l-2 border-cyan-500/40 py-0.5">
            <h4 className="text-[10px] text-cyan-700 dark:text-cyan-400 uppercase tracking-[0.16em] font-mono font-semibold mb-1 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
              Flow Trigger
            </h4>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              {data.neural_analysis.flow}
            </p>
          </div>

          {/* PRIMARY DIRECTIVE */}
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5">
            <h4 className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase tracking-[0.16em] font-mono font-semibold mb-1">
              Primary Directive
            </h4>
            <p className="text-xs font-medium text-slate-900 dark:text-zinc-100 leading-relaxed">
              {data.neural_analysis.directive}
            </p>
          </div>
        </div>
      ) : insights.length > 0 ? (
        <div className="space-y-2.5">
          {insights.map((insight, idx) => (
            <div
              key={idx}
              className="flex gap-2.5 items-start p-3 rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.025]"
            >
              <TrendingUp className="text-emerald-500 mt-0.5 shrink-0" size={14} />
              <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                {insight}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] text-center space-y-1.5">
          <AlertCircle size={18} className="text-cyan-500 mx-auto" />
          <p className="text-xs font-medium text-foreground">Calibrating Behavioral Baseline</p>
          <p className="text-[11px] text-muted-foreground">
            Log habits or reflections to synthesize friction &amp; flow triggers.
          </p>
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.14em] text-muted-foreground">
        <span>{sourceLabel}</span>
        <span className="text-emerald-600 dark:text-emerald-400">Operational</span>
      </div>
    </div>
  );
}
