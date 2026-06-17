"use client";

import { create } from "zustand";
import type { GameStateDTO } from "@/lib/game/api-helpers";

interface GameStore {
  state: GameStateDTO | null;
  loading: boolean;
  error: string | null;
  fetchState: () => Promise<void>;
  setState: (s: GameStateDTO | null) => void;
}

export const useGame = create<GameStore>((set) => ({
  state: null,
  loading: false,
  error: null,
  fetchState: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/game/state");
      if (res.status === 404) {
        set({ state: null, loading: false });
        return;
      }
      if (!res.ok) {
        set({ loading: false, error: "Failed to load game state" });
        return;
      }
      const data = await res.json();
      set({ state: data, loading: false });
    } catch (e) {
      set({ loading: false, error: String(e) });
    }
  },
  setState: (s) => set({ state: s }),
}));
