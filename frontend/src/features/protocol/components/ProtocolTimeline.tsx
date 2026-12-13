'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  Columns3,
  Copy,
  Dumbbell,
  Edit3,
  Flame,
  LayoutGrid,
  List,
  MessageSquare,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Target,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { TITAN_SCHEDULE, ScheduleBlock } from '../constants';
import { useGetDailySummaryQuery } from '../../dashboard/slices/dashboardApiSlice';

type ViewMode = 'phases' | 'matrix' | 'timeline';

interface StoredBlock {
  id: string;
  start: string;
  end: string;
  activity: string;
  goal: string;
  type: ScheduleBlock['type'];
}

const SCHEDULE_STORAGE_KEY = 'evosan_protocol_schedule_v1';

const TYPE_ICON: Record<ScheduleBlock['type'], any> = {
  work: Briefcase,
  legacy: Zap,
  learning: BrainCircuit,
  physical: Dumbbell,
  personality: MessageSquare,
  recovery: Coffee,
};

const TYPE_META: Record<
  ScheduleBlock['type'],
  { label: string; stroke: string; dot: string; badge: string }
> = {
  work: {
    label: 'Execution',
    stroke: '#0ea5e9',
    dot: 'bg-sky-500',
    badge: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  },
  legacy: {
    label: 'Legacy',
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  },
  learning: {
    label: 'Learning',
    stroke: '#06b6d4',
    dot: 'bg-cyan-500',
    badge: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20',
  },
  physical: {
    label: 'Physical',
    stroke: '#14b8a6',
    dot: 'bg-teal-500',
    badge: 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20',
  },
  personality: {
    label: 'Presence',
    stroke: '#6366f1',
    dot: 'bg-indigo-500',
    badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
  },
  recovery: {
    label: 'Recovery',
    stroke: '#64748b',
    dot: 'bg-slate-500',
    badge: 'bg-slate-500/10 text-slate-700 dark:text-zinc-300 border-slate-500/20',
  },
};

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const getDurationMinutes = (block: StoredBlock) => {
  const start = toMinutes(block.start);
  let end = toMinutes(block.end);
  if (end <= start) end += 24 * 60;
  return end - start;
};

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

const formatClockSeconds = (secs: number) => {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, '0');
  const s = (secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
};

const findActiveBlock = (schedule: StoredBlock[], currentTime: Date) => {
  const now = currentTime.getHours() * 60 + currentTime.getMinutes();
  return schedule.find((block) => {
    const start = toMinutes(block.start);
    const end = toMinutes(block.end);
    if (end < start) {
      return now >= start || now < end;
    }
    return now >= start && now < end;
  });
};

const getBlockProgress = (block: StoredBlock, now: Date) => {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const startMin = toMinutes(block.start);
  let endMin = toMinutes(block.end);
  let adjustedNow = nowMin;

  if (endMin < startMin) {
    endMin += 24 * 60;
    if (adjustedNow < startMin) adjustedNow += 24 * 60;
  }

  const total = Math.max(endMin - startMin, 1);
  const elapsed = Math.max(adjustedNow - startMin, 0);
  const remaining = Math.max(endMin - adjustedNow, 0);
  const pct = Math.min(Math.round((elapsed / total) * 100), 100);
  const remText =
    remaining >= 60
      ? `${Math.floor(remaining / 60)}h ${remaining % 60}m left`
      : remaining > 0
        ? `${remaining}m left`
        : 'Wrapping up';

  return { pct, remText };
};

const BlockTypeIcon = ({ block, size = 16 }: { block: StoredBlock; size?: number }) => {
  const match = TITAN_SCHEDULE.find((b) => b.id === block.id);
  const IconComp = match
    ? match.icon
    : block.activity.toLowerCase().includes('sleep')
      ? Moon
      : TYPE_ICON[block.type] || Zap;
  return <IconComp size={size} />;
};

const getPhaseId = (start: string): 'morning' | 'execution' | 'evening' => {
  const mins = toMinutes(start);
  if (mins >= 300 && mins < 570) return 'morning'; // 05:00 - 09:30
  if (mins >= 570 && mins < 1200) return 'execution'; // 09:30 - 20:00
  return 'evening'; // 20:00 - 05:00
};

const DEFAULT_STORED_SCHEDULE: StoredBlock[] = TITAN_SCHEDULE.map(
  ({ id, start, end, activity, goal, type }) => ({
    id,
    start,
    end,
    activity,
    goal,
    type,
  })
);

export default function ProtocolTimeline() {
  const today = new Date().toISOString().split('T')[0];
  const checksKey = `evosan_protocol_checks_${today}`;
  const notesKey = `evosan_protocol_notes_${today}`;

  const [currentTime, setCurrentTime] = useState(new Date());
  const [schedule, setSchedule] = useState<StoredBlock[]>(DEFAULT_STORED_SCHEDULE);
  const [viewMode, setViewMode] = useState<ViewMode>('phases');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [weekChecks, setWeekChecks] = useState<{ label: string; count: number }[]>([]);

  // Inline Edit & Add Block state
  const [isEditing, setIsEditing] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<StoredBlock, 'id'>>({
    activity: '',
    goal: '',
    start: '21:00',
    end: '22:00',
    type: 'legacy',
  });

  // Focus Sprint Timer state (25 min default)
  const [sprintPresetMins, setSprintPresetMins] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const { data: summary } = useGetDailySummaryQuery(today);

  // Hydrate persisted schedule, checks, notes, and 7-day adherence strip
  useEffect(() => {
    try {
      const savedSchedule = localStorage.getItem(SCHEDULE_STORAGE_KEY);
      if (savedSchedule) {
        const parsed = JSON.parse(savedSchedule);
        if (Array.isArray(parsed) && parsed.length > 0) setSchedule(parsed);
      }

      const savedChecks = localStorage.getItem(checksKey);
      if (savedChecks) setCompletedMap(JSON.parse(savedChecks));

      const savedNotes = localStorage.getItem(notesKey);
      if (savedNotes) setNotesMap(JSON.parse(savedNotes));

      const history: { label: string; count: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = `evosan_protocol_checks_${d.toISOString().split('T')[0]}`;
        const raw = localStorage.getItem(key);
        const map = raw ? JSON.parse(raw) : {};
        const count = Object.values(map).filter(Boolean).length;
        history.push({
          label: d.toLocaleDateString(undefined, { weekday: 'narrow' }),
          count,
        });
      }
      setWeekChecks(history);
    } catch {
      // ignore corrupted storage
    }
  }, [checksKey, notesKey]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const persistSchedule = (next: StoredBlock[]) => {
    setSchedule(next);
    try {
      localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  };

  const toggleBlockDone = (id: string) => {
    setCompletedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(checksKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      const newCount = Object.values(next).filter(Boolean).length;
      setWeekChecks((w) =>
        w.length > 0 ? [...w.slice(0, -1), { ...w[w.length - 1], count: newCount }] : w
      );
      return next;
    });
  };

  const updateBlockNote = (id: string, value: string) => {
    setNotesMap((prev) => {
      const next = { ...prev, [id]: value };
      try {
        localStorage.setItem(notesKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const activeBlock = useMemo(
    () => findActiveBlock(schedule, currentTime),
    [schedule, currentTime]
  );
  const activeBlockIndex = schedule.findIndex((b) => b.id === activeBlock?.id);
  const inspectedBlock = useMemo(() => {
    if (selectedId) {
      return schedule.find((b) => b.id === selectedId) || activeBlock || schedule[0];
    }
    return activeBlock || schedule[0];
  }, [selectedId, activeBlock, schedule]);

  // Countdown tick for inline Focus Sprint Timer
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          toast.success(`Sprint complete for ${inspectedBlock.activity}!`, { icon: '🎯' });
          fetch('/api/gamification', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              duration: sprintPresetMins * 60,
              taskName: inspectedBlock.activity,
            }),
          }).catch(() => {});
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, sprintPresetMins, inspectedBlock.activity]);

  const startEditSelected = () => {
    setIsAdding(false);
    setDraft({
      activity: inspectedBlock.activity,
      goal: inspectedBlock.goal,
      start: inspectedBlock.start,
      end: inspectedBlock.end,
      type: inspectedBlock.type,
    });
    setIsEditing(true);
  };

  const startAddNew = () => {
    setIsEditing(false);
    setDraft({
      activity: '',
      goal: '',
      start: '12:30',
      end: '13:00',
      type: 'learning',
    });
    setIsAdding(true);
  };

  const handleSaveBlock = () => {
    if (!draft.activity.trim() || !draft.start || !draft.end) {
      toast.error('Please provide activity name, start, and end time.');
      return;
    }

    if (isAdding) {
      const newBlock: StoredBlock = {
        id: `custom_${Date.now()}`,
        ...draft,
        activity: draft.activity.trim(),
        goal: draft.goal.trim() || 'Focused execution',
      };
      const updated = [...schedule, newBlock].sort(
        (a, b) => toMinutes(a.start) - toMinutes(b.start)
      );
      persistSchedule(updated);
      setSelectedId(newBlock.id);
      setIsAdding(false);
      toast.success('Block added to protocol');
      return;
    }

    const updated = schedule.map((b) =>
      b.id === inspectedBlock.id
        ? {
            ...b,
            ...draft,
            activity: draft.activity.trim(),
            goal: draft.goal.trim() || b.goal,
          }
        : b
    );
    persistSchedule(updated);
    setIsEditing(false);
    toast.success('Block updated');
  };

  const handleDeleteBlock = (id: string) => {
    if (schedule.length <= 1) {
      toast.error('Keep at least one protocol block.');
      return;
    }
    const updated = schedule.filter((b) => b.id !== id);
    persistSchedule(updated);
    if (selectedId === id) setSelectedId(null);
    setIsEditing(false);
    toast.success('Block removed');
  };

  const handleResetDefault = () => {
    persistSchedule(DEFAULT_STORED_SCHEDULE);
    setSelectedId(null);
    setIsEditing(false);
    setIsAdding(false);
    toast.success('Restored default Titan Protocol');
  };

  const handleCopySummary = () => {
    const done = schedule.filter((b) => completedMap[b.id]).map((b) => `- [x] ${b.activity}`);
    const pending = schedule.filter((b) => !completedMap[b.id]).map((b) => `- [ ] ${b.activity}`);
    const text = `Titan Protocol (${today})\nCompleted: ${done.length}/${schedule.length}\n\n${[...done, ...pending].join('\n')}`;
    navigator.clipboard.writeText(text);
    toast.success('Protocol summary copied to clipboard');
  };

  const isInspectedActive = inspectedBlock.id === activeBlock?.id;
  const inspectedProgress = useMemo(
    () => (isInspectedActive ? getBlockProgress(inspectedBlock, currentTime) : null),
    [isInspectedActive, inspectedBlock, currentTime]
  );

  const timeString = useMemo(
    () =>
      currentTime.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    [currentTime]
  );

  const dialArcs = useMemo(() => {
    return schedule.map((block) => {
      const startMin = toMinutes(block.start);
      const dur = getDurationMinutes(block);
      const startAngle = (startMin / 1440) * 360 - 90 + 1.2;
      const endAngle = ((startMin + dur) / 1440) * 360 - 90 - 1.2;
      const safeEnd = Math.max(endAngle, startAngle + 2);
      return {
        block,
        path: describeArc(120, 120, 92, startAngle, safeEnd),
        meta: TYPE_META[block.type],
      };
    });
  }, [schedule]);

  const needlePos = useMemo(() => {
    const nowMin = currentTime.getHours() * 60 + currentTime.getMinutes();
    const angle = (nowMin / 1440) * 360 - 90;
    return polarToCartesian(120, 120, 92, angle);
  }, [currentTime]);

  const allocationStats = useMemo(() => {
    const totals: Partial<Record<ScheduleBlock['type'], number>> = {};
    for (const b of schedule) {
      totals[b.type] = (totals[b.type] || 0) + getDurationMinutes(b);
    }
    return (Object.entries(totals) as [ScheduleBlock['type'], number][]).map(([type, mins]) => ({
      type,
      mins,
      pct: (mins / 1440) * 100,
      meta: TYPE_META[type],
    }));
  }, [schedule]);

  const manualDoneCount = schedule.filter((b) => completedMap[b.id]).length;
  const habitsDone = summary?.habits_done ?? 0;
  const totalHabits = summary?.total_habits ?? 0;
  const adherenceText =
    totalHabits > 0
      ? `${Math.round((habitsDone / totalHabits) * 100)}%`
      : `${Math.round((manualDoneCount / Math.max(schedule.length, 1)) * 100)}%`;
  const streakDays = summary?.streak ?? 0;

  const phases = useMemo(
    () => [
      {
        id: 'morning',
        title: 'Morning Boot',
        window: '05:00 – 09:30',
        blocks: schedule.filter((b) => getPhaseId(b.start) === 'morning'),
      },
      {
        id: 'execution',
        title: 'Peak Execution',
        window: '09:30 – 20:00',
        blocks: schedule.filter((b) => getPhaseId(b.start) === 'execution'),
      },
      {
        id: 'evening',
        title: 'Evening & Legacy',
        window: '20:00 – 05:00',
        blocks: schedule.filter((b) => getPhaseId(b.start) === 'evening'),
      },
    ],
    [schedule]
  );

  return (
    <div className="space-y-6">
      {/* FULL-WIDTH 3-COLUMN COCKPIT HERO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Column 1 (4 cols): 24h Radial Cadence Dial + 7d Heatmap */}
        <div className="lg:col-span-4 evosan-glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
              24-Hour Cadence Dial
            </span>
            <span className="text-[10px] font-mono text-muted-foreground">Click any arc</span>
          </div>

          <div className="relative w-56 h-56 mx-auto flex items-center justify-center my-2">
            <svg className="w-full h-full" viewBox="0 0 240 240">
              <text
                x="120"
                y="16"
                textAnchor="middle"
                className="fill-muted-foreground text-[9px] font-mono"
              >
                00:00
              </text>
              <text
                x="224"
                y="123"
                textAnchor="middle"
                className="fill-muted-foreground text-[9px] font-mono"
              >
                06:00
              </text>
              <text
                x="120"
                y="232"
                textAnchor="middle"
                className="fill-muted-foreground text-[9px] font-mono"
              >
                12:00
              </text>
              <text
                x="18"
                y="123"
                textAnchor="middle"
                className="fill-muted-foreground text-[9px] font-mono"
              >
                18:00
              </text>

              <circle
                cx="120"
                cy="120"
                r="92"
                fill="none"
                className="stroke-slate-200 dark:stroke-white/10"
                strokeWidth="12"
              />

              {dialArcs.map(({ block, path, meta }) => {
                const isSelected = inspectedBlock.id === block.id;
                const isActive = activeBlock?.id === block.id;
                return (
                  <path
                    key={block.id}
                    d={path}
                    fill="none"
                    stroke={meta.stroke}
                    strokeWidth={isSelected ? 16 : isActive ? 14 : 11}
                    strokeLinecap="round"
                    opacity={isSelected || isActive ? 1 : 0.42}
                    className="cursor-pointer transition-all duration-300 hover:opacity-95"
                    onClick={() => {
                      setIsAdding(false);
                      setIsEditing(false);
                      setSelectedId(block.id);
                    }}
                  />
                );
              })}

              <circle
                cx={needlePos.x}
                cy={needlePos.y}
                r="5.5"
                className="fill-white stroke-emerald-500"
                strokeWidth="2.5"
                suppressHydrationWarning
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-8 text-center">
              <span
                className="text-2xl font-bold font-mono text-foreground tracking-tight"
                suppressHydrationWarning
              >
                {timeString}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mt-0.5 truncate max-w-[120px]">
                {activeBlock?.activity || 'Transition'}
              </span>
            </div>
          </div>

          {/* 7-Day Protocol Adherence Strip */}
          <div className="pt-3 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono uppercase tracking-widest text-muted-foreground">
                7-Day Check Strip
              </span>
              <div className="flex items-center gap-1.5">
                {weekChecks.map((day, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center gap-1"
                    title={`${day.count} blocks`}
                  >
                    <span
                      className={`w-4 h-4 rounded text-[9px] font-mono flex items-center justify-center border ${
                        day.count >= 5
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : day.count > 0
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                            : 'bg-slate-100 dark:bg-white/[0.04] text-muted-foreground border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8">
                <span className="text-[9px] font-mono uppercase text-muted-foreground block">
                  Adherence
                </span>
                <span className="text-xs font-bold text-foreground inline-flex items-center gap-1">
                  <ShieldCheck size={11} className="text-emerald-500" />
                  {adherenceText}
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8">
                <span className="text-[9px] font-mono uppercase text-muted-foreground block">
                  Streak
                </span>
                <span className="text-xs font-bold text-foreground inline-flex items-center gap-1">
                  <Flame size={11} className="text-cyan-500" />
                  {streakDays}d
                </span>
              </div>
              <div className="p-2 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/8">
                <span className="text-[9px] font-mono uppercase text-muted-foreground block">
                  Checked
                </span>
                <span className="text-xs font-bold text-foreground inline-flex items-center gap-1">
                  <Target size={11} className="text-sky-500" />
                  {manualDoneCount}/{schedule.length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Column 2 (5 cols): Inspector + Edit/Add Form + Block Notes + Focus Timer */}
        <div className="lg:col-span-5 evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col justify-between">
          {isEditing || isAdding ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <h2 className="font-serif text-xl font-semibold text-foreground">
                  {isAdding ? 'Add Protocol Block' : 'Edit Protocol Block'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setIsAdding(false);
                  }}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                    Activity Name
                  </label>
                  <input
                    type="text"
                    value={draft.activity}
                    onChange={(e) => setDraft({ ...draft, activity: e.target.value })}
                    placeholder="e.g. System Design Study"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 text-sm text-foreground outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                    Directive / Goal
                  </label>
                  <input
                    type="text"
                    value={draft.goal}
                    onChange={(e) => setDraft({ ...draft, goal: e.target.value })}
                    placeholder="e.g. Complete 1 distributed cache design"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 text-sm text-foreground outline-none focus:border-emerald-500/50"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                      Start
                    </label>
                    <input
                      type="time"
                      value={draft.start}
                      onChange={(e) => setDraft({ ...draft, start: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 text-xs font-mono text-foreground outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                      End
                    </label>
                    <input
                      type="time"
                      value={draft.end}
                      onChange={(e) => setDraft({ ...draft, end: e.target.value })}
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 text-xs font-mono text-foreground outline-none focus:border-emerald-500/50"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                      Category
                    </label>
                    <select
                      value={draft.type}
                      onChange={(e) =>
                        setDraft({ ...draft, type: e.target.value as ScheduleBlock['type'] })
                      }
                      className="w-full px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 text-xs text-foreground outline-none focus:border-emerald-500/50"
                    >
                      {(Object.keys(TYPE_META) as ScheduleBlock['type'][]).map((k) => (
                        <option key={k} value={k}>
                          {TYPE_META[k].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-border">
                {isEditing ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteBlock(inspectedBlock.id)}
                    className="px-3 py-2 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleSaveBlock}
                  className="evosan-cta-btn px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={13} /> {isAdding ? 'Create Block' : 'Save Changes'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${TYPE_META[inspectedBlock.type].badge}`}
                    >
                      {TYPE_META[inspectedBlock.type].label}
                    </span>
                    {isInspectedActive && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        Active Now
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedId && selectedId !== activeBlock?.id && (
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        Current →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={startEditSelected}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
                      title="Edit block"
                    >
                      <Edit3 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400 flex-shrink-0">
                    <BlockTypeIcon block={inspectedBlock} size={20} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-2xl font-semibold text-foreground leading-tight">
                      {inspectedBlock.activity}
                    </h2>
                    <p className="text-xs text-muted-foreground mt-1">
                      Directive:{' '}
                      <span className="text-foreground font-medium">{inspectedBlock.goal}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 mt-2 text-[11px] font-mono text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock size={11} className="text-emerald-500" />
                        {inspectedBlock.start} – {inspectedBlock.end}
                      </span>
                      <span>•</span>
                      <span>{formatDuration(getDurationMinutes(inspectedBlock))}</span>
                      {inspectedProgress && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                            {inspectedProgress.remText}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {inspectedProgress && (
                  <div className="mt-4">
                    <div className="flex justify-between text-[10px] font-mono text-muted-foreground mb-1">
                      <span>Block Elapsed</span>
                      <span>{inspectedProgress.pct}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200/80 dark:bg-black/45 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
                        style={{ width: `${inspectedProgress.pct}%` }}
                      />
                    </div>
                  </div>
                )}

                {/* Per-Block Scratchpad / Execution Notes */}
                <div className="mt-4">
                  <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground block mb-1.5">
                    Today&apos;s Block Notes
                  </label>
                  <textarea
                    rows={2}
                    value={notesMap[inspectedBlock.id] || ''}
                    onChange={(e) => updateBlockNote(inspectedBlock.id, e.target.value)}
                    placeholder={`Key deliverable or notes for ${inspectedBlock.activity}...`}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50/90 dark:bg-black/35 border border-slate-200/80 dark:border-white/10 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none focus:border-emerald-500/45 resize-none"
                  />
                </div>
              </div>

              {/* Inline Focus Sprint Timer + Complete CTA */}
              <div className="mt-4 pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-bold text-foreground px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-black/45 border border-slate-200/80 dark:border-white/10">
                    {formatClockSeconds(secondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.06] hover:bg-emerald-500/15 text-foreground hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200/80 dark:border-white/10 cursor-pointer transition-colors"
                    title={timerRunning ? 'Pause sprint' : 'Start focus sprint'}
                  >
                    {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      const nextPreset = sprintPresetMins === 25 ? 50 : 25;
                      setSprintPresetMins(nextPreset);
                      setSecondsLeft(nextPreset * 60);
                    }}
                    className="px-2 py-1 rounded-lg text-[10px] font-mono text-muted-foreground hover:text-foreground border border-slate-200/80 dark:border-white/10 cursor-pointer"
                    title="Toggle 25m / 50m sprint"
                  >
                    {sprintPresetMins}m
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => toggleBlockDone(inspectedBlock.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                    completedMap[inspectedBlock.id]
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35'
                      : 'evosan-cta-btn'
                  }`}
                >
                  <Check size={14} />
                  {completedMap[inspectedBlock.id] ? 'Completed Today' : 'Mark Complete'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Column 3 (3 cols): 24h Allocation Breakdown + Protocol Actions */}
        <div className="lg:col-span-3 flex flex-col gap-5">
          <div className="evosan-glass-card rounded-2xl p-5 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
                  24h Time Allocation
                </span>
                <span className="text-[10px] font-mono text-muted-foreground">
                  {schedule.length} blocks
                </span>
              </div>

              <div className="w-full h-3 rounded-full overflow-hidden flex gap-0.5 bg-slate-200/70 dark:bg-black/40 mb-4">
                {allocationStats.map((seg) => (
                  <div
                    key={seg.type}
                    style={{ width: `${seg.pct}%`, backgroundColor: seg.meta.stroke }}
                    className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                    title={`${seg.meta.label}: ${formatDuration(seg.mins)}`}
                  />
                ))}
              </div>

              <div className="space-y-2">
                {allocationStats.map((seg) => (
                  <div key={seg.type} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className={`w-2 h-2 rounded-full ${seg.meta.dot}`} />
                      {seg.meta.label}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatDuration(seg.mins)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-border space-y-2">
              <button
                type="button"
                onClick={startAddNew}
                className="w-full px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 text-foreground flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus size={13} className="text-emerald-500" /> Add Custom Block
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-medium bg-slate-50 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/35 text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Copy size={12} /> Copy Log
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="px-2.5 py-2 rounded-xl text-[11px] font-medium bg-slate-50 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-rose-500/35 text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw size={12} /> Reset
                </button>
              </div>

              <Link
                href="/focus"
                className="w-full px-3 py-2 rounded-xl text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/18 flex items-center justify-center gap-1.5 transition-all"
              >
                <BrainCircuit size={13} /> Open Fullscreen Deep Work
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* View Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold text-foreground">Schedule Architecture</h2>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 dark:bg-white/5 text-muted-foreground border border-slate-200/80 dark:border-white/10">
            <Zap size={10} className="text-emerald-500" />
            Live Sync
          </span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black/45 border border-slate-200/80 dark:border-white/10 text-[11px] font-medium">
          {(
            [
              { id: 'phases', label: 'Phase Board', icon: Columns3 },
              { id: 'matrix', label: 'Block Grid', icon: LayoutGrid },
              { id: 'timeline', label: 'Timeline', icon: List },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                viewMode === tab.id
                  ? 'bg-white dark:bg-white/10 text-foreground shadow-sm border border-slate-200/80 dark:border-white/15'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <tab.icon size={12} />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* VIEW 1: 3-PHASE CADENCE BOARD */}
      {viewMode === 'phases' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {phases.map((phase) => (
            <div key={phase.id} className="evosan-glass-card rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-border">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{phase.title}</h3>
                  <span className="text-[10px] font-mono text-muted-foreground">
                    {phase.window}
                  </span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 text-muted-foreground">
                  {phase.blocks.filter((b) => completedMap[b.id]).length}/{phase.blocks.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {phase.blocks.map((block) => {
                  const isActive = activeBlock?.id === block.id;
                  const isSelected = inspectedBlock.id === block.id;
                  const isChecked = Boolean(completedMap[block.id]);

                  return (
                    <div
                      key={block.id}
                      onClick={() => {
                        setIsAdding(false);
                        setIsEditing(false);
                        setSelectedId(block.id);
                      }}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : isSelected
                            ? 'bg-slate-100/90 dark:bg-white/[0.06] border-slate-300 dark:border-white/20'
                            : 'bg-slate-50/80 dark:bg-black/35 border-slate-200/80 dark:border-white/8 hover:border-slate-300 dark:hover:border-white/15'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                              isActive
                                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                : 'bg-slate-200/60 dark:bg-white/[0.05] text-muted-foreground'
                            }`}
                          >
                            <BlockTypeIcon block={block} size={15} />
                          </div>
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold truncate ${
                                isChecked && !isActive
                                  ? 'line-through text-muted-foreground'
                                  : 'text-foreground'
                              }`}
                            >
                              {block.activity}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {block.goal}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBlockDone(block.id);
                          }}
                          aria-label={`Toggle ${block.activity}`}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
                            isChecked
                              ? 'bg-emerald-500 border-emerald-500 text-white'
                              : 'border-slate-300 dark:border-white/20 text-muted-foreground/50 hover:border-emerald-500/50'
                          }`}
                        >
                          {isChecked ? (
                            <Check size={12} strokeWidth={3} />
                          ) : (
                            <CheckCircle2 size={12} />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-200/60 dark:border-white/6 text-[10px] font-mono text-muted-foreground">
                        <span>
                          {block.start} – {block.end}
                        </span>
                        <span>{formatDuration(getDurationMinutes(block))}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* VIEW 2: PROPORTIONAL BLOCK GRID */}
      {viewMode === 'matrix' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {schedule.map((block) => {
            const isActive = activeBlock?.id === block.id;
            const isChecked = Boolean(completedMap[block.id]);
            const meta = TYPE_META[block.type];

            return (
              <div
                key={block.id}
                onClick={() => {
                  setIsAdding(false);
                  setIsEditing(false);
                  setSelectedId(block.id);
                }}
                className={`evosan-glass-card rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer ${
                  isActive ? 'border-emerald-500/45' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-foreground">
                      <BlockTypeIcon block={block} size={16} />
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[9px] font-mono font-semibold uppercase border ${meta.badge}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleBlockDone(block.id);
                    }}
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center cursor-pointer ${
                      isChecked
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-slate-300 dark:border-white/20 text-muted-foreground/50'
                    }`}
                  >
                    <Check size={13} />
                  </button>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground">{block.activity}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{block.goal}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground pt-2 border-t border-border">
                  <span>
                    {block.start} – {block.end}
                  </span>
                  <span>{formatDuration(getDurationMinutes(block))}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 3: COMPACT TIMELINE */}
      {viewMode === 'timeline' && (
        <div className="relative pl-7 md:pl-10 space-y-3">
          <div className="absolute left-[11px] md:left-[15px] top-4 bottom-4 w-px bg-border" />
          {schedule.map((block, index) => {
            const isActive = index === activeBlockIndex;
            const isPast = activeBlockIndex !== -1 && index < activeBlockIndex;
            const isChecked = Boolean(completedMap[block.id]);
            const meta = TYPE_META[block.type];

            return (
              <div key={block.id} className="relative">
                <div
                  className={`absolute -left-[22px] md:-left-[26px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 z-10 ${
                    isActive
                      ? 'bg-emerald-400 border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.85)]'
                      : isChecked || isPast
                        ? 'bg-emerald-500/50 border-emerald-500/60'
                        : 'bg-background border-slate-300 dark:border-white/25'
                  }`}
                />
                <div
                  onClick={() => {
                    setIsAdding(false);
                    setIsEditing(false);
                    setSelectedId(block.id);
                  }}
                  className={`evosan-glass-card rounded-2xl p-4 flex items-center gap-4 cursor-pointer ${
                    isActive ? 'border-emerald-500/45' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-muted-foreground">
                    <BlockTypeIcon block={block} size={17} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-sm text-foreground">{block.activity}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-mono uppercase border ${meta.badge}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{block.goal}</p>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                    {block.start} – {block.end}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
