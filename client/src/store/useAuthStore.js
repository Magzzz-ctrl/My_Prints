import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  api,
  registerUnauthorizedHandler,
  setAccessTokenMemory,
} from '../api/axios';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isBootstrapping: true,

      bootstrapAuth: async () => {
        if (!get().isAuthenticated) {
          setAccessTokenMemory(null);
          set({ isBootstrapping: false });
          return;
        }
        set({ isBootstrapping: true });
        try {
          const res = await api.post('/auth/refresh');
          setAccessTokenMemory(res.data.accessToken);
          set({
            user: res.data.user,
            isAuthenticated: true,
            isBootstrapping: false,
          });
        } catch {
          setAccessTokenMemory(null);
          set({ user: null, isAuthenticated: false, isBootstrapping: false });
        }
      },

      login: async (credentials) => {
        const res = await api.post('/auth/login', credentials);
        setAccessTokenMemory(res.data.accessToken);
        set({ user: res.data.user, isAuthenticated: true });
        return res.data.user;
      },

      register: async (payload) => {
        const res = await api.post('/auth/register', payload);
        setAccessTokenMemory(res.data.accessToken);
        set({ user: res.data.user, isAuthenticated: true });
        return res.data.user;
      },

      updateProfile: async (payload) => {
        const res = await api.patch('/users/me', payload);
        set({ user: res.data.user });
        return res.data.user;
      },

      logout: async () => {
        try {
          await api.post('/auth/logout');
        } catch {
          // Ignore network errors on logout
        }
        setAccessTokenMemory(null);
        set({ user: null, isAuthenticated: false });
      },

      clearSession: () => {
        setAccessTokenMemory(null);
        set({ user: null, isAuthenticated: false });
      },
    }),
    {
      name: 'myprints-auth-meta',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

registerUnauthorizedHandler(() => {
  useAuthStore.getState().clearSession();
});
