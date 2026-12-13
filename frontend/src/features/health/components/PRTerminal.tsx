import React from 'react';
import { Trophy, Clock } from 'lucide-react';

interface PRCardProps {
  title: string;
  value: string;
  date: string;
  icon: React.ReactNode;
}

const PRCard = ({ title, value, date, icon }: PRCardProps) => (
  <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/75 dark:bg-white/[0.025] p-4 flex flex-col justify-between gap-2">
    <div className="flex justify-between items-start">
      <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-[0.16em]">
        {title}
      </span>
      <span className="text-emerald-600 dark:text-emerald-400">{icon}</span>
    </div>
    <div>
      <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
        {value}
      </div>
      <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono mt-0.5">
        {date}
      </div>
    </div>
  </div>
);

export const PRTerminal = () => {
  return (
    <section className="evosan-glass-card rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
          <Trophy size={16} className="text-cyan-500" />
          Personal Records Terminal
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
          Benchmarks
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <PRCard title="Bench Press" value="100 kg" date="12 days ago" icon={<Trophy size={14} />} />
        <PRCard title="Deadlift" value="140 kg" date="1 month ago" icon={<Trophy size={14} />} />
        <PRCard title="5k Run" value="24:30" date="2 months ago" icon={<Clock size={14} />} />
        <PRCard title="Plank" value="04:15" date="3 weeks ago" icon={<Clock size={14} />} />
      </div>
    </section>
  );
};
