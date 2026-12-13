'use client';

import Link from 'next/link';
import { Zap, Shield, Target, Archive } from 'lucide-react';
import { MissionQueue } from './MissionQueue';
import { DataBank } from './DataBank';
import { useGetMissionsQuery, useGetArchivesQuery } from '../slices/operationsApiSlice';

interface MissionSummary {
  _id: string;
  isCompleted?: boolean;
}

export default function Operations() {
  const { data: missionsRes } = useGetMissionsQuery(undefined);
  const { data: archivesRes } = useGetArchivesQuery(undefined);

  const missions: MissionSummary[] = missionsRes?.data || [];
  const archives: unknown[] = archivesRes?.data || [];

  const pendingMissions = missions.filter((m) => !m.isCompleted).length;
  const completedMissions = missions.filter((m) => m.isCompleted).length;

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Shield size={12} />
            Tactical Operations · Command Deck
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Operations
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Stage daily tactical missions, track prioritized directives, and store technical notes
            inside your encrypted Data Bank.
          </p>
        </div>

        {/* TELEMETRY + FOCUS CTA */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
                Pending
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                <Target size={14} className="text-cyan-500" />
                {pendingMissions}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
                Done
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {completedMissions}
              </span>
            </div>
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.08] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300/80">
                Archives
              </span>
              <span className="mt-1 inline-flex items-center gap-1.5 text-xl font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                <Archive size={14} />
                {archives.length}
              </span>
            </div>
          </div>

          <Link
            href="/focus"
            className="evosan-cta-btn rounded-xl px-5 py-3 text-xs font-semibold tracking-wide flex items-center gap-2"
          >
            <Zap size={15} />
            Enter Focus Mode
          </Link>
        </div>
      </header>

      {/* SPLIT WORKSPACE: MISSION QUEUE + DATA BANK */}
      <div className="flex flex-col xl:flex-row items-stretch gap-6">
        <div className="w-full xl:w-[440px] 2xl:w-[480px] shrink-0">
          <MissionQueue />
        </div>
        <div className="flex-1 min-w-0">
          <DataBank />
        </div>
      </div>
    </div>
  );
}
