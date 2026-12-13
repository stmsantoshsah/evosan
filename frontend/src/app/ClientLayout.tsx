'use client';

import { useEffect, useState } from 'react';
import Sidebar from '@/common/components/sidebar/SideBar';
import { ReduxProvider } from '@/store/providers/ReduxProvider';
import { AuthGuard } from '@/features/auth/components/AuthGuard';
import { usePathname } from 'next/navigation';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from '@/common/contexts/ThemeContext';

const SIDEBAR_STORAGE_KEY = 'evosan_sidebar_collapsed';

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === 'true') setSidebarCollapsed(true);
    } catch {
      // Ignore storage failures
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage failures
      }
      return next;
    });
  };

  const isAuthPage =
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/reset-password' ||
    pathname.startsWith('/share');
  const isFocusPage = pathname === '/focus';
  const shouldHideSidebar = isAuthPage || isFocusPage;

  return (
    <ReduxProvider>
      <ThemeProvider>
        <AuthGuard>
          <div className="relative flex min-h-screen bg-background text-foreground transition-colors duration-300">
            {!shouldHideSidebar && (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0 z-0 opacity-0 dark:opacity-100 transition-opacity duration-500 bg-[radial-gradient(circle_at_18%_12%,rgba(16,185,129,0.06),transparent_42%),radial-gradient(circle_at_84%_22%,rgba(6,182,212,0.05),transparent_40%)]"
              />
            )}
            {!shouldHideSidebar && (
              <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} />
            )}
            <main
              className={`relative z-10 flex-1 min-w-0 ${!shouldHideSidebar ? 'pt-16 md:pt-0' : ''} ${
                isFocusPage || isAuthPage ? 'p-0' : 'p-4 md:p-8'
              }`}
            >
              {children}
            </main>
          </div>
          <Toaster position="bottom-right" />
        </AuthGuard>
      </ThemeProvider>
    </ReduxProvider>
  );
}
