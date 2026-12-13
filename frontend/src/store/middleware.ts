import { isRejectedWithValue } from '@reduxjs/toolkit';
import type { Middleware } from '@reduxjs/toolkit';
import { logout } from '@/features/auth/slices/authSlice';

const PUBLIC_AUTH_ENDPOINTS = new Set(['login', 'signup', 'forgotPassword', 'resetPassword']);

export const rtkQueryErrorLogger: Middleware = (api) => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    const status = (action.payload as { status?: number } | undefined)?.status;
    const endpointName = (action.meta as { arg?: { endpointName?: string } } | undefined)?.arg
      ?.endpointName;

    // Never hijack 401s from login/signup/reset mutations; let those forms display the error inline.
    if (status === 401 && (!endpointName || !PUBLIC_AUTH_ENDPOINTS.has(endpointName))) {
      api.dispatch(logout());
    }
  }

  return next(action);
};
