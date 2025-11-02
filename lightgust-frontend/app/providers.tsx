'use client';

import type { ReactNode } from 'react';
import { WalletProvider } from '@/lib/wallet/WalletProvider';
import { FHEVMProvider } from '@/lib/fhevm/FHEVMProvider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WalletProvider>
      <FHEVMProvider initialMockChains={{ 31337: 'http://localhost:8545' }}>
        {children}
      </FHEVMProvider>
    </WalletProvider>
  );
}

