import { create } from 'zustand';
import type { AuthState, AuthUser } from './auth.types';

const STORAGE_KEY = 'survey_auth';

function loadPersisted(): { token: string | null; user: AuthUser | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    return JSON.parse(raw);
  } catch {
    return { token: null, user: null };
  }
}

function persist(token: string | null, user: AuthUser | null) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
}

const initial = loadPersisted();

export const useAuthStore = create<AuthState>((set) => ({
  token: initial.token,
  user: initial.user,
  setAuth: (token, user) => {
    persist(token, user);
    set({ token, user });
  },
  logout: () => {
    persist(null, null);
    set({ token: null, user: null });
  },
}));
