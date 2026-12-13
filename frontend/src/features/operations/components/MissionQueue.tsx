'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Plus, Loader2, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetMissionsQuery,
  useAddMissionMutation,
  useUpdateMissionMutation,
  useDeleteMissionMutation,
} from '../slices/operationsApiSlice';

type MissionTab = 'today' | 'tomorrow' | 'backlog';
type MissionPriority = 'High' | 'Normal' | 'Low';

interface MissionItem {
  _id: string;
  title: string;
  dueDate?: string;
  priority?: MissionPriority | string;
  isCompleted?: boolean;
}

function toLocalIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const MissionQueue = () => {
  const { data: response, isLoading } = useGetMissionsQuery(undefined);
  const [addMission, { isLoading: isSaving }] = useAddMissionMutation();
  const [updateMission] = useUpdateMissionMutation();
  const [deleteMission] = useDeleteMissionMutation();

  const [activeTab, setActiveTab] = useState<MissionTab>('today');
  const [newTask, setNewTask] = useState('');
  const [priority, setPriority] = useState<MissionPriority>('Normal');
  const [isAdding, setIsAdding] = useState(false);

  const missions: MissionItem[] = useMemo(() => response?.data || [], [response?.data]);
  const todayStr = useMemo(() => toLocalIso(new Date()), []);

  const categorized = useMemo(() => {
    const todayList: MissionItem[] = [];
    const tomorrowList: MissionItem[] = [];
    const backlogList: MissionItem[] = [];

    missions.forEach((m) => {
      if (!m.isCompleted && m.dueDate && m.dueDate < todayStr) {
        backlogList.push(m);
      } else if (m.dueDate && m.dueDate > todayStr) {
        tomorrowList.push(m);
      } else {
        todayList.push(m);
      }
    });

    return { today: todayList, tomorrow: tomorrowList, backlog: backlogList };
  }, [missions, todayStr]);

  const filteredMissions = categorized[activeTab];

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;

    const targetDate = new Date();
    if (activeTab === 'tomorrow') {
      targetDate.setDate(targetDate.getDate() + 1);
    } else if (activeTab === 'backlog') {
      targetDate.setDate(targetDate.getDate() - 1);
    }

    try {
      await addMission({
        title: newTask.trim(),
        dueDate: toLocalIso(targetDate),
        priority,
      }).unwrap();
      setNewTask('');
      setPriority('Normal');
      setIsAdding(false);
      toast.success('Mission queued.');
    } catch (error) {
      console.error('Failed to add task', error);
      toast.error('Failed to queue mission.');
    }
  };

  const toggleTask = async (id: string, currentStatus: boolean) => {
    try {
      await updateMission({ id, isCompleted: !currentStatus }).unwrap();
    } catch (error) {
      console.error('Failed to toggle task', error);
      toast.error('Could not update mission status.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await deleteMission(id).unwrap();
      toast.success('Mission removed.');
    } catch (error) {
      console.error('Failed to delete task', error);
      toast.error('Failed to remove mission.');
    }
  };

  const priorityBadgeClass = (p?: string) => {
    if (p === 'High') {
      return 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400';
    }
    if (p === 'Low') {
      return 'border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400';
    }
    return 'border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300';
  };

  return (
    <section className="evosan-glass-card rounded-2xl overflow-hidden flex flex-col min-h-[560px] h-full">
      {/* Header */}
      <div className="p-5 border-b border-slate-200/80 dark:border-white/[0.06] flex justify-between items-center gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <Calendar size={16} className="text-emerald-500" />
            Mission Queue
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Prioritized action items by horizon.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {isAdding ? <X size={13} /> : <Plus size={13} />}
          {isAdding ? 'Close' : 'Add'}
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="p-2.5 border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/60 dark:bg-white/[0.02]">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-black/40">
          {(['today', 'tomorrow', 'backlog'] as const).map((tab) => {
            const active = activeTab === tab;
            const count = categorized[tab].length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`py-2 px-2 rounded-lg text-xs font-medium capitalize transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <span>{tab}</span>
                <span className="font-mono text-[10px] opacity-65">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Add Task Composer */}
      {isAdding && (
        <form
          onSubmit={handleAddTask}
          className="p-4 border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-black/25 space-y-2.5"
        >
          <input
            autoFocus
            type="text"
            placeholder="New tactical directive..."
            className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-black/45 px-3.5 py-2 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {(['High', 'Normal', 'Low'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                    priority === level
                      ? priorityBadgeClass(level)
                      : 'border-slate-200 dark:border-white/[0.08] text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={isSaving || !newTask.trim()}
              className="evosan-cta-btn rounded-lg px-3.5 py-1.5 text-[11px] font-semibold disabled:opacity-45 cursor-pointer"
            >
              {isSaving ? 'Saving...' : 'Queue Mission'}
            </button>
          </div>
        </form>
      )}

      {/* List */}
      <div className="flex-1 p-4 overflow-y-auto space-y-2.5 max-h-[560px] custom-scrollbar">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2">
            <Loader2 className="animate-spin text-emerald-500" size={22} />
            <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
              Loading Queue...
            </span>
          </div>
        ) : filteredMissions.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-200 dark:border-white/[0.08] rounded-xl bg-slate-50/40 dark:bg-white/[0.015]">
            <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              No active missions in {activeTab}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1">
              Click Add above or deploy a directive from Neural Analysis.
            </p>
          </div>
        ) : (
          filteredMissions.map((task) => (
            <div
              key={task._id}
              onClick={() => toggleTask(task._id, Boolean(task.isCompleted))}
              className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border transition-all cursor-pointer group select-none ${
                task.isCompleted
                  ? 'border-emerald-500/20 bg-emerald-500/[0.04] opacity-70'
                  : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] hover:border-emerald-500/35'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 shrink-0">
                  {task.isCompleted ? (
                    <CheckCircle2 size={17} className="text-emerald-500" />
                  ) : (
                    <Circle
                      size={17}
                      className="text-slate-300 dark:text-zinc-600 group-hover:text-emerald-500 transition-colors"
                    />
                  )}
                </div>

                <div className="min-w-0 space-y-1.5">
                  <p
                    className={`text-sm font-medium leading-snug break-words ${
                      task.isCompleted
                        ? 'line-through text-slate-400 dark:text-zinc-500'
                        : 'text-slate-900 dark:text-zinc-100'
                    }`}
                  >
                    {task.title}
                  </p>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {task.priority && (
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${priorityBadgeClass(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    )}
                    {task.dueDate && (
                      <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                        {task.dueDate}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteTask(task._id);
                }}
                className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors shrink-0 cursor-pointer"
                title="Delete mission"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
