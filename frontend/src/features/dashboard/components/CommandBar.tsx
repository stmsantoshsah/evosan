'use client';

import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Zap, Loader2, Sparkles, Mic, MicOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiSlice } from '@/store/apiSlice';
import { useVoiceInput } from '../hooks/useVoiceInput';

const PLACEHOLDERS = [
  'Ate 2 eggs, drank 1L water. Did a 30 min run...',
  'Logged 250g grilled chicken, 150g sweet potato...',
  'Completed a 45 min core and power workout...',
  'Drank 500ml water and took vitamins...',
  'Finished afternoon deep work block, mood 8/10...',
];

const QUICK_CHIPS = [
  { label: '+500ml Water', text: 'Drank 500ml water' },
  { label: '30m Workout', text: 'Completed a 30 min workout' },
  { label: 'Mood 8/10', text: 'Feeling focused, mood 8/10' },
];

export default function CommandBar() {
  const dispatch = useDispatch();
  const [input, setInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % PLACEHOLDERS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    resetTranscript,
    hasBrowserSupport,
  } = useVoiceInput();

  useEffect(() => {
    if (transcript) {
      setInput(transcript);
    }
  }, [transcript]);

  const handleVoiceToggle = () => {
    if (isListening) {
      stopListening();
    } else {
      resetTranscript();
      setInput('');
      startListening();
      toast('Listening...', {
        icon: '🎙️',
        style: { borderRadius: '100px', background: '#e11d48', color: '#fff' },
      });
    }
  };

  const submitText = async (textToSend: string) => {
    if (!textToSend.trim() || isProcessing) return;

    setIsProcessing(true);
    try {
      const response = await fetch('/api/smart-parser', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSend }),
      });

      const contentType = response.headers.get('content-type');
      let data: any = null;
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        console.error('Server returned non-JSON:', text.substring(0, 500));
        throw new Error(`Server error: ${response.status} ${response.statusText}`);
      }

      if (!response.ok) {
        throw new Error(data?.error || 'Failed to process input');
      }

      const xpGained = data?.gamification?.xpGained;
      toast.success(xpGained ? `Log synchronized (+${xpGained} XP)` : 'Log added successfully!', {
        icon: '⚡',
        duration: 2500,
      });

      setInput('');
      dispatch(apiSlice.util.invalidateTags(['Stat', 'Health', 'Journal', 'Habit']));
    } catch (err) {
      console.error('Failed to process command:', err);
      toast.error('Failed to process. Try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isListening) stopListening();
    await submitText(input);
  };

  return (
    <div className="space-y-2">
      <form onSubmit={handleSubmit} className="relative group z-10">
        <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none">
          {isProcessing ? (
            <Loader2 size={14} className="text-emerald-500 dark:text-emerald-400 animate-spin" />
          ) : (
            <Zap
              size={14}
              className="text-muted-foreground group-focus-within:text-emerald-500 dark:group-focus-within:text-emerald-400 transition-colors"
            />
          )}
        </div>
        <input
          type="text"
          placeholder={PLACEHOLDERS[placeholderIndex]}
          className="w-full bg-white/90 dark:bg-black/45 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 rounded-xl py-2.5 pl-10 pr-24 md:pr-28 text-xs md:text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:border-emerald-500/45 focus:ring-2 focus:ring-emerald-500/15 transition-all shadow-sm"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isProcessing}
        />
        {hasBrowserSupport && (
          <button
            type="button"
            onClick={handleVoiceToggle}
            className={`absolute inset-y-1.5 right-11 md:right-12 px-2 rounded-lg transition-all flex items-center justify-center cursor-pointer ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            title={isListening ? 'Stop Listening' : 'Voice Command'}
          >
            {isListening ? <MicOff size={14} /> : <Mic size={14} />}
          </button>
        )}

        <button
          type="submit"
          disabled={!input.trim() || isProcessing}
          className="evosan-cta-btn absolute inset-y-1.5 right-1.5 px-3 rounded-lg transition-all disabled:opacity-0 disabled:scale-90 flex items-center justify-center cursor-pointer"
          aria-label="Log entry"
        >
          <Sparkles size={13} className="md:w-3.5 md:h-3.5" />
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/70 mr-1">
          Quick log:
        </span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            disabled={isProcessing}
            onClick={() => submitText(chip.text)}
            className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-white/5 text-muted-foreground hover:text-foreground hover:border-emerald-500/40 border border-slate-200/80 dark:border-white/10 transition-all cursor-pointer disabled:opacity-50"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
}
