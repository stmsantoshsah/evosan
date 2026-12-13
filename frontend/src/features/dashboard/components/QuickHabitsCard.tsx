'use client';

import Link from 'next/link';
import { useDispatch } from 'react-redux';
import { ArrowUpRight, Check, Flame } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiSlice } from '@/store/apiSlice';
import { useLogHabitMutation } from '../../habits/slices/habitApiSlice';
import { Habit } from '../../habits/types/habitTypes';

interface QuickHabitsCardProps {
  habits: Habit[];
  dateStr: string;
}

export default function QuickHabitsCard({ habits, dateStr }: QuickHabitsCardProps) {
  const dispatch = useDispatch();
  const [logHabit, { isLoading }] = useLogHabitMutation();

  const handleToggle = async (habit: Habit) => {
    try {
      await logHabit({
        habit_id: habit.id,
        date: dateStr,
        completed: !habit.completed,
      }).unwrap();
      dispatch(apiSlice.util.invalidateTags(['Stat']));
      toast.success(!habit.completed ? `${habit.name} completed` : `${habit.name} unchecked`, {
        duration: 1800,
      });
    } catch {
      toast.error('Failed to update habit');
    }
  };

  const visibleHabits = habits.slice(0, 4);
  const doneCount = habits.filter((h) => h.completed).length;

  return (
    <div className="evosan-glass-card evosan-glass-card-interactive rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Today&apos;s Habits
          </span>
          {habits.length > 0 && (
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
              {doneCount}/{habits.length}
            </span>
          )}
        </div>
        <Link
          href="/habits"
          className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
        >
          All ({habits.length}) <ArrowUpRight size={13} />
        </Link>
      </div>

      {visibleHabits.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
          <p className="text-xs text-muted-foreground mb-2">No habits configured yet.</p>
          <Link
            href="/habits"
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
          >
            Create first habit →
          </Link>
        </div>
      ) : (
        <div className="space-y-2 flex-1">
          {visibleHabits.map((habit) => (
            <button
              key={habit.id}
              type="button"
              disabled={isLoading}
              onClick={() => handleToggle(habit)}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                habit.completed
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-foreground'
                  : 'bg-slate-50/90 dark:bg-black/35 border-slate-200/80 dark:border-white/8 text-foreground hover:border-emerald-500/35'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center border flex-shrink-0 transition-colors ${
                    habit.completed
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-slate-300 dark:border-white/25'
                  }`}
                >
                  {habit.completed && <Check size={11} strokeWidth={3} />}
                </span>
                <span
                  className={`text-xs font-medium truncate ${
                    habit.completed ? 'line-through text-muted-foreground' : ''
                  }`}
                >
                  {habit.name}
                </span>
              </div>
              {(habit.streak ?? 0) > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                  <Flame size={10} />
                  {habit.streak}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
