import { create } from 'zustand';
import type { UserInfo } from '../types';

interface AuthState {
  user: UserInfo | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;

  setAuth: (token: string, user: UserInfo) => void;
  updatePoints: (points: number) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('access_token'),
  isAuthenticated: !!localStorage.getItem('access_token'),
  isAdmin: false,

  setAuth: (token: string, user: UserInfo) => {
    localStorage.setItem('access_token', token);
    set({
      token,
      user,
      isAuthenticated: true,
      isAdmin: user.is_admin,
    });
  },

  updatePoints: (points: number) => {
    set((state) => ({
      user: state.user ? { ...state.user, points } : null,
    }));
  },

  logout: () => {
    localStorage.removeItem('access_token');
    set({
      token: null,
      user: null,
      isAuthenticated: false,
      isAdmin: false,
    });
  },
}));
