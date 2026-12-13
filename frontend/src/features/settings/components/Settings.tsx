'use client';

import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import {
  Save,
  Download,
  Trash2,
  User,
  Activity,
  Check,
  Github,
  Code2,
  Link2,
  Sliders,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetWorkoutPlanQuery,
  useSaveWorkoutPlanMutation,
} from '@/features/health/slices/healthApiSlice';
import { useExportDataMutation, useFactoryResetMutation } from '../slices/settingsApiSlice';
import { useSyncGithubMutation, useSyncWakaTimeMutation } from '../slices/integrationsApiSlice';
import { useGetProfileQuery, useUpdateProfileMutation } from '../../profile/slices/profileApiSlice';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
}

const TabButton = ({ active, onClick, label, icon }: TabButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-4 py-2 rounded-xl flex items-center gap-2 text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
      active
        ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
    }`}
  >
    <span className={active ? 'text-emerald-500' : ''}>{icon}</span>
    {label}
  </button>
);

const SettingCard = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <section className="evosan-glass-card rounded-2xl p-6 space-y-4">
    <div className="pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
      <h3 className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-slate-700 dark:text-zinc-200">
        {title}
      </h3>
      {subtitle && <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{subtitle}</p>}
    </div>
    {children}
  </section>
);

export default function Settings() {
  const [activeTab, setActiveTab] = useState<'general' | 'protocols' | 'data' | 'integrations'>(
    'protocols'
  );

  // Protocols Tab State
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [formState, setFormState] = useState({
    routine_name: '',
    exercises: '',
  });

  const { data: plan } = useGetWorkoutPlanQuery(selectedDay);
  const [savePlan, { isLoading: isSaving }] = useSaveWorkoutPlanMutation();

  useEffect(() => {
    if (plan) {
      setFormState({
        routine_name: plan.routine_name || '',
        exercises: plan.exercises || '',
      });
    } else {
      setFormState({ routine_name: '', exercises: '' });
    }
  }, [plan, selectedDay]);

  // Data Management State
  const [exportData, { isLoading: isExporting }] = useExportDataMutation();
  const [factoryReset, { isLoading: isResetting }] = useFactoryResetMutation();

  const handleExport = async () => {
    try {
      const data = await exportData(undefined).unwrap();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `evosan_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Database exported successfully.');
    } catch (error) {
      console.error(error);
      toast.error('Failed to export database.');
    }
  };

  const handleReset = async () => {
    if (!confirm('WARNING: This will permanently delete ALL your data. Are you sure?')) return;

    try {
      await factoryReset(undefined).unwrap();
      toast.success('System reset complete. Rebooting...');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error(error);
      toast.error('Factory reset failed.');
    }
  };

  const handleSaveProtocol = async () => {
    try {
      await savePlan({ day: selectedDay, ...formState }).unwrap();
      toast.success(`${selectedDay} protocol saved.`);
    } catch (e) {
      console.error(e);
      toast.error('Failed to save workout protocol.');
    }
  };

  // General Tab State
  const { data: profileData } = useGetProfileQuery();
  const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();
  const [userName, setUserName] = useState('');
  const [units, setUnits] = useState('metric');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedUnits = localStorage.getItem('system_units');
      if (savedUnits) setUnits(savedUnits);
    }
  }, []);

  useEffect(() => {
    if (profileData?.full_name) {
      setUserName(profileData.full_name);
    }
  }, [profileData]);

  const handleUpdateIdentity = async () => {
    if (!userName.trim()) {
      toast.error('Identity cannot be empty.');
      return;
    }
    try {
      await updateProfile({ full_name: userName.trim() }).unwrap();
      toast.success('Identity updated.');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update identity.');
    }
  };

  const handleUnitChange = (newUnit: string) => {
    setUnits(newUnit);
    localStorage.setItem('system_units', newUnit);
    toast.success(`System units set to ${newUnit.charAt(0).toUpperCase() + newUnit.slice(1)}.`);
  };

  // Integrations State
  const [githubUser, setGithubUser] = useState('');
  const [githubToken, setGithubToken] = useState('');
  const [wakaKey, setWakaKey] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setGithubUser(localStorage.getItem('gh_user') || '');
      setGithubToken(localStorage.getItem('gh_token') || '');
      setWakaKey(localStorage.getItem('waka_key') || '');
    }
  }, []);

  const [syncGithub, { isLoading: isSyncingGh }] = useSyncGithubMutation();
  const [syncWaka, { isLoading: isSyncingWaka }] = useSyncWakaTimeMutation();

  const handleSyncGithub = async () => {
    if (!githubUser) return toast.error('GitHub username is required.');

    localStorage.setItem('gh_user', githubUser);
    if (githubToken) localStorage.setItem('gh_token', githubToken);

    try {
      const result = await syncGithub({ username: githubUser, token: githubToken }).unwrap();
      toast.success(`Synced: ${result.data.commits_today} commits found today.`);
    } catch (error: unknown) {
      const errObj = error as { data?: { error?: string }; message?: string };
      console.error(error);
      toast.error(
        'GitHub Sync Failed: ' + (errObj.data?.error || errObj.message || 'Unknown error')
      );
    }
  };

  const handleSyncWaka = async () => {
    if (!wakaKey) return toast.error('WakaTime API key is required.');

    localStorage.setItem('waka_key', wakaKey);

    try {
      const result = await syncWaka({ apiKey: wakaKey }).unwrap();
      toast.success(`Synced: ${result.data.text} coded today.`);
    } catch (error: unknown) {
      const errObj = error as { data?: { error?: string }; message?: string };
      console.error(error);
      toast.error(
        'WakaTime Sync Failed: ' + (errObj.data?.error || errObj.message || 'Unknown error')
      );
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-4 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-all';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Sliders size={12} />
            System Configuration
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            System Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Configure identity preferences, weekly workout templates, external developer
            integrations, and database backups.
          </p>
        </div>

        {/* Segmented Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06] shrink-0">
          <TabButton
            active={activeTab === 'general'}
            onClick={() => setActiveTab('general')}
            label="General"
            icon={<User size={15} />}
          />
          <TabButton
            active={activeTab === 'protocols'}
            onClick={() => setActiveTab('protocols')}
            label="Workout Protocols"
            icon={<Activity size={15} />}
          />
          <TabButton
            active={activeTab === 'data'}
            onClick={() => setActiveTab('data')}
            label="Data Backup"
            icon={<Download size={15} />}
          />
          <TabButton
            active={activeTab === 'integrations'}
            onClick={() => setActiveTab('integrations')}
            label="Integrations"
            icon={<Link2 size={15} />}
          />
        </div>
      </header>

      {/* TAB 1: GENERAL */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <SettingCard
            title="Identity Profile"
            subtitle="Display name used across your executive workspace and public card."
          >
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                className={inputClass}
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your full name..."
              />
              <button
                type="button"
                onClick={handleUpdateIdentity}
                disabled={isUpdatingProfile}
                className="evosan-cta-btn shrink-0 rounded-xl px-5 py-2.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {isUpdatingProfile ? 'Updating...' : 'Save Name'}
              </button>
            </div>
          </SettingCard>

          <SettingCard
            title="Measurement Units"
            subtitle="Select preferred weight and distance formatting across health telemetry."
          >
            <div className="grid grid-cols-2 gap-3">
              <label
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all text-sm font-medium ${
                  units === 'metric'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] text-slate-700 dark:text-zinc-300'
                }`}
              >
                <input
                  type="radio"
                  name="units"
                  checked={units === 'metric'}
                  onChange={() => handleUnitChange('metric')}
                  className="accent-emerald-500"
                />
                Metric (kg / km)
              </label>

              <label
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all text-sm font-medium ${
                  units === 'imperial'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] text-slate-700 dark:text-zinc-300'
                }`}
              >
                <input
                  type="radio"
                  name="units"
                  checked={units === 'imperial'}
                  onChange={() => handleUnitChange('imperial')}
                  className="accent-emerald-500"
                />
                Imperial (lbs / mi)
              </label>
            </div>
          </SettingCard>
        </div>
      )}

      {/* TAB 2: PROTOCOLS */}
      {activeTab === 'protocols' && (
        <div className="flex flex-col lg:flex-row gap-6 animate-in fade-in">
          <aside className="w-full lg:w-64 shrink-0 evosan-glass-card rounded-2xl p-3 flex flex-row lg:flex-col gap-1.5 overflow-x-auto">
            {DAYS.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`px-4 py-2.5 text-left rounded-xl transition-all whitespace-nowrap text-xs font-semibold cursor-pointer ${
                  selectedDay === day
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                {day}
              </button>
            ))}
          </aside>

          <section className="flex-1 min-w-0 evosan-glass-card rounded-2xl p-6 space-y-5">
            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                {selectedDay} Routine Name
              </label>
              <input
                className={`${inputClass} font-mono text-emerald-700 dark:text-emerald-300`}
                value={formState.routine_name}
                onChange={(e) => setFormState({ ...formState, routine_name: e.target.value })}
                placeholder="e.g., UPPER BODY HYPERTROPHY"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                Execution Script
              </label>
              <textarea
                className={`${inputClass} h-[340px] font-mono leading-relaxed resize-none`}
                value={formState.exercises}
                onChange={(e) => setFormState({ ...formState, exercises: e.target.value })}
                placeholder={`1. Flat Bench Press - 3 sets x 8-10 reps\n2. Incline Dumbbell Press - 3 sets x 10-12 reps...`}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveProtocol}
                disabled={isSaving}
                className="evosan-cta-btn rounded-xl px-6 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Save size={15} /> {isSaving ? 'Saving...' : 'Save Protocol'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: DATA */}
      {activeTab === 'data' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <SettingCard
            title="Export JSON Archive"
            subtitle="Download a complete snapshot of habits, workouts, and journals."
          >
            <button
              type="button"
              onClick={handleExport}
              disabled={isExporting}
              className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-5 py-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Download size={15} /> {isExporting ? 'Exporting...' : 'Export Backup JSON'}
            </button>
          </SettingCard>

          <SettingCard
            title="Danger Zone"
            subtitle="Irreversible action that permanently deletes records from this workspace."
          >
            <button
              type="button"
              onClick={handleReset}
              disabled={isResetting}
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-5 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Trash2 size={15} /> {isResetting ? 'Resetting...' : 'Factory Reset System'}
            </button>
          </SettingCard>
        </div>
      )}

      {/* TAB 4: INTEGRATIONS */}
      {activeTab === 'integrations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          <SettingCard
            title="GitHub Activity Sync"
            subtitle="Automatically check off coding practice habits from daily commit telemetry."
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-zinc-300">
                <Github size={17} className="text-emerald-500" />
                <span>Connect public or private contribution graph stats.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  Username
                </label>
                <input
                  className={inputClass}
                  value={githubUser}
                  onChange={(e) => setGithubUser(e.target.value)}
                  placeholder="GitHub Username"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  Personal Access Token (Optional)
                </label>
                <input
                  type="password"
                  className={inputClass}
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxx"
                />
              </div>

              <button
                type="button"
                onClick={handleSyncGithub}
                disabled={isSyncingGh}
                className="evosan-cta-btn rounded-xl px-5 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSyncingGh ? (
                  <Activity className="animate-spin" size={14} />
                ) : (
                  <Check size={14} />
                )}
                {isSyncingGh ? 'Syncing...' : 'Sync GitHub & Update Habits'}
              </button>
            </div>
          </SettingCard>

          <SettingCard
            title="WakaTime Intelligence"
            subtitle="Import verified daily IDE coding duration into your telemetry stream."
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-zinc-300">
                <Code2 size={17} className="text-cyan-500" />
                <span>Retrieve coding metrics directly from your WakaTime API key.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  Secret API Key
                </label>
                <input
                  type="password"
                  className={inputClass}
                  value={wakaKey}
                  onChange={(e) => setWakaKey(e.target.value)}
                  placeholder="waka_xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                />
              </div>

              <button
                type="button"
                onClick={handleSyncWaka}
                disabled={isSyncingWaka}
                className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-5 py-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isSyncingWaka ? (
                  <Activity className="animate-spin" size={14} />
                ) : (
                  <Check size={14} />
                )}
                {isSyncingWaka ? 'Syncing...' : 'Sync WakaTime'}
              </button>
            </div>
          </SettingCard>
        </div>
      )}
    </div>
  );
}
