"use client";

import { create } from "zustand";
import { DEFAULT_TRADE_FILTERS, TradeFilters } from "@/lib/tradeFilters";

export type TradeFormMode = "add" | "edit" | "duplicate" | "repeat-setup" | null;

interface UIState {
  addTradeOpen: boolean;
  editingTradeId: string | null;
  copyTradeId: string | null;
  formMode: TradeFormMode;

  tradeFilters: TradeFilters;
  setTradeFilters: (filters: TradeFilters) => void;

  openAddTrade: () => void;
  openEditTrade: (id: string) => void;
  openDuplicate: (id: string) => void;
  openRepeatSetup: (id: string) => void;
  closeAddTrade: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  addTradeOpen: false,
  editingTradeId: null,
  copyTradeId: null,
  formMode: null,

  tradeFilters: DEFAULT_TRADE_FILTERS,
  setTradeFilters: (tradeFilters) => set({ tradeFilters }),

  openAddTrade: () => set({ addTradeOpen: true, editingTradeId: null, copyTradeId: null, formMode: "add" }),
  openEditTrade: (id) => set({ addTradeOpen: true, editingTradeId: id, copyTradeId: null, formMode: "edit" }),
  openDuplicate: (id) => set({ addTradeOpen: true, editingTradeId: null, copyTradeId: id, formMode: "duplicate" }),
  openRepeatSetup: (id) => set({ addTradeOpen: true, editingTradeId: null, copyTradeId: id, formMode: "repeat-setup" }),
  closeAddTrade: () => set({ addTradeOpen: false, editingTradeId: null, copyTradeId: null, formMode: null }),
}));