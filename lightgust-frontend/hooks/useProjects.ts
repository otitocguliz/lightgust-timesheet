'use client';

import { useState, useEffect, useCallback } from 'react';
import { useContract } from './useContract';
import { useFHEVMContext } from '@/lib/fhevm/FHEVMProvider';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { ethers } from 'ethers';

interface Project {
  id: string;
  name: string;
  budget: string;
  encryptedCost: string;
  encryptedHours: string;
  decryptedCost?: string;
  decryptedHours?: string;
  manager: string;
  createdAt: number;
}

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contract = useContract();
  const { address, provider, chainId } = useWalletContext();
  const { fhevmInstance } = useFHEVMContext();

  const createProject = async (name: string, budgetUSD: number): Promise<boolean> => {
    console.log('📝 createProject called:', { name, budgetUSD, contract: !!contract, address, chainId, hasProvider: !!provider });
    
    if (!address) {
      setError('Wallet not connected. Please connect your wallet first.');
      console.error('❌ createProject: Wallet not connected');
      return false;
    }
    
    if (!contract) {
      const chainName = chainId === 31337 ? 'localhost' : chainId === 11155111 ? 'Sepolia' : `chain ${chainId}`;
      const errorMsg = `Contract not available. Please check: 1) Wallet is connected, 2) Correct network (${chainName}), 3) Contract is deployed at the correct address`;
      setError(errorMsg);
      console.error('❌ createProject: Contract not available', {
        contract: contract ? 'exists' : 'null',
        address,
        chainId,
        hasProvider: !!provider,
        chainName,
      });
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Convert budget to integer (multiply by 100 for 2 decimal precision)
      const budgetInt = Math.round(budgetUSD * 100);
      
      console.log('Creating project:', name, 'with budget:', budgetInt);

      const tx = await contract.createProject(name, budgetInt);
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Project created:', receipt.hash);

      // Refresh projects list
      await loadProjects();
      
      setLoading(false);
      return true;
    } catch (err: any) {
      console.error('Failed to create project:', err);
      setError(err.message || 'Failed to create project');
      setLoading(false);
      return false;
    }
  };

  const loadProjects = useCallback(async () => {
    if (!contract || !address) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get projects created by current user
      // This would require contract events or a mapping
      // For now, we'll use a filter on ProjectCreated events
      
      const filter = contract.filters.ProjectCreated(null, address);
      const events = await contract.queryFilter(filter);
      
      const projectList: Project[] = [];
      
      for (const event of events) {
        if (!('args' in event)) continue;
        const args = event.args;
        if (!args) continue;

        try {
          const projectData = await contract.projects(args.projectId);
          
          projectList.push({
            id: args.projectId,
            name: projectData.name,
            budget: projectData.budget.toString(),
            encryptedCost: projectData.aggregatedCost.toString(),
            encryptedHours: projectData.aggregatedHours.toString(),
            manager: projectData.manager,
            createdAt: Number(projectData.createdAt),
          });
        } catch (err) {
          console.warn('Failed to load project:', args.projectId, err);
        }
      }

      setProjects(projectList);
      setLoading(false);
    } catch (err: any) {
      console.error('Failed to load projects:', err);
      setError(err.message || 'Failed to load projects');
      setLoading(false);
    }
  }, [contract, address]);

  const requestDecryption = async (projectId: string): Promise<boolean> => {
    if (!contract || !fhevmInstance || !provider || !address) {
      setError('Contract, FHEVM instance, or wallet not available');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Step 1: Request decryption authorization from contract
      console.log('📝 Step 1: Requesting decryption authorization...');
      const tx = await contract.requestDecryption(projectId);
      await tx.wait();
      console.log('✅ Decryption authorized on-chain');

      // Step 2: Get project data
      const projectData = await contract.projects(projectId);
      const costHandle = projectData.aggregatedCost.toString();
      const hoursHandle = projectData.aggregatedHours.toString();
      
      console.log('📊 Project handles:', { costHandle, hoursHandle });

      // Step 3: Generate or load decryption signature
      console.log('🔑 Step 2: Generating decryption signature...');
      
      // Get contract address with proper checksum
      const contractAddressRaw = await contract.getAddress();
      const contractAddress = ethers.getAddress(contractAddressRaw) as `0x${string}`;
      
      // Get user address with proper checksum
      const userAddress = ethers.getAddress(address) as `0x${string}`;
      
      // Create signer
      const browserProvider = new ethers.BrowserProvider(provider);
      const signer = await browserProvider.getSigner();

      // Generate keypair
      const { publicKey, privateKey } = fhevmInstance.generateKeypair();
      
      // Create EIP-712 signature
      const startTimestamp = Math.floor(Date.now() / 1000);
      const durationDays = 365;
      
      const eip712 = fhevmInstance.createEIP712(
        publicKey,
        [contractAddress],
        startTimestamp,
        durationDays
      );
      
      console.log('✍️ Requesting signature from wallet...');
      const signature = await signer.signTypedData(
        eip712.domain,
        { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
        eip712.message
      );
      
      console.log('✅ Signature obtained');

      // Step 4: Decrypt the handles
      console.log('🔓 Step 3: Decrypting handles...');
      
      const decryptionResult = await fhevmInstance.userDecrypt(
        [
          { handle: costHandle, contractAddress },
          { handle: hoursHandle, contractAddress }
        ],
        privateKey,
        publicKey,
        signature,
        [contractAddress],
        userAddress,
        startTimestamp,
        durationDays
      );
      
      console.log('✅ Decryption complete:', decryptionResult);

      // Step 5: Update project with decrypted values
      const decryptedCost = decryptionResult[costHandle];
      const decryptedHours = decryptionResult[hoursHandle];
      
      console.log('💰 Decrypted cost:', decryptedCost);
      console.log('⏰ Decrypted hours:', decryptedHours);

      // Update projects state
      setProjects(prev => prev.map(p => 
        p.id === projectId 
          ? { ...p, decryptedCost: decryptedCost.toString(), decryptedHours: decryptedHours.toString() }
          : p
      ));

      setLoading(false);
      return true;
    } catch (err: any) {
      console.error('❌ Failed to decrypt:', err);
      setError(err.message || 'Failed to decrypt');
      setLoading(false);
      return false;
    }
  };

  useEffect(() => {
    if (contract && address) {
      loadProjects();
    }
  }, [contract, address, loadProjects]);

  const checkBudgetThreshold = async (projectId: string, usagePercentage: number): Promise<boolean> => {
    if (!contract) {
      setError('Contract not available');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Clamp usagePercentage to 0-255 (uint8 range)
      const clampedPercentage = Math.max(0, Math.min(255, Math.round(usagePercentage)));
      
      console.log('🔍 Checking budget threshold for project:', projectId, 'Usage:', clampedPercentage + '%');
      const tx = await contract.checkBudgetThreshold(projectId, clampedPercentage);
      await tx.wait();
      console.log('✅ Budget threshold check triggered');
      setLoading(false);
      return true;
    } catch (err: any) {
      console.error('❌ Failed to check budget threshold:', err);
      setError(err.message || 'Failed to check budget threshold');
      setLoading(false);
      return false;
    }
  };

  return {
    projects,
    loading,
    error,
    createProject,
    loadProjects,
    requestDecryption,
    checkBudgetThreshold,
  };
}

