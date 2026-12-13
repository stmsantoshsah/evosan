'use client';

import { Activity, Zap, Clock, Hash } from 'lucide-react';
import { JournalEntry } from '../types/journalTypes';

interface JournalTimelineProps {
  entries: JournalEntry[];
}

export function JournalTimeline({ entries }: JournalTimelineProps) {
  if (entries.length === 0) {
    return (
      <div className="evosan-glass-card rounded-2xl text-center py-16 px-6 border-dashed">
        <Activity className="w-8 h-8 text-slate-300 dark:text-zinc-600 mx-auto mb-2.5" />
        <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
          No journal entries match your filter
        </p>
        <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
          Commit a reflection on the left or broaden your search filter.
        </p>
      </div>
    );
  }

  const getMoodBadgeClass = (mood: number) => {
    if (mood >= 8) {
      return 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20';
    }
    if (mood >= 5) {
      return 'text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 border-cyan-500/20';
    }
    return 'text-rose-700 dark:text-rose-300 bg-rose-500/10 border-rose-500/20';
  };

  return (
    <div className="relative pl-7 space-y-5">
      {/* Vertical Timeline Axis */}
      <div className="absolute left-[13px] top-4 bottom-4 w-px bg-slate-200 dark:bg-white/[0.08]" />

      {entries.map((entry, index) => (
        <article key={entry.id || index} className="relative group">
          {/* Timeline Node */}
          <div className="absolute -left-[27px] top-4 flex items-center justify-center">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center border z-10 bg-white dark:bg-[#111318] transition-colors ${
                entry.mood >= 7
                  ? 'border-emerald-500/45 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-white/[0.12] text-slate-400 dark:text-zinc-500'
              }`}
            >
              {entry.mood >= 7 ? <Zap size={12} /> : <Activity size={12} />}
            </div>
          </div>

          {/* Entry Card */}
          <div className="evosan-glass-card-interactive rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                  {new Date(entry.created_at).toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                  <Clock size={11} />
                  {new Date(entry.created_at).toLocaleTimeString(undefined, {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <span
                className={`text-[10px] font-mono uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-md border ${getMoodBadgeClass(
                  entry.mood
                )}`}
              >
                Mood {entry.mood}/10
              </span>
            </div>

            <p className="text-sm text-slate-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {entry.content}
            </p>

            {entry.tags && entry.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                {entry.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider bg-slate-100 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] text-slate-600 dark:text-zinc-300 px-2 py-0.5 rounded-md"
                  >
                    <Hash size={10} className="text-emerald-500" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
