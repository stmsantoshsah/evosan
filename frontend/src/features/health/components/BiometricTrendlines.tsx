'use client';

import React from 'react';
import { LineChart, Line, BarChart, Bar, ResponsiveContainer } from 'recharts';

interface TrendPoint {
  val: number;
}

interface TrendProps {
  title: string;
  value: string;
  subValue: string;
  trend: 'up' | 'down' | 'neutral';
  data: TrendPoint[];
  dataKey: string;
  type: 'line' | 'bar';
  color: string;
}

const TrendCard = ({ title, value, subValue, trend, data, dataKey, type, color }: TrendProps) => {
  const isUp = trend === 'up';
  const isDown = trend === 'down';

  return (
    <div className="evosan-glass-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-3">
      <div className="flex justify-between items-start gap-2">
        <div>
          <h4 className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
            {title}
          </h4>
          <div className="flex items-baseline gap-2.5 mt-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {value}
            </span>
            <span
              className={`text-xs font-mono ${
                isDown
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : isUp
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-zinc-400'
              }`}
            >
              {subValue}
            </span>
          </div>
        </div>
      </div>

      <div className="h-16 w-full opacity-80">
        <ResponsiveContainer width="100%" height="100%">
          {type === 'line' ? (
            <LineChart data={data}>
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
              />
            </LineChart>
          ) : (
            <BarChart data={data}>
              <Bar dataKey={dataKey} fill={color} radius={[3, 3, 0, 0]} isAnimationActive={true} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export const BiometricTrendlines = () => {
  const weightData: TrendPoint[] = [
    { val: 76.0 },
    { val: 75.8 },
    { val: 75.9 },
    { val: 75.6 },
    { val: 75.5 },
    { val: 75.4 },
    { val: 75.4 },
  ];

  const sleepData: TrendPoint[] = [
    { val: 6.5 },
    { val: 7.2 },
    { val: 5.8 },
    { val: 6.9 },
    { val: 7.5 },
    { val: 8.0 },
    { val: 6.7 },
  ];

  const calorieData: TrendPoint[] = [
    { val: 2400 },
    { val: 2350 },
    { val: 2600 },
    { val: 2200 },
    { val: 2100 },
    { val: 2500 },
    { val: 2300 },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <TrendCard
        title="Total Body Mass"
        value="75.4 kg"
        subValue="-0.6 kg"
        trend="down"
        data={weightData}
        dataKey="val"
        type="line"
        color="#10b981"
      />
      <TrendCard
        title="Sleep Efficiency"
        value="6h 42m"
        subValue="7d Avg"
        trend="neutral"
        data={sleepData}
        dataKey="val"
        type="bar"
        color="#06b6d4"
      />
      <TrendCard
        title="Net Energy Intake"
        value="2,300"
        subValue="kcal avg"
        trend="neutral"
        data={calorieData}
        dataKey="val"
        type="line"
        color="#6366f1"
      />
    </div>
  );
};
