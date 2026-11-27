/**
 * Session state: who is signed in, which app mode (customer/shop), and whether
 * the profile step is done. Persisted to MMKV so the session survives restarts.
 * Part 2 wires this to real Firebase Phone Auth; the skeleton flips it manually.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandMMKVStorage } from './storage';

export type AppMode = 'customer' | 'shop';

interface SessionState {
  uid: string | null;
  mode: AppMode;
  hasProfile: boolean;
  setSession: (uid: string | null) => void;
  setMode: (mode: AppMode) => void;
  setHasProfile: (v: boolean) => void;
  reset: () => void;
}

export const useSession = create<SessionState>()(
  persist(
    set => ({
      uid: null,
      mode: 'customer',
      hasProfile: false,
      setSession: uid => set({ uid }),
      setMode: mode => set({ mode }),
      setHasProfile: hasProfile => set({ hasProfile }),
      reset: () => set({ uid: null, hasProfile: false, mode: 'customer' }),
    }),
    {
      name: 'session',
      storage: createJSONStorage(() => zustandMMKVStorage),
    },
  ),
);
