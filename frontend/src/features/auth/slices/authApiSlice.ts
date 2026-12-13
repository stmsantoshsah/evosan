import { apiSlice } from '@/store/apiSlice';

export const authApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials: { email: string; password: string }) => {
        const params = new URLSearchParams();
        params.append('username', credentials.email.trim().toLowerCase());
        params.append('password', credentials.password);
        return {
          url: '/auth/login',
          method: 'POST',
          body: params.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        };
      },
    }),

    signup: builder.mutation({
      query: (userData: { email: string; password: string; full_name: string }) => ({
        url: '/auth/signup',
        method: 'POST',
        body: {
          ...userData,
          email: userData.email.trim().toLowerCase(),
        },
      }),
    }),

    forgotPassword: builder.mutation({
      query: (email: string) => ({
        url: '/auth/forgot-password',
        method: 'POST',
        body: { email: email.trim().toLowerCase() },
      }),
    }),

    resetPassword: builder.mutation({
      query: ({ token, newPassword }: { token: string; newPassword: string }) => ({
        url: '/auth/reset-password',
        method: 'POST',
        body: {
          token,
          new_password: newPassword,
        },
      }),
    }),

    verifySession: builder.query({
      query: () => '/auth/me',
    }),
  }),
});

export const {
  useLoginMutation,
  useSignupMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useLazyVerifySessionQuery,
} = authApiSlice;
