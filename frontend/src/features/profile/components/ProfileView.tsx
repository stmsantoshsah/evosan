'use client';

import { useState } from 'react';
import {
  Shield,
  Zap,
  Activity,
  BookOpen,
  Dumbbell,
  Clock,
  Edit3,
  Save,
  Share2,
  LogOut,
  Mail,
  Check,
  X,
} from 'lucide-react';
import { AchievementBadge } from './AchievementBadge';
import toast from 'react-hot-toast';

interface ProfileViewProps {
  profile: any;
  gamification: any;
  isEditable?: boolean;
  onSaveManifesto?: (content: string) => Promise<void>;
  onLogout?: () => void;
}

export function ProfileView({
  profile,
  gamification,
  isEditable = false,
  onSaveManifesto,
  onLogout,
}: ProfileViewProps) {
  const [isEditingManifesto, setIsEditingManifesto] = useState(false);
  const [manifestoContent, setManifestoContent] = useState(profile.bio || '');
  const [copiedLink, setCopiedLink] = useState(false);

  const stats = gamification.stats || {};
  const badges = gamification.badges || [];
  const xp = Number(gamification.xp || 0);
  const nextLevelXP = Number(gamification.nextLevelXP || 1000);
  const levelProgressPct = Math.min(Math.max((xp % 1000) / 10, 0), 100);
  const displayName = profile.full_name || profile.name || 'Operator';

  const handleSave = async () => {
    if (!onSaveManifesto) return;
    await onSaveManifesto(manifestoContent);
    setIsEditingManifesto(false);
    toast.success('System Manifesto updated');
  };

  const handleCopyPublicLink = () => {
    const cleanName = displayName.replace(/\s+/g, '').toLowerCase();
    const url = `${window.location.origin}/share/${cleanName}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    toast.success('Public profile link copied');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 md:px-8 py-4 md:py-6 space-y-6 animate-in fade-in duration-500">
      {/* Studio Header */}
      <div className="evosan-glass-card rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25">
            Operator Dossier
          </span>
          <h1 className="font-serif text-3xl font-semibold text-foreground tracking-tight mt-1.5 leading-none">
            Identity &amp; Telemetry
          </h1>
        </div>

        <button
          type="button"
          onClick={handleCopyPublicLink}
          className="px-4 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-black/35 border border-slate-200/90 dark:border-white/10 hover:border-emerald-500/40 text-foreground inline-flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
        >
          {copiedLink ? <Check size={14} className="text-emerald-500" /> : <Share2 size={14} />}
          {copiedLink ? 'Link Copied' : 'Share Public Card'}
        </button>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 md:gap-6">
        {/* --- LEFT COLUMN: OPERATOR CARD (4 cols) --- */}
        <div className="lg:col-span-4 space-y-5">
          <div className="evosan-glass-card rounded-2xl overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-transparent border-b border-border" />

            <div className="px-6 pb-6 -mt-12 flex flex-col items-center text-center">
              {/* Avatar */}
              <div className="w-28 h-28 rounded-2xl bg-card border-4 border-card shadow-lg overflow-hidden mb-4 relative">
                <img
                  src={
                    profile.avatarUrl ||
                    `https://api.dicebear.com/7.x/notionists/svg?seed=${encodeURIComponent(displayName)}`
                  }
                  alt={displayName}
                  className="w-full h-full object-cover bg-slate-100 dark:bg-zinc-900"
                />
                <div className="absolute bottom-1.5 right-1.5 bg-background/90 backdrop-blur border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md shadow">
                  Lvl {gamification.level || 1}
                </div>
              </div>

              <h2 className="font-serif text-2xl font-semibold text-foreground capitalize">
                {displayName}
              </h2>
              <span className="mt-1.5 mb-5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                {gamification.title || 'Script Kiddie'}
              </span>

              {/* XP Bar */}
              <div className="w-full mb-5">
                <div className="flex justify-between text-[10px] font-mono uppercase text-muted-foreground font-semibold mb-1.5">
                  <span>Progress</span>
                  <span>
                    {xp} / {nextLevelXP} XP
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-200/80 dark:bg-black/45 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-700"
                    style={{ width: `${levelProgressPct}%` }}
                  />
                </div>
                <p className="text-[10px] font-mono text-muted-foreground mt-2">
                  {Math.max(nextLevelXP - xp, 0)} XP to{' '}
                  {gamification.title === '10x Engineer' ? 'Self Actualization' : 'Next Rank'}
                </p>
              </div>

              {/* System Uptime */}
              <div className="w-full pt-4 border-t border-border flex justify-between items-center text-xs">
                <span className="text-muted-foreground uppercase tracking-wider font-mono text-[10px] font-semibold">
                  System Uptime
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono font-semibold">
                  {stats.uptime || 0} Days
                </span>
              </div>
            </div>
          </div>

          {/* Identity Matrix */}
          <div className="evosan-glass-card rounded-2xl p-6">
            <h3 className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-[0.2em] mb-4">
              Identity Matrix
            </h3>
            <div className="space-y-3">
              {profile.email && (
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-muted-foreground">
                    <Mail size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-mono text-muted-foreground uppercase">Email</p>
                    <p className="text-xs text-foreground font-medium truncate">{profile.email}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-muted-foreground">
                  <Shield size={14} />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">Role</p>
                  <p className="text-xs text-foreground font-medium">
                    {profile.role || 'ENGINEER'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-muted-foreground">
                  <Clock size={14} />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-mono text-muted-foreground uppercase">Joined</p>
                  <p className="text-xs text-foreground font-medium" suppressHydrationWarning>
                    {profile.joinedAt ? new Date(profile.joinedAt).toLocaleDateString() : '—'}
                  </p>
                </div>
              </div>
            </div>

            {isEditable && onLogout && (
              <div className="mt-6 pt-5 border-t border-border">
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/18 text-rose-600 dark:text-rose-400 text-xs font-bold uppercase tracking-wider transition-colors border border-rose-500/25 cursor-pointer"
                >
                  <LogOut size={15} /> System Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {/* --- RIGHT COLUMN: TROPHY CASE & MANIFESTO (8 cols) --- */}
        <div className="lg:col-span-8 space-y-6">
          {/* Lifetime Telemetry */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-7 h-7 rounded-lg bg-teal-500/12 border border-teal-500/25 flex items-center justify-center text-teal-600 dark:text-teal-400">
                  <Dumbbell size={14} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                  Workouts
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.totalWorkouts || 0}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Sessions Completed</p>
            </div>

            <div className="evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/12 border border-cyan-500/25 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                  <BookOpen size={14} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                  Knowledge
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.knowledgeIngested || 0}</p>
              <p className="text-[10px] text-muted-foreground mt-1">Pages Ingested</p>
            </div>

            <div className="evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-7 h-7 rounded-lg bg-sky-500/12 border border-sky-500/25 flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <Zap size={14} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                  Volume
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                {((stats.volumeMoved || 0) / 1000).toFixed(1)}k
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">Kg Moved</p>
            </div>

            <div className="evosan-glass-card evosan-glass-card-interactive p-4 md:p-5 rounded-2xl">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/12 border border-emerald-500/25 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <Activity size={14} />
                </div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                  Reliability
                </span>
              </div>
              <p className="text-2xl font-bold text-foreground">{stats.reliability || 0}%</p>
              <p className="text-[10px] text-muted-foreground mt-1">System Consistency</p>
            </div>
          </div>

          {/* Achievement Protocol */}
          <div className="evosan-glass-card rounded-2xl p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Achievement Protocol
              </h3>
              <span className="text-[11px] font-mono text-muted-foreground">
                {badges.filter((b: any) => b.unlocked).length} / {badges.length} Unlocked
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {badges.map((badge: any) => (
                <AchievementBadge
                  key={badge.id}
                  title={badge.title}
                  description={badge.description}
                  isUnlocked={badge.unlocked}
                  icon={badge.icon}
                />
              ))}
            </div>
          </div>

          {/* System Manifesto */}
          <div className="evosan-glass-card rounded-2xl p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500" />
                System Manifesto
              </h3>
              {isEditable &&
                (!isEditingManifesto ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingManifesto(true)}
                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors cursor-pointer"
                    title="Edit Manifesto"
                  >
                    <Edit3 size={15} />
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsEditingManifesto(false)}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/70 cursor-pointer"
                      title="Cancel"
                    >
                      <X size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      className="evosan-cta-btn px-3 py-1.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Save size={13} /> Save Objective
                    </button>
                  </div>
                ))}
            </div>

            {isEditingManifesto ? (
              <textarea
                value={manifestoContent}
                onChange={(e) => setManifestoContent(e.target.value)}
                className="w-full bg-slate-50 dark:bg-black/45 border border-slate-200 dark:border-white/10 rounded-xl p-4 text-foreground font-mono text-sm leading-relaxed outline-none focus:border-emerald-500/50 min-h-[120px]"
                placeholder="Draft your mission statement..."
              />
            ) : (
              <div className="relative pl-5 border-l-2 border-emerald-500/50">
                <p className="text-foreground/85 font-mono text-sm md:text-base leading-relaxed italic">
                  &ldquo;
                  {manifestoContent ||
                    'I am building this system to become the most disciplined version of myself, ensuring my physical hardware (body) can support my software (mind).'}
                  &rdquo;
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
