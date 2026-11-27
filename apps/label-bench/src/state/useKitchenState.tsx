import { createContext, useContext, useState, type ReactNode } from 'react';

import type { AllergenCode } from '../domain/config';

export interface KitchenSelection {
  productId: string | null;
  setProductId: (id: string) => void;
  day: string | null;
  setDay: (d: string) => void;
  allergenFilter: AllergenCode | 'all';
  setAllergenFilter: (a: AllergenCode | 'all') => void;
}

const KitchenContext = createContext<KitchenSelection | null>(null);

export function KitchenProvider({ children }: { children: ReactNode }) {
  const [productId, setProductId] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [allergenFilter, setAllergenFilter] = useState<AllergenCode | 'all'>('all');

  return (
    <KitchenContext.Provider
      value={{ productId, setProductId, day, setDay, allergenFilter, setAllergenFilter }}
    >
      {children}
    </KitchenContext.Provider>
  );
}

export function useKitchenSelection(): KitchenSelection {
  const ctx = useContext(KitchenContext);
  if (!ctx) throw new Error('useKitchenSelection must be used inside KitchenProvider');
  return ctx;
}
