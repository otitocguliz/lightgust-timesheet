'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useWallet } from '@/hooks/useWallet';

interface WalletContextType {
  address?: string;
  isConnected: boolean;
  chainId?: number;
  provider?: any;
  connect: () => Promise<void>;
  disconnect: () => void;
  loading: boolean;
  restore: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType>({
  isConnected: false,
  connect: async () => {},
  disconnect: () => {},
  restore: async () => {},
  loading: false,
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    // Silent restore on mount
    wallet.restore();
  }, []);

  if (!mounted) return <>{children}</>;

  return (
    <WalletContext.Provider value={wallet}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWalletContext() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWalletContext must be used within WalletProvider');
  }
  return context;
}

