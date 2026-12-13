'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Square, Volume2, VolumeX, ArrowLeft, Shield } from 'lucide-react';
import Link from 'next/link';
import toast from 'react-hot-toast';

interface WebkitWindow extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export default function FocusPage() {
  const [isActive, setIsActive] = useState(false);
  const [duration, setDuration] = useState(25 * 60);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [taskName, setTaskName] = useState('');
  const [volume, setVolume] = useState(0.5);

  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);

  function initAudio() {
    if (!audioContextRef.current) {
      const win = window as WebkitWindow;
      const AudioCtx = window.AudioContext || win.webkitAudioContext;
      if (!AudioCtx) {
        throw new Error('Web Audio API is not supported in this browser.');
      }
      audioContextRef.current = new AudioCtx();
    }
    return audioContextRef.current;
  }

  function generateBrownNoise(ctx: AudioContext) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 3.5;
    }
    return buffer;
  }

  const stopAudio = useCallback(() => {
    if (sourceNodeRef.current) {
      sourceNodeRef.current.stop();
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }
  }, []);

  function playAudio() {
    try {
      const ctx = initAudio();
      if (!gainNodeRef.current) {
        gainNodeRef.current = ctx.createGain();
        gainNodeRef.current.connect(ctx.destination);
      }
      gainNodeRef.current.gain.value = volume;

      const buffer = generateBrownNoise(ctx);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gainNodeRef.current);
      source.start();

      sourceNodeRef.current = source;
    } catch (error) {
      console.error('Audio generation failed:', error);
      toast.error('Unable to initialize brown noise generator.');
    }
  }

  function toggleAudio() {
    if (audioEnabled) {
      stopAudio();
    } else {
      playAudio();
    }
    setAudioEnabled(!audioEnabled);
  }

  const handleSessionComplete = useCallback(async () => {
    setIsActive(false);
    stopAudio();
    setAudioEnabled(false);

    try {
      await fetch('/api/gamification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duration,
          taskName: taskName || 'Deep Work Protocol',
        }),
      });
      toast.success('Focus session complete. +50 XP awarded.');
    } catch (error) {
      console.error(error);
      toast.error('Session finished, but telemetry upload failed.');
    }
  }, [duration, stopAudio, taskName]);

  useEffect(() => {
    if (!isActive) {
      setTimeLeft(duration);
    }
  }, [duration, isActive]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;

    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      handleSessionComplete();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, timeLeft, handleSessionComplete]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = volume;
    }
  }, [volume]);

  useEffect(() => {
    return () => {
      stopAudio();
    };
  }, [stopAudio]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const durationOptions = [15, 25, 45, 60, 90];
  const elapsedPct = duration > 0 ? Math.round(((duration - timeLeft) / duration) * 100) : 0;

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100vh-5rem)] flex flex-col justify-between gap-8 pb-6 relative">
      {/* TOP NAVIGATION BAR */}
      <div className="evosan-glass-card rounded-2xl p-4 md:px-6 flex flex-wrap justify-between items-center gap-4">
        <Link
          href="/operations"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-zinc-100 transition-colors"
        >
          <ArrowLeft size={15} /> Exit Focus Terminal
        </Link>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2.5">
            <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
              Gain
            </span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-24 h-1.5 bg-slate-200 dark:bg-white/[0.1] rounded-lg appearance-none cursor-pointer accent-emerald-500"
            />
          </div>

          <button
            type="button"
            onClick={toggleAudio}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-mono transition-all cursor-pointer ${
              audioEnabled
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
            }`}
          >
            {audioEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            <span>Brown Noise</span>
          </button>
        </div>
      </div>

      {/* CENTERED FOCUS CHAMBER */}
      <div className="flex-1 flex items-center justify-center">
        <div
          className={`evosan-glass-card rounded-3xl p-8 md:p-14 w-full max-w-3xl text-center space-y-8 relative overflow-hidden ${
            isActive ? 'ring-1 ring-emerald-500/35' : ''
          }`}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            <Shield size={12} />
            {isActive ? 'Session Locked · Recording XP' : 'Deep Work Chamber'}
          </div>

          <div>
            <input
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="Enter primary objective..."
              disabled={isActive}
              className="w-full bg-transparent border-b border-slate-200 dark:border-white/[0.1] text-center font-serif text-2xl md:text-3xl font-semibold text-slate-900 dark:text-zinc-100 py-3 focus:outline-none focus:border-emerald-500/50 transition-colors disabled:border-transparent placeholder:text-slate-300 dark:placeholder:text-zinc-600"
            />
          </div>

          <div className="space-y-4">
            <div
              className={`font-mono text-7xl sm:text-8xl md:text-[132px] font-bold leading-none tracking-tight tabular-nums transition-colors ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-900 dark:text-zinc-100'
              }`}
            >
              {formatTime(timeLeft)}
            </div>

            <div className="max-w-md mx-auto h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.07] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                style={{ width: `${elapsedPct}%` }}
              />
            </div>
          </div>

          {!isActive && (
            <div className="flex flex-wrap justify-center gap-2.5">
              {durationOptions.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDuration(mins * 60)}
                  className={`px-4 py-2 text-xs font-mono font-semibold rounded-xl border transition-all cursor-pointer ${
                    duration === mins * 60
                      ? 'border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10'
                      : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}

          <div className="flex justify-center gap-4 pt-2">
            {!isActive ? (
              <button
                type="button"
                onClick={() => {
                  setIsActive(true);
                  if (!audioEnabled) toggleAudio();
                }}
                className="evosan-cta-btn rounded-2xl px-8 py-4 text-sm font-semibold tracking-wide flex items-center gap-3 cursor-pointer"
              >
                <Play fill="currentColor" size={18} />
                Initiate Focus
              </button>
            ) : (
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsActive(false)}
                  className="rounded-2xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.06] hover:bg-slate-100 dark:hover:bg-white/[0.1] px-7 py-3.5 text-sm font-semibold text-slate-900 dark:text-zinc-100 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Pause size={18} /> Pause
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsActive(false);
                    setTimeLeft(duration);
                    stopAudio();
                    setAudioEnabled(false);
                  }}
                  className="rounded-2xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-7 py-3.5 text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <Square fill="currentColor" size={14} /> Abort
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* FOOTER TELEMETRY */}
      <div className="flex flex-wrap items-center justify-center gap-6 text-[11px] font-mono uppercase tracking-[0.16em] text-slate-400 dark:text-zinc-500">
        <div>
          Module: <span className="text-cyan-600 dark:text-cyan-400">Brown Noise Gen v1</span>
        </div>
        <div>
          Status:{' '}
          <span
            className={
              isActive ? 'text-emerald-500 font-semibold' : 'text-slate-600 dark:text-zinc-300'
            }
          >
            {isActive ? 'Active' : 'Standby'}
          </span>
        </div>
      </div>
    </div>
  );
}
