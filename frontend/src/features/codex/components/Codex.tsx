'use client';

import { useMemo, useState } from 'react';
import {
  Terminal,
  Plus,
  X,
  Loader2,
  Zap,
  Download,
  Search,
  Pin,
  Copy,
  Check,
  Trash2,
  BookOpen,
  Code2,
  Flame,
  Shuffle,
  LayoutGrid,
  List,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetCodexQuery,
  useAddCodexEntryMutation,
  useUpdateCodexEntryMutation,
  useDeleteCodexEntryMutation,
} from '../slices/codexApiSlice';
import { useCreateHabitMutation } from '@/features/habits/slices/habitApiSlice';

type FirmwareType = 'RULE' | 'PROTOCOL' | 'CHALLENGE';
type FilterMode = 'ALL' | FirmwareType | 'PINNED';

interface CodexItem {
  _id: string;
  type: FirmwareType | string;
  text: string;
  tags?: string[] | string;
  pinned?: boolean;
  createdAt?: string;
}

const DUMMY_FIRMWARE: Array<{ type: FirmwareType; text: string; tags: string }> = [
  {
    type: 'RULE',
    text: 'No one is coming to carry your burdens. Stop complaining. Hit the gym. Make money. Enjoy your life.',
    tags: 'Mindset, Stoicism',
  },
  {
    type: 'RULE',
    text: "Don't blame the distractions. Improve your focus.",
    tags: 'Deep Work',
  },
  {
    type: 'RULE',
    text: 'The man in your way is the one in your mirror.',
    tags: 'Accountability',
  },
  {
    type: 'RULE',
    text: 'Be consistently boring. Boring habits build extraordinary lives.',
    tags: 'Consistency',
  },
  {
    type: 'PROTOCOL',
    text: '// OCT_CHALLENGE\n[ ] No Alcohol\n[ ] 3+ Liters Water\n[ ] 10k Steps\n[ ] 100 Pushups\n[ ] Read 200 Words',
    tags: 'Health, Reset',
  },
  {
    type: 'PROTOCOL',
    text: '// BASIC_SKILLS_V1\n1. Speak clearly\n2. Accept the situation\n3. Speak the truth\n4. Handle failure/heartbreak\n5. Manage wealth',
    tags: 'Life Skills',
  },
  {
    type: 'PROTOCOL',
    text: 'func daily_routine():\n  wake_up(5:00)\n  walk()\n  chase_sunlight()\n  lift_heavy()\n  eat_real_food()',
    tags: 'Routine, Biohacking',
  },
  {
    type: 'CHALLENGE',
    text: 'Walk 50km in one day. No music. No podcasts. Just movement.',
    tags: 'Endurance, Dopamine Detox',
  },
  {
    type: 'CHALLENGE',
    text: 'Fast for 24 hours. Hunger exposes who is in control. Your body will beg. Your mind will negotiate.',
    tags: 'Discipline, Fasting',
  },
  {
    type: 'CHALLENGE',
    text: 'Stay completely offline for 48 hours. No notifications. No updates.',
    tags: 'Disconnect',
  },
  {
    type: 'CHALLENGE',
    text: 'Spend 24 hours without speaking. Language disappears. Observation increases.',
    tags: 'Stoicism',
  },
];

const QUICK_TAGS = ['Mindset', 'Deep Work', 'Stoicism', 'Biohacking', 'Endurance', 'Discipline'];

function normalizeTags(tags?: string[] | string): string[] {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map((t) => t.trim()).filter(Boolean);
  return tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

export default function Codex() {
  const { data: response, isLoading } = useGetCodexQuery(undefined);
  const [addEntry, { isLoading: isSubmitting }] = useAddCodexEntryMutation();
  const [updateEntry] = useUpdateCodexEntryMutation();
  const [deleteEntry] = useDeleteCodexEntryMutation();
  const [createHabit] = useCreateHabitMutation();

  const [isCreating, setIsCreating] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [newEntry, setNewEntry] = useState<{ text: string; type: FirmwareType; tags: string }>({
    text: '',
    type: 'RULE',
    tags: '',
  });

  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [spotlightOffset, setSpotlightOffset] = useState(0);

  const quotes: CodexItem[] = useMemo(() => response?.data || [], [response?.data]);

  const counts = useMemo(() => {
    const rules = quotes.filter((q) => q.type === 'RULE').length;
    const protocols = quotes.filter((q) => q.type === 'PROTOCOL').length;
    const challenges = quotes.filter((q) => q.type === 'CHALLENGE').length;
    const pinned = quotes.filter((q) => q.pinned).length;
    return { total: quotes.length, rules, protocols, challenges, pinned };
  }, [quotes]);

  const filteredQuotes = useMemo(() => {
    return quotes.filter((item) => {
      if (filterMode === 'PINNED' && !item.pinned) return false;
      if (
        (filterMode === 'RULE' || filterMode === 'PROTOCOL' || filterMode === 'CHALLENGE') &&
        item.type !== filterMode
      ) {
        return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const tagText = normalizeTags(item.tags).join(' ').toLowerCase();
      return (
        item.text.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q) ||
        tagText.includes(q)
      );
    });
  }, [quotes, filterMode, searchQuery]);

  const spotlightCandidates = useMemo(() => {
    const pinnedList = quotes.filter((q) => q.pinned);
    if (pinnedList.length > 0) return pinnedList;
    return quotes;
  }, [quotes]);

  const spotlightItem =
    spotlightCandidates.length > 0
      ? spotlightCandidates[spotlightOffset % spotlightCandidates.length]
      : null;

  const handleSave = async () => {
    if (!newEntry.text.trim()) {
      toast.error('Please enter firmware content first.');
      return;
    }
    try {
      await addEntry({
        ...newEntry,
        tags: newEntry.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }).unwrap();
      toast.success('Firmware uploaded to Codex.');
      setIsCreating(false);
      setNewEntry({ text: '', type: 'RULE', tags: '' });
    } catch (error) {
      console.error('Failed to add entry', error);
      toast.error('Failed to upload firmware.');
    }
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      for (const item of DUMMY_FIRMWARE) {
        await addEntry({
          ...item,
          tags: item.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }).unwrap();
      }
      toast.success('Default Firmware V1.0 installed.');
    } catch (error) {
      console.error('Failed to seed firmware', error);
      toast.error('Failed to install default firmware.');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleTogglePin = async (item: CodexItem) => {
    try {
      await updateEntry({ id: item._id, pinned: !item.pinned }).unwrap();
      toast.success(item.pinned ? 'Unpinned directive.' : 'Pinned to active spotlight.');
    } catch (error) {
      console.error('Failed to update pin status', error);
      toast.error('Failed to update pin status.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteEntry(id).unwrap();
      toast.success('Firmware entry removed.');
    } catch (error) {
      console.error('Failed to delete entry', error);
      toast.error('Failed to remove firmware entry.');
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success('Copied directive to clipboard.');
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      toast.error('Clipboard access unavailable.');
    }
  };

  const handleActivateProtocol = async (text: string, id: string) => {
    setActivatingId(id);
    try {
      await createHabit({
        name: text.length > 50 ? text.substring(0, 47) + '...' : text,
        category: 'Codex Protocol',
        description: text,
        frequency: 'Daily',
        target_value: 1,
        unit: 'completion',
      }).unwrap();

      toast.success('Challenge activated and added to Daily Habits.');
    } catch (error: unknown) {
      console.error('Failed to activate protocol', error);
      const errObj = error as { data?: { error?: string }; error?: string };
      const errorMsg = errObj?.data?.error || errObj?.error || 'Could not activate protocol';
      toast.error(errorMsg);
    } finally {
      setActivatingId(null);
    }
  };

  const appendQuickTag = (tag: string) => {
    const existing = normalizeTags(newEntry.tags);
    if (existing.some((t) => t.toLowerCase() === tag.toLowerCase())) return;
    setNewEntry((prev) => ({
      ...prev,
      tags: [...existing, tag].join(', '),
    }));
  };

  const typeBadgeClass = (type: string) => {
    if (type === 'CHALLENGE') {
      return 'border-cyan-500/25 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300';
    }
    if (type === 'PROTOCOL') {
      return 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300';
    }
    return 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Terminal size={12} />
            Mental Firmware · Operating System
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            The Codex
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Core operating principles, behavioral code specs, and active endurance challenges built
            to keep execution sharp.
          </p>
        </div>

        {/* TELEMETRY + ACTION */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="grid grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-3.5 py-2.5 min-w-[78px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
                Total
              </span>
              <span className="mt-0.5 block text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                {counts.total}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-3.5 py-2.5 min-w-[78px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
                Rules
              </span>
              <span className="mt-0.5 block text-lg font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {counts.rules}
              </span>
            </div>
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.08] px-3.5 py-2.5 min-w-[78px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-indigo-700 dark:text-indigo-300/80">
                Protocols
              </span>
              <span className="mt-0.5 block text-lg font-bold font-mono tabular-nums text-indigo-700 dark:text-indigo-300">
                {counts.protocols}
              </span>
            </div>
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-3.5 py-2.5 min-w-[78px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
                Challenges
              </span>
              <span className="mt-0.5 block text-lg font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
                {counts.challenges}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCreating((prev) => !prev)}
            className="evosan-cta-btn rounded-xl px-4 py-3 text-xs font-semibold tracking-wide flex items-center gap-2 cursor-pointer"
          >
            {isCreating ? <X size={15} /> : <Plus size={15} />}
            <span>{isCreating ? 'Close Editor' : 'New Firmware'}</span>
          </button>
        </div>
      </header>

      {/* ACTIVE SPOTLIGHT DIRECTIVE */}
      {spotlightItem && (
        <section className="evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-l-4 border-l-emerald-500">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300 font-semibold">
                <Sparkles size={11} />
                {spotlightItem.pinned ? 'Pinned Active Directive' : 'Featured Operating Principle'}
              </span>
              <span
                className={`text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded border ${typeBadgeClass(
                  spotlightItem.type
                )}`}
              >
                {spotlightItem.type}
              </span>
            </div>
            <p className="font-serif text-lg md:text-xl text-slate-900 dark:text-zinc-100 leading-snug line-clamp-2">
              {spotlightItem.type === 'RULE' ? `"${spotlightItem.text}"` : spotlightItem.text}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSpotlightOffset((prev) => prev + 1)}
              className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Cycle directive"
            >
              <Shuffle size={13} />
              Cycle
            </button>
            <button
              type="button"
              onClick={() => handleCopy(spotlightItem._id, spotlightItem.text)}
              className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Copy directive"
            >
              {copiedId === spotlightItem._id ? (
                <Check size={13} className="text-emerald-500" />
              ) : (
                <Copy size={13} />
              )}
              Copy
            </button>
          </div>
        </section>
      )}

      {/* CREATION COMPOSER */}
      {isCreating && (
        <section className="evosan-glass-card rounded-2xl p-6 space-y-5 animate-in fade-in zoom-in-95">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <Terminal size={15} className="text-emerald-500" />
                Deploy New Firmware Entry
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Author a timeless rule, structured routine code block, or habit-linked challenge.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>

          {/* Type Selector Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'RULE',
                  label: 'Rule · Philosophy',
                  desc: 'Short, punchy serif manifesto',
                  icon: BookOpen,
                },
                {
                  key: 'PROTOCOL',
                  label: 'Protocol · Code Spec',
                  desc: 'Monospace checklist or routine',
                  icon: Code2,
                },
                {
                  key: 'CHALLENGE',
                  label: 'Challenge · Sprint',
                  desc: 'Actionable quest linked to Habits',
                  icon: Flame,
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = newEntry.type === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setNewEntry({ ...newEntry, type: opt.key })}
                  className={`text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                    active
                      ? 'border-emerald-500/40 bg-emerald-500/[0.08] shadow-sm'
                      : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.15]'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg ${
                      active
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-200/60 dark:bg-white/[0.05] text-slate-500 dark:text-zinc-400'
                    }`}
                  >
                    <Icon size={15} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                      {opt.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      {opt.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-8 space-y-1.5">
              <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                Firmware Instruction
              </label>
              <textarea
                rows={4}
                className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 p-4 text-sm font-mono text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 resize-none transition-all"
                placeholder={
                  newEntry.type === 'PROTOCOL'
                    ? '// MORNING_SEQUENCE\n[ ] Hydrate 500ml\n[ ] 90m Deep Work before Slack'
                    : newEntry.type === 'CHALLENGE'
                      ? 'Complete 7 days with zero sugar and 10,000 steps daily.'
                      : 'Discipline is choosing between what you want now and what you want most.'
                }
                value={newEntry.text}
                onChange={(e) => setNewEntry({ ...newEntry, text: e.target.value })}
                autoFocus
              />
            </div>

            <div className="lg:col-span-4 space-y-3 flex flex-col justify-between">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  Tags (Comma Separated)
                </label>
                <input
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-3.5 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
                  placeholder="Mindset, Deep Work, Biohacking"
                  value={newEntry.tags}
                  onChange={(e) => setNewEntry({ ...newEntry, tags: e.target.value })}
                />
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {QUICK_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => appendQuickTag(tag)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/[0.08] bg-slate-100/80 dark:bg-white/[0.04] hover:border-emerald-500/35 text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer"
                    >
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isSubmitting || !newEntry.text.trim()}
                className="evosan-cta-btn w-full rounded-xl py-3 px-5 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                Upload to Core
              </button>
            </div>
          </div>
        </section>
      )}

      {/* FILTER + SEARCH TOOLBAR */}
      <div className="evosan-glass-card rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
          {(
            [
              { key: 'ALL', label: 'All Firmware', count: counts.total },
              { key: 'RULE', label: 'Rules', count: counts.rules },
              { key: 'PROTOCOL', label: 'Protocols', count: counts.protocols },
              { key: 'CHALLENGE', label: 'Challenges', count: counts.challenges },
              { key: 'PINNED', label: 'Pinned', count: counts.pinned },
            ] as const
          ).map((tab) => {
            const active = filterMode === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterMode(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono text-[10px] opacity-65">{tab.count}</span>
              </button>
            );
          })}
        </div>

        {/* Search + View Switcher */}
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 lg:w-72">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search principles, code, tags..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
              title="Grid view"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
              title="Compact index view"
            >
              <List size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* FIRMWARE CARDS / EMPTY STATE */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <Loader2 className="animate-spin text-emerald-500" size={28} />
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-slate-400 dark:text-zinc-500">
            Loading Codex Firmware...
          </span>
        </div>
      ) : quotes.length === 0 ? (
        <div className="evosan-glass-card rounded-2xl flex flex-col items-center justify-center py-24 text-center px-6">
          <div className="w-12 h-12 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
            <Terminal size={22} />
          </div>
          <div className="font-serif text-2xl font-semibold text-slate-900 dark:text-zinc-100 mb-1.5">
            No Firmware Installed
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-md mb-6">
            Install the default Evosan Mental Firmware pack or deploy your own operating rules and
            challenges.
          </p>
          <button
            type="button"
            onClick={handleSeed}
            disabled={isSeeding}
            className="evosan-cta-btn rounded-xl px-5 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-wait cursor-pointer"
          >
            {isSeeding ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Install Default Firmware V1.0
          </button>
        </div>
      ) : filteredQuotes.length === 0 ? (
        <div className="evosan-glass-card rounded-2xl py-16 text-center px-6">
          <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
            No Codex entries match this filter or search query.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode('ALL');
              setSearchQuery('');
            }}
            className="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5'
              : 'space-y-3'
          }
        >
          {filteredQuotes.map((quote) => {
            const tags = normalizeTags(quote.tags);
            const isProtocol = quote.type === 'PROTOCOL';
            const isChallenge = quote.type === 'CHALLENGE';
            const isRule = quote.type === 'RULE';

            return (
              <article
                key={quote._id}
                className={`evosan-glass-card-interactive rounded-2xl p-6 flex flex-col justify-between gap-5 ${
                  viewMode === 'grid' ? 'min-h-[260px]' : ''
                } ${quote.pinned ? 'ring-1 ring-emerald-500/35' : ''}`}
              >
                {/* Top Row: Type Badge + Controls */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-semibold uppercase tracking-[0.18em] px-2.5 py-1 rounded-md border ${typeBadgeClass(
                        quote.type
                      )}`}
                    >
                      {quote.type}
                    </span>
                    {quote.pinned && (
                      <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        Pinned
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(quote)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        quote.pinned
                          ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                          : 'text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                      }`}
                      title={quote.pinned ? 'Unpin directive' : 'Pin to spotlight'}
                    >
                      <Pin size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(quote._id, quote.text)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                      title="Copy directive"
                    >
                      {copiedId === quote._id ? (
                        <Check size={13} className="text-emerald-500" />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(quote._id)}
                      className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete firmware"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex items-center">
                  {isProtocol ? (
                    <div className="w-full rounded-xl border border-slate-800 dark:border-white/[0.08] bg-slate-950 text-emerald-300 overflow-hidden shadow-inner">
                      <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/[0.08] bg-white/[0.03]">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-rose-400/70" />
                          <span className="w-2 h-2 rounded-full bg-slate-400/50" />
                          <span className="w-2 h-2 rounded-full bg-emerald-400/70" />
                        </div>
                        <span className="text-[9px] font-mono uppercase tracking-[0.18em] text-zinc-500">
                          protocol.spec
                        </span>
                      </div>
                      <pre className="p-4 font-mono text-xs md:text-[13px] leading-relaxed whitespace-pre-wrap overflow-x-auto">
                        {quote.text}
                      </pre>
                    </div>
                  ) : isRule ? (
                    <blockquote className="w-full font-serif italic text-xl md:text-[22px] leading-snug text-slate-900 dark:text-zinc-100 text-center px-2">
                      &ldquo;{quote.text}&rdquo;
                    </blockquote>
                  ) : (
                    <p className="w-full text-base md:text-lg font-semibold leading-snug tracking-tight text-slate-900 dark:text-zinc-100 text-center px-2">
                      {quote.text}
                    </p>
                  )}
                </div>

                {/* Footer Row: Tags + Action */}
                <div className="pt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {tags.length > 0 ? (
                      tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 bg-slate-100 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-2 py-0.5 rounded-md"
                        >
                          #{tag}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-600">
                        core-directive
                      </span>
                    )}
                  </div>

                  {isChallenge && (
                    <button
                      type="button"
                      onClick={() => handleActivateProtocol(quote.text, quote._id)}
                      disabled={activatingId === quote._id}
                      className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-wait cursor-pointer"
                    >
                      <Zap
                        size={12}
                        className={activatingId === quote._id ? 'animate-pulse' : ''}
                      />
                      {activatingId === quote._id ? 'Activating...' : 'Activate Habit'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
