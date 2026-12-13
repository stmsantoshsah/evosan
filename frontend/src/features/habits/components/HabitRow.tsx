'use client';

import { Flame, Check, Trash2 } from 'lucide-react';

export interface WeekDayCell {
  dateStr: string;
  dayShort: string;
  dayNum: number;
  isSelectedDay: boolean;
}

interface HabitRowProps {
  id: string;
  habitName: string;
  category: string;
  streak: number;
  history: boolean[]; // Last 7 days [oldest ... selectedDate]
  weekDays: WeekDayCell[];
  completed: boolean;
  onToggle: () => void;
  onToggleDate: (dateStr: string, currentStatus: boolean) => void;
  onDelete: (id: string) => void;
}

export const HabitRow = ({
  id,
  habitName,
  category,
  streak,
  history,
  weekDays,
  completed,
  onToggle,
  onToggleDate,
  onDelete,
}: HabitRowProps) => {
  const completedInWindow = history.filter(Boolean).length;

  return (
    <div
      onClick={onToggle}
      className={`evosan-glass-card-interactive rounded-2xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer select-none ${
        completed ? 'ring-1 ring-emerald-500/25' : ''
      }`}
    >
      {/* LEFT: Toggle + Title + Metadata */}
      <div className="flex items-center gap-4 min-w-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          aria-label={`Toggle ${habitName}`}
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer ${
            completed
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40 shadow-sm shadow-emerald-500/10'
              : 'bg-slate-100 dark:bg-white/[0.04] text-slate-400 dark:text-zinc-500 border border-slate-200/80 dark:border-white/[0.08] hover:border-emerald-500/40'
          }`}
        >
          {completed ? (
            <Check
              size={20}
              strokeWidth={2.75}
              className="text-emerald-600 dark:text-emerald-400"
            />
          ) : (
            <div className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-zinc-600 transition-colors" />
          )}
        </button>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={`font-semibold text-base md:text-[17px] tracking-tight truncate transition-colors ${
                completed
                  ? 'text-slate-500 dark:text-zinc-400'
                  : 'text-slate-900 dark:text-zinc-100'
              }`}
            >
              {habitName}
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/80 dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400">
              {category}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                streak > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400 dark:text-zinc-500'
              }`}
            >
              <Flame
                size={12}
                className={streak > 0 ? 'fill-emerald-500/30 text-emerald-500' : ''}
              />
              {streak} day streak
            </span>
            <span className="text-slate-400 dark:text-zinc-500">
              7d consistency:{' '}
              <strong className="text-slate-600 dark:text-zinc-300">{completedInWindow}/7</strong>
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT: Interactive 7-Day Consistency Matrix + Delete */}
      <div className="flex items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-200/60 dark:border-white/[0.06]">
        <div className="flex items-center gap-1.5">
          {weekDays.map((day, index) => {
            const status = Boolean(history[index]);
            return (
              <button
                key={day.dateStr}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleDate(day.dateStr, status);
                }}
                title={`${day.dateStr} · ${status ? 'Completed (click to undo)' : 'Pending (click to complete)'}`}
                className="flex flex-col items-center gap-1 group/cell cursor-pointer"
              >
                <span
                  className={`text-[9px] font-mono uppercase ${
                    day.isSelectedDay
                      ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                      : 'text-slate-400 dark:text-zinc-500'
                  }`}
                >
                  {day.dayShort}
                </span>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-mono transition-all ${
                    status
                      ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25 border border-emerald-400'
                      : day.isSelectedDay
                        ? 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-300 border border-emerald-500/40 group-hover/cell:bg-emerald-500/15'
                        : 'bg-slate-100/90 dark:bg-white/[0.03] text-slate-400 dark:text-zinc-500 border border-slate-200/80 dark:border-white/[0.07] group-hover/cell:border-emerald-500/35'
                  }`}
                >
                  {status ? <Check size={12} strokeWidth={2.75} /> : day.dayNum}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(id);
          }}
          className="p-2 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
          title="Delete habit protocol"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
};
