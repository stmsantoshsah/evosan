'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface FuelGaugeProps {
  calories: number;
  protein: number;
  carbs?: number;
  fats?: number;
}

export const FuelGauge = ({ calories, protein, carbs = 0, fats = 0 }: FuelGaugeProps) => {
  const proteinCals = protein * 4;
  const unaccounted = Math.max(0, calories - proteinCals);
  const estimatedCarbs = Math.floor((unaccounted * 0.6) / 4);
  const estimatedFats = Math.floor((unaccounted * 0.4) / 9);

  const safeProtein = Math.max(protein, 1);
  const safeCarbs = carbs > 0 ? carbs : Math.max(estimatedCarbs, 1);
  const safeFats = fats > 0 ? fats : Math.max(estimatedFats, 1);

  const data = [
    { name: 'Protein (g)', value: safeProtein, color: '#10b981' },
    { name: 'Carbs (est)', value: safeCarbs, color: '#06b6d4' },
    { name: 'Fats (est)', value: safeFats, color: '#6366f1' },
  ];

  return (
    <section className="evosan-glass-card rounded-2xl p-6 flex flex-col justify-between items-center space-y-4">
      <div className="w-full flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
          Macro Fuel Split
        </h3>
        <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
          Daily Ratio
        </span>
      </div>

      <div className="w-full h-48 relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={78}
              paddingAngle={5}
              dataKey="value"
              stroke="none"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: 'var(--card)',
                borderColor: 'var(--border)',
                borderRadius: '10px',
                color: 'var(--foreground)',
              }}
              itemStyle={{ color: 'var(--foreground)', fontSize: '12px', fontFamily: 'monospace' }}
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
            {calories}
          </span>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono tracking-wider">
            KCAL INPUT
          </span>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-4">
        {data.map((entry) => (
          <div key={entry.name} className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
            <div className="text-xs text-slate-500 dark:text-zinc-400 font-mono">{entry.name}</div>
          </div>
        ))}
      </div>
    </section>
  );
};
