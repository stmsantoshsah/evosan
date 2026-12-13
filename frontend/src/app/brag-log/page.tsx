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
  AlertCircle,
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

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
    if (filterCategory === 'All') return true;
    return entry.category === filterCategory;
  });

  return (
    <main className="min-h-screen pl-0 md:pl-64 bg-background transition-colors duration-300">
      <Toaster position="top-right" />
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6 pt-16 md:pt-8">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-5">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
              <Award className="text-primary w-8 h-8" />
              Brag Log & Appraisal Planner
            </h1>
            <p className="text-xs md:text-sm text-muted-foreground mt-1">
              Document your weekly impact, isolate freelancing, and compile executive-ready
              performance reviews.
            </p>
          </div>

          {/* Quick HUD Metrics */}
          <div className="grid grid-cols-3 gap-3 md:w-auto">
            <div className="btn-plush-base btn-plush-beige px-4 py-2 text-center flex flex-col justify-center min-w-[85px] border border-border/20 cursor-default">
              <span className="text-base md:text-lg font-bold text-foreground">{totalCount}</span>
              <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-mono">
                Total Logs
              </span>
            </div>
            <div className="btn-plush-base btn-plush-blue px-4 py-2 text-center flex flex-col justify-center min-w-[85px] border border-sky-400/10 cursor-default">
              <span className="text-base md:text-lg font-bold text-sky-800 dark:text-sky-200">
                {regularCount}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-sky-600/80 dark:text-sky-300/80 font-mono">
                Company
              </span>
            </div>
            <div className="btn-plush-base btn-plush-beige px-4 py-2 text-center flex flex-col justify-center min-w-[85px] border border-border/20 cursor-default">
              <span className="text-base md:text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {sideCount}
              </span>
              <span className="text-[9px] uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80 font-mono">
                Side Gigs
              </span>
            </div>
          </div>
        </div>

        {/* Outer Split Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: LOGGING FORMS (12 cols on mobile, 5 cols on lg) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Skeuomorphic Tab Cards */}
            <div className="bg-card border border-border/40 rounded-2xl overflow-hidden shadow-md">
              <div className="flex border-b border-border/40 bg-muted/20">
                <button
                  onClick={() => setActiveTab('manual')}
                  className={`flex-1 py-3.5 text-xs md:text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'manual'
                      ? 'bg-card border-b-2 border-primary text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  <Plus size={15} />
                  Add Achievement
                </button>
                <button
                  onClick={() => setActiveTab('git')}
                  className={`flex-1 py-3.5 text-xs md:text-sm font-bold transition-all flex items-center justify-center gap-1.5 ${
                    activeTab === 'git'
                      ? 'bg-card border-b-2 border-primary text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  <Terminal size={15} />
                  AI Git Extractor
                </button>
              </div>

              <div className="p-5">
                {/* MANUAL LOGGING FORM */}
                {activeTab === 'manual' && (
                  <form onSubmit={handleManualSubmit} className="space-y-4 font-sans">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground font-mono">
                        ACHIEVEMENT TITLE
                      </label>
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Optimized GraphQL resolver nesting latency"
                        className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-foreground transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground font-mono">
                          PROJECT NAME
                        </label>
                        <input
                          type="text"
                          value={projectName}
                          onChange={(e) => setProjectName(e.target.value)}
                          placeholder="e.g., Evosan, Go Brilliant CRM"
                          className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-foreground transition-all"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground font-mono">
                          CATEGORY
                        </label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value as any)}
                          className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-3 py-2.5 text-xs md:text-sm text-foreground transition-all"
                        >
                          <option value="Regular Work">💼 Regular Work</option>
                          <option value="Side Project">🚀 Side Project</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-muted-foreground font-mono">
                          DATE COMPLETED
                        </label>
                        <div className="relative">
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-foreground transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground font-mono">
                        IMPACT METRICS (OPTIONAL)
                      </label>
                      <input
                        type="text"
                        value={impactMetrics}
                        onChange={(e) => setImpactMetrics(e.target.value)}
                        placeholder="e.g., Reduced latency by 43%, Saved 4 hours weekly"
                        className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-4 py-2.5 text-xs md:text-sm text-foreground transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground font-mono">
                        DETAILED DESCRIPTION
                      </label>
                      <textarea
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Detail the technical complexity, what tools were used, and why this represents key engineering ownership."
                        className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl p-4 text-xs md:text-sm text-foreground transition-all resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn-gel btn-gel-blue w-full py-3.5 text-xs md:text-sm font-bold flex items-center justify-center gap-2 mt-2"
                    >
                      <Plus size={16} />
                      Log Achievement
                    </button>
                  </form>
                )}

                {/* AI GIT LOG EXTRACTOR */}
                {activeTab === 'git' && (
                  <div className="space-y-4 font-sans">
                    <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-3 rounded-xl flex gap-2">
                      <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="text-[11px] leading-relaxed">
                        <strong>Git Commit Parsing</strong>: Paste output of{' '}
                        <code>git log -n 5 --oneline</code> or full commit hashes below. AI will
                        isolate the features, write descriptions, and prepare preview draft cards.
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground font-mono">
                        PASTE RAW GIT LOGS
                      </label>
                      <textarea
                        rows={6}
                        value={gitLogInput}
                        onChange={(e) => setGitLogInput(e.target.value)}
                        placeholder={`commit 4fd3c22b9a7c\nfeat: optimize db indexing and add compound key on habit logs\n\ncommit 1cb83d8e907a\nfix: resolution timing bug for dashboard reload`}
                        className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl p-4 text-xs md:text-sm font-mono text-foreground transition-all resize-none"
                      />
                    </div>

                    <button
                      onClick={handleParseGitLogs}
                      disabled={isParsingGit || !gitLogInput.trim()}
                      className="btn-gel btn-gel-blue w-full py-3.5 text-xs md:text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
                    >
                      <Sparkles size={16} className={isParsingGit ? 'animate-spin' : ''} />
                      {isParsingGit ? 'AI Extracting...' : 'Extract Achievements'}
                    </button>

                    {/* Previews Grid */}
                    {extractedEntries.length > 0 && (
                      <div className="pt-4 border-t border-border/40 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xs font-bold text-foreground font-mono uppercase">
                            Extracted Drafts ({extractedEntries.length})
                          </h3>
                          <button
                            onClick={() => setExtractedEntries([])}
                            className="text-[10px] text-rose-500 hover:underline font-bold"
                          >
                            Clear Previews
                          </button>
                        </div>

                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                          {extractedEntries.map((draft, idx) => (
                            <div
                              key={idx}
                              className="bg-muted/40 border border-border/30 rounded-xl p-3.5 space-y-2 text-left relative group"
                            >
                              <div className="flex justify-between items-start gap-3">
                                <div>
                                  <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 rounded font-mono font-bold uppercase">
                                    {draft.category}
                                  </span>
                                  <h4 className="text-xs font-bold text-foreground mt-1.5">
                                    {draft.title}
                                  </h4>
                                </div>
                                <button
                                  onClick={() => handleSaveExtracted(draft, idx)}
                                  className="btn-plush-base btn-plush-blue p-1.5 rounded-lg border border-sky-400/20 text-[10px] font-bold"
                                  title="Approve and save to log"
                                >
                                  Save
                                </button>
                              </div>
                              <p className="text-[10px] text-muted-foreground leading-normal">
                                {draft.description}
                              </p>
                              <div className="flex items-center gap-4 text-[9px] font-mono text-muted-foreground pt-1 border-t border-border/10">
                                <span>
                                  Proj: <strong>{draft.project_name}</strong>
                                </span>
                                {draft.impact_metrics && (
                                  <span className="text-emerald-500 font-bold">
                                    Metrics: {draft.impact_metrics}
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
            </div>
          </div>

          {/* RIGHT COLUMN: APPRAISAL PLANNER & SYNTHESIZER (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Synthesizer Control HUD */}
            <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-md space-y-4">
              <h2 className="text-sm font-extrabold tracking-tight text-foreground flex items-center gap-1.5 uppercase font-mono">
                <Sparkles className="text-primary w-4.5 h-4.5" />
                AI Appraisal Compiler
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-sans">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground font-mono">
                    START DATE
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-3 py-2 text-xs text-foreground transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground font-mono">
                    END DATE
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-3 py-2 text-xs text-foreground transition-all"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-muted-foreground font-mono">
                    SCOPE FILTER
                  </label>
                  <select
                    value={appraisalCategory}
                    onChange={(e) => setAppraisalCategory(e.target.value as any)}
                    className="w-full bg-input border border-border/40 focus:border-primary/50 outline-none rounded-xl px-2 py-2 text-xs text-foreground transition-all"
                  >
                    <option value="Regular Work">💼 Company Only</option>
                    <option value="Side Project">🚀 Side Projects Only</option>
                    <option value="All">🌐 Combine All</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleSynthesizeAppraisal}
                disabled={isSynthesizing}
                className="btn-gel btn-gel-green w-full py-4 text-xs md:text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <Sparkles size={16} className={isSynthesizing ? 'animate-spin' : ''} />
                {isSynthesizing
                  ? 'AI Compiling Performance Portfolios...'
                  : 'Compile Appraisal Review'}
              </button>

              {/* Synthesized Output Display */}
              {synthesizedText && (
                <div className="pt-4 border-t border-border/40 space-y-3 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-foreground font-mono uppercase tracking-wider">
                      Generated Review Summary
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={handleCopyClipboard}
                        className="btn-plush-base btn-plush-beige px-3 py-1.5 text-[10px] font-bold flex items-center gap-1 border border-border/35"
                        title="Copy markdown text to clipboard"
                      >
                        {copiedAppraisal ? (
                          <Check size={11} className="text-emerald-500" />
                        ) : (
                          <Copy size={11} />
                        )}
                        {copiedAppraisal ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        onClick={handleDownloadMD}
                        className="btn-plush-base btn-plush-blue px-3 py-1.5 text-[10px] font-bold flex items-center gap-1 border border-sky-400/20"
                        title="Download as markdown file"
                      >
                        <Download size={11} />
                        Download .md
                      </button>
                    </div>
                  </div>

                  <div className="bg-input border border-border/30 rounded-xl p-4 md:p-6 max-h-[450px] overflow-y-auto font-sans leading-relaxed text-xs md:text-sm text-foreground custom-scrollbar select-text">
                    <div className="space-y-4 whitespace-pre-line font-sans">{synthesizedText}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: TIMELINE OF LOGGED ACHIEVEMENTS (Full Width) */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-md text-left">
          {/* Header & Filter Controls */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border/30 pb-4 mb-4">
            <div>
              <h2 className="text-sm font-extrabold tracking-tight text-foreground uppercase font-mono flex items-center gap-1.5">
                <Briefcase size={16} className="text-primary" />
                Impact Timeline & Log History
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Your historical record of shipped tasks, database changes, and side milestones.
              </p>
            </div>

            {/* Filter pills */}
            <div className="flex flex-wrap gap-1.5">
              {(['All', 'Regular Work', 'Side Project'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`btn-plush-base px-3 py-1 text-[10px] font-bold border transition-all ${
                    filterCategory === cat
                      ? 'btn-plush-blue border-sky-400/20 text-sky-900 dark:text-sky-100 shadow-sm'
                      : 'btn-plush-beige border-border/30 text-muted-foreground'
                  }`}
                >
                  {cat === 'All'
                    ? '🌐 All'
                    : cat === 'Regular Work'
                      ? '💼 Company'
                      : '🚀 Side Gigs'}
                </button>
              ))}
            </div>
          </div>

          {/* Timeline Feed */}
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border/40 rounded-xl bg-muted/10">
              <Activity className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2 animate-pulse" />
              <p className="text-xs md:text-sm text-muted-foreground font-sans">
                No achievements found in this filter.
              </p>
              <p className="text-[10px] text-muted-foreground/80 mt-1 font-mono">
                Start adding manually or paste git logs above.
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1 custom-scrollbar">
              {filteredEntries.map((entry) => {
                const isExpanded = expandedEntry === entry.id;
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
                    className="border border-border/40 rounded-xl bg-card hover:bg-muted/10 transition-all shadow-sm font-sans"
                  >
                    {/* Collapsed Header Summary */}
                    <div
                      onClick={() => setExpandedEntry(isExpanded ? null : entry.id || null)}
                      className="p-4 flex items-center justify-between gap-4 cursor-pointer select-none"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[9px] font-bold font-mono px-2 py-0.5 rounded border ${
                              entry.category === 'Regular Work'
                                ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20'
                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            }`}
                          >
                            {entry.category === 'Regular Work' ? '💼 Company' : '🚀 Side Gig'}
                          </span>
                          <span className="text-[10px] font-bold text-muted-foreground font-mono bg-muted/40 border border-border/30 px-2 py-0.5 rounded">
                            {entry.project_name}
                          </span>
                          <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1 ml-auto md:ml-0">
                            <Calendar size={11} />
                            {formattedDate}
                          </span>
                        </div>
                        <h3 className="text-xs md:text-sm font-bold text-foreground mt-2 truncate">
                          {entry.title}
                        </h3>

                        {/* Short snippet of description */}
                        {!isExpanded && (
                          <p className="text-[11px] text-muted-foreground mt-1.5 truncate">
                            {entry.description}
                          </p>
                        )}

                        {entry.impact_metrics && !isExpanded && (
                          <div className="flex items-center gap-1.5 mt-2">
                            <span className="text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/15 rounded px-2 py-0.5">
                              📈 {entry.impact_metrics}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (entry.id) handleDeleteEntry(entry.id);
                          }}
                          className="p-2 hover:bg-rose-500/15 hover:text-rose-500 rounded-lg text-muted-foreground transition-all"
                          title="Delete entry"
                        >
                          <Trash2 size={13} />
                        </button>
                        <div className="text-muted-foreground">
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </div>
                    </div>

                    {/* Expanded Details Panel */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-2 border-t border-border/10 bg-muted/5 font-sans space-y-3">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">
                            Detailed Scope & Tasks:
                          </span>
                          <p className="text-xs md:text-sm text-foreground/90 leading-relaxed font-sans">
                            {entry.description}
                          </p>
                        </div>
                        {entry.impact_metrics && (
                          <div className="space-y-1.5">
                            <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">
                              Quantifiable Business Impact:
                            </span>
                            <div className="flex">
                              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-lg">
                                📈 {entry.impact_metrics}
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
        </div>
      </div>
    </main>
  );
}
