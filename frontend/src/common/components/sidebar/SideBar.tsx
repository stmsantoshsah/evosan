'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  CheckSquare,
  Settings,
  Activity,
  Sparkles,
  Dumbbell,
  Menu,
  X,
  User,
  Cpu,
  Terminal,
  Sun,
  Moon,
  Target,
  Compass,
  BookOpenCheck,
  Award,
  Database,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useTheme } from '@/common/contexts/ThemeContext';
import { selectCurrentUser } from '@/features/auth/slices/authSlice';

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const navSections = [
  {
    label: 'Core',
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
      { name: 'Protocol', href: '/protocol', icon: Target },
      { name: 'Habits', href: '/habits', icon: CheckSquare },
      { name: 'Journal', href: '/journal', icon: BookOpen },
      { name: 'Health', href: '/health', icon: Dumbbell },
      { name: 'Insights', href: '/insights', icon: Sparkles },
    ],
  },
  {
    label: 'Systems',
    items: [
      { name: 'Operations', href: '/operations', icon: Cpu },
      { name: 'Codex', href: '/codex', icon: Terminal },
      { name: 'Brag Log', href: '/brag-log', icon: Award },
      { name: 'File Importer', href: '/importer', icon: Database },
      { name: 'Profile', href: '/profile', icon: User },
    ],
  },
  {
    label: 'Growth Tracks',
    items: [
      { name: 'Roadmap', href: '/roadmap', icon: Compass },
      { name: 'Embodied AI', href: '/embodied-ai-roadmap', icon: Cpu },
      { name: 'English Prep', href: '/english-roadmap', icon: BookOpenCheck },
      { name: 'Interview Prep', href: '/interview-prep-roadmap', icon: Terminal },
    ],
  },
];

export default function Sidebar({ collapsed = false, onToggleCollapse }: SidebarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const currentUser = useSelector(selectCurrentUser);

  const displayName = currentUser?.full_name || currentUser?.name || 'Operator';
  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p: string) => p[0]?.toUpperCase() || '')
      .join('') || 'OP';

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const renderNavSections = (isRail: boolean, onItemClick?: () => void) => (
    <nav
      className={`flex-1 py-2.5 space-y-3 overflow-y-auto custom-scrollbar ${isRail ? 'px-2' : 'px-3'}`}
    >
      {navSections.map((section, sectionIdx) => (
        <div key={section.label}>
          {!isRail ? (
            <div className="px-2.5 mb-1 text-[9px] font-mono font-bold uppercase tracking-[0.22em] text-slate-400 dark:text-zinc-500">
              {section.label}
            </div>
          ) : (
            sectionIdx > 0 && (
              <div className="mx-2 mb-2 h-px bg-slate-200/80 dark:bg-white/[0.07]" />
            )
          )}

          <div className="space-y-0.5">
            {section.items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onItemClick}
                  title={isRail ? item.name : undefined}
                  className={`group relative flex items-center rounded-xl text-[12.5px] font-medium transition-all duration-200 ${
                    isRail ? 'justify-center p-2' : 'gap-2.5 px-2.5 py-1.5'
                  } ${
                    isActive
                      ? 'bg-emerald-500/[0.1] dark:bg-white/[0.08] text-slate-900 dark:text-zinc-100 border border-emerald-500/25 dark:border-white/[0.14] shadow-sm'
                      : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  {isActive && !isRail && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-r-full bg-emerald-500" />
                  )}

                  <item.icon
                    size={16}
                    className={`shrink-0 transition-colors ${
                      isActive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-zinc-400 group-hover:text-slate-800 dark:group-hover:text-zinc-200'
                    }`}
                  />

                  {!isRail && <span className="truncate">{item.name}</span>}

                  {isActive && !isRail && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-card/85 backdrop-blur-xl border-b border-border px-4 py-3 flex items-center justify-between transition-colors duration-300">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
            <Activity className="text-emerald-600 dark:text-emerald-400 w-4 h-4" />
          </div>
          <span className="font-serif text-lg font-semibold tracking-wider text-foreground">
            EVOSAN
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40"
          onClick={closeMobileMenu}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`md:hidden fixed top-0 left-0 h-screen w-60 bg-card/95 backdrop-blur-2xl border-r border-border flex flex-col z-50 transform transition-transform duration-300 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-4 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
              <Activity className="text-emerald-600 dark:text-emerald-400 w-4 h-4" />
            </div>
            <div>
              <span className="font-serif text-lg font-semibold tracking-wider text-foreground block leading-none">
                EVOSAN
              </span>
              <span className="text-[9px] font-mono tracking-[0.22em] text-muted-foreground uppercase">
                Studio OS
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeMobileMenu}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {renderNavSections(false, closeMobileMenu)}

        <div className="p-3 border-t border-border space-y-1">
          <Link
            href="/focus"
            onClick={closeMobileMenu}
            className="flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl"
          >
            <Zap size={15} />
            Deep Work Focus
          </Link>
          <button
            type="button"
            onClick={() => {
              toggleTheme();
              closeMobileMenu();
            }}
            className="flex items-center gap-2.5 px-2.5 py-2 text-muted-foreground text-[13px] hover:text-foreground w-full transition-colors rounded-xl hover:bg-muted/60"
          >
            {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
          </button>
          <Link
            href="/settings"
            onClick={closeMobileMenu}
            className={`flex items-center gap-2.5 px-2.5 py-2 text-[13px] w-full transition-colors rounded-xl ${
              pathname === '/settings'
                ? 'bg-emerald-500/[0.1] dark:bg-white/[0.08] text-foreground border border-emerald-500/25 dark:border-white/15'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent'
            }`}
          >
            <Settings size={15} />
            Settings
          </Link>
        </div>
      </aside>

      {/* Desktop Collapsible Sticky Studio Sidebar (236px expanded / 76px rail) */}
      <aside
        className={`hidden md:flex md:sticky md:top-0 h-screen shrink-0 bg-card/85 backdrop-blur-2xl border-r border-border flex-col z-40 transition-[width] duration-300 ${
          collapsed ? 'w-[76px]' : 'w-[236px]'
        }`}
      >
        {/* Brand + Collapse Control */}
        <div
          className={`py-3.5 border-b border-border flex items-center ${
            collapsed ? 'flex-col gap-2 px-2' : 'justify-between px-3.5'
          }`}
        >
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center shrink-0">
              <Activity className="text-emerald-600 dark:text-emerald-400 w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="font-serif text-lg font-semibold tracking-wider text-foreground block leading-none">
                  EVOSAN
                </span>
                <span className="text-[9px] font-mono tracking-[0.22em] text-muted-foreground uppercase">
                  Studio OS
                </span>
              </div>
            )}
          </Link>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              {collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          )}
        </div>

        {/* Scrollable Navigation Sections */}
        {renderNavSections(collapsed)}

        {/* Compact Footer Controls + Operator Pill */}
        <div
          className={`border-t border-border space-y-1.5 ${collapsed ? 'p-2 pb-10' : 'p-2.5 pb-10'}`}
        >
          <Link
            href="/focus"
            title={collapsed ? 'Deep Work Focus' : undefined}
            className={`flex items-center rounded-xl text-[12px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 transition-colors ${
              collapsed ? 'justify-center p-2' : 'gap-2 px-2.5 py-1.5'
            }`}
          >
            <Zap size={14} className="shrink-0" />
            {!collapsed && <span>Focus Mode</span>}
          </Link>

          {collapsed ? (
            <>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'light' ? 'Dark Mode' : 'Light Mode'}
                className="flex items-center justify-center p-2 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 w-full transition-colors rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/[0.05] cursor-pointer"
              >
                {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              </button>
              <Link
                href="/settings"
                title="Settings"
                className={`flex items-center justify-center p-2 w-full transition-colors rounded-xl ${
                  pathname === '/settings'
                    ? 'bg-emerald-500/[0.1] dark:bg-white/[0.08] text-slate-900 dark:text-zinc-100 border border-emerald-500/25 dark:border-white/15'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100/80 dark:hover:bg-white/[0.05] border border-transparent'
                }`}
              >
                <Settings size={15} />
              </Link>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11.5px] font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 rounded-xl border border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
                <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
              </button>

              <Link
                href="/settings"
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11.5px] font-medium rounded-xl border transition-colors ${
                  pathname === '/settings'
                    ? 'bg-emerald-500/[0.1] dark:bg-white/[0.08] text-slate-900 dark:text-zinc-100 border-emerald-500/25 dark:border-white/15'
                    : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 border-slate-200/70 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] hover:bg-slate-100 dark:hover:bg-white/[0.05]'
                }`}
              >
                <Settings size={13} />
                <span>Settings</span>
              </Link>
            </div>
          )}

          <Link
            href="/profile"
            title={collapsed ? displayName : undefined}
            className={`flex items-center rounded-xl border border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] hover:border-emerald-500/30 transition-colors ${
              collapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2.5 py-1.5'
            }`}
          >
            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[9px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Online
                </p>
              </div>
            )}
          </Link>
        </div>
      </aside>
    </>
  );
}
