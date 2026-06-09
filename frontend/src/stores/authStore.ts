import { create } from "zustand";

export const ADMIN_TOKEN_STORAGE_KEY = "knowledge-rag-admin-token";

function readToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

type AuthState = {
  token: string | null;
  isLoggedIn: boolean;
  login: (token: string) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  token: readToken(),
  isLoggedIn: readToken() !== null,
  login: (token: string) => {
    try {
      window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } catch {
      // Session storage may be unavailable; keep the token in memory regardless.
    }
    set({ token, isLoggedIn: true });
  },
  logout: () => {
    try {
      window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage failures on logout.
    }
    set({ token: null, isLoggedIn: false });
  }
}));
