'use client';

import Link from 'next/link';
import { CheckCircle2, BrainCircuit, TrendingUp, Droplets, ArrowUpRight } from 'lucide-react';

interface ReadinessCardProps {
  habitsDone: number;
  totalHabits: number;
  lastMood: number;
  streak: number;
  waterIntake: number;
}

export default function ReadinessCard({
  habitsDone,
  totalHabits,
  lastMood,
  streak,
  waterIntake,
}: ReadinessCardProps) {
  const habitPct = totalHabits > 0 ? Math.min(habitsDone / totalHabits, 1) : 0;
  const moodPct = Math.min(lastMood / 10, 1);
  const waterPct = Math.min(waterIntake / 3, 1);
  const streakPct = streak > 0 ? Math.min(streak / 14, 1) : 0;

  const score = Math.round(habitPct * 40 + moodPct * 30 + waterPct * 20 + streakPct * 10);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  const statusLabel =
    score >= 80 ? 'Peak Flow' : score >= 50 ? 'Operational' : score > 0 ? 'Warming Up' : 'Standby';

  return (
    <div className="evosan-glass-card evosan-glass-card-interactive rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Daily Readiness
          </span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm font-semibold text-foreground">{statusLabel}</span>
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                score >= 80
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]'
                  : score > 0
                    ? 'bg-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.9)]'
                    : 'bg-zinc-500'
              }`}
            />
          </div>
        </div>
        <Link
          href="/health"
          className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
        >
          Vitals <ArrowUpRight size={13} />
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* SVG Circular Readiness Gauge */}
        <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 104 104" aria-hidden="true">
            <defs>
              <linearGradient id="evosanReadinessGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
            </defs>
            <circle
              cx="52"
              cy="52"
              r={radius}
              fill="none"
              className="stroke-slate-200 dark:stroke-white/10"
              strokeWidth="8"
            />
            <circle
              cx="52"
              cy="52"
              r={radius}
              fill="none"
              stroke="url(#evosanReadinessGrad)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold font-mono tabular-nums text-foreground tracking-tight leading-none">
              {score}%
            </span>
            <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground mt-1">
              Index
            </span>
          </div>
        </div>

        {/* Interactive 2x2 Sub-Metrics */}
        <div className="grid grid-cols-2 gap-2.5 w-full">
          <Link
            href="/habits"
            className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 hover:border-emerald-500/35 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <CheckCircle2 size={12} className="text-emerald-500" />
              Protocol
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-foreground">
              {habitsDone}
              <span className="text-xs font-normal text-muted-foreground"> / {totalHabits}</span>
            </div>
          </Link>

          <Link
            href="/journal"
            className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 hover:border-cyan-500/35 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <BrainCircuit size={12} className="text-cyan-500" />
              Mental
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-foreground">
              {lastMood}
              <span className="text-xs font-normal text-muted-foreground"> / 10</span>
            </div>
          </Link>

          <Link
            href="/habits"
            className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 hover:border-emerald-500/35 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <TrendingUp size={12} className="text-sky-500 dark:text-sky-400" />
              Streak
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-foreground">
              {streak}
              <span className="text-xs font-normal text-muted-foreground">
                {' '}
                {streak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </Link>

          <Link
            href="/health"
            className="p-2.5 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 hover:border-cyan-500/35 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Droplets size={12} className="text-blue-500" />
              Water
            </div>
            <div className="mt-1 text-base font-bold font-mono tabular-nums text-foreground">
              {waterIntake.toFixed(1)}
              <span className="text-xs font-normal text-muted-foreground"> / 3L</span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
