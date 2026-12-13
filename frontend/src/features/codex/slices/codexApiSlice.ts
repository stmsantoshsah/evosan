import { localApiSlice } from '@/store/localApiSlice';

export const codexApiSlice = localApiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCodex: builder.query({
      query: () => '/codex',
      providesTags: ['Codex'] as never,
    }),
    addCodexEntry: builder.mutation({
      query: (entry) => ({
        url: '/codex',
        method: 'POST',
        body: entry,
      }),
      invalidatesTags: ['Codex'] as never,
    }),
    updateCodexEntry: builder.mutation({
      query: ({ id, ...patch }) => ({
        url: '/codex',
        method: 'PATCH',
        body: { id, ...patch },
      }),
      invalidatesTags: ['Codex'] as never,
    }),
    deleteCodexEntry: builder.mutation({
      query: (id: string) => ({
        url: `/codex?id=${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Codex'] as never,
    }),
    createLocalHabit: builder.mutation({
      query: (habit) => ({
        url: '/habits',
        method: 'POST',
        body: habit,
      }),
    }),
  }),
});

export const {
  useGetCodexQuery,
  useAddCodexEntryMutation,
  useUpdateCodexEntryMutation,
  useDeleteCodexEntryMutation,
  useCreateLocalHabitMutation,
} = codexApiSlice;
