'use client';

import { useState, useEffect, useMemo } from 'react';
import { ethers } from 'ethers';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { LightGustTimesheetABI } from '@/abi/LightGustTimesheetABI';
import { LightGustTimesheetAddresses } from '@/abi/LightGustTimesheetAddresses';

export function useContract() {
  const { address, chainId, provider } = useWalletContext();
  const [contract, setContract] = useState<ethers.Contract | null>(null);

  useEffect(() => {
    console.log('🔍 useContract effect:', { hasProvider: !!provider, chainId, address });
    
    if (!provider) {
      console.warn('⚠️ useContract: Provider not available');
      setContract(null);
      return;
    }

    if (!chainId) {
      console.warn('⚠️ useContract: ChainId not available');
      setContract(null);
      return;
    }

    const chainName = chainId === 31337 ? 'localhost' : chainId === 11155111 ? 'sepolia' : `chain-${chainId}`;
    const contractAddress = LightGustTimesheetAddresses[chainName];

    if (!contractAddress) {
      console.error(`❌ useContract: No contract address found for ${chainName} (chainId: ${chainId})`);
      console.log('Available addresses:', Object.keys(LightGustTimesheetAddresses));
      setContract(null);
      return;
    }

    console.log(`✅ useContract: Found contract address for ${chainName}: ${contractAddress}`);

    try {
      const ethersProvider = new ethers.BrowserProvider(provider);
      
      if (address) {
        console.log('🔐 useContract: Creating contract with signer for address:', address);
        ethersProvider.getSigner(address).then(signer => {
          const contractInstance = new ethers.Contract(
            contractAddress,
            LightGustTimesheetABI,
            signer
          );
          console.log('✅ useContract: Contract instance created with signer');
          setContract(contractInstance);
        }).catch(error => {
          console.error('❌ useContract: Failed to get signer:', error);
          setContract(null);
        });
      } else {
        console.log('📝 useContract: Creating contract without signer (read-only)');
        const contractInstance = new ethers.Contract(
          contractAddress,
          LightGustTimesheetABI,
          ethersProvider
        );
        console.log('✅ useContract: Contract instance created (read-only)');
        setContract(contractInstance);
      }
    } catch (error) {
      console.error('❌ useContract: Failed to initialize contract:', error);
      setContract(null);
    }
  }, [provider, address, chainId]);

  return contract;
}

