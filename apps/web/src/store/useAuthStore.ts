"use client";

import { create } from "zustand";
import {
  clearCredentialsFromDb,
  getCredentialsFromDb,
  saveCredentialsToDb,
} from "@/lib/db";
import type { AuthUser } from "@/components/AuthFormCard";

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  hydrated: boolean;
  setSession: (user: AuthUser, token?: string) => Promise<void>;
  clearSession: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  hydrated: false,

  setSession: async (user, token) => {
    set({
      user,
      token: token ?? get().token,
      hydrated: true,
    });
    try {
      await saveCredentialsToDb({
        userId: user.userId,
        name: user.name,
        email: user.email,
        verified: Boolean(user.verified),
        token: token ?? get().token ?? undefined,
      });
    } catch {
      // ignore IndexedDB write errors in restricted browsing modes
    }
  },

  clearSession: async () => {
    set({ user: null, token: null, hydrated: true });
    try {
      await clearCredentialsFromDb();
    } catch {
      // ignore IndexedDB delete errors
    }
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore network errors on logout
    }
  },

  hydrate: async () => {
    try {
      const cached = await getCredentialsFromDb();
      if (cached) {
        set({
          user: {
            userId: cached.userId,
            name: cached.name,
            email: cached.email,
            verified: cached.verified,
          },
          token: cached.token ?? null,
        });
      }
    } catch {
      // ignore IndexedDB read errors
    }

    try {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (res.ok) {
        const json = (await res.json()) as { data?: { user?: AuthUser } };
        if (json?.data?.user) {
          await get().setSession(json.data.user);
          return;
        }
      } else if (res.status === 401) {
        set({ user: null, token: null, hydrated: true });
        await clearCredentialsFromDb().catch(() => undefined);
        return;
      }
    } catch {
      // keep cached IndexedDB user if offline
    }
    set({ hydrated: true });
  },
}));
