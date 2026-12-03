'use client';

import { createContext, useContext, useState } from 'react';
import type { MovementType } from '@/types/movement';

type QuickAddOptions = { type: MovementType; recurring: boolean };

type QuickAddContextValue = {
  open: boolean;
  options: QuickAddOptions;
  openQuickAdd: (options?: Partial<QuickAddOptions>) => void;
  closeQuickAdd: () => void;
};

const DEFAULTS: QuickAddOptions = { type: 'expense', recurring: false };

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState(DEFAULTS);

  const openQuickAdd = (next: Partial<QuickAddOptions> = {}) => {
    setOptions({
      type: next.type ?? DEFAULTS.type,
      recurring: next.recurring ?? DEFAULTS.recurring,
    });
    setOpen(true);
  };
  const closeQuickAdd = () => setOpen(false);

  return (
    <QuickAddContext.Provider value={{ open, options, openQuickAdd, closeQuickAdd }}>
      {children}
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd() {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error('useQuickAdd must be used within QuickAddProvider');
  return ctx;
}
