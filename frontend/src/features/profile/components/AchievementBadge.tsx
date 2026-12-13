import { Lock, Trophy } from 'lucide-react';

interface BadgeProps {
  title: string;
  description: string;
  isUnlocked: boolean;
  icon?: React.ReactNode;
}

export const AchievementBadge = ({ title, description, isUnlocked, icon }: BadgeProps) => {
  return (
    <div
      className={`relative p-4 rounded-2xl border flex flex-col items-center text-center gap-2.5 transition-all duration-300 ${
        isUnlocked
          ? 'evosan-glass-card border-emerald-500/40 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] shadow-[0_10px_28px_-12px_rgba(16,185,129,0.35)]'
          : 'bg-slate-50/90 dark:bg-black/35 border-slate-200/80 dark:border-white/8 opacity-75'
      }`}
    >
      {/* Icon Container */}
      <div
        className={`p-3 rounded-xl flex items-center justify-center w-11 h-11 border ${
          isUnlocked
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-300'
            : 'bg-slate-200/70 dark:bg-white/[0.05] border-slate-200 dark:border-white/10 text-muted-foreground'
        }`}
      >
        {isUnlocked ? (
          typeof icon === 'string' ? (
            <span className="text-xl leading-none">{icon}</span>
          ) : (
            icon || <Trophy size={19} />
          )
        ) : (
          <Lock size={18} />
        )}
      </div>

      {/* Text Info */}
      <div>
        <h4
          className={`font-semibold text-sm ${
            isUnlocked ? 'text-foreground' : 'text-muted-foreground'
          }`}
        >
          {title}
        </h4>
        <p className="text-[10px] font-mono text-muted-foreground mt-1 uppercase tracking-wider leading-snug">
          {description}
        </p>
      </div>

      {isUnlocked && (
        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
          Unlocked
        </span>
      )}
    </div>
  );
};
