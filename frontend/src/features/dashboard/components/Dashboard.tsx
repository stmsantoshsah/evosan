'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  ArrowUpRight,
  BookOpen,
  BrainCircuit,
  Dumbbell,
  MessageSquare,
  Settings,
  Sparkles,
} from 'lucide-react';
import { selectCurrentUser } from '../../auth/slices/authSlice';
import HistoryChart from './HistoryChart';
import CommandBar from './CommandBar';
import InsightsPanel from './InsightsPanel';
import ReadinessCard from './ReadinessCard';
import ProtocolRadarCard from './ProtocolRadarCard';
import QuickHabitsCard from './QuickHabitsCard';
import ChatPanel from './ChatPanel';
import {
  useGetDailyHabitsQuery,
  useGetRecentJournalsQuery,
  useGetWeeklyStatsQuery,
  useGetDailySummaryQuery,
} from '../slices/dashboardApiSlice';

interface JournalSummary {
  _id?: string;
  id?: string;
  content?: string;
  mood?: number;
  created_at?: string;
}

interface DailyHabit {
  id: string;
  completed?: boolean;
}

const getGreeting = (hour: number) => {
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
};

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function Dashboard() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const currentUser = useSelector(selectCurrentUser);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const today = useMemo(() => toLocalIsoDate(currentTime), [currentTime]);

  const { data: rawHabits = [] } = useGetDailyHabitsQuery(today);
  const { data: rawJournals = [] } = useGetRecentJournalsQuery();
  const { data: chartData = [] } = useGetWeeklyStatsQuery();
  const { data: summary } = useGetDailySummaryQuery(today);

  const habits = rawHabits as DailyHabit[];
  const journals = rawJournals as JournalSummary[];

  const firstName = useMemo(() => {
    const raw = currentUser?.full_name || currentUser?.name || '';
    const trimmed = raw.trim();
    if (!trimmed) return 'Operator';
    const first = trimmed.split(/\s+/)[0];
    return first.charAt(0).toUpperCase() + first.slice(1);
  }, [currentUser]);

  const greeting = getGreeting(currentTime.getHours());
  const recentJournals = useMemo(() => journals.slice(0, 3), [journals]);

  const habitsDone = summary?.habits_done ?? habits.filter((h) => h.completed).length;
  const totalHabits = summary?.total_habits ?? habits.length;
  const lastMood = summary?.mood && summary.mood > 0 ? summary.mood : (journals[0]?.mood ?? 0);
  const streak = summary?.streak ?? 0;
  const waterIntake = summary?.water ?? 0;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-5 md:space-y-6 pb-10">
      {/* TOP STUDIO COMMAND HEADER */}
      <div className="evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-[220px]">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              System Online
            </span>
            <span className="text-[11px] font-mono text-muted-foreground" suppressHydrationWarning>
              {currentTime.toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
          <h1
            className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-foreground mt-1.5 leading-none"
            suppressHydrationWarning
          >
            {greeting}, {firstName}
          </h1>
        </div>

        <div className="flex-1 max-w-2xl w-full">
          <CommandBar />
        </div>
      </div>

      {/* BENTO ROW 1: READINESS RING + PROTOCOL RADAR + INTERACTIVE HABITS */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 md:gap-5">
        <div className="xl:col-span-5">
          <ReadinessCard
            habitsDone={habitsDone}
            totalHabits={totalHabits}
            lastMood={lastMood}
            streak={streak}
            waterIntake={waterIntake}
          />
        </div>
        <div className="xl:col-span-4">
          <ProtocolRadarCard currentTime={currentTime} />
        </div>
        <div className="md:col-span-2 xl:col-span-3">
          <QuickHabitsCard habits={habits as never} dateStr={today} />
        </div>
      </div>

      {/* BENTO ROW 2: PERFORMANCE TREND + NEURAL ANALYSIS & QUICK LAUNCH */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-start">
        <div className="lg:col-span-7 space-y-5">
          <HistoryChart data={chartData} />

          {/* RECENT REFLECTIONS STRIP */}
          <div className="evosan-glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BookOpen size={15} className="text-emerald-500 dark:text-emerald-400" />
                Recent Reflections
              </h2>
              <Link
                href="/journal"
                className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
              >
                Open Journal <ArrowUpRight size={13} />
              </Link>
            </div>

            {recentJournals.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 text-xs text-muted-foreground flex items-center justify-between">
                <span>
                  No reflections logged yet. Capture today&apos;s thoughts to train recall.
                </span>
                <Link
                  href="/journal"
                  className="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline ml-3 shrink-0"
                >
                  Write entry →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {recentJournals.map((entry, idx) => (
                  <Link
                    key={entry._id || entry.id || idx}
                    href="/journal"
                    className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 hover:border-emerald-500/35 transition-all flex flex-col justify-between gap-2 group"
                  >
                    <p className="text-xs text-foreground/90 leading-relaxed line-clamp-3">
                      &ldquo;{entry.content}&rdquo;
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-white/8 text-[10px] font-mono text-muted-foreground">
                      <span>
                        {entry.created_at
                          ? new Date(entry.created_at).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                            })
                          : 'Recent'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        Mood {entry.mood ?? 5}/10
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 Columns: Neural Analysis + Quick Launch */}
        <div className="lg:col-span-5 space-y-5">
          <InsightsPanel />

          <div className="evosan-glass-card p-5 rounded-2xl">
            <h2 className="text-[10px] font-mono font-bold text-muted-foreground mb-3.5 uppercase tracking-[0.2em]">
              Quick Launch
            </h2>
            <Link href="/focus" className="block mb-3">
              <button
                type="button"
                className="evosan-cta-btn w-full py-3 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
              >
                <BrainCircuit size={15} /> Enter Deep Work
              </button>
            </Link>

            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/journal"
                className="p-3 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
              >
                <Sparkles
                  size={15}
                  className="text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
                />
                <span className="text-[11px] font-medium text-foreground">Voice Log</span>
              </Link>
              <Link
                href="/health"
                className="p-3 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
              >
                <Dumbbell
                  size={15}
                  className="text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
                />
                <span className="text-[11px] font-medium text-foreground">Workout</span>
              </Link>
              <Link
                href="/settings"
                className="p-3 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 transition-all flex flex-col items-center justify-center gap-1.5 text-center group"
              >
                <Settings
                  size={15}
                  className="text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors"
                />
                <span className="text-[11px] font-medium text-foreground">Settings</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button (FAB) for Neural Chat Trigger */}
      <button
        type="button"
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-6 right-6 z-50 w-13 h-13 rounded-full bg-slate-900 dark:bg-zinc-900/95 text-white border border-slate-700 dark:border-white/15 hover:border-emerald-500/50 shadow-[0_12px_32px_rgba(0,0,0,0.45)] flex items-center justify-center group cursor-pointer transition-all hover:-translate-y-0.5"
        aria-label="Toggle Neural Chat"
      >
        <MessageSquare
          size={20}
          className={`text-emerald-400 transition-transform duration-500 ${
            isChatOpen ? 'rotate-180 scale-90' : 'group-hover:rotate-12'
          }`}
        />
        <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 bg-emerald-400 rounded-full border-2 border-background animate-pulse" />
      </button>

      {isChatOpen && (
        <div className="fixed bottom-24 right-6 w-[360px] md:w-[400px] h-[550px] z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <ChatPanel onClose={() => setIsChatOpen(false)} />
        </div>
      )}
    </div>
  );
}
