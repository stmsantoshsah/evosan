'use client';

import React, { useState, useRef } from 'react';
import {
  Mic,
  Square,
  Play,
  Trash2,
  Send,
  Loader2,
  Volume2,
  ShieldCheck,
  Zap,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useUploadVoiceJournalMutation } from '../slices/journalApiSlice';

interface VoiceAnalysisResult {
  transcript: string;
  analysis: {
    confidence_score: number;
    mood: number;
    coaching_note: string;
    improvements: string[];
    tactical_directive: string;
  };
}

export default function VoiceJournal() {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [uploadVoiceJournal, { isLoading, data: rawResult }] = useUploadVoiceJournalMutation();
  const result = rawResult as VoiceAnalysisResult | undefined;

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      toast.error('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteRecording = () => {
    setAudioBlob(null);
    setAudioUrl(null);
  };

  const handleUpload = async () => {
    if (!audioBlob) return;

    const formData = new FormData();
    formData.append('file', audioBlob, 'journal_voice.webm');

    try {
      await uploadVoiceJournal(formData).unwrap();
      toast.success('Voice reflection analyzed.');
    } catch (err) {
      console.error('Upload failed:', err);
      toast.error('Failed to process voice signal.');
    }
  };

  return (
    <div className="evosan-glass-card rounded-2xl p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
            <Volume2 className="text-cyan-500" size={18} />
            Voice Codex
          </h2>
          <p className="text-slate-500 dark:text-zinc-400 text-xs mt-0.5">
            Speak naturally to capture fluency, confidence, and state telemetry.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
          <ShieldCheck size={13} className="text-cyan-600 dark:text-cyan-400" />
          <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-300 uppercase tracking-wider">
            Audio Link Ready
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-10 border border-dashed border-slate-200 dark:border-white/[0.1] rounded-xl bg-slate-50/70 dark:bg-black/25">
        {!audioUrl ? (
          <div className="flex flex-col items-center">
            <div className={`relative ${isRecording ? 'animate-pulse' : ''}`}>
              {isRecording && (
                <div className="absolute inset-0 bg-rose-500/25 rounded-full animate-ping" />
              )}
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`h-20 w-20 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isRecording
                    ? 'bg-rose-600 hover:bg-rose-500 shadow-lg shadow-rose-500/25'
                    : 'bg-white dark:bg-white/[0.06] hover:scale-105 border border-slate-200 dark:border-white/[0.12] shadow-sm'
                }`}
              >
                {isRecording ? (
                  <Square fill="white" size={22} className="text-white" />
                ) : (
                  <Mic size={28} className="text-slate-800 dark:text-zinc-100" />
                )}
              </button>
            </div>
            <p className="mt-4 text-xs font-medium text-slate-600 dark:text-zinc-300">
              {isRecording ? 'Recording active · Click to stop' : 'Tap to initialize voice capture'}
            </p>
          </div>
        ) : (
          <div className="w-full px-6 space-y-4">
            <div className="flex items-center justify-between bg-white dark:bg-white/[0.04] p-3.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08]">
              <div className="flex items-center gap-3">
                <Play size={16} className="text-emerald-500" />
                <span className="text-slate-700 dark:text-zinc-200 font-mono text-xs">
                  journal_voice_capture.webm
                </span>
              </div>
              <button
                type="button"
                onClick={deleteRecording}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                title="Discard recording"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleUpload}
              disabled={isLoading}
              className="evosan-cta-btn w-full py-3 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {isLoading ? 'Processing Signal...' : 'Process Signal'}
            </button>
          </div>
        )}
      </div>

      {result && (
        <div className="space-y-5 animate-in fade-in slide-in-from-top-4 duration-500 border-t border-slate-200/80 dark:border-white/[0.06] pt-6">
          <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] p-5 relative overflow-hidden">
            <div className="absolute top-3 right-3 opacity-10">
              <Zap size={40} className="text-cyan-500" />
            </div>
            <h3 className="text-slate-500 dark:text-zinc-400 font-mono text-[10px] uppercase tracking-[0.18em] mb-2">
              Transcript Deciphered
            </h3>
            <p className="font-serif text-slate-900 dark:text-zinc-100 text-lg italic leading-relaxed">
              &ldquo;{result.transcript}&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-slate-500 dark:text-zinc-400 text-[10px] font-mono uppercase tracking-wider">
                  Confidence Score
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold text-sm">
                  {result.analysis.confidence_score}%
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 dark:bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-1000"
                  style={{ width: `${result.analysis.confidence_score}%` }}
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-white/[0.025] p-4 flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                <MessageSquare size={18} />
              </div>
              <div>
                <span className="text-slate-500 dark:text-zinc-400 text-[10px] font-mono uppercase block">
                  Mood Detected
                </span>
                <span className="text-slate-900 dark:text-zinc-100 font-mono font-bold text-base">
                  {result.analysis.mood}/10
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-5 space-y-4">
            <h4 className="text-emerald-700 dark:text-emerald-300 font-semibold font-mono text-xs uppercase tracking-[0.16em] flex items-center gap-2">
              <ShieldCheck size={15} /> Coaching Directive
            </h4>
            <p className="text-slate-700 dark:text-zinc-200 text-sm leading-relaxed">
              {result.analysis.coaching_note}
            </p>

            <div className="space-y-2">
              <span className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-widest block">
                Fluency Upgrades
              </span>
              {result.analysis.improvements.map((upgrade, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 bg-white/80 dark:bg-black/35 p-3 rounded-xl border border-slate-200/70 dark:border-white/[0.06]"
                >
                  <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <p className="text-slate-600 dark:text-zinc-300 text-xs">{upgrade}</p>
                </div>
              ))}
            </div>

            <div className="flex items-start gap-3 bg-cyan-500/10 p-3.5 rounded-xl border border-cyan-500/20">
              <AlertCircle className="text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" size={16} />
              <div>
                <span className="text-cyan-700 dark:text-cyan-300 font-semibold text-[10px] font-mono uppercase tracking-wider block mb-0.5">
                  Tactical Directive
                </span>
                <p className="text-slate-800 dark:text-zinc-100 text-xs font-medium">
                  {result.analysis.tactical_directive}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
