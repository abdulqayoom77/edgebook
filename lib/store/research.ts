"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { nanoid } from "nanoid";
import { ResearchFilter, ResearchSnapshot, SavedResearchFilter } from "@/lib/research/types";

interface ResearchStoreState {
  hydrated: boolean;
  savedFilters: SavedResearchFilter[];
  snapshots: ResearchSnapshot[];
  saveFilter: (name: string, filter: ResearchFilter) => void;
  deleteFilter: (id: string) => void;
  addSnapshot: (snapshot: ResearchSnapshot) => void;
  deleteSnapshot: (id: string) => void;
}

export const useResearchStore = create<ResearchStoreState>()(
  persist(
    (set) => ({
      hydrated: true,
      savedFilters: [],
      snapshots: [],
      saveFilter: (name, filter) => {
        set((state) => ({
          savedFilters: [
            ...state.savedFilters,
            { id: nanoid(), name: name.trim(), createdAt: new Date().toISOString(), filter },
          ],
        }));
      },
      deleteFilter: (id) => {
        set((state) => ({ savedFilters: state.savedFilters.filter((f) => f.id !== id) }));
      },
      addSnapshot: (snapshot) => {
        set((state) => ({ snapshots: [...state.snapshots, snapshot] }));
      },
      deleteSnapshot: (id) => {
        set((state) => ({ snapshots: state.snapshots.filter((s) => s.id !== id) }));
      },
    }),
    { name: "gold-journal:research:v1" }
  )
);