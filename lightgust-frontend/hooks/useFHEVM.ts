'use client';

import { useEffect, useState, useRef } from 'react';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { createFhevmInstance, FhevmInstance } from '@/lib/fhevm/createFhevmInstance';

const FHEVM_MODE = process.env.NEXT_PUBLIC_FHEVM_MODE || 'relayer';

export function useFHEVM(initialMockChains?: Record<number, string>) {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<Error>();
  const [fhevmInstance, setFhevmInstance] = useState<FhevmInstance | null>(null);
  const { provider, chainId, isConnected } = useWalletContext();
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    // Abort previous initialization if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Reset state
    setIsReady(false);
    setError(undefined);
    setFhevmInstance(null);

    // Wait for wallet connection
    if (!isConnected || !provider) {
      console.log('⏳ Waiting for wallet connection...');
      return;
    }

    // Create new abort controller
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    async function init() {
      try {
        console.log('🚀 Starting FHEVM initialization...');
        console.log('📌 Mode:', FHEVM_MODE);
        console.log('🔗 Chain ID:', chainId);

        const mockChains = FHEVM_MODE === 'mock' ? { 31337: 'http://localhost:8545', ...initialMockChains } : undefined;

        const instance = await createFhevmInstance({
          provider: provider!,
          mockChains,
        });

        // Check if aborted
        if (abortController.signal.aborted) {
          console.log('⚠️ FHEVM initialization aborted');
          return;
        }

        console.log('✅ FHEVM instance ready');
        setFhevmInstance(instance);
        setIsReady(true);
        setError(undefined);
      } catch (err) {
        // Check if aborted
        if (abortController.signal.aborted) {
          return;
        }

        console.error('❌ FHEVM initialization error:', err);
        setError(err instanceof Error ? err : new Error(String(err)));
        setIsReady(false);
        setFhevmInstance(null);
      }
    }

    init();

    // Cleanup
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, [provider, chainId, isConnected, initialMockChains]);

  return { isReady, error, fhevmInstance };
}

declare global {
  interface Window {
    FhevmInstance?: any;
    relayerSDK?: any;
  }
}
