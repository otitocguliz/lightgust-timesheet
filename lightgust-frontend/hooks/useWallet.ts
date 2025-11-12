'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEYS = {
  CONNECTOR_ID: 'wallet.lastConnectorId',
  ACCOUNTS: 'wallet.lastAccounts',
  CHAIN_ID: 'wallet.lastChainId',
  CONNECTED: 'wallet.connected',
};

export function useWallet() {
  const [address, setAddress] = useState<string>();
  const [isConnected, setIsConnected] = useState(false);
  const [chainId, setChainId] = useState<number>();
  const [loading, setLoading] = useState(false);

  /**
   * Silently restore wallet connection on page load
   * Uses eth_accounts to avoid prompting user
   */
  const restore = useCallback(async () => {
    try {
      if (typeof window === 'undefined') return;

      const wasConnected = localStorage.getItem(STORAGE_KEYS.CONNECTED) === 'true';
      if (!wasConnected) return;

      // Try eth_accounts (silent)
      if (!window.ethereum) return;

      const accounts = (await window.ethereum.request({
        method: 'eth_accounts',
      })) as string[] | undefined;

      if (accounts && accounts.length > 0) {
        setAddress(accounts[0]);
        setIsConnected(true);

        // Get chain ID
        const chainIdHex = (await window.ethereum.request({
          method: 'eth_chainId',
        })) as string;
        setChainId(parseInt(chainIdHex, 16));
      }
    } catch (error) {
      console.error('Wallet restore failed:', error);
      localStorage.removeItem(STORAGE_KEYS.CONNECTED);
    }
  }, []);

  // Connect wallet (explicit)
  const connect = useCallback(async () => {
    try {
      setLoading(true);
      if (!window.ethereum) {
        throw new Error('MetaMask not installed');
      }

      const accounts = (await window.ethereum.request({
        method: 'eth_requestAccounts',
      })) as string[];

      if (accounts.length > 0) {
        setAddress(accounts[0]);
        setIsConnected(true);

        const chainIdHex = await window.ethereum.request({
          method: 'eth_chainId',
        });
        const newChainId = parseInt(chainIdHex as string, 16);
        setChainId(newChainId);

        // Persist
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
        localStorage.setItem(STORAGE_KEYS.CHAIN_ID, newChainId.toString());
        localStorage.setItem(STORAGE_KEYS.CONNECTED, 'true');
      }
    } catch (error) {
      console.error('Wallet connection failed:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  // Disconnect
  const disconnect = useCallback(() => {
    setAddress(undefined);
    setIsConnected(false);
    setChainId(undefined);
    localStorage.removeItem(STORAGE_KEYS.CONNECTED);
    localStorage.removeItem(STORAGE_KEYS.ACCOUNTS);
  }, []);

  // Setup event listeners
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;

    const handleAccountsChanged = (accounts: unknown) => {
      const acctList = accounts as string[];
      if (acctList.length === 0) {
        disconnect();
      } else {
        setAddress(acctList[0]);
        localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(acctList));
      }
    };

    const handleChainChanged = (chainIdHex: unknown) => {
      const newChainId = parseInt(chainIdHex as string, 16);
      setChainId(newChainId);
      localStorage.setItem(STORAGE_KEYS.CHAIN_ID, newChainId.toString());
    };

    (window.ethereum as any).on('accountsChanged', handleAccountsChanged);
    (window.ethereum as any).on('chainChanged', handleChainChanged);

    return () => {
      (window.ethereum as any)?.removeListener('accountsChanged', handleAccountsChanged);
      (window.ethereum as any)?.removeListener('chainChanged', handleChainChanged);
    };
  }, [disconnect]);

  return {
    address,
    isConnected,
    chainId,
    provider: typeof window !== 'undefined' ? window.ethereum : undefined,
    connect,
    disconnect,
    loading,
    restore,
  };
}

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, callback: (args: unknown) => void) => void;
      removeListener: (event: string, callback: (args: unknown) => void) => void;
    };
  }
}

