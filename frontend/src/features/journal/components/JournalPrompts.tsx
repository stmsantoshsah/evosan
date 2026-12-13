'use client';

import { Sun, Moon, BrainCircuit } from 'lucide-react';

interface JournalPromptsProps {
  onSelect: (prompt: string) => void;
}

export function JournalPrompts({ onSelect }: JournalPromptsProps) {
  const prompts = [
    {
      id: 'morning',
      label: 'Morning Prep',
      icon: <Sun size={13} className="text-emerald-500" />,
      text: 'MORNING INIT\n\n1. Primary Objective:\n2. Potential Blocker:\n3. I am grateful for: ',
    },
    {
      id: 'dump',
      label: 'Brain Dump',
      icon: <BrainCircuit size={13} className="text-cyan-500" />,
      text: 'CORE DUMP\n\n- Current Load:\n- Anomalies:\n- Next Action: ',
    },
    {
      id: 'evening',
      label: 'Evening Review',
      icon: <Moon size={13} className="text-indigo-500" />,
      text: "SYSTEM SHUTDOWN\n\n- Wins:\n- Protocol Failures:\n- Tomorrow's Focus: ",
    },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {prompts.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => onSelect(p.text)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.03] hover:border-emerald-500/35 hover:bg-emerald-500/[0.06] text-xs font-medium text-slate-700 dark:text-zinc-200 transition-all cursor-pointer"
        >
          {p.icon}
          {p.label}
        </button>
      ))}
    </div>
  );
}
