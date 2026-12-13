'use client';

import { CheckCircle2, BrainCircuit, TrendingUp, Droplets } from 'lucide-react';

interface HUDProps {
  habitsDone: number;
  totalHabits: number;
  lastMood: number;
  streak: number;
  waterIntake: number;
}

export default function HUD({ habitsDone, totalHabits, lastMood, streak, waterIntake }: HUDProps) {
  const isProtocolComplete = habitsDone === totalHabits && totalHabits > 0;
  const isMentalExcellent = lastMood >= 8;
  const isStreakActive = streak > 0;
  const isWaterComplete = waterIntake >= 3.0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Card 1: Protocol */}
      <div
        className={`evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl w-full text-left cursor-default flex flex-col justify-between ${
          isProtocolComplete ? 'border-primary/40' : ''
        }`}
      >
        <div className="w-full relative z-10">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/12 border border-primary/25 flex items-center justify-center text-primary flex-shrink-0">
              <CheckCircle2 size={15} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Protocol
            </span>
          </div>
          <div className="flex items-end gap-1.5 pl-0.5">
            <span className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {habitsDone}
            </span>
            <span className="text-muted-foreground mb-0.5 text-sm font-medium">
              / {totalHabits}
            </span>
          </div>
          <div className="w-full bg-slate-200/80 dark:bg-black/45 h-1.5 mt-3.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-primary to-emerald-300 h-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(16,185,129,0.4)]"
              style={{ width: `${totalHabits > 0 ? (habitsDone / totalHabits) * 100 : 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Card 2: Mental State */}
      <div
        className={`evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl w-full text-left cursor-default flex flex-col justify-between ${
          isMentalExcellent ? 'border-secondary/40' : ''
        }`}
      >
        <div className="w-full relative z-10">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-lg bg-secondary/12 border border-secondary/25 flex items-center justify-center text-secondary flex-shrink-0">
              <BrainCircuit size={15} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Mental
            </span>
          </div>
          <div className="flex items-end gap-1.5 pl-0.5">
            <span className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {lastMood}
            </span>
            <span className="text-muted-foreground mb-0.5 text-sm font-medium">/ 10</span>
          </div>
          <div className="flex gap-1 mt-3.5">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
                  i < lastMood
                    ? 'bg-secondary shadow-[0_0_8px_rgba(6,182,212,0.4)]'
                    : 'bg-slate-200/80 dark:bg-black/45'
                }`}
              ></div>
            ))}
          </div>
        </div>
      </div>

      {/* Card 3: Consistency */}
      <div
        className={`evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl w-full text-left cursor-default flex flex-col justify-between ${
          isStreakActive ? 'border-amber-500/35' : ''
        }`}
      >
        <div className="w-full relative z-10">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/12 border border-amber-500/25 flex items-center justify-center text-amber-500 dark:text-amber-300 flex-shrink-0">
              <TrendingUp size={15} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Streak
            </span>
          </div>
          <div className="flex items-end gap-1.5 pl-0.5">
            <span className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {streak}
            </span>
            <span className="text-muted-foreground mb-0.5 text-sm font-medium">days</span>
          </div>
          <div className="w-full bg-slate-200/80 dark:bg-black/45 h-1.5 mt-3.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-amber-500 to-amber-300 h-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(240,194,89,0.4)]"
              style={{ width: `${streak > 0 ? Math.min((streak / 30) * 100, 100) : 0}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Card 4: Biological Input (Water) */}
      <div
        className={`evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl w-full text-left cursor-default flex flex-col justify-between ${
          isWaterComplete ? 'border-blue-500/40' : ''
        }`}
      >
        <div className="w-full relative z-10">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/12 border border-blue-500/25 flex items-center justify-center text-blue-500 dark:text-blue-400 flex-shrink-0">
              <Droplets size={15} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Water
            </span>
          </div>
          <div className="flex items-end gap-1.5 pl-0.5">
            <span className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              {waterIntake.toFixed(1)}
            </span>
            <span className="text-muted-foreground mb-0.5 text-sm font-medium">/ 3.0 L</span>
          </div>
          <div className="w-full bg-slate-200/80 dark:bg-black/45 h-1.5 mt-3.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-blue-600 to-sky-400 h-full transition-all duration-700 ease-out shadow-[0_0_10px_rgba(59,130,246,0.4)]"
              style={{ width: `${Math.min((waterIntake / 3) * 100, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>
    </div>
  );
}
