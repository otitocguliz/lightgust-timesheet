'use client';

import { useState, useEffect, useCallback } from 'react';
import { useContract } from './useContract';
import { useWalletContext } from '@/lib/wallet/WalletProvider';
import { useProjects } from './useProjects';

interface Authorization {
  projectId: string;
  projectName: string;
  authorizedAddress: string;
  timestamp: number;
  txHash: string;
}

export function useAuthorizations() {
  const [authorizations, setAuthorizations] = useState<Authorization[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const contract = useContract();
  const { address } = useWalletContext();
  const { projects } = useProjects();

  const grantAuthorization = async (projectId: string, recipientAddress: string): Promise<boolean> => {
    if (!contract) {
      setError('Contract not available');
      return false;
    }

    if (!recipientAddress || !recipientAddress.match(/^0x[a-fA-F0-9]{40}$/)) {
      setError('Invalid recipient address');
      return false;
    }

    try {
      console.log('Granting authorization for project:', projectId, 'to:', recipientAddress);
      
      // Call grantFinancialAuthorization on contract
      const tx = await contract.grantFinancialAuthorization(projectId, recipientAddress);
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Authorization granted:', receipt.hash);

      // Refresh authorizations list
      await loadAuthorizations();
      
      return true;
    } catch (err: any) {
      console.error('Failed to grant authorization:', err);
      setError(err.message || 'Failed to grant authorization');
      return false;
    }
  };

  const revokeAuthorization = async (projectId: string, recipientAddress: string): Promise<boolean> => {
    if (!contract) {
      setError('Contract not available');
      return false;
    }

    try {
      console.log('Revoking authorization for project:', projectId, 'from:', recipientAddress);
      
      const tx = await contract.revokeFinancialAuthorization(projectId, recipientAddress);
      console.log('Transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Authorization revoked:', receipt.hash);

      // Refresh authorizations list
      await loadAuthorizations();
      
      return true;
    } catch (err: any) {
      console.error('Failed to revoke authorization:', err);
      setError(err.message || 'Failed to revoke authorization');
      return false;
    }
  };

  const loadAuthorizations = useCallback(async () => {
    if (!contract || !address) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Get AuthorizationGranted events where the granter is current user
      const filter = contract.filters.AuthorizationGranted(null, null, address);
      const events = await contract.queryFilter(filter);
      
      const authList: Authorization[] = [];

      for (const event of events) {
        if (!('args' in event)) continue;
        const args = event.args;
        if (!args) continue;

        // Get project details
        const projectData = await contract.projects(args.projectId);
        const block = await event.getBlock();

        authList.push({
          projectId: args.projectId,
          projectName: projectData.name,
          authorizedAddress: args.authorizedAddress,
          timestamp: block.timestamp,
          txHash: event.transactionHash,
        });
      }

      // Sort by timestamp desc
      authList.sort((a, b) => b.timestamp - a.timestamp);
      
      setAuthorizations(authList);
      setLoading(false);
    } catch (err: any) {
      console.error('Failed to load authorizations:', err);
      setError(err.message || 'Failed to load authorizations');
      setLoading(false);
    }
  }, [contract, address]);

  useEffect(() => {
    if (contract && address) {
      loadAuthorizations();
    }
  }, [contract, address, loadAuthorizations]);

  return {
    authorizations,
    loading,
    error,
    grantAuthorization,
    revokeAuthorization,
    loadAuthorizations,
    availableProjects: projects,
  };
}

