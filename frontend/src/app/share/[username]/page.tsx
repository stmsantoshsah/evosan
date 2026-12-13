'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { ProfileView } from '@/features/profile/components/ProfileView';
import { Loader2, Shield } from 'lucide-react';
import Link from 'next/link';

interface PublicProfilePayload {
  profile: Record<string, unknown>;
  gamification: Record<string, unknown>;
}

export default function PublicProfilePage() {
  const params = useParams();
  const username = params.username as string;

  const [data, setData] = useState<PublicProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;

    const fetchData = async () => {
      try {
        const response = await fetch(`/api/public/profile/${username}`);
        if (!response.ok) {
          throw new Error('User not found or system offline');
        }
        const result = await response.json();
        setData(result.data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Unable to load profile');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [username]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-slate-500 dark:text-zinc-400 font-mono gap-3">
        <Loader2 className="animate-spin text-emerald-500" size={28} />
        <p className="text-xs uppercase tracking-[0.2em]">Establishing Secure Connection...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="w-full max-w-[1600px] mx-auto min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-5">
        <div className="evosan-glass-card rounded-2xl p-8 max-w-md space-y-4">
          <div className="text-xs font-mono uppercase tracking-[0.2em] text-rose-500">
            404 // Identity Not Found
          </div>
          <h1 className="font-serif text-2xl font-semibold text-slate-900 dark:text-zinc-100">
            Public Profile Unavailable
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            The requested profile &ldquo;{username}&rdquo; does not exist in the EVOSAN registry.
          </p>
          <Link
            href="/"
            className="evosan-cta-btn inline-flex items-center justify-center rounded-xl px-5 py-2.5 text-xs font-semibold"
          >
            Return to Home Base
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 pb-10">
      <header className="evosan-glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-600 dark:text-emerald-400">
            <Shield size={12} /> Read-Only Public Registry
          </div>
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-slate-900 dark:text-zinc-100">
            EVOSAN Public Dossier
          </h1>
        </div>

        <Link
          href="/signup"
          className="evosan-cta-btn rounded-xl px-5 py-2.5 text-xs font-semibold tracking-wide self-start sm:self-center"
        >
          Build Your System
        </Link>
      </header>

      <ProfileView
        profile={data.profile as never}
        gamification={data.gamification as never}
        isEditable={false}
      />
    </div>
  );
}
