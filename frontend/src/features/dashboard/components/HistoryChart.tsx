'use client';

import { useMemo, useState } from 'react';
import { Activity } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

type MetricFilter = 'all' | 'habits' | 'mood';

interface ChartEntry {
  date?: string;
  habits?: number;
  mood?: number;
}

export default function HistoryChart({ data }: { data: ChartEntry[] }) {
  const [filter, setFilter] = useState<MetricFilter>('all');

  const hasActivity = useMemo(
    () =>
      Boolean(
        data && data.length > 0 && data.some((d) => (d?.habits ?? 0) > 0 || (d?.mood ?? 0) > 0)
      ),
    [data]
  );

  const isPlaceholder = !hasActivity;
  const chartData = isPlaceholder
    ? [
        { date: 'Mon', habits: 2, mood: 6 },
        { date: 'Tue', habits: 4, mood: 7 },
        { date: 'Wed', habits: 3, mood: 5 },
        { date: 'Thu', habits: 5, mood: 8 },
        { date: 'Fri', habits: 4, mood: 7 },
        { date: 'Sat', habits: 6, mood: 8 },
        { date: 'Sun', habits: 5, mood: 9 },
      ]
    : data;

  const { totalHabits, avgMood } = useMemo(() => {
    if (!hasActivity) return { totalHabits: 0, avgMood: '0.0' };
    const total = data.reduce((acc, item) => acc + (item.habits || 0), 0);
    const moodEntries = data.filter((item) => (item.mood || 0) > 0);
    const avg =
      moodEntries.length > 0
        ? (
            moodEntries.reduce((acc, item) => acc + (item.mood ?? 0), 0) / moodEntries.length
          ).toFixed(1)
        : '0.0';
    return { totalHabits: total, avgMood: avg };
  }, [data, hasActivity]);

  return (
    <div className="evosan-glass-card rounded-2xl p-5 md:p-6 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-sm md:text-base font-semibold text-foreground flex items-center gap-2">
            <Activity className="text-emerald-500 dark:text-emerald-400" size={16} />
            Performance Trend
          </h2>
          {hasActivity && (
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
              7d Habits: <span className="text-foreground font-semibold">{totalHabits}</span> • Avg
              Mood:{' '}
              <span className="text-foreground font-semibold">
                {avgMood === '0.0' ? '—' : `${avgMood}/10`}
              </span>
            </p>
          )}
        </div>

        {/* Interactive Metric Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black/45 border border-slate-200/80 dark:border-white/10 text-[11px] font-medium">
          {(['all', 'habits', 'mood'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 rounded-lg capitalize transition-all cursor-pointer ${
                filter === tab
                  ? 'bg-white dark:bg-white/10 text-foreground shadow-sm border border-slate-200/80 dark:border-white/15'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div
        className="h-64 w-full relative group/chart"
        style={{ width: '100%', height: 245, minHeight: 245 }}
      >
        {isPlaceholder && (
          <div className="absolute inset-0 bg-background/60 backdrop-blur-[3px] flex flex-col items-center justify-center text-center p-4 z-20 rounded-xl transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]"></span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 font-mono uppercase tracking-widest">
                Awaiting Weekly Telemetry
              </span>
            </div>
            <p className="text-xs font-semibold text-foreground max-w-xs leading-normal">
              Check off a habit or log a reflection to activate live trendlines
            </p>
          </div>
        )}
        <div
          className={`w-full h-full transition-all duration-500 ${
            isPlaceholder ? 'opacity-35 blur-[0.5px] select-none pointer-events-none' : ''
          }`}
        >
          <ResponsiveContainer width="100%" height="100%" minHeight={240} minWidth={280}>
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorHabits" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorMood" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="currentColor"
                vertical={false}
                opacity={0.08}
              />
              <XAxis
                dataKey="date"
                stroke="currentColor"
                tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.5 }}
                tickLine={false}
                axisLine={false}
                dy={10}
              />
              <YAxis
                stroke="currentColor"
                tick={{ fontSize: 10, fill: 'currentColor', opacity: 0.5 }}
                tickLine={false}
                axisLine={false}
                domain={[0, 'auto']}
                dx={-10}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--card)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.25)',
                }}
                itemStyle={{ color: 'var(--foreground)', fontWeight: 500, fontSize: '12px' }}
                labelStyle={{
                  color: 'var(--muted-foreground)',
                  marginBottom: '4px',
                  fontSize: '11px',
                }}
              />
              {(filter === 'all' || filter === 'habits') && (
                <Area
                  type="monotone"
                  dataKey="habits"
                  stroke="#06b6d4"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorHabits)"
                  activeDot={{ r: 5, fill: '#22d3ee', stroke: '#083344', strokeWidth: 2 }}
                />
              )}
              {(filter === 'all' || filter === 'mood') && (
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorMood)"
                  activeDot={{ r: 5, fill: '#34d399', stroke: '#064e3b', strokeWidth: 2 }}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
