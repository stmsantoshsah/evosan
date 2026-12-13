import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface AuthUser {
  id: string;
  email: string;
  name?: string | null;
  full_name?: string | null;
  role?: string;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitialized: boolean;
}

export const isTokenExpired = (token: string | null): boolean => {
  if (!token) return true;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded));
    if (typeof payload.exp !== 'number') return true;
    // Treat token as expired 5 seconds early to avoid race conditions
    return payload.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
};

const clearStoredAuth = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  isInitialized: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    hydrateAuth: (state) => {
      if (typeof window === 'undefined') {
        state.isInitialized = true;
        return;
      }

      const token = localStorage.getItem('token');
      if (!token || isTokenExpired(token)) {
        clearStoredAuth();
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
        state.isInitialized = true;
        return;
      }

      let parsedUser: AuthUser | null = null;
      try {
        const rawUser = localStorage.getItem('user');
        parsedUser = rawUser ? JSON.parse(rawUser) : null;
      } catch {
        parsedUser = null;
      }

      state.token = token;
      state.user = parsedUser;
      state.isAuthenticated = true;
      state.isInitialized = true;
    },
    setCredentials: (state, action: PayloadAction<{ user: AuthUser; access_token: string }>) => {
      const { user, access_token } = action.payload;
      state.user = user;
      state.token = access_token;
      state.isAuthenticated = true;
      state.isInitialized = true;
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', access_token);
        localStorage.setItem('user', JSON.stringify(user));
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.isInitialized = true;
      clearStoredAuth();
    },
  },
});

export const { hydrateAuth, setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;

export const selectCurrentUser = (state: { auth: AuthState }) => state.auth.user;
export const selectIsAuthenticated = (state: { auth: AuthState }) => state.auth.isAuthenticated;
export const selectIsAuthInitialized = (state: { auth: AuthState }) => state.auth.isInitialized;
export const selectAuthToken = (state: { auth: AuthState }) => state.auth.token;
