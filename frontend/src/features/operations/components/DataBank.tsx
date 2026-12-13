'use client';

import React, { useMemo, useState } from 'react';
import { FileText, Search, Loader2, Plus, X, Trash2, Copy, Check, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  useGetArchivesQuery,
  useAddArchiveMutation,
  useDeleteArchiveMutation,
} from '../slices/operationsApiSlice';

interface ArchiveNote {
  _id: string;
  title: string;
  content: string;
  tags?: string[];
  createdAt?: string;
}

export const DataBank = () => {
  const { data: response, isLoading } = useGetArchivesQuery(undefined);
  const [addArchive, { isLoading: isSaving }] = useAddArchiveMutation();
  const [deleteArchive] = useDeleteArchiveMutation();

  const [isCreating, setIsCreating] = useState(false);
  const [selectedNote, setSelectedNote] = useState<ArchiveNote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newNote, setNewNote] = useState({ title: '', content: '', tags: '' });

  const archives: ArchiveNote[] = useMemo(() => response?.data || [], [response?.data]);

  const filteredArchives = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return archives;
    return archives.filter((note) => {
      return (
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    });
  }, [archives, searchQuery]);

  const handleSaveNote = async () => {
    if (!newNote.title.trim()) {
      toast.error('Please provide an archive title.');
      return;
    }
    try {
      await addArchive({
        ...newNote,
        title: newNote.title.trim(),
        tags: newNote.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }).unwrap();
      setIsCreating(false);
      setNewNote({ title: '', content: '', tags: '' });
      toast.success('Archive entry saved.');
    } catch (error) {
      console.error('Failed to save note', error);
      toast.error('Failed to save archive entry.');
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteArchive(id).unwrap();
      if (selectedNote?._id === id) setSelectedNote(null);
      toast.success('Archive entry deleted.');
    } catch (error) {
      console.error('Failed to delete archive', error);
      toast.error('Failed to delete archive entry.');
    }
  };

  const handleCopy = async (note: ArchiveNote) => {
    try {
      await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      setCopiedId(note._id);
      toast.success('Copied archive note.');
      setTimeout(() => setCopiedId((prev) => (prev === note._id ? null : prev)), 1800);
    } catch {
      toast.error('Clipboard access unavailable.');
    }
  };

  return (
    <section className="evosan-glass-card rounded-2xl overflow-hidden flex flex-col min-h-[560px] h-full">
      {/* Header */}
      <div className="p-5 border-b border-slate-200/80 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <FileText size={16} className="text-cyan-500" />
            Data Bank
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400">
              {archives.length}
            </span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Searchable repository for runbooks, architecture snippets, and operational notes.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 pointer-events-none"
            />
            <input
              placeholder="Query archives..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/80 dark:bg-black/45 pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 focus:outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedNote(null);
              setIsCreating((prev) => !prev);
            }}
            className="shrink-0 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-700 dark:text-cyan-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {isCreating ? <X size={14} /> : <Plus size={14} />}
            {isCreating ? 'Cancel' : 'Create Entry'}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 p-5 overflow-y-auto custom-scrollbar">
        {isCreating ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/30 p-6 space-y-4">
            <input
              className="w-full bg-transparent text-lg font-serif font-semibold text-slate-900 dark:text-zinc-100 outline-none placeholder:text-slate-400 dark:placeholder:text-zinc-600 border-b border-slate-200/80 dark:border-white/[0.08] pb-2"
              placeholder="Entry Title..."
              value={newNote.title}
              onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
              autoFocus
            />
            <textarea
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-black/45 p-4 text-sm text-slate-800 dark:text-zinc-200 h-52 outline-none resize-none font-mono placeholder:text-slate-400 dark:placeholder:text-zinc-600 focus:border-emerald-500/45 transition-all"
              placeholder="Enter architecture notes, command snippets, or reference logs..."
              value={newNote.content}
              onChange={(e) => setNewNote({ ...newNote, content: e.target.value })}
            />
            <input
              className="w-full rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-black/45 px-3.5 py-2.5 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 dark:placeholder:text-zinc-600 outline-none focus:border-emerald-500/45"
              placeholder="Tags (comma separated, e.g., infra, db, checklist)..."
              value={newNote.tags}
              onChange={(e) => setNewNote({ ...newNote, tags: e.target.value })}
            />
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNote}
                disabled={isSaving || !newNote.title.trim()}
                className="evosan-cta-btn rounded-xl px-5 py-2 text-xs font-semibold disabled:opacity-45 cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Save to Memory'}
              </button>
            </div>
          </div>
        ) : selectedNote ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-black/25 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <ArrowLeft size={14} /> Back to Archives
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(selectedNote)}
                  className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedId === selectedNote._id ? (
                    <Check size={12} className="text-emerald-500" />
                  ) : (
                    <Copy size={12} />
                  )}
                  {copiedId === selectedNote._id ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(selectedNote._id)}
                  className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-2xl font-semibold text-slate-900 dark:text-zinc-100">
                  {selectedNote.title}
                </h3>
                {selectedNote.createdAt && (
                  <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500">
                    {new Date(selectedNote.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>
              <pre className="whitespace-pre-wrap font-mono text-xs md:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed rounded-xl border border-slate-200/80 dark:border-white/[0.06] bg-white/80 dark:bg-black/40 p-4">
                {selectedNote.content}
              </pre>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2">
            <Loader2 className="animate-spin text-cyan-500" size={24} />
            <span className="text-[11px] font-mono text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
              Loading Archives...
            </span>
          </div>
        ) : filteredArchives.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-200 dark:border-white/[0.08] rounded-2xl bg-slate-50/40 dark:bg-white/[0.015]">
            <FileText className="w-8 h-8 text-slate-300 dark:text-zinc-600 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
              {searchQuery ? 'No matching archive records' : 'Data Bank is empty'}
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-500 mt-1">
              {searchQuery
                ? 'Try another search term or clear your filter.'
                : 'Store operational checklists, command snippets, or system notes using Create Entry.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">
            {filteredArchives.map((note) => (
              <NoteCard
                key={note._id}
                note={note}
                onOpen={() => setSelectedNote(note)}
                onDelete={() => handleDeleteNote(note._id)}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

const NoteCard = ({
  note,
  onOpen,
  onDelete,
}: {
  note: ArchiveNote;
  onOpen: () => void;
  onDelete: () => void;
}) => (
  <article
    onClick={onOpen}
    className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/75 dark:bg-white/[0.025] hover:border-cyan-500/35 p-4 transition-all cursor-pointer group h-48 flex flex-col justify-between"
  >
    <div>
      <div className="flex justify-between items-start gap-2 mb-2">
        <h4 className="font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors text-sm line-clamp-1">
          {note.title}
        </h4>
        <div className="flex items-center gap-1.5 shrink-0">
          {note.createdAt && (
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono whitespace-nowrap">
              {new Date(note.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1 rounded text-slate-400 dark:text-zinc-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="Delete archive"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-zinc-400 line-clamp-4 font-mono leading-relaxed">
        {note.content}
      </p>
    </div>

    <div className="flex flex-wrap gap-1.5 mt-3 pt-2 border-t border-slate-200/60 dark:border-white/[0.06]">
      {note.tags && note.tags.length > 0 ? (
        note.tags.map((tag, i) => (
          <span
            key={i}
            className="text-[10px] font-mono px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-white/[0.04] text-slate-500 dark:text-zinc-400"
          >
            #{tag}
          </span>
        ))
      ) : (
        <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-500">
          reference-note
        </span>
      )}
    </div>
  </article>
);
