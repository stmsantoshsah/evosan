'use client';

import React, { useMemo, useState } from 'react';
import {
  useGetJournalEntriesQuery,
  useCreateJournalEntryMutation,
  useLazySearchJournalMemoryQuery,
} from '../slices/journalApiSlice';
import { JournalPrompts } from './JournalPrompts';
import { JournalTimeline } from './JournalTimeline';
import { JournalHeatmap } from './JournalHeatmap';
import { Sparkles, Send, Type, Volume2, Brain, Search, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import VoiceJournal from './VoiceJournal';

interface SearchMatch {
  id: string;
  timestamp: string;
  mood: number;
  content: string;
  distance: number;
}

type MoodFilter = 'ALL' | 'HIGH' | 'BASELINE' | 'LOW';

const QUICK_MEMORY_QUERIES = [
  'Show productivity blockers',
  'When was motivation highest?',
  'Patterns in morning routines',
];

export default function Journal() {
  const [mode, setMode] = useState<'text' | 'voice'>('text');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState(5);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // RAG Neural Memory Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<SearchMatch[]>([]);
  const [searchSynthesis, setSearchSynthesis] = useState('');
  const [triggerSearch, { isLoading: isSearching }] = useLazySearchJournalMemoryQuery();

  // Timeline Filtering
  const [moodFilter, setMoodFilter] = useState<MoodFilter>('ALL');
  const [timelineFilterText, setTimelineFilterText] = useState('');

  const { data: entries = [], isLoading: isFetchingEntries } = useGetJournalEntriesQuery();
  const [createEntry, { isLoading: isCreatingEntry }] = useCreateJournalEntryMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsAnalyzing(true);
    let tags: string[] = [];

    try {
      const tagResponse = await fetch('/api/ai/generate-tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });

      if (tagResponse.ok) {
        const tagData = await tagResponse.json();
        tags = tagData.tags || [];
      }
    } catch (err) {
      console.warn('Auto-tagging failed, proceeding without tags', err);
    } finally {
      setIsAnalyzing(false);
    }

    try {
      await createEntry({
        title: 'Neural Log',
        content,
        mood,
        tags,
        created_at: new Date().toISOString(),
      }).unwrap();

      setContent('');
      toast.success('Reflection committed to Neural Stream.');
    } catch (err) {
      console.error('Error saving entry', err);
      toast.error('Failed to sync journal entry.');
    }
  };

  const runMemorySearch = async (queryText: string) => {
    if (!queryText.trim()) return;
    setSearchQuery(queryText);

    try {
      const response = await triggerSearch(queryText).unwrap();
      setSearchMatches((response.matches as SearchMatch[]) || []);
      setSearchSynthesis(response.synthesis || '');
      toast.success('Semantic memory synthesized.');
    } catch (err) {
      console.error('Search query failed', err);
      toast.error('Memory search failed to initialize.');
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runMemorySearch(searchQuery);
  };

  const filteredEntries = useMemo(() => {
    const q = timelineFilterText.trim().toLowerCase();
    return entries.filter((entry) => {
      if (moodFilter === 'HIGH' && entry.mood < 8) return false;
      if (moodFilter === 'BASELINE' && (entry.mood < 5 || entry.mood > 7)) return false;
      if (moodFilter === 'LOW' && entry.mood >= 5) return false;

      if (!q) return true;
      const tagsText = (entry.tags || []).join(' ').toLowerCase();
      return entry.content.toLowerCase().includes(q) || tagsText.includes(q);
    });
  }, [entries, moodFilter, timelineFilterText]);

  const highFlowCount = entries.filter((e) => e.mood >= 8).length;
  const meanMood =
    entries.length > 0
      ? (entries.reduce((sum, e) => sum + (e.mood || 0), 0) / entries.length).toFixed(1)
      : '0.0';

  const isLoading = isFetchingEntries || isCreatingEntry || isAnalyzing;

  const getMatchMoodClass = (score: number) => {
    if (score >= 8) {
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20';
    }
    if (score >= 5) {
      return 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20';
    }
    return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20';
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Sparkles size={12} />
            Neural Stream · Long-Term Memory
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Neural Stream
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Capture daily reflections via text or voice, auto-extract context tags, and query your
            personal memory graph.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
                Records
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
                {entries.length}
              </span>
            </div>
            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
                Avg Mood
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
                {meanMood}
              </span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-4 py-3 min-w-[92px]">
              <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
                Flow (8+)
              </span>
              <span className="mt-1 block text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {highFlowCount}
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            v2.0.1 // Online
          </div>
        </div>
      </header>

      {/* CONSISTENCY TELEMETRY HEATMAP */}
      <JournalHeatmap entries={entries} />

      {/* MAIN SPLIT WORKSPACE */}
      <div className="flex flex-col lg:flex-row items-start gap-6">
        {/* LEFT COLUMN: COMPOSER / VOICE CAPTURE */}
        <div className="w-full lg:w-[440px] xl:w-[490px] shrink-0 space-y-4">
          {/* Mode Switcher */}
          <div className="evosan-glass-card rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setMode('text')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                mode === 'text'
                  ? 'bg-slate-900 dark:bg-white/[0.09] text-white dark:text-zinc-100 shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Type size={14} /> Text Log
            </button>
            <button
              type="button"
              onClick={() => setMode('voice')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                mode === 'voice'
                  ? 'bg-slate-900 dark:bg-white/[0.09] text-white dark:text-zinc-100 shadow-sm'
                  : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200'
              }`}
            >
              <Volume2 size={14} /> Voice Codex
            </button>
          </div>

          {mode === 'text' ? (
            <form
              onSubmit={handleSubmit}
              className="evosan-glass-card rounded-2xl p-6 space-y-5"
            >
              <div>
                <span className="block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400 mb-2.5">
                  Reflection Templates
                </span>
                <JournalPrompts onSelect={(text) => setContent(text)} />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  Journal Entry
                </label>
                <textarea
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 p-4 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-all h-64 resize-none leading-relaxed font-mono"
                  placeholder="Write your reflection, wins, blockers, or system notes..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex justify-between items-center text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                  <span>Cognitive State</span>
                  <span className="text-emerald-600 dark:text-emerald-400 text-xs">{mood}/10</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={mood}
                  onChange={(e) => setMood(parseInt(e.target.value, 10))}
                  className="w-full h-1.5 bg-slate-200 dark:bg-white/[0.1] rounded-lg appearance-none cursor-pointer accent-emerald-500"
                  disabled={isLoading}
                />
                <div className="flex justify-between text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-500">
                  <span>Drained</span>
                  <span>Operational</span>
                  <span>Optimized</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !content.trim()}
                className="evosan-cta-btn w-full py-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Analyzing Neural Patterns...
                  </>
                ) : (
                  <>
                    <Send size={15} />
                    Commit to Memory
                  </>
                )}
              </button>
            </form>
          ) : (
            <VoiceJournal />
          )}
        </div>

        {/* RIGHT COLUMN: SEMANTIC SEARCH + MEMORY STREAM */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Semantic Memory Search Card */}
          <section className="evosan-glass-card rounded-2xl p-5 md:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="text-[11px] font-mono font-semibold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-300">
                  Neural Stream // Semantic Memory Search
                </h2>
              </div>
              {(searchSynthesis || searchMatches.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchMatches([]);
                    setSearchSynthesis('');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X size={12} /> Clear Results
                </button>
              )}
            </div>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask your long-term memory... (e.g., 'Show sleep patterns when focus dropped')"
                className="flex-1 min-w-0 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-4 py-2.5 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none font-mono transition-all"
              />
              <button
                type="submit"
                disabled={isSearching || !searchQuery.trim()}
                className="shrink-0 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-4 py-2.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 flex items-center justify-center gap-2 transition-colors disabled:opacity-45 cursor-pointer"
              >
                {isSearching ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
                {isSearching ? 'Querying...' : 'Query Memory'}
              </button>
            </form>

            {/* Quick Query Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {QUICK_MEMORY_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => runMemorySearch(q)}
                  className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.03] hover:border-cyan-500/35 text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Search Results */}
            {(searchSynthesis || searchMatches.length > 0) && (
              <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.06] space-y-4">
                {searchSynthesis && (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-4 space-y-2">
                    <h3 className="text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] flex items-center gap-1.5">
                      <Brain size={12} /> Neural Synthesis Summary
                    </h3>
                    <p className="text-slate-800 dark:text-zinc-200 text-xs md:text-sm leading-relaxed whitespace-pre-line">
                      {searchSynthesis}
                    </p>
                  </div>
                )}

                {searchMatches.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400 block">
                      Matched Memory Anchors ({searchMatches.length})
                    </span>
                    <div className="grid grid-cols-1 gap-2.5 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                      {searchMatches.map((match) => (
                        <div
                          key={match.id}
                          className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                              {new Date(match.timestamp).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
                                dist: {match.distance.toFixed(3)}
                              </span>
                              <span
                                className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md border ${getMatchMoodClass(
                                  match.mood
                                )}`}
                              >
                                Mood {match.mood}/10
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                            {match.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Memory Stream Controls + Timeline */}
          <div className="space-y-4">
            <div className="evosan-glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
                {(
                  [
                    { key: 'ALL', label: 'All Logs' },
                    { key: 'HIGH', label: 'Flow 8+' },
                    { key: 'BASELINE', label: 'Steady 5–7' },
                    { key: 'LOW', label: 'Low <5' },
                  ] as const
                ).map((tab) => {
                  const active = moodFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setMoodFilter(tab.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                          : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative sm:w-64">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
                />
                <input
                  type="text"
                  value={timelineFilterText}
                  onChange={(e) => setTimelineFilterText(e.target.value)}
                  placeholder="Filter stream text or #tag..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
                />
              </div>
            </div>

            {isFetchingEntries ? (
              <div className="space-y-4 animate-pulse">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-32 evosan-glass-card rounded-2xl"
                  />
                ))}
              </div>
            ) : (
              <JournalTimeline entries={filteredEntries} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
