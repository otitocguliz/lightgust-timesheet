'use client';

import { useState } from 'react';
import { useContract } from './useContract';
import { useFHEVMContext } from '@/lib/fhevm/FHEVMProvider';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { ethers } from 'ethers';

interface TimeEntryData {
  projectId: string;
  hours: number;
  rate: number;
  description: string;
  date: string;
}

export function useTimeEntry() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contract = useContract();
  const { fhevmInstance, isReady } = useFHEVMContext();
  const { address } = useWalletContext();

  const submitTimeEntry = async (data: TimeEntryData): Promise<boolean> => {
    if (!contract) {
      setError('Contract not initialized');
      return false;
    }

    if (!isReady || !fhevmInstance) {
      setError('FHEVM not ready');
      return false;
    }

    if (!address) {
      setError('Wallet not connected');
      return false;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Convert to integers:
      // - hours: multiply by 100 for 2 decimal precision (8.5 hours -> 850)
      // - rate: keep as integer dollars (no decimal multiplication, $100 -> 100)
      // This way: dailyWage = hours * rate = 850 * 100 = 85,000 (represents $850.00)
      const hoursInt = Math.round(data.hours * 100);
      const rateInt = Math.round(data.rate); // Keep rate as integer dollars

      console.log('Encrypting hours:', hoursInt);
      console.log('Encrypting rate:', rateInt);

      // Get contract address with proper checksum format
      const contractAddressRaw = await contract.getAddress();
      const contractAddress = ethers.getAddress(contractAddressRaw);
      
      // Get user address with proper checksum format
      const userAddress = ethers.getAddress(address);
      
      console.log('Contract address:', contractAddress);
      console.log('User address:', userAddress);
      console.log('Address types:', {
        contractType: typeof contractAddress,
        userType: typeof userAddress,
        contractIsString: typeof contractAddress === 'string',
        userIsString: typeof userAddress === 'string',
      });

      // Validate addresses
      if (!ethers.isAddress(contractAddress)) {
        throw new Error(`Invalid contract address: ${contractAddress}`);
      }
      if (!ethers.isAddress(userAddress)) {
        throw new Error(`Invalid user address: ${userAddress}`);
      }

      // Create encrypted inputs (createEncryptedInput is synchronous)
      // Pass addresses as plain strings (not typed as 0x${string})
      const encryptedHours = fhevmInstance.createEncryptedInput(
        contractAddress,
        userAddress
      );
      encryptedHours.add64(hoursInt);
      const { handles: hoursHandles, inputProof: hoursProof } = await encryptedHours.encrypt();

      const encryptedRate = fhevmInstance.createEncryptedInput(
        contractAddress,
        userAddress
      );
      encryptedRate.add64(rateInt);
      const { handles: rateHandles, inputProof: rateProof } = await encryptedRate.encrypt();

      console.log('Hours handle:', hoursHandles[0]);
      console.log('Rate handle:', rateHandles[0]);

      // projectId should already be bytes32 from the project selection
      console.log('Project ID:', data.projectId);

      // Convert Uint8Array to hex strings if needed
      const hoursHandle = typeof hoursHandles[0] === 'string' 
        ? hoursHandles[0] 
        : ethers.hexlify(hoursHandles[0]);
      const rateHandle = typeof rateHandles[0] === 'string' 
        ? rateHandles[0] 
        : ethers.hexlify(rateHandles[0]);
      
      // Convert proofs to hex strings if they are Uint8Array
      const hoursProofHex = typeof hoursProof === 'string'
        ? hoursProof
        : ethers.hexlify(hoursProof);
      const rateProofHex = typeof rateProof === 'string'
        ? rateProof
        : ethers.hexlify(rateProof);

      console.log('Hours handle (hex):', hoursHandle);
      console.log('Rate handle (hex):', rateHandle);
      console.log('Hours proof (hex):', hoursProofHex);
      console.log('Rate proof (hex):', rateProofHex);

      // Call contract
      console.log('Submitting to contract...');
      const tx = await contract.logTimeEntry(
        data.projectId,
        hoursHandle,
        hoursProofHex,
        rateHandle,
        rateProofHex,
        data.description
      );

      console.log('Transaction sent:', tx.hash);
      const receipt = await tx.wait();
      console.log('Transaction confirmed:', receipt.hash);

      setIsSubmitting(false);
      return true;
    } catch (err: any) {
      console.error('Failed to submit time entry:', err);
      setError(err.message || 'Failed to submit time entry');
      setIsSubmitting(false);
      return false;
    }
  };

  return {
    submitTimeEntry,
    isSubmitting,
    error,
  };
}

