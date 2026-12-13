'use client';

import { useMemo } from 'react';
import { Activity, Flame, Smile } from 'lucide-react';
import { JournalEntry } from '../types/journalTypes';

interface HeatmapProps {
  entries: JournalEntry[];
}

function toLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function JournalHeatmap({ entries }: HeatmapProps) {
  const { gridWeeks, activeDaysCount, avgMood, currentStreak } = useMemo(() => {
    const weeks = 26; // Half-year horizon fills desktop card cleanly
    const totalDays = weeks * 7;
    const today = new Date();
    const entryMap = new Map<string, number>();

    let moodSum = 0;
    entries.forEach((e) => {
      const dateStr = toLocalIso(new Date(e.created_at));
      entryMap.set(dateStr, (entryMap.get(dateStr) || 0) + 1);
      moodSum += e.mood || 0;
    });

    const days: Array<{ date: Date; dateStr: string; count: number; level: number }> = [];
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = toLocalIso(d);
      const count = entryMap.get(dateStr) || 0;
      const level = count > 3 ? 4 : count > 1 ? 3 : count > 0 ? 2 : 0;
      days.push({ date: d, dateStr, count, level });
    }

    // Calculate consecutive logging streak ending today or yesterday
    let streak = 0;
    const cursor = new Date(today);
    if (!entryMap.has(toLocalIso(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (entryMap.has(toLocalIso(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const chunkedWeeks = Array.from({ length: weeks }, (_, wIdx) =>
      days.slice(wIdx * 7, wIdx * 7 + 7)
    );

    const active = days.filter((d) => d.count > 0).length;
    const avg = entries.length > 0 ? (moodSum / entries.length).toFixed(1) : '0.0';

    return {
      gridWeeks: chunkedWeeks,
      activeDaysCount: active,
      avgMood: avg,
      currentStreak: streak,
    };
  }, [entries]);

  const getCellClass = (level: number) => {
    switch (level) {
      case 4:
        return 'bg-emerald-500 border-emerald-400 shadow-sm shadow-emerald-500/25';
      case 3:
        return 'bg-emerald-500/75 border-emerald-500/50';
      case 2:
        return 'bg-emerald-500/40 border-emerald-500/30';
      default:
        return 'bg-slate-100 dark:bg-white/[0.04] border-slate-200/80 dark:border-white/[0.07]';
    }
  };

  return (
    <section className="evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
      {/* LEFT: Consistency Metrics */}
      <div className="space-y-3 min-w-[260px]">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.18em] text-slate-600 dark:text-zinc-300 flex items-center gap-2">
            <Activity size={14} className="text-emerald-500" />
            Neural Consistency · 26 Weeks
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
              Logging Streak
            </span>
            <span className="mt-0.5 inline-flex items-center gap-1.5 text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              <Flame size={15} />
              {currentStreak}d
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-white/[0.08]" />
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
              Active Days
            </span>
            <span className="mt-0.5 block text-xl font-bold font-mono text-slate-900 dark:text-zinc-100">
              {activeDaysCount}
            </span>
          </div>
          <div className="h-8 w-px bg-slate-200 dark:bg-white/[0.08]" />
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
              Mean Mood
            </span>
            <span className="mt-0.5 inline-flex items-center gap-1 text-xl font-bold font-mono text-cyan-600 dark:text-cyan-400">
              <Smile size={15} />
              {avgMood}
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT: 26-Week Contribution Matrix + Legend */}
      <div className="flex flex-col items-start xl:items-end gap-2.5 overflow-x-auto pb-1">
        <div className="flex gap-1.5">
          {gridWeeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((dayData) => (
                <div
                  key={dayData.dateStr}
                  className={`w-3.5 h-3.5 rounded-[4px] border transition-transform hover:scale-110 ${getCellClass(
                    dayData.level
                  )}`}
                  title={`${dayData.date.toLocaleDateString()}: ${dayData.count} ${
                    dayData.count === 1 ? 'entry' : 'entries'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400 dark:text-zinc-500">
          <span>Less</span>
          <span className="w-2.5 h-2.5 rounded-[3px] bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.07]" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500/40" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500/75" />
          <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500" />
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
