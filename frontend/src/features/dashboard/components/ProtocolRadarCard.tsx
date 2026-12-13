'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowUpRight, Clock, Zap } from 'lucide-react';
import { getCurrentBlock, TITAN_SCHEDULE } from '../../protocol/constants';

interface ProtocolRadarCardProps {
  currentTime: Date;
}

export default function ProtocolRadarCard({ currentTime }: ProtocolRadarCardProps) {
  const currentBlock = useMemo(() => getCurrentBlock(currentTime), [currentTime]);

  const { remainingText, progressPct, upcomingBlocks } = useMemo(() => {
    if (!currentBlock) {
      return {
        remainingText: '',
        progressPct: 0,
        upcomingBlocks: TITAN_SCHEDULE.slice(0, 2),
      };
    }

    const nowMin = currentTime.getHours() * 60 + currentTime.getMinutes();
    const [startH, startM] = currentBlock.start.split(':').map(Number);
    const [endH, endM] = currentBlock.end.split(':').map(Number);

    let startMin = startH * 60 + startM;
    let endMin = endH * 60 + endM;
    let adjustedNow = nowMin;

    if (endMin < startMin) {
      endMin += 24 * 60;
      if (adjustedNow < startMin) adjustedNow += 24 * 60;
    }

    const total = Math.max(endMin - startMin, 1);
    const elapsed = Math.max(adjustedNow - startMin, 0);
    const remaining = Math.max(endMin - adjustedNow, 0);
    const pct = Math.min(Math.round((elapsed / total) * 100), 100);

    let remText = '';
    if (remaining >= 60) {
      remText = `${Math.floor(remaining / 60)}h ${remaining % 60}m left`;
    } else if (remaining > 0) {
      remText = `${remaining}m left`;
    }

    const currentIndex = TITAN_SCHEDULE.findIndex((b) => b.id === currentBlock.id);
    const next1 = TITAN_SCHEDULE[(currentIndex + 1) % TITAN_SCHEDULE.length];
    const next2 = TITAN_SCHEDULE[(currentIndex + 2) % TITAN_SCHEDULE.length];

    return {
      remainingText: remText,
      progressPct: pct,
      upcomingBlocks: [next1, next2],
    };
  }, [currentBlock, currentTime]);

  return (
    <div className="evosan-glass-card evosan-glass-card-interactive rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
          Protocol Radar
        </span>
        <Link
          href="/protocol"
          className="text-[11px] font-medium text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 flex items-center gap-1 transition-colors"
        >
          Full Schedule <ArrowUpRight size={13} />
        </Link>
      </div>

      {/* Active Block */}
      <div className="p-3.5 rounded-xl bg-slate-50/90 dark:bg-white/[0.03] border border-emerald-500/25">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
              {currentBlock ? <currentBlock.icon size={15} /> : <Zap size={15} />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground truncate">
                {currentBlock?.activity || 'Off Protocol'}
              </p>
              <p className="text-[10px] text-muted-foreground truncate">
                {currentBlock?.goal || 'Free window'} • {currentBlock?.start}–{currentBlock?.end}
              </p>
            </div>
          </div>

          {remainingText && (
            <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 flex-shrink-0">
              {remainingText}
            </span>
          )}
        </div>

        <div className="w-full bg-slate-200/80 dark:bg-black/45 h-1.5 mt-3 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-700"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Next Up Queue */}
      <div className="mt-3 space-y-1.5">
        <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground/70 block">
          Up Next
        </span>
        {upcomingBlocks.map((block) => (
          <div
            key={block.id}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8 text-xs"
          >
            <div className="flex items-center gap-2 min-w-0">
              <block.icon size={13} className="text-muted-foreground flex-shrink-0" />
              <span className="font-medium text-foreground truncate">{block.activity}</span>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 flex-shrink-0 ml-2">
              <Clock size={10} />
              {block.start}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
