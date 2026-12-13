'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import {
  hydrateAuth,
  logout,
  selectAuthToken,
  selectIsAuthInitialized,
  selectIsAuthenticated,
  setCredentials,
} from '../slices/authSlice';
import { useLazyVerifySessionQuery } from '../slices/authApiSlice';

const AUTH_ONLY_ROUTES = new Set(['/login', '/signup']);
const PUBLIC_ROUTES = new Set(['/login', '/signup', '/reset-password']);

export const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const isInitialized = useSelector(selectIsAuthInitialized);
  const token = useSelector(selectAuthToken);
  const pathname = usePathname();
  const router = useRouter();
  const [verifySession] = useLazyVerifySessionQuery();
  const verifiedTokenRef = useRef<string | null>(null);

  const isAuthOnlyRoute = AUTH_ONLY_ROUTES.has(pathname);
  const isPublicRoute = PUBLIC_ROUTES.has(pathname) || pathname.startsWith('/share');

  // Hydrate auth state safely on client mount and keep tabs in sync
  useEffect(() => {
    dispatch(hydrateAuth());

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'token' || event.key === 'user' || event.key === null) {
        dispatch(hydrateAuth());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [dispatch]);

  // Verify stored JWT against /auth/me once per token
  useEffect(() => {
    if (!isInitialized || !isAuthenticated || !token) {
      verifiedTokenRef.current = null;
      return;
    }
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    verifySession(undefined)
      .unwrap()
      .then((user) => {
        dispatch(setCredentials({ user, access_token: token }));
      })
      .catch((err: any) => {
        if (err?.status === 401 || err?.status === 403) {
          dispatch(logout());
        }
      });
  }, [isInitialized, isAuthenticated, token, verifySession, dispatch]);

  // Handle route redirects after hydration
  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated && !isPublicRoute) {
      router.replace('/login');
    } else if (isAuthenticated && isAuthOnlyRoute) {
      router.replace('/');
    }
  }, [isInitialized, isAuthenticated, isPublicRoute, isAuthOnlyRoute, router]);

  // Prevent flashing protected content before hydration or while redirecting
  if (!isPublicRoute && (!isInitialized || !isAuthenticated)) {
    return (
      <div className="min-h-screen w-full bg-background flex items-center justify-center">
        <div className="text-xs font-mono text-muted-foreground tracking-widest uppercase animate-pulse">
          Verifying Session...
        </div>
      </div>
    );
  }

  if (isInitialized && isAuthenticated && isAuthOnlyRoute) {
    return null;
  }

  return <>{children}</>;
};
