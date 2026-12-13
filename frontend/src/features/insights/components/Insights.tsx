'use client';

import { useMemo, useState } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Zap,
  Activity,
  Loader2,
  Sparkles,
  Check,
  Copy,
  RefreshCw,
  Brain,
  Target,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useLazyGetWeeklyInsightsQuery } from '../slices/insightApiSlice';
import { useAddMissionMutation } from '../../operations/slices/operationsApiSlice';
import {
  useGetCorrelationsQuery,
  useGetDailyHabitsQuery,
  useGetRecentJournalsQuery,
  useGetWeeklyStatsQuery,
} from '../../dashboard/slices/dashboardApiSlice';
import { WeeklyInsight } from '../types/insightTypes';

interface CorrelationsData {
  insights?: string[];
  neural_analysis?: {
    friction?: string;
    flow?: string;
    directive?: string;
  };
}

interface DailyHabitItem {
  id: string;
  name: string;
  completed?: boolean;
}

interface JournalSummaryItem {
  id?: string;
  mood?: number;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Insights() {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [lookbackDays, setLookbackDays] = useState<7 | 30 | 90>(30);
  const [analysis, setAnalysis] = useState<WeeklyInsight | null>(null);
  const [isAccepted, setIsAccepted] = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  const [triggerGenerate, { isFetching: isGenerating }] = useLazyGetWeeklyInsightsQuery();
  const [addMission, { isLoading: isAddingMission }] = useAddMissionMutation();

  const { data: rawCorrelations, isFetching: isFetchingCorrelations } =
    useGetCorrelationsQuery(lookbackDays);
  const { data: weeklyStats = [] } = useGetWeeklyStatsQuery();
  const { data: rawHabits = [] } = useGetDailyHabitsQuery(todayIso);
  const { data: rawJournals = [] } = useGetRecentJournalsQuery();

  const correlations = rawCorrelations as CorrelationsData | undefined;
  const habits = rawHabits as DailyHabitItem[];
  const journals = rawJournals as JournalSummaryItem[];

  const completedToday = habits.filter((h) => h.completed).length;
  const totalHabits = habits.length;
  const habitPct = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

  const avgMood =
    journals.length > 0
      ? (journals.reduce((acc, item) => acc + (item.mood || 0), 0) / journals.length).toFixed(1)
      : '0.0';

  const baselineScore = useMemo(() => {
    if (analysis) return analysis.score;
    const moodFactor = journals.length > 0 ? Number(avgMood) * 10 : 0;
    if (totalHabits === 0 && journals.length === 0) return 0;
    return Math.round((habitPct + moodFactor) / (totalHabits > 0 && journals.length > 0 ? 2 : 1));
  }, [analysis, journals.length, avgMood, totalHabits, habitPct]);

  const maxWeeklyHabits = Math.max(...weeklyStats.map((d) => d.habits || 0), 1);

  const signalCount =
    (correlations?.insights?.length || 0) + (correlations?.neural_analysis ? 3 : 0);

  const handleGenerateInsight = async () => {
    try {
      const data = await triggerGenerate().unwrap();
      if (data) {
        setAnalysis(data);
        setIsAccepted(false);
        toast.success('Weekly Neural Briefing compiled.');
      }
    } catch (err) {
      console.error('Failed to generate insights:', err);
      toast.error('Failed to compile weekly insights.');
    }
  };

  const handleAcceptProtocol = async () => {
    if (!analysis) return;
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);

      await addMission({
        title: `Protocol: ${analysis.directive}`,
        dueDate: tomorrow.toISOString().split('T')[0],
        priority: 'High',
      }).unwrap();

      setIsAccepted(true);
      toast.success('Tactical Directive deployed to Operations queue.');
    } catch (err) {
      console.error('Failed to accept protocol:', err);
      toast.error('Could not deploy directive to Operations.');
    }
  };

  const handleCopyBriefing = async () => {
    if (!analysis) return;
    const text = [
      `EVOSAN WEEKLY NEURAL BRIEFING (Score: ${analysis.score}%)`,
      '',
      `PATTERN RECOGNITION:\n${analysis.pattern}`,
      '',
      `FRICTION POINTS:\n${analysis.friction}`,
      '',
      `TACTICAL DIRECTIVE:\n${analysis.directive}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedBriefing(true);
      toast.success('Briefing copied to clipboard.');
      setTimeout(() => setCopiedBriefing(false), 1800);
    } catch {
      toast.error('Clipboard access unavailable.');
    }
  };

  const scoreAccentClass =
    baselineScore >= 70
      ? 'text-emerald-600 dark:text-emerald-400'
      : baselineScore >= 40
        ? 'text-cyan-600 dark:text-cyan-400'
        : 'text-slate-700 dark:text-zinc-200';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Brain size={12} />
            Neural Intelligence · Correlation Engine
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Neural Analysis
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            AI-driven pattern recognition across your journals, mood telemetry, and habit execution
            stacks.
          </p>
        </div>

        {/* Lookback Switcher + Primary Trigger */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setLookbackDays(days)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                  lookbackDays === days
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                {days}D Window
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGenerateInsight}
            disabled={isGenerating}
            className="evosan-cta-btn rounded-xl px-5 py-2.5 text-xs font-semibold tracking-wide flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 size={15} className="animate-spin" />
            ) : analysis ? (
              <RefreshCw size={15} />
            ) : (
              <Sparkles size={15} />
            )}
            {isGenerating
              ? 'Analyzing Neural Logs...'
              : analysis
                ? 'Refresh Weekly Briefing'
                : 'Run Weekly Analysis'}
          </button>
        </div>
      </header>

      {/* EXECUTIVE TELEMETRY KPI STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="evosan-glass-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
              {analysis ? 'Weekly Optimization' : 'Baseline Readiness'}
            </span>
            <span
              className={`mt-1.5 block text-3xl font-bold font-mono tabular-nums ${scoreAccentClass}`}
            >
              {baselineScore}%
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <Activity size={20} />
          </div>
        </div>

        <div className="evosan-glass-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
              Journal Samples
            </span>
            <span className="mt-1.5 block text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {journals.length}
            </span>
            <span className="text-[11px] font-mono text-cyan-600 dark:text-cyan-400">
              Mean Mood {avgMood}/10
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl border border-cyan-500/20 bg-cyan-500/10 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
            <Brain size={20} />
          </div>
        </div>

        <div className="evosan-glass-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
              Daily Habit Sync
            </span>
            <span className="mt-1.5 block text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {completedToday}/{totalHabits}
            </span>
            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              {habitPct}% Today
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 size={20} />
          </div>
        </div>

        <div className="evosan-glass-card rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
              Live Signals ({lookbackDays}D)
            </span>
            <span className="mt-1.5 block text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {signalCount}
            </span>
            <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
              {isFetchingCorrelations ? 'Scanning...' : 'Telemetry Online'}
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl border border-indigo-500/20 bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <TrendingUp size={20} />
          </div>
        </div>
      </section>

      {/* MAIN WORKSPACE SPLIT: LIVE CORRELATION RADAR + AI BRIEFING */}
      <div className="flex flex-col xl:flex-row items-stretch gap-6">
        {/* LEFT COLUMN: LIVE CORRELATION DIAGNOSTICS */}
        <section className="w-full xl:w-[440px] 2xl:w-[480px] shrink-0 evosan-glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                  <TrendingUp size={15} className="text-emerald-500" />
                  Live Correlation Radar
                </h2>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                  Continuous heuristic scan over the past {lookbackDays} days.
                </p>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400">
                {lookbackDays}D
              </span>
            </div>

            {isFetchingCorrelations ? (
              <div className="space-y-3 animate-pulse py-4">
                <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
                <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
                <div className="h-20 rounded-xl bg-slate-100 dark:bg-white/[0.04]" />
              </div>
            ) : correlations?.neural_analysis ? (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-rose-600 dark:text-rose-400">
                    <AlertTriangle size={12} /> System Friction
                  </span>
                  <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                    {correlations.neural_analysis.friction || 'No friction anomalies flagged.'}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                    <Zap size={12} /> Flow Trigger
                  </span>
                  <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                    {correlations.neural_analysis.flow ||
                      'Collect additional daily logs to map peak triggers.'}
                  </p>
                </div>

                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] p-4 space-y-1">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                    <Target size={12} /> Primary Directive
                  </span>
                  <p className="text-xs font-medium text-slate-900 dark:text-zinc-100 leading-relaxed">
                    {correlations.neural_analysis.directive || 'Maintain daily logging cadence.'}
                  </p>
                </div>
              </div>
            ) : correlations?.insights && correlations.insights.length > 0 ? (
              <div className="space-y-2.5">
                {correlations.insights.map((insight, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3.5 text-xs text-slate-700 dark:text-zinc-300 leading-relaxed flex items-start gap-2.5"
                  >
                    <Sparkles size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{insight}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/[0.08] bg-slate-50/50 dark:bg-white/[0.015] p-6 text-center space-y-2">
                <Brain size={22} className="text-slate-300 dark:text-zinc-600 mx-auto" />
                <p className="text-xs font-medium text-slate-700 dark:text-zinc-300">
                  Calibrating Correlation Engine
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                  Log more habits and journal entries to unlock longitudinal flow vs. friction
                  correlations.
                </p>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
            <span>Correlation Engine v1.0</span>
            <span className="text-emerald-600 dark:text-emerald-400">System Operational</span>
          </div>
        </section>

        {/* RIGHT COLUMN: AI WEEKLY BRIEFING OR SYNTHESIS READINESS */}
        <section className="flex-1 min-w-0 evosan-glass-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          {!analysis ? (
            <div className="flex-1 flex flex-col justify-between gap-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                    <Sparkles size={15} className="text-emerald-500" />
                    AI Weekly Executive Briefing
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                    Synthesizes your recent journals and habit execution into an actionable weekly
                    optimization protocol.
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-[0.16em] px-2.5 py-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  Ready to Compile
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <Zap size={15} />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    1. Pattern Recognition
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Identifies recurring momentum builders across your highest-mood journal days.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-600 dark:text-rose-400">
                    <AlertTriangle size={15} />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    2. Friction Diagnostics
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Surfaces recurring bottlenecks, missed protocol stacks, and energy drains.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-4 space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                    <Target size={15} />
                  </div>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                    3. Mission Deployment
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                    Generates a concrete directive you can push straight to tomorrow&apos;s
                    Operations queue.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] bg-slate-50/60 dark:bg-black/25 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">
                    Generate Briefing from {journals.length} Journals &amp; {totalHabits} Active
                    Protocols
                  </p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Click to run LLM synthesis and calculate your weekly optimization index.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerateInsight}
                  disabled={isGenerating}
                  className="evosan-cta-btn shrink-0 rounded-xl px-5 py-3 text-xs font-semibold tracking-wide flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isGenerating ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  {isGenerating ? 'Analyzing Data...' : 'Run Weekly Analysis'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
              {/* Top Result Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] px-2.5 py-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    Optimization Score: {analysis.score}%
                  </span>
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    Weekly Briefing Compiled
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyBriefing}
                    className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedBriefing ? (
                      <Check size={13} className="text-emerald-500" />
                    ) : (
                      <Copy size={13} />
                    )}
                    {copiedBriefing ? 'Copied' : 'Copy Briefing'}
                  </button>
                </div>
              </div>

              {/* Pattern + Friction Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.05] p-5 space-y-2">
                  <h3 className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">
                    <Zap size={14} /> Pattern Recognition
                  </h3>
                  <p className="text-xs md:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                    {analysis.pattern}
                  </p>
                </div>

                <div className="rounded-xl border border-rose-500/20 bg-rose-500/[0.05] p-5 space-y-2">
                  <h3 className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-rose-600 dark:text-rose-400">
                    <AlertTriangle size={14} /> Friction Points
                  </h3>
                  <p className="text-xs md:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                    {analysis.friction}
                  </p>
                </div>
              </div>

              {/* Tactical Directive Action Box */}
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] p-5 md:p-6 flex flex-col md:flex-row items-start gap-4">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 shrink-0">
                  <ArrowRight size={18} />
                </div>
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300 mb-1.5">
                      Tactical Directive · Next 24 Hours
                    </h3>
                    <p className="font-serif text-lg md:text-xl text-slate-900 dark:text-zinc-100 leading-snug">
                      &ldquo;{analysis.directive}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleAcceptProtocol}
                      disabled={isAccepted || isAddingMission}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                        isAccepted
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 cursor-default'
                          : 'evosan-cta-btn'
                      }`}
                    >
                      {isAddingMission && <Loader2 className="animate-spin" size={14} />}
                      {isAccepted ? (
                        <>
                          <Check size={14} /> Deployed to Operations
                        </>
                      ) : (
                        'Deploy as High-Priority Mission'
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAnalysis(null)}
                      className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white/80 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-4 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM SECTION: 7-DAY EXECUTION & MOOD TELEMETRY MATRIX */}
      <section className="evosan-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <BarChart3 size={16} className="text-cyan-500" />
              7-Day Behavioral Telemetry Breakdown
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Daily habit execution volume paired with recorded cognitive mood state.
            </p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Habits
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500" /> Mood (/10)
            </span>
          </div>
        </div>

        {weeklyStats.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 dark:text-zinc-400">
            No weekly telemetry recorded yet. Check off habits or log a journal entry to populate
            daily bars.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {weeklyStats.map((entry, idx) => {
              const habitWidth = Math.min(
                100,
                Math.round(((entry.habits || 0) / maxWeeklyHabits) * 100)
              );
              const moodWidth = Math.min(100, Math.round(((entry.mood || 0) / 10) * 100));
              return (
                <div
                  key={`${entry.day}-${idx}`}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-semibold text-slate-800 dark:text-zinc-200">
                      {(entry as { date?: string; day?: string }).date || entry.day}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                      {entry.habits}h · {entry.mood}m
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                        <span>Habits</span>
                        <span>{entry.habits}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                          style={{ width: `${habitWidth}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                        <span>Mood</span>
                        <span>{entry.mood}/10</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-cyan-500 transition-all duration-500"
                          style={{ width: `${moodWidth}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
