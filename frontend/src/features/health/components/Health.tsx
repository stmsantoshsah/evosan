'use client';

import { useState, useEffect } from 'react';
import { Dumbbell, Utensils, Activity, Droplets, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetDailyLogQuery,
  useSaveWorkoutMutation,
  useSaveNutritionMutation,
  useLazyGetWorkoutPlanQuery,
} from '../slices/healthApiSlice';
import { Workout, Nutrition } from '../types/healthTypes';
import { MuscleMatrix } from './MuscleMatrix';
import { BiometricTrendlines } from './BiometricTrendlines';
import { PRTerminal } from './PRTerminal';
import { FuelGauge } from './FuelGauge';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Health() {
  const [activeTab, setActiveTab] = useState<'workout' | 'nutrition'>('workout');
  const today = getTodayIso();

  const { data: dailyLog, isLoading: isLogLoading } = useGetDailyLogQuery(today);
  const [saveWorkout, { isLoading: isSavingWorkout }] = useSaveWorkoutMutation();
  const [saveNutrition, { isLoading: isSavingNutrition }] = useSaveNutritionMutation();
  const [triggerGetPlan, { isFetching: isFetchingPlan }] = useLazyGetWorkoutPlanQuery();

  const [workout, setWorkout] = useState<Workout>({
    routine_name: '',
    duration_mins: 45,
    exercises: '',
    intensity: 7,
  });

  const [nutrition, setNutrition] = useState<Nutrition>({
    calories: 0,
    protein_grams: 0,
    water_liters: 0,
    notes: '',
  });

  useEffect(() => {
    if (dailyLog) {
      if (dailyLog.nutrition) {
        setNutrition((prev) => ({ ...prev, ...dailyLog.nutrition }));
      }
      if (dailyLog.workout) {
        setWorkout((prev) => ({ ...prev, ...dailyLog.workout }));
      } else {
        const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
        triggerGetPlan(dayName).then(({ data }) => {
          if (data) {
            setWorkout((prev) => ({
              ...prev,
              routine_name: data.routine_name,
              exercises: data.exercises,
            }));
          }
        });
      }
    }
  }, [dailyLog, triggerGetPlan]);

  const handleSaveWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveWorkout({ date: today, ...workout }).unwrap();
      toast.success('Workout logged.');
    } catch (err) {
      console.error('Failed to save workout:', err);
      toast.error('Failed to log workout.');
    }
  };

  const handleSaveNutrition = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveNutrition({ date: today, ...nutrition }).unwrap();
      toast.success('Nutrition telemetry updated.');
    } catch (err) {
      console.error('Failed to save nutrition:', err);
      toast.error('Failed to save nutrition telemetry.');
    }
  };

  const importRoutine = async () => {
    const dayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
    try {
      const { data } = await triggerGetPlan(dayName);
      if (data) {
        setWorkout((prev) => ({
          ...prev,
          routine_name: data.routine_name,
          exercises: data.exercises,
        }));
        toast.success(`Loaded ${dayName} routine.`);
      } else {
        toast.error(`No routine configured for ${dayName} in Settings.`);
      }
    } catch (err) {
      console.error('Failed to import routine:', err);
      toast.error('Could not load routine.');
    }
  };

  const isLoading = isLogLoading || isSavingWorkout || isSavingNutrition || isFetchingPlan;

  const inputClass =
    'w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-4 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-all';

  const labelClass =
    'block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Activity size={12} />
            Biometric Telemetry · Physical Protocol
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Physical Protocol
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Log daily training output, hydration, and macro intake while monitoring neuromuscular
            recovery across core muscle groups.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[96px]">
            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
              Calories
            </span>
            <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {nutrition.calories}
            </span>
          </div>
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-4 py-3 min-w-[96px]">
            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
              Protein
            </span>
            <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
              {nutrition.protein_grams}g
            </span>
          </div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-4 py-3 min-w-[96px]">
            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
              Hydration
            </span>
            <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
              {nutrition.water_liters}L
            </span>
          </div>
        </div>
      </header>

      {/* BIOMETRIC TRENDLINES */}
      <BiometricTrendlines />

      {/* MAIN SPLIT GRID */}
      <div className="flex flex-col xl:flex-row items-start gap-6">
        {/* LEFT COLUMN: WORKOUT / NUTRITION LOGGER */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="evosan-glass-card rounded-2xl overflow-hidden">
            <div className="p-2 border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02]">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/60 dark:bg-black/40">
                <button
                  type="button"
                  onClick={() => setActiveTab('workout')}
                  className={`py-2.5 px-4 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeTab === 'workout'
                      ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Dumbbell
                    size={15}
                    className={activeTab === 'workout' ? 'text-emerald-500' : ''}
                  />
                  Workout Log
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('nutrition')}
                  className={`py-2.5 px-4 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    activeTab === 'nutrition'
                      ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                      : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Utensils
                    size={15}
                    className={activeTab === 'nutrition' ? 'text-cyan-500' : ''}
                  />
                  Nutrition &amp; Hydration
                </button>
              </div>
            </div>

            {activeTab === 'workout' ? (
              <form onSubmit={handleSaveWorkout} className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 dark:text-zinc-400">
                    Session for <strong className="font-mono">{today}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={importRoutine}
                    className="text-xs flex items-center gap-1.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 px-3 py-1.5 font-medium transition-colors cursor-pointer"
                  >
                    <Dumbbell size={13} />
                    Load Today&apos;s Routine
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className={labelClass}>Routine Name</label>
                    <input
                      type="text"
                      placeholder="e.g., Push Day / Tempo Run"
                      className={inputClass}
                      value={workout.routine_name}
                      onChange={(e) => setWorkout({ ...workout, routine_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={labelClass}>Duration (Minutes)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={workout.duration_mins}
                      onChange={(e) =>
                        setWorkout({ ...workout, duration_mins: parseInt(e.target.value, 10) || 0 })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={labelClass}>Exercises &amp; Sets</label>
                  <textarea
                    placeholder={'Bench Press: 80kg 3x8\nIncline Dumbbell: 30kg 3x12...'}
                    className={`${inputClass} h-36 resize-none font-mono`}
                    value={workout.exercises}
                    onChange={(e) => setWorkout({ ...workout, exercises: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                    <span>Session Intensity</span>
                    <span className="text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                      {workout.intensity} / 10
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    className="w-full h-1.5 bg-slate-200 dark:bg-white/[0.1] rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    value={workout.intensity}
                    onChange={(e) =>
                      setWorkout({ ...workout, intensity: parseInt(e.target.value, 10) || 1 })
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="evosan-cta-btn w-full py-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  {isSavingWorkout && <Loader2 size={14} className="animate-spin" />}
                  {isSavingWorkout ? 'Saving Workout...' : 'Log Workout Session'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleSaveNutrition} className="p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className={labelClass}>Calories (kcal)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={nutrition.calories}
                      onChange={(e) =>
                        setNutrition({ ...nutrition, calories: parseInt(e.target.value, 10) || 0 })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={labelClass}>Protein (g)</label>
                    <input
                      type="number"
                      className={inputClass}
                      value={nutrition.protein_grams}
                      onChange={(e) =>
                        setNutrition({
                          ...nutrition,
                          protein_grams: parseInt(e.target.value, 10) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={`${labelClass} flex items-center gap-1`}>
                      <Droplets size={11} className="text-cyan-500" /> Water (L)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      className={inputClass}
                      value={nutrition.water_liters}
                      onChange={(e) =>
                        setNutrition({
                          ...nutrition,
                          water_liters: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className={labelClass}>Meals &amp; Intake Notes</label>
                  <textarea
                    placeholder={'Breakfast: Eggs & oats\nLunch: Chicken breast & rice...'}
                    className={`${inputClass} h-36 resize-none font-mono`}
                    value={nutrition.notes}
                    onChange={(e) => setNutrition({ ...nutrition, notes: e.target.value })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="evosan-cta-btn w-full py-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
                >
                  {isSavingNutrition && <Loader2 size={14} className="animate-spin" />}
                  {isSavingNutrition ? 'Saving Nutrition...' : 'Log Nutrition Intake'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: RECOVERY + FUEL GAUGE + PR TERMINAL */}
        <div className="w-full xl:w-[460px] 2xl:w-[500px] shrink-0 space-y-6">
          <MuscleMatrix />
          {activeTab === 'nutrition' && (
            <FuelGauge calories={nutrition.calories} protein={nutrition.protein_grams} />
          )}
          <PRTerminal />
        </div>
      </div>
    </div>
  );
}
