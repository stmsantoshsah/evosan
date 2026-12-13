'use client';

import { useMemo, useState } from 'react';
import {
  Plus,
  Zap,
  Sunrise,
  Cpu,
  Moon,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Search,
  Flame,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetHabitsQuery,
  useCreateHabitMutation,
  useLogHabitMutation,
  useDeleteHabitMutation,
} from '../slices/habitApiSlice';
import { Habit } from '../types/habitTypes';
import { HabitRow, WeekDayCell } from './HabitRow';

type StackType = 'BOOT_SEQUENCE' | 'DEEP_WORK' | 'SYSTEM_SHUTDOWN';
type FilterMode = 'ALL' | StackType | 'PENDING';

const CATEGORY_MAP: Record<string, StackType> = {
  health: 'BOOT_SEQUENCE',
  learning: 'DEEP_WORK',
  productivity: 'DEEP_WORK',
  'Codex Protocol': 'DEEP_WORK',
  creation: 'SYSTEM_SHUTDOWN',
  mindset: 'SYSTEM_SHUTDOWN',
};

const STACK_META: Record<
  StackType,
  {
    label: string;
    subtitle: string;
    icon: typeof Sunrise;
    badgeClass: string;
  }
> = {
  BOOT_SEQUENCE: {
    label: 'The Boot Sequence',
    subtitle: 'Morning physiology & baseline calibration',
    icon: Sunrise,
    badgeClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  DEEP_WORK: {
    label: 'Deep Work Protocol',
    subtitle: 'Cognitive output, learning & Codex protocols',
    icon: Cpu,
    badgeClass: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  },
  SYSTEM_SHUTDOWN: {
    label: 'System Shutdown',
    subtitle: 'Reflection, creation & recovery wind-down',
    icon: Moon,
    badgeClass: 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  },
};

function toLocalIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateLocal(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const dt = parseIsoDateLocal(iso);
  dt.setDate(dt.getDate() + deltaDays);
  return toLocalIsoDate(dt);
}

export default function Habits() {
  const todayIso = useMemo(() => toLocalIsoDate(new Date()), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCategory, setNewHabitCategory] = useState('health');
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: habits = [], isLoading: isFetchingHabits } = useGetHabitsQuery(selectedDate);
  const [createHabit, { isLoading: isCreatingHabit }] = useCreateHabitMutation();
  const [logHabit] = useLogHabitMutation();
  const [deleteHabit] = useDeleteHabitMutation();

  const weekDays: WeekDayCell[] = useMemo(() => {
    const base = parseIsoDateLocal(selectedDate);
    return Array.from({ length: 7 }, (_, idx) => {
      const dt = new Date(base);
      dt.setDate(base.getDate() - (6 - idx));
      return {
        dateStr: toLocalIsoDate(dt),
        dayShort: dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
        dayNum: dt.getDate(),
        isSelectedDay: idx === 6,
      };
    });
  }, [selectedDate]);

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    try {
      await createHabit({ name: newHabitName.trim(), category: newHabitCategory }).unwrap();
      setNewHabitName('');
      toast.success('Protocol added to daily execution stack.');
    } catch (err) {
      console.error('Failed to create habit:', err);
      toast.error('Failed to create habit protocol.');
    }
  };

  const handleLogHabitDate = async (id: string, dateStr: string, currentStatus: boolean) => {
    try {
      await logHabit({
        habit_id: id,
        date: dateStr,
        completed: !currentStatus,
      }).unwrap();
    } catch (err) {
      console.error('Failed to log habit:', err);
      toast.error('Could not update habit status.');
    }
  };

  const handleDeleteHabit = async (id: string) => {
    try {
      await deleteHabit(id).unwrap();
      toast.success('Habit protocol removed.');
    } catch (err) {
      console.error('Failed to delete habit:', err);
      toast.error('Failed to delete habit protocol.');
    }
  };

  const totalHabits = habits.length;
  const completedHabits = habits.filter((h) => h.completed).length;
  const integrity = totalHabits > 0 ? Math.round((completedHabits / totalHabits) * 100) : 0;
  const bestStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);

  const weeklyRates = habits.map((h) => {
    const hist = h.history || [];
    if (hist.length === 0) return h.completed ? 100 : 0;
    return Math.round((hist.filter(Boolean).length / hist.length) * 100);
  });
  const weeklyConsistency =
    weeklyRates.length > 0
      ? Math.round(weeklyRates.reduce((acc, v) => acc + v, 0) / weeklyRates.length)
      : 0;

  const groupedHabits = useMemo(() => {
    const groups: Record<StackType, Habit[]> = {
      BOOT_SEQUENCE: [],
      DEEP_WORK: [],
      SYSTEM_SHUTDOWN: [],
    };

    const q = searchQuery.trim().toLowerCase();

    habits.forEach((h) => {
      if (filterMode === 'PENDING' && h.completed) return;
      const stack = CATEGORY_MAP[h.category] || 'DEEP_WORK';
      if (
        (filterMode === 'BOOT_SEQUENCE' ||
          filterMode === 'DEEP_WORK' ||
          filterMode === 'SYSTEM_SHUTDOWN') &&
        stack !== filterMode
      ) {
        return;
      }

      if (
        q &&
        !h.name.toLowerCase().includes(q) &&
        !h.category.toLowerCase().includes(q)
      ) {
        return;
      }

      groups[stack].push(h);
    });

    return groups;
  }, [habits, filterMode, searchQuery]);

  const visibleCount =
    groupedHabits.BOOT_SEQUENCE.length +
    groupedHabits.DEEP_WORK.length +
    groupedHabits.SYSTEM_SHUTDOWN.length;

  const isBusy = isFetchingHabits || isCreatingHabit;
  const isToday = selectedDate === todayIso;
  const displayDateLabel = parseIsoDateLocal(selectedDate).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER + SYSTEM INTEGRITY */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={12} />
            Daily Execution Engine
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Habit Protocol
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Design your life, compiling daily. Click any habit or 7-day cell to verify consistency
            across your boot, deep work, and shutdown stacks.
          </p>
        </div>

        {/* TELEMETRY METRICS + INTEGRITY RING */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[96px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
                Completed
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                {completedHabits}/{totalHabits}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-4 py-3 min-w-[96px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
                Best Streak
              </span>
              <span className="mt-1 inline-flex items-center gap-1 text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                <Flame size={15} />
                {bestStreak}d
              </span>
            </div>
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-4 py-3 min-w-[96px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
                7d Rate
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
                {weeklyConsistency}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-2.5">
            <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="5"
                  fill="transparent"
                  className="text-slate-200 dark:text-white/[0.08]"
                />
                <circle
                  cx="32"
                  cy="32"
                  r="26"
                  stroke="currentColor"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="transparent"
                  strokeDasharray={163.36}
                  strokeDashoffset={163.36 - (integrity / 100) * 163.36}
                  className={`transition-all duration-700 ${
                    integrity === 100
                      ? 'text-emerald-500'
                      : integrity > 0
                        ? 'text-cyan-500'
                        : 'text-slate-400 dark:text-zinc-600'
                  }`}
                />
              </svg>
              <span className="absolute text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                {integrity}%
              </span>
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                Integrity
              </p>
              <p
                className={`text-sm font-bold font-mono uppercase tracking-wider ${
                  integrity === 100
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : integrity > 0
                      ? 'text-cyan-600 dark:text-cyan-400'
                      : 'text-slate-700 dark:text-zinc-200'
                }`}
              >
                {integrity === 100 ? 'OPTIMAL' : integrity > 0 ? 'ACTIVE' : 'STANDBY'}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* COMPOSER + TARGET DATE BAR */}
      <div className="flex flex-col lg:flex-row items-stretch gap-4">
        <form
          onSubmit={handleCreateHabit}
          className="flex-1 min-w-0 evosan-glass-card rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <input
            type="text"
            placeholder="New protocol (e.g., Read 20 pages of systems engineering)"
            className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-4 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            disabled={isBusy}
          />
          <select
            value={newHabitCategory}
            onChange={(e) => setNewHabitCategory(e.target.value)}
            className="shrink-0 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-zinc-200 focus:border-emerald-500/45 focus:outline-none transition-all"
            disabled={isBusy}
          >
            <option value="health">Morning · Health</option>
            <option value="learning">Day · Learning</option>
            <option value="productivity">Focus · Productivity</option>
            <option value="creation">Night · Creation</option>
            <option value="mindset">Night · Mindset</option>
          </select>
          <button
            type="submit"
            disabled={isBusy || !newHabitName.trim()}
            className="evosan-cta-btn shrink-0 rounded-xl px-5 py-2.5 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
          >
            {isCreatingHabit ? <Loader2 size={14} className="animate-spin" /> : <Plus size={15} />}
            Add Protocol
          </button>
        </form>

        {/* TARGET DATE SWITCHER */}
        <div className="w-full lg:w-[340px] shrink-0 evosan-glass-card rounded-2xl p-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, -1))}
            className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer"
            title="Previous day"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center gap-2.5 text-center">
            <Calendar size={15} className="text-emerald-500 shrink-0" />
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                {displayDateLabel}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
                {isToday ? 'Live Today View' : selectedDate}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isToday && (
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="px-2.5 py-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 cursor-pointer"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftIsoDate(prev, 1))}
              disabled={isToday}
              className="p-2 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] text-slate-600 dark:text-zinc-300 transition-colors disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
              title="Next day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* FILTER + SEARCH TOOLBAR */}
      <div className="evosan-glass-card rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
          {(
            [
              { key: 'ALL', label: 'All Stacks' },
              { key: 'BOOT_SEQUENCE', label: 'Boot Sequence' },
              { key: 'DEEP_WORK', label: 'Deep Work' },
              { key: 'SYSTEM_SHUTDOWN', label: 'System Shutdown' },
              { key: 'PENDING', label: 'Pending Only' },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterMode(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative lg:w-72">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter habits or categories..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
          />
        </div>
      </div>

      {/* HABIT STACKS */}
      {isFetchingHabits ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="animate-spin text-emerald-500" size={28} />
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">
            Syncing Habit Matrix...
          </span>
        </div>
      ) : habits.length === 0 ? (
        <div className="evosan-glass-card rounded-2xl text-center py-24 px-6">
          <div className="w-12 h-12 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center mx-auto mb-4 text-emerald-500">
            <Zap size={22} />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-slate-900 dark:text-zinc-100">
            No Active Protocols
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1.5 max-w-md mx-auto">
            Add your first daily habit above or activate a challenge directly from The Codex.
          </p>
        </div>
      ) : visibleCount === 0 ? (
        <div className="evosan-glass-card rounded-2xl py-16 text-center px-6">
          <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
            No habits match your current stack filter or search.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('ALL');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {(Object.keys(STACK_META) as StackType[]).map((stackKey) => {
            const stackHabits = groupedHabits[stackKey];
            if (stackHabits.length === 0) return null;

            const meta = STACK_META[stackKey];
            const Icon = meta.icon;
            const doneCount = stackHabits.filter((h) => h.completed).length;

            return (
              <section key={stackKey} className="space-y-3.5">
                <div className="flex items-center justify-between gap-4 px-1">
                  <div className="flex items-center gap-3">
                    <span className={`p-2 rounded-xl border ${meta.badgeClass}`}>
                      <Icon size={15} />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
                        {meta.label}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">{meta.subtitle}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-zinc-300">
                    {doneCount} / {stackHabits.length} done
                  </span>
                </div>

                <div className="space-y-2.5">
                  {stackHabits.map((habit) => (
                    <HabitRow
                      key={habit.id}
                      id={habit.id}
                      habitName={habit.name}
                      category={habit.category}
                      completed={habit.completed}
                      streak={habit.streak || 0}
                      history={
                        habit.history || [false, false, false, false, false, false, habit.completed]
                      }
                      weekDays={weekDays}
                      onToggle={() => handleLogHabitDate(habit.id, selectedDate, habit.completed)}
                      onToggleDate={(dateStr, currentStatus) =>
                        handleLogHabitDate(habit.id, dateStr, currentStatus)
                      }
                      onDelete={handleDeleteHabit}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
