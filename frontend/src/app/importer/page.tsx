'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Save,
  Briefcase,
  Database,
  Filter,
  Loader2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface TimesheetRecord {
  id?: string;
  date: string;
  year: number;
  month: number;
  day: number;
  project: string;
  task: string;
  work_type?: string;
  status: string;
  duration: string;
  description: string;
  blockers: string;
}

export default function ImporterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [parsedDrafts, setParsedDrafts] = useState<TimesheetRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const [dbRecords, setDbRecords] = useState<TimesheetRecord[]>([]);
  const [filterMonthYear, setFilterMonthYear] = useState<string>('');
  const [filterProject, setFilterProject] = useState<string>('');
  const [filterWorkType, setFilterWorkType] = useState<string>('');
  const [uploadWorkType, setUploadWorkType] = useState('Regular Work');
  const [isLoadingDB, setIsLoadingDB] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000').replace(
    /\/$/,
    ''
  );

  const fetchDatabaseRecords = useCallback(async () => {
    setIsLoadingDB(true);
    try {
      const params = new URLSearchParams();
      if (filterMonthYear) {
        const [y, m] = filterMonthYear.split('-');
        if (y) params.append('year', y);
        if (m) params.append('month', parseInt(m, 10).toString());
      }
      if (filterProject) params.append('project', filterProject);
      if (filterWorkType) params.append('work_type', filterWorkType);

      const res = await fetch(`${backendUrl}/timesheets/?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDbRecords(data);
      } else {
        toast.error('Failed to load timesheet database.');
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error connecting to database.');
    } finally {
      setIsLoadingDB(false);
    }
  }, [backendUrl, filterMonthYear, filterProject, filterWorkType]);

  useEffect(() => {
    fetchDatabaseRecords();
  }, [fetchDatabaseRecords]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const handleUploadAndParse = async () => {
    if (!file) return;

    setIsParsing(true);
    const parseToast = toast.loading('AI analyzing file schema...');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('work_type', uploadWorkType);

      const res = await fetch(`${backendUrl}/timesheets/upload/parse`, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setParsedDrafts(data.records || []);
        toast.success(`Mapped ${data.records?.length || 0} rows for preview.`, { id: parseToast });
      } else {
        const errData = await res.json();
        toast.error(errData.detail || 'Failed to parse file.', { id: parseToast });
      }
    } catch (err) {
      console.error(err);
      toast.error('Error communicating with server.', { id: parseToast });
    } finally {
      setIsParsing(false);
    }
  };

  const handleBulkSave = async () => {
    if (parsedDrafts.length === 0) return;

    setIsSaving(true);
    const saveToast = toast.loading('Saving records to database...');

    try {
      const res = await fetch(`${backendUrl}/timesheets/bulk-save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: parsedDrafts }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(`Saved ${data.inserted_count} records to database.`, { id: saveToast });
        setParsedDrafts([]);
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        fetchDatabaseRecords();
      } else {
        toast.error('Failed to save records.', { id: saveToast });
      }
    } catch (err) {
      console.error(err);
      toast.error('Network error.', { id: saveToast });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDraftChange = (index: number, field: keyof TimesheetRecord, value: string) => {
    const updated = [...parsedDrafts];
    updated[index] = { ...updated[index], [field]: value };
    setParsedDrafts(updated);
  };

  const confusedRows = parsedDrafts
    .map((draft, idx) => ({ draft, idx }))
    .filter(
      ({ draft }) =>
        draft.project === 'Unassigned' ||
        !draft.project ||
        draft.task === 'Unknown Task' ||
        !draft.task ||
        !draft.date
    );

  const inputClass =
    'rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 px-3 py-2 text-xs text-slate-900 dark:text-zinc-100 focus:border-emerald-500/45 focus:outline-none transition-all';

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      {/* HEADER BANNER */}
      <header className="evosan-glass-card rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Database size={12} />
            Data Ingestion · AI Schema Mapper
          </div>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Smart File Importer
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 leading-relaxed">
            Upload CSV or Excel timesheets. AI maps columns into structured records, highlights
            ambiguous rows for quick review, and syncs them directly to MongoDB.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 shrink-0">
          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] px-4 py-3 min-w-[110px]">
            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-slate-500 dark:text-zinc-500">
              Stored Records
            </span>
            <span className="mt-1 block text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-zinc-100">
              {dbRecords.length}
            </span>
          </div>
          <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] dark:bg-cyan-500/[0.08] px-4 py-3 min-w-[110px]">
            <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300/80">
              Staged Drafts
            </span>
            <span className="mt-1 block text-2xl font-bold font-mono tabular-nums text-cyan-700 dark:text-cyan-300">
              {parsedDrafts.length}
            </span>
          </div>
        </div>
      </header>

      {/* UPLOAD & STAGING */}
      <section className="evosan-glass-card rounded-2xl p-6 space-y-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex flex-col items-center justify-center p-10 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
            isDragging
              ? 'border-emerald-500 bg-emerald-500/10'
              : 'border-slate-300 dark:border-white/[0.14] bg-slate-50/70 dark:bg-white/[0.02] hover:border-emerald-500/45 hover:bg-emerald-500/[0.04]'
          }`}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
            onChange={handleFileChange}
          />
          <div className="w-12 h-12 rounded-2xl border border-emerald-500/20 bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 mb-3">
            <UploadCloud size={24} />
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-zinc-100">
            {file ? file.name : 'Click or drop a spreadsheet to upload (.csv, .xlsx, .xls)'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 font-mono uppercase tracking-[0.16em]">
            Automated column extraction &amp; normalization
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Work Type Toggle */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              className={`flex items-center gap-2 cursor-pointer px-4 py-2.5 border rounded-xl text-xs font-semibold transition-all ${
                uploadWorkType === 'Regular Work'
                  ? 'bg-cyan-500/10 border-cyan-500/35 text-cyan-700 dark:text-cyan-300'
                  : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-zinc-400'
              }`}
            >
              <input
                type="radio"
                name="workType"
                value="Regular Work"
                checked={uploadWorkType === 'Regular Work'}
                onChange={() => setUploadWorkType('Regular Work')}
                className="hidden"
              />
              <Briefcase size={15} />
              Regular Work (8 Hrs)
            </label>

            <label
              className={`flex items-center gap-2 cursor-pointer px-4 py-2.5 border rounded-xl text-xs font-semibold transition-all ${
                uploadWorkType === 'Additional Effort'
                  ? 'bg-indigo-500/10 border-indigo-500/35 text-indigo-700 dark:text-indigo-300'
                  : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/[0.08] text-slate-600 dark:text-zinc-400'
              }`}
            >
              <input
                type="radio"
                name="workType"
                value="Additional Effort"
                checked={uploadWorkType === 'Additional Effort'}
                onChange={() => setUploadWorkType('Additional Effort')}
                className="hidden"
              />
              <UploadCloud size={15} />
              Additional Effort
            </label>
          </div>

          {file && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="rounded-xl border border-slate-200 dark:border-white/[0.08] px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleUploadAndParse}
                disabled={isParsing}
                className="evosan-cta-btn rounded-xl px-5 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isParsing ? (
                  <Loader2 className="animate-spin" size={15} />
                ) : (
                  <FileSpreadsheet size={15} />
                )}
                {isParsing ? 'AI Mapping Schema...' : 'Parse & Preview'}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* RESOLUTION PANEL (AMBIGUOUS ROWS) */}
      {confusedRows.length > 0 && (
        <section className="evosan-glass-card rounded-2xl p-6 border-rose-500/30 bg-rose-500/[0.04] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="text-rose-500 w-5 h-5" />
              <h2 className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-[0.16em]">
                Clarification Required ({confusedRows.length} rows)
              </h2>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-zinc-400">
              Updates sync live into the preview table below
            </span>
          </div>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1 custom-scrollbar">
            {confusedRows.map(({ draft, idx }) => (
              <div
                key={idx}
                className="flex flex-col md:flex-row gap-3 items-stretch md:items-center bg-white/90 dark:bg-black/35 p-4 rounded-xl border border-rose-500/20"
              >
                <div className="w-full md:w-1/4 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                    Date
                  </span>
                  <input
                    type="text"
                    value={draft.date || ''}
                    onChange={(e) => handleDraftChange(idx, 'date', e.target.value)}
                    className={`w-full ${inputClass} ${
                      !draft.date ? 'border-rose-500 ring-1 ring-rose-500/30' : ''
                    }`}
                  />
                </div>
                <div className="w-full md:w-1/3 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                    Project
                  </span>
                  <select
                    value={draft.project === 'Unassigned' ? '' : draft.project}
                    onChange={(e) => handleDraftChange(idx, 'project', e.target.value)}
                    className={`w-full ${inputClass} ${
                      draft.project === 'Unassigned' || !draft.project
                        ? 'border-rose-500 ring-1 ring-rose-500/30'
                        : ''
                    }`}
                  >
                    <option value="" disabled>
                      Select Project
                    </option>
                    <option value="Power dental studio">Power Dental Studio (PDS)</option>
                    <option value="Spend-agent-handoff">Spend-Agent-Handoff</option>
                    <option value="Capture-411">Capture-411</option>
                  </select>
                </div>
                <div className="w-full md:w-5/12 space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 block">
                    Task
                  </span>
                  <input
                    type="text"
                    value={draft.task === 'Unknown Task' ? '' : draft.task}
                    placeholder="Enter Task Description"
                    onChange={(e) => handleDraftChange(idx, 'task', e.target.value)}
                    className={`w-full ${inputClass} ${
                      draft.task === 'Unknown Task' || !draft.task
                        ? 'border-rose-500 ring-1 ring-rose-500/30'
                        : ''
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PREVIEW DRAFTS TABLE */}
      {parsedDrafts.length > 0 && (
        <section className="evosan-glass-card rounded-2xl p-6 space-y-4 border-emerald-500/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 size={17} className="text-emerald-500" />
              Staged Preview · {parsedDrafts.length} Rows Ready
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setParsedDrafts([])}
                className="rounded-xl border border-slate-200 dark:border-white/[0.08] px-4 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={handleBulkSave}
                disabled={isSaving}
                className="evosan-cta-btn rounded-xl px-5 py-2 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Save to Database
              </button>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto max-h-[380px] border border-slate-200/80 dark:border-white/[0.08] rounded-xl bg-white/80 dark:bg-black/35">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-[#14171c]/95 backdrop-blur-sm text-slate-600 dark:text-zinc-300 uppercase font-mono text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06] text-slate-800 dark:text-zinc-200">
                {parsedDrafts.map((draft, idx) => (
                  <tr key={idx} className="hover:bg-emerald-500/[0.04]">
                    <td className="px-4 py-3 font-mono whitespace-nowrap">{draft.date}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{draft.project}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono whitespace-nowrap border ${
                          draft.work_type === 'Additional Effort'
                            ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20'
                            : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20'
                        }`}
                      >
                        {draft.work_type || 'Regular Work'}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-[260px] truncate" title={draft.task}>
                      {draft.task}
                    </td>
                    <td className="px-4 py-3 font-mono">{draft.duration}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                        {draft.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TIMESHEET DATABASE TABLE */}
      <section className="evosan-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.06]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Database size={16} className="text-emerald-500" />
              Timesheet Database
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Filter synced engineering hours by month, client project, or work classification.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Filter size={14} className="text-slate-400 dark:text-zinc-500 mr-1" />
            <input
              type="month"
              value={filterMonthYear}
              onChange={(e) => setFilterMonthYear(e.target.value)}
              className={`${inputClass} cursor-pointer`}
            />
            {filterMonthYear && (
              <button
                type="button"
                onClick={() => setFilterMonthYear('')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-[10px] font-mono uppercase hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                <X size={11} /> Clear
              </button>
            )}
            <select
              value={filterProject}
              onChange={(e) => setFilterProject(e.target.value)}
              className={`${inputClass} w-48`}
            >
              <option value="">All Projects</option>
              <option value="Power dental studio|PDS">1. Power dental studio (PDS)</option>
              <option value="Spend-agent-handoff|spend-agent|treya partners">
                2. Spend-agent-handoff
              </option>
              <option value="Capture-411|capture">3. Capture-411</option>
            </select>
            <select
              value={filterWorkType}
              onChange={(e) => setFilterWorkType(e.target.value)}
              className={`${inputClass} w-40`}
            >
              <option value="">All Work Types</option>
              <option value="Regular Work">Regular Work</option>
              <option value="Additional Effort">Additional Effort</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto overflow-y-auto max-h-[560px] border border-slate-200/80 dark:border-white/[0.08] rounded-xl bg-white/75 dark:bg-black/35">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-100/95 dark:bg-[#14171c]/95 backdrop-blur-sm text-slate-600 dark:text-zinc-300 uppercase font-mono text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Blockers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06] text-slate-800 dark:text-zinc-200">
              {isLoadingDB ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-slate-500 dark:text-zinc-400"
                  >
                    <Loader2
                      className="animate-spin inline-block mr-2 text-emerald-500"
                      size={16}
                    />
                    Loading database records...
                  </td>
                </tr>
              ) : dbRecords.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-12 text-center text-slate-500 dark:text-zinc-400"
                  >
                    No records found. Adjust filters or upload a spreadsheet above.
                  </td>
                </tr>
              ) : (
                dbRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="hover:bg-slate-50 dark:hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="px-4 py-3 font-mono whitespace-nowrap">{record.date}</td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">{record.project}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono whitespace-nowrap border ${
                          record.work_type === 'Additional Effort'
                            ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20'
                            : 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20'
                        }`}
                      >
                        {record.work_type || 'Regular Work'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900 dark:text-zinc-100">
                        {record.task}
                      </div>
                      <div
                        className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-1"
                        title={record.description}
                      >
                        {record.description}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">{record.duration}</td>
                    <td
                      className="px-4 py-3 text-[11px] max-w-[180px] truncate text-rose-600 dark:text-rose-400"
                      title={record.blockers}
                    >
                      {record.blockers && record.blockers !== 'None' ? record.blockers : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
