'use client';

import { createContext, useContext, ReactNode } from 'react';
import { useFHEVM } from '@/hooks/useFHEVM';

interface FHEVMContextType {
  isReady: boolean;
  error?: Error;
  fhevmInstance?: any;
}

const FHEVMContext = createContext<FHEVMContextType>({ isReady: false });

export function FHEVMProvider({
  children,
  initialMockChains,
}: {
  children: ReactNode;
  initialMockChains?: Record<number, string>;
}) {
  const { isReady, error, fhevmInstance } = useFHEVM(initialMockChains);

  return (
    <FHEVMContext.Provider value={{ isReady, error, fhevmInstance }}>
      {children}
    </FHEVMContext.Provider>
  );
}

export function useFHEVMContext() {
  const context = useContext(FHEVMContext);
  if (!context) {
    throw new Error('useFHEVMContext must be used within FHEVMProvider');
  }
  return context;
}
