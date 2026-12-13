'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Award,
  Plus,
  Terminal,
  Trash2,
  Copy,
  Check,
  Download,
  Sparkles,
  Calendar,
  Briefcase,
  Activity,
  ChevronDown,
  ChevronUp,
  Info,
  Search,
  TrendingUp,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface BragEntry {
  id?: string;
  title: string;
  description: string;
  project_name: string;
  category: 'Regular Work' | 'Side Project';
  date: string;
  impact_metrics?: string;
}

export default function BragLogPage() {
  const [entries, setEntries] = useState<BragEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'manual' | 'git'>('manual');

  // Manual form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectName, setProjectName] = useState('');
  const [category, setCategory] = useState<'Regular Work' | 'Side Project'>('Regular Work');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [impactMetrics, setImpactMetrics] = useState('');

  // Git log extraction state
  const [gitLogInput, setGitLogInput] = useState('');
  const [isParsingGit, setIsParsingGit] = useState(false);
  const [extractedEntries, setExtractedEntries] = useState<BragEntry[]>([]);

  // Appraisal Planner state
  const [startDate, setStartDate] = useState(
    new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0] // Jan 1st of current year
  );
  const [endDate, setEndDate] = useState(
    new Date(new Date().getFullYear(), 11, 31).toISOString().split('T')[0] // Dec 31st of current year
  );
  const [appraisalCategory, setAppraisalCategory] = useState<
    'Regular Work' | 'Side Project' | 'All'
  >('Regular Work');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [synthesizedText, setSynthesizedText] = useState('');

  // UI filter for achievements list
  const [filterCategory, setFilterCategory] = useState<'All' | 'Regular Work' | 'Side Project'>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedAppraisal, setCopiedAppraisal] = useState(false);
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);

  const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(
    /\/$/,
    ''
  );

  // Fetch entries on load
  const fetchEntries = useCallback(async () => {
    try {
      const res = await fetch(`${backendUrl}/brag-log/`);
      if (res.ok) {
        const data = await res.json();
        setEntries(data);
      } else {
        toast.error('Failed to load achievement logs.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Backend connection offline. Showing local state.');
    }
  }, [backendUrl]);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  // Handle manual submit
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projectName.trim() || !description.trim()) {
      toast.error('Please fill in Title, Project Name, and Description.');
      return;
    }

    const payload: BragEntry = {
      title: title.trim(),
      description: description.trim(),
      project_name: projectName.trim(),
      category,
      date: new Date(date).toISOString(),
      impact_metrics: impactMetrics.trim() || undefined,
    };

    const loadingToast = toast.loading('Saving achievement...');
    try {
      const res = await fetch(`${backendUrl}/brag-log/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success('Achievement logged successfully!', { id: loadingToast });
        // Clear fields
        setTitle('');
        setDescription('');
        setProjectName('');
        setImpactMetrics('');
        fetchEntries();
      } else {
        toast.error('Failed to save to database.', { id: loadingToast });
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to connect to backend server.', { id: loadingToast });
    }
  };

  // Delete an entry
  const handleDeleteEntry = async (id: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this log?');
    if (!confirmDelete) return;

    try {
      const res = await fetch(`${backendUrl}/brag-log/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Log entry deleted.');
        fetchEntries();
      } else {
        toast.error('Failed to delete log.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error communicating with backend.');
    }
  };

  // Extract git logs using LLM
  const handleParseGitLogs = async () => {
    if (!gitLogInput.trim()) {
      toast.error('Please paste some git log logs first.');
      return;
    }

    setIsParsingGit(true);
    const parseToast = toast.loading('AI analyzing Git commit signatures...');

    try {
      const res = await fetch(`${backendUrl}/brag-log/parse-git`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ git_log: gitLogInput }),
      });

      if (res.ok) {
        const data = await res.json();
        setExtractedEntries(data.entries || []);
        toast.success(`Successfully extracted ${data.entries?.length || 0} achievements!`, {
          id: parseToast,
        });
      } else {
        toast.error('Failed to extract git logs. Check backend configurations.', {
          id: parseToast,
        });
      }
    } catch (err) {
      console.error(err);
      toast.error('Error communicating with server.', { id: parseToast });
    } finally {
      setIsParsingGit(false);
    }
  };

  // Bulk save extracted git items
  const handleSaveExtracted = async (extracted: BragEntry, index: number) => {
    try {
      const res = await fetch(`${backendUrl}/brag-log/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(extracted),
      });

      if (res.ok) {
        toast.success(`Saved: ${extracted.title}`);
        setExtractedEntries((prev) => prev.filter((_, idx) => idx !== index));
        fetchEntries();
      } else {
        toast.error('Failed to save achievement.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Error connecting to backend.');
    }
  };

  // Run AI Synthesis for Performance Review
  const handleSynthesizeAppraisal = async () => {
    setIsSynthesizing(true);
    const synthToast = toast.loading('AI compiling performance metrics...');

    try {
      const res = await fetch(`${backendUrl}/brag-log/synthesize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_date: new Date(startDate).toISOString(),
          end_date: new Date(endDate).toISOString(),
          category: appraisalCategory === 'All' ? null : appraisalCategory,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSynthesizedText(data.synthesis);
        toast.success('Appraisal synthesis completed!', { id: synthToast });
      } else {
        toast.error('Failed to synthesize logs.', { id: synthToast });
      }
    } catch (err) {
      console.error(err);
      toast.error('Error contacting backend server.', { id: synthToast });
    } finally {
      setIsSynthesizing(false);
    }
  };

  // Copy to clipboard helper
  const handleCopyClipboard = () => {
    if (!synthesizedText) return;
    navigator.clipboard.writeText(synthesizedText);
    setCopiedAppraisal(true);
    toast.success('Copied to clipboard!');
    setTimeout(() => setCopiedAppraisal(false), 2000);
  };

  // Download Markdown file helper
  const handleDownloadMD = () => {
    if (!synthesizedText) return;
    const blob = new Blob([synthesizedText], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Appraisal_Summary_${new Date().getFullYear()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Markdown file downloaded.');
  };

  // Counts for cards
  const totalCount = entries.length;
  const regularCount = entries.filter((e) => e.category === 'Regular Work').length;
  const sideCount = entries.filter((e) => e.category === 'Side Project').length;

  // Filtered timeline entries
  const filteredEntries = entries.filter((entry) => {
    const matchesCategory = filterCategory === 'All' || entry.category === filterCategory;
    if (!matchesCategory) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.project_name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      (entry.impact_metrics ?? '').toLowerCase().includes(q)
    );
  });

  const inputClass =
    'w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-3.5 py-2.5 text-sm text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none focus:ring-2 focus:ring-emerald-500/15 transition-all';

  const labelClass =
    'block text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* Header Banner + Career Telemetry HUD */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Award size={12} />
            Career Impact Ledger
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Brag Log &amp; Appraisal Planner
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Capture weekly engineering wins, separate regular work from side projects, and
            synthesize structured executive performance reviews.
          </p>
        </div>

        {/* Executive KPI Trio */}
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[100px] flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
              Total Logs
            </span>
            <span className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {totalCount}
            </span>
          </div>

          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-4 py-3 min-w-[100px] flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
              Company
            </span>
            <span className="mt-1 text-2xl font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
              {regularCount}
            </span>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] px-4 py-3 min-w-[100px] flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300/80">
              Side Gigs
            </span>
            <span className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
              {sideCount}
            </span>
          </div>
        </div>
      </header>

      {/* Primary Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* LEFT COLUMN: Achievement Capture & Git Extractor */}
        <section className="xl:col-span-5 evosan-glass-card rounded-2xl overflow-hidden flex flex-col">
          {/* Mode Switcher Header */}
          <div className="p-2 border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/70 dark:bg-white/[0.02]">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/60 dark:bg-black/40">
              <button
                type="button"
                onClick={() => setActiveTab('manual')}
                className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'manual'
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <Plus size={14} className={activeTab === 'manual' ? 'text-emerald-500' : ''} />
                Add Achievement
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('git')}
                className={`py-2.5 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 ${
                  activeTab === 'git'
                    ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                    : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                }`}
              >
                <Terminal size={14} className={activeTab === 'git' ? 'text-cyan-500' : ''} />
                AI Git Extractor
              </button>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col">
            {activeTab === 'manual' && (
              <form onSubmit={handleManualSubmit} className="space-y-4 flex-1 flex flex-col">
                <div className="space-y-1.5">
                  <label className={labelClass}>Achievement Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Optimized GraphQL resolver nesting latency"
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className={labelClass}>Project Name</label>
                    <input
                      type="text"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="e.g., Evosan Core"
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={labelClass}>Category</label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as 'Regular Work' | 'Side Project')
                      }
                      className={inputClass}
                    >
                      <option value="Regular Work">Regular Work</option>
                      <option value="Side Project">Side Project</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className={labelClass}>Date Completed</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={labelClass}>Impact Metrics (Optional)</label>
                    <input
                      type="text"
                      value={impactMetrics}
                      onChange={(e) => setImpactMetrics(e.target.value)}
                      placeholder="e.g., -43% p95 latency"
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 flex-1 flex flex-col">
                  <label className={labelClass}>Detailed Description</label>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detail technical scope, architecture choices, tools used, and measurable ownership..."
                    className={`${inputClass} resize-none flex-1 min-h-[112px]`}
                  />
                </div>

                <button
                  type="submit"
                  className="evosan-cta-btn w-full rounded-xl py-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 mt-1 cursor-pointer"
                >
                  <Plus size={15} />
                  Log Achievement
                </button>
              </form>
            )}

            {activeTab === 'git' && (
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] p-3.5 flex gap-3 text-cyan-800 dark:text-cyan-200">
                  <Info className="w-4 h-4 shrink-0 mt-0.5 text-cyan-600 dark:text-cyan-400" />
                  <p className="text-xs leading-relaxed">
                    <span className="font-semibold">Git Commit Parsing:</span> Paste output of{' '}
                    <code className="px-1.5 py-0.5 rounded bg-cyan-500/15 font-mono text-[11px]">
                      git log -n 10 --oneline
                    </code>{' '}
                    or commit diffs below. AI groups related commits into structured achievement
                    drafts.
                  </p>
                </div>

                <div className="space-y-1.5 flex-1 flex flex-col">
                  <label className={labelClass}>Raw Git Logs</label>
                  <textarea
                    rows={7}
                    value={gitLogInput}
                    onChange={(e) => setGitLogInput(e.target.value)}
                    placeholder={`commit 4fd3c22b9a7c\nfeat: optimize db indexing and add compound key on habit logs\n\ncommit 1cb83d8e907a\nfix: resolution timing bug for dashboard reload`}
                    className={`${inputClass} font-mono text-xs resize-none flex-1 min-h-[160px]`}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleParseGitLogs}
                  disabled={isParsingGit || !gitLogInput.trim()}
                  className="evosan-cta-btn w-full rounded-xl py-3 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
                >
                  <Sparkles size={15} className={isParsingGit ? 'animate-spin' : ''} />
                  {isParsingGit ? 'Extracting Achievements...' : 'Extract Achievements'}
                </button>

                {extractedEntries.length > 0 && (
                  <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-700 dark:text-zinc-200">
                        Extracted Drafts ({extractedEntries.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => setExtractedEntries([])}
                        className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        Clear Previews
                      </button>
                    </div>

                    <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1 custom-scrollbar">
                      {extractedEntries.map((draft, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.03] p-3.5 space-y-2"
                        >
                          <div className="flex justify-between items-start gap-3">
                            <div>
                              <span className="inline-block text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                {draft.category}
                              </span>
                              <h4 className="text-xs font-semibold text-slate-900 dark:text-zinc-100 mt-1.5">
                                {draft.title}
                              </h4>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSaveExtracted(draft, idx)}
                              className="shrink-0 rounded-lg border border-emerald-500/30 bg-emerald-500/15 hover:bg-emerald-500/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors cursor-pointer"
                              title="Approve and save to log"
                            >
                              Save
                            </button>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                            {draft.description}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-slate-500 dark:text-zinc-400 pt-1.5 border-t border-slate-200/60 dark:border-white/[0.06]">
                            <span>
                              Project:{' '}
                              <strong className="text-slate-700 dark:text-zinc-200">
                                {draft.project_name}
                              </strong>
                            </span>
                            {draft.impact_metrics && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                Impact: {draft.impact_metrics}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: AI Appraisal Compiler */}
        <section className="xl:col-span-7 evosan-glass-card rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                <Sparkles className="text-emerald-500 w-4 h-4" />
                AI Appraisal Compiler
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Synthesize verified achievements into an executive-ready review document.
              </p>
            </div>
            <span className="self-start sm:self-center text-[10px] font-mono uppercase tracking-[0.16em] px-2.5 py-1 rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400">
              Markdown Ready
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="space-y-1.5">
              <label className={labelClass}>Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="space-y-1.5">
              <label className={labelClass}>Scope Filter</label>
              <select
                value={appraisalCategory}
                onChange={(e) =>
                  setAppraisalCategory(e.target.value as 'Regular Work' | 'Side Project' | 'All')
                }
                className={inputClass}
              >
                <option value="Regular Work">Company Only</option>
                <option value="Side Project">Side Projects Only</option>
                <option value="All">Combine All</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSynthesizeAppraisal}
            disabled={isSynthesizing}
            className="w-full rounded-xl py-3 px-4 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 border border-emerald-500/30 bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/15 transition-all disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
          >
            <Sparkles size={15} className={isSynthesizing ? 'animate-spin' : ''} />
            {isSynthesizing ? 'Compiling Performance Dossier...' : 'Compile Appraisal Review'}
          </button>

          {/* Synthesized Dossier or Executive Empty State */}
          {synthesizedText ? (
            <div className="pt-4 border-t border-slate-200/80 dark:border-white/[0.06] space-y-3 flex-1 flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-700 dark:text-zinc-200 flex items-center gap-1.5">
                  <FileText size={13} className="text-emerald-500" />
                  Generated Review Summary
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyClipboard}
                    className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/[0.08] px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Copy markdown text to clipboard"
                  >
                    {copiedAppraisal ? (
                      <Check size={12} className="text-emerald-500" />
                    ) : (
                      <Copy size={12} />
                    )}
                    {copiedAppraisal ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadMD}
                    className="rounded-lg border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Download as markdown file"
                  >
                    <Download size={12} />
                    Download .md
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 p-5 flex-1 min-h-[260px] max-h-[420px] overflow-y-auto text-sm leading-relaxed text-slate-800 dark:text-zinc-200 custom-scrollbar select-text">
                <div className="whitespace-pre-line">{synthesizedText}</div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-[240px] rounded-xl border border-dashed border-slate-200 dark:border-white/[0.1] bg-slate-50/50 dark:bg-white/[0.015] p-6 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-10 h-10 rounded-xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <FileText size={18} />
              </div>
              <div className="space-y-1 max-w-md">
                <p className="text-sm font-medium text-slate-800 dark:text-zinc-200">
                  Executive Dossier Preview
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Select a reporting window ({startDate} to {endDate}) and click{' '}
                  <span className="font-medium text-slate-700 dark:text-zinc-300">
                    Compile Appraisal Review
                  </span>{' '}
                  to generate quantified highlights ready for Markdown export.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400">
                  Scope:{' '}
                  {appraisalCategory === 'Regular Work'
                    ? 'Company Only'
                    : appraisalCategory === 'Side Project'
                      ? 'Side Projects'
                      : 'All Logs'}
                </span>
                <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-md border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400">
                  Eligible Entries:{' '}
                  {appraisalCategory === 'All'
                    ? totalCount
                    : appraisalCategory === 'Regular Work'
                      ? regularCount
                      : sideCount}
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* BOTTOM SECTION: Full-Width Impact Timeline & Log History */}
      <section className="evosan-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Briefcase size={16} className="text-cyan-500" />
              Impact Timeline &amp; Log History
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Chronological archive of shipped engineering outcomes, metrics, and milestone notes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, project, metric..."
                className="w-full sm:w-64 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 pl-9 pr-3 py-1.5 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
              />
            </div>

            {/* Segmented Filter Pills */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.06]">
              {(['All', 'Regular Work', 'Side Project'] as const).map((cat) => {
                const count =
                  cat === 'All' ? totalCount : cat === 'Regular Work' ? regularCount : sideCount;
                const active = filterCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-[#14171c] text-slate-900 dark:text-zinc-100 shadow-sm border border-slate-200/80 dark:border-white/[0.08]'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>
                      {cat === 'All' ? 'All' : cat === 'Regular Work' ? 'Company' : 'Side Gigs'}
                    </span>
                    <span className="font-mono text-[10px] opacity-65">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Timeline Feed */}
        {filteredEntries.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-slate-200 dark:border-white/[0.08] rounded-xl bg-slate-50/40 dark:bg-white/[0.015]">
            <Activity className="w-8 h-8 text-slate-300 dark:text-zinc-600 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
              No achievements match your current filter
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
              Log an entry manually or extract accomplishments from recent git commits above.
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
            {filteredEntries.map((entry) => {
              const isExpanded = expandedEntry === entry.id;
              const isRegular = entry.category === 'Regular Work';
              const formattedDate = entry.date
                ? new Date(entry.date).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'No Date';

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-white/70 dark:bg-white/[0.02] hover:border-slate-300 dark:hover:border-white/[0.14] transition-all overflow-hidden"
                >
                  {/* Summary Header */}
                  <div
                    onClick={() => setExpandedEntry(isExpanded ? null : entry.id || null)}
                    className="p-4 flex items-start sm:items-center justify-between gap-4 cursor-pointer select-none"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                            isRegular
                              ? 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20'
                              : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20'
                          }`}
                        >
                          {isRegular ? 'Company' : 'Side Gig'}
                        </span>
                        <span className="text-[11px] font-mono font-medium text-slate-600 dark:text-zinc-300 bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.07] px-2 py-0.5 rounded-md">
                          {entry.project_name}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 flex items-center gap-1">
                          <Calendar size={11} />
                          {formattedDate}
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 mt-2 truncate">
                        {entry.title}
                      </h3>

                      {!isExpanded && (
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 truncate">
                          {entry.description}
                        </p>
                      )}

                      {entry.impact_metrics && !isExpanded && (
                        <div className="flex items-center gap-1.5 mt-2.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 rounded-md px-2 py-0.5">
                            <TrendingUp size={11} />
                            {entry.impact_metrics}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (entry.id) handleDeleteEntry(entry.id);
                        }}
                        className="p-2 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg text-slate-400 dark:text-zinc-500 transition-colors cursor-pointer"
                        title="Delete entry"
                      >
                        <Trash2 size={14} />
                      </button>
                      <div className="p-1 text-slate-400 dark:text-zinc-500">
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details Panel */}
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-3 border-t border-slate-200/70 dark:border-white/[0.06] bg-slate-50/70 dark:bg-black/25 space-y-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                          Detailed Scope &amp; Execution
                        </span>
                        <p className="text-xs md:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                          {entry.description}
                        </p>
                      </div>
                      {entry.impact_metrics && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-400">
                            Quantifiable Business Impact
                          </span>
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg">
                              <TrendingUp size={13} />
                              {entry.impact_metrics}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
