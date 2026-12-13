import React from 'react';
import { Activity } from 'lucide-react';
import { calculateRecoveryStatus } from '../utils/muscleMap';

interface MuscleGroupProps {
  name: string;
  status: number;
  lastTrained: string;
}

const MuscleGroup = ({ name, status, lastTrained }: MuscleGroupProps) => {
  let color = 'bg-emerald-500';
  let statusText = 'SYSTEM READY';
  let badgeClass = 'text-emerald-600 dark:text-emerald-400';

  if (status < 50) {
    color = 'bg-rose-500';
    statusText = 'CRITICAL REPAIR';
    badgeClass = 'text-rose-600 dark:text-rose-400';
  } else if (status < 80) {
    color = 'bg-cyan-500';
    statusText = 'RECOVERING';
    badgeClass = 'text-cyan-600 dark:text-cyan-400';
  }

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center text-[11px] font-mono text-slate-600 dark:text-zinc-300">
        <span className="uppercase tracking-wider font-medium">{name.replace(/_/g, ' ')}</span>
        <span className="text-slate-400 dark:text-zinc-500">{lastTrained}</span>
      </div>

      <div className="h-2 w-full bg-slate-200/80 dark:bg-white/[0.06] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-700 ease-out`}
          style={{ width: `${status}%` }}
        />
      </div>

      <div className="flex justify-between items-center text-[10px] font-mono">
        <span className="text-slate-400 dark:text-zinc-500">{status}%</span>
        <span className={badgeClass}>{statusText}</span>
      </div>
    </div>
  );
};

export const MuscleMatrix = () => {
  const lastTrained = {
    CHEST_ACTUATORS: new Date().toISOString(),
    DORSAL_STABILIZERS: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    LOWER_LOCOMOTION: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    CORE_SYSTEMS: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
  };

  const getStatus = (dateStr: string) => Math.floor(calculateRecoveryStatus(dateStr));

  const formatTimeAgo = (dateStr: string) => {
    const diffHours = (new Date().getTime() - new Date(dateStr).getTime()) / (1000 * 60 * 60);
    if (diffHours < 1) return 'Just Now';
    if (diffHours < 24) return `${Math.floor(diffHours)}h ago`;
    const days = Math.floor(diffHours / 24);
    return `${days}d ago`;
  };

  return (
    <section className="evosan-glass-card rounded-2xl p-6 space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
          <Activity size={16} className="text-emerald-500" />
          Hardware Recovery Status
        </h3>
        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
      </div>

      <div className="space-y-4">
        <MuscleGroup
          name="CHEST_ACTUATORS"
          status={getStatus(lastTrained.CHEST_ACTUATORS)}
          lastTrained={formatTimeAgo(lastTrained.CHEST_ACTUATORS)}
        />
        <MuscleGroup
          name="DORSAL_STABILIZERS"
          status={getStatus(lastTrained.DORSAL_STABILIZERS)}
          lastTrained={formatTimeAgo(lastTrained.DORSAL_STABILIZERS)}
        />
        <MuscleGroup
          name="LOWER_LOCOMOTION"
          status={getStatus(lastTrained.LOWER_LOCOMOTION)}
          lastTrained={formatTimeAgo(lastTrained.LOWER_LOCOMOTION)}
        />
        <MuscleGroup
          name="CORE_SYSTEMS"
          status={getStatus(lastTrained.CORE_SYSTEMS)}
          lastTrained={formatTimeAgo(lastTrained.CORE_SYSTEMS)}
        />
      </div>
    </section>
  );
};
