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
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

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
  const [isParsing, setIsParsing] = useState(false);
  const [parsedDrafts, setParsedDrafts] = useState<TimesheetRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Database state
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
        toast.success(`Successfully mapped ${data.records?.length || 0} rows!`, { id: parseToast });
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
        toast.success(`Saved ${data.inserted_count} records to database!`, { id: saveToast });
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

  return (
    <main className="min-h-screen pl-0 bg-background transition-colors duration-300">
      <Toaster position="top-right" />
      <div className="w-full p-4 md:p-8 space-y-6 pt-16 md:pt-8">
        {/* HEADER BLOCK */}
        <div className="relative overflow-hidden bg-card/30 p-6 rounded-2xl border border-border/40 backdrop-blur-md">
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-primary mb-1.5">
                <Database size={18} className="animate-pulse" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-primary">
                  Data Ingestion
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground">
                Smart File Importer
              </h1>
              <p className="text-muted-foreground text-xs md:text-sm max-w-2xl mt-1">
                Drop Excel or CSV files. AI will automatically structure them into the Timesheet
                Database.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* UPLOAD & PREVIEW SECTION */}
          <div className="lg:col-span-12 space-y-6">
            <div className="bg-card border border-border/40 rounded-2xl p-6 shadow-md">
              <div
                className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-primary/40 rounded-xl bg-primary/5 hover:bg-primary/10 transition-colors cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  onChange={handleFileChange}
                />
                <UploadCloud className="w-12 h-12 text-primary/80 mb-3" />
                <p className="text-sm font-bold text-foreground">
                  {file ? file.name : 'Click or drag file to upload (.csv, .xlsx)'}
                </p>
                <p className="text-[10px] text-muted-foreground mt-1 font-mono uppercase tracking-widest">
                  AI will map rows to database schema
                </p>
              </div>

              <div className="flex justify-center gap-4 mt-6">
                <label
                  className={`flex items-center gap-2 cursor-pointer p-3 border rounded-xl transition-all ${uploadWorkType === 'Regular Work' ? 'bg-primary/10 border-primary text-primary' : 'bg-card border-border/40 text-muted-foreground'}`}
                >
                  <input
                    type="radio"
                    name="workType"
                    value="Regular Work"
                    checked={uploadWorkType === 'Regular Work'}
                    onChange={() => setUploadWorkType('Regular Work')}
                    className="hidden"
                  />
                  <Briefcase size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Regular Work (8 Hrs)
                  </span>
                </label>
                <label
                  className={`flex items-center gap-2 cursor-pointer p-3 border rounded-xl transition-all ${uploadWorkType === 'Additional Effort' ? 'bg-amber-500/10 border-amber-500 text-amber-500' : 'bg-card border-border/40 text-muted-foreground'}`}
                >
                  <input
                    type="radio"
                    name="workType"
                    value="Additional Effort"
                    checked={uploadWorkType === 'Additional Effort'}
                    onChange={() => setUploadWorkType('Additional Effort')}
                    className="hidden"
                  />
                  <UploadCloud size={16} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Additional Effort
                  </span>
                </label>
              </div>

              {file && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={handleUploadAndParse}
                    disabled={isParsing}
                    className="btn-gel btn-gel-blue px-6 py-3 text-sm font-bold flex items-center gap-2 disabled:opacity-50"
                  >
                    {isParsing ? (
                      <UploadCloud className="animate-spin" size={16} />
                    ) : (
                      <FileSpreadsheet size={16} />
                    )}
                    {isParsing ? 'AI Mapping Schema...' : 'Parse & Preview'}
                  </button>
                </div>
              )}
            </div>

            {/* RESOLUTION PANEL */}
            {confusedRows.length > 0 && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 shadow-md space-y-4 animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-2">
                  <AlertCircle className="text-amber-500 w-5 h-5" />
                  <h2 className="text-sm font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">
                    AI Needs Clarification ({confusedRows.length} rows)
                  </h2>
                </div>
                <div className="text-xs text-amber-600/80 dark:text-amber-400/80 mb-2">
                  Please fix the highlighted fields below. The main table will update automatically.
                </div>
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                  {confusedRows.map(({ draft, idx }) => (
                    <div
                      key={idx}
                      className="flex flex-col md:flex-row gap-3 items-center bg-card p-4 rounded-xl border border-amber-500/20"
                    >
                      <div className="w-full md:w-1/4 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                          Date
                        </span>
                        <input
                          type="text"
                          value={draft.date || ''}
                          onChange={(e) => handleDraftChange(idx, 'date', e.target.value)}
                          className={`w-full bg-input border ${!draft.date ? 'border-amber-500 ring-1 ring-amber-500/30' : 'border-border/50'} rounded px-2 py-1.5 mt-1 outline-none focus:border-amber-500/50`}
                        />
                      </div>
                      <div className="w-full md:w-1/3 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                          Project
                        </span>
                        <select
                          value={draft.project === 'Unassigned' ? '' : draft.project}
                          onChange={(e) => handleDraftChange(idx, 'project', e.target.value)}
                          className={`w-full bg-input border ${draft.project === 'Unassigned' || !draft.project ? 'border-amber-500 ring-1 ring-amber-500/30 text-amber-600' : 'border-border/50'} rounded px-2 py-1.5 mt-1 outline-none focus:border-amber-500/50`}
                        >
                          <option value="" disabled>
                            Select Project
                          </option>
                          <option value="Power dental studio">Power Dental Studio (PDS)</option>
                          <option value="Spend-agent-handoff">Spend-Agent-Handoff</option>
                          <option value="Capture-411">Capture-411</option>
                        </select>
                      </div>
                      <div className="w-full md:w-5/12 text-xs">
                        <span className="text-muted-foreground block text-[10px] uppercase font-bold tracking-wider">
                          Task
                        </span>
                        <input
                          type="text"
                          value={draft.task === 'Unknown Task' ? '' : draft.task}
                          placeholder="Enter Task Description"
                          onChange={(e) => handleDraftChange(idx, 'task', e.target.value)}
                          className={`w-full bg-input border ${draft.task === 'Unknown Task' || !draft.task ? 'border-amber-500 ring-1 ring-amber-500/30' : 'border-border/50'} rounded px-2 py-1.5 mt-1 outline-none focus:border-amber-500/50`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PREVIEW DRAFTS TABLE */}
            {parsedDrafts.length > 0 && (
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-6 shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-widest flex items-center gap-2">
                    <CheckCircle2 size={18} />
                    Preview {parsedDrafts.length} Rows Ready
                  </h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setParsedDrafts([])}
                      className="px-4 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleBulkSave}
                      disabled={isSaving}
                      className="btn-gel btn-gel-green px-6 py-2 text-xs font-bold flex items-center gap-2"
                    >
                      <Save size={16} />
                      Save to Database
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto overflow-y-auto max-h-[400px] border border-emerald-500/20 rounded-xl bg-card relative shadow-inner">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="sticky top-0 z-10 bg-emerald-100/90 dark:bg-emerald-900/90 backdrop-blur-sm text-emerald-900 dark:text-emerald-100 uppercase font-bold text-[10px] tracking-wider shadow-sm">
                      <tr>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Project</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Task</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-500/10 text-foreground/90">
                      {parsedDrafts.map((draft, idx) => (
                        <tr key={idx} className="hover:bg-emerald-500/5">
                          <td className="px-4 py-3 font-mono">{draft.date}</td>
                          <td className="px-4 py-3 font-bold whitespace-nowrap">{draft.project}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold whitespace-nowrap ${draft.work_type === 'Additional Effort' ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-blue-500/20 text-blue-600 dark:text-blue-400'}`}
                            >
                              {draft.work_type || 'Regular Work'}
                            </span>
                          </td>
                          <td className="px-4 py-3 max-w-[200px] truncate" title={draft.task}>
                            {draft.task}
                          </td>
                          <td className="px-4 py-3">{draft.duration}</td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20">
                              {draft.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* DATABASE TIMESHEETS SECTION */}
        <div className="bg-card border border-border/40 rounded-2xl p-5 shadow-md">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-border/30 pb-4 mb-4">
            <div>
              <h2 className="text-sm font-extrabold tracking-tight text-foreground uppercase font-mono flex items-center gap-1.5">
                <Database size={16} className="text-primary" />
                Timesheet Database
              </h2>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Filter size={14} className="text-muted-foreground mr-1" />
              <input
                type="month"
                value={filterMonthYear}
                onChange={(e) => setFilterMonthYear(e.target.value)}
                className="bg-input border border-border/40 rounded px-3 py-1.5 outline-none focus:border-primary/50 text-foreground cursor-pointer h-[34px]"
              />
              {filterMonthYear && (
                <button
                  onClick={() => setFilterMonthYear('')}
                  className="px-2 py-1 bg-red-500/10 text-red-500 rounded text-[10px] uppercase font-bold hover:bg-red-500/20 transition-colors"
                >
                  Clear
                </button>
              )}
              <select
                value={filterProject}
                onChange={(e) => setFilterProject(e.target.value)}
                className="bg-input border border-border/40 rounded px-3 py-1.5 outline-none focus:border-primary/50 w-48 text-foreground"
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
                className="bg-input border border-border/40 rounded px-3 py-1.5 outline-none focus:primary/50 w-36 text-foreground"
              >
                <option value="">All Work Types</option>
                <option value="Regular Work">Regular Work</option>
                <option value="Additional Effort">Additional Effort</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto overflow-y-auto max-h-[600px] border border-border/30 rounded-xl bg-card relative shadow-inner">
            <table className="w-full text-left text-xs font-sans">
              <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur-sm text-muted-foreground uppercase font-bold text-[10px] tracking-wider shadow-sm">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Blockers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20 text-foreground/90">
                {isLoadingDB ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-muted-foreground animate-pulse"
                    >
                      Loading database...
                    </td>
                  </tr>
                ) : dbRecords.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No records found. Adjust filters or upload a file.
                    </td>
                  </tr>
                ) : (
                  dbRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-4 py-3 font-mono whitespace-nowrap">{record.date}</td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">{record.project}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[9px] font-bold whitespace-nowrap ${record.work_type === 'Additional Effort' ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-blue-500/20 text-blue-600 dark:text-blue-400'}`}
                        >
                          {record.work_type || 'Regular Work'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{record.task}</div>
                        <div
                          className="text-[10px] text-muted-foreground mt-0.5 line-clamp-1"
                          title={record.description}
                        >
                          {record.description}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">{record.duration}</td>
                      <td
                        className="px-4 py-3 text-[10px] max-w-[150px] truncate text-rose-400"
                        title={record.blockers}
                      >
                        {record.blockers !== 'None' ? record.blockers : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
